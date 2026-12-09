import logging
import time
from fastapi import APIRouter, HTTPException

from app.schemas import ProductAnalyzeRequest, ProductAnalyzeResponse
from app.services.classifier import classifier_service
from app.services.explain import explain_product
from app.services.sentiment import sentiment_service

logger = logging.getLogger("reviewlens.router.product")
router = APIRouter(prefix="/api/analyze", tags=["product"])


def _build_buyer_insights(
    title: str,
    description: str,
    review: str,
    cat_label: str,
    cat_conf: float,
    brand_label: str,
    brand_conf: float,
    keywords: list[str],
) -> dict:
    desc_len = len(description.strip())
    score = 45
    highlights: list[str] = []
    watchouts: list[str] = []

    if brand_label != "Generic" and brand_conf >= 0.7:
        score += 20
        highlights.append(f"Recognized brand ({brand_label}) with {int(brand_conf * 100)}% match confidence.")
    else:
        watchouts.append("Brand is generic or unverified — check seller ratings and authenticity.")

    if cat_conf >= 0.75:
        score += 15
        highlights.append(f"Clear {cat_label} product positioning ({int(cat_conf * 100)}% confidence).")
    else:
        watchouts.append("Listing category is slightly ambiguous — verify exact product specs before ordering.")

    if desc_len >= 120:
        score += 15
        highlights.append("Detailed product description with concrete feature & spec coverage.")
    elif desc_len >= 40:
        score += 8
        highlights.append("Moderate description length covering core product details.")
    else:
        watchouts.append("Very short or missing description — key specs, dimensions, or compatibility may be unclear.")

    if len(keywords) >= 5:
        score += 5
        highlights.append(f"Key attributes highlighted: {', '.join(keywords[:4])}.")

    # Check optional customer review sentiment
    review_sentiment = None
    review_stars = None
    if review.strip():
        rev_pred = sentiment_service.predict(review.strip())
        review_sentiment = rev_pred["sentiment"]
        review_stars = rev_pred["stars"]
        if review_sentiment == "Negative":
            score = min(score - 45, 32)
            watchouts.insert(
                0,
                f"Negative customer review ({review_stars}/5 stars) — product is NOT recommended to buy.",
            )
        elif review_sentiment == "Neutral":
            score = min(score, 62)
            watchouts.append(f"Mixed/Neutral customer review ({review_stars}/5 stars) — inspect carefully.")
        else:
            score = min(100, score + 10)
            highlights.insert(0, f"Positive customer review ({review_stars}/5 stars) supports buying.")

    score = max(10, min(100, score))
    if review_sentiment == "Negative":
        verdict = "Not Recommended to Buy"
        summary = f"Not recommended to buy: customer review is negative ({review_stars}/5 stars)."
    elif score >= 78:
        verdict = "Recommended"
        summary = f"Strong {cat_label} listing from {brand_label} with clear specs and high classification clarity."
    elif score >= 58:
        verdict = "Worth Considering"
        summary = f"Decent {cat_label} listing, though checking a few missing details or reviews is advised."
    else:
        verdict = "Inspect Carefully"
        summary = "Sparse listing details or unverified brand — review customer feedback carefully before buying."

    return {
        "clarity_score": score,
        "verdict": verdict,
        "summary": summary,
        "highlights": highlights,
        "watchouts": watchouts,
    }


@router.post("/product", response_model=ProductAnalyzeResponse)
def analyze_product(payload: ProductAnalyzeRequest) -> ProductAnalyzeResponse:
    start = time.perf_counter()
    try:
        result = classifier_service.predict(payload.title, payload.description)
        explanation = explain_product(
            title=payload.title,
            description=payload.description,
            predicted_category=result["category"]["label"],
            base_confidence=result["category"]["confidence"],
        )
        buyer_insights = _build_buyer_insights(
            title=payload.title,
            description=payload.description,
            review=payload.review,
            cat_label=result["category"]["label"],
            cat_conf=result["category"]["confidence"],
            brand_label=result["brand"]["label"],
            brand_conf=result["brand"]["confidence"],
            keywords=result["keywords"],
        )
        latency_ms = round((time.perf_counter() - start) * 1000.0, 2)
        return ProductAnalyzeResponse(
            category=result["category"],
            brand=result["brand"],
            keywords=result["keywords"],
            explanation=explanation,
            buyer_insights=buyer_insights,
            latency_ms=latency_ms,
            model_mode=result["model_mode"],
        )
    except Exception as exc:
        logger.exception("Product analysis failed")
        raise HTTPException(status_code=500, detail=f"Product analysis failed: {exc}") from exc
