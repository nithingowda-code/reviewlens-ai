import logging
import time
from fastapi import APIRouter, HTTPException

from app.config import get_model_mode
from app.schemas import ReviewAnalyzeRequest, ReviewAnalyzeResponse
from app.services.aspects import extract_aspects
from app.services.emotion import emotion_service
from app.services.explain import explain_sentiment, explain_sentiment_attention
from app.services.sentiment import sentiment_service

logger = logging.getLogger("reviewlens.router.review")
router = APIRouter(prefix="/api/analyze", tags=["review"])


@router.post("/review", response_model=ReviewAnalyzeResponse)
def analyze_review(payload: ReviewAnalyzeRequest) -> ReviewAnalyzeResponse:
    start = time.perf_counter()
    try:
        pred = sentiment_service.predict(payload.text)
        explanation = explain_sentiment(
            text=payload.text,
            base_expected_stars=pred["expected_stars"],
        )
        attention_explanation = explain_sentiment_attention(payload.text)
        aspects = extract_aspects(payload.text)
        emotions = emotion_service.predict_emotions(payload.text, pred["sentiment"])
        helpfulness = emotion_service.score_helpfulness(payload.text, len(aspects))

        neg_aspects = [a["aspect"] for a in aspects if a["sentiment"] == "negative"]
        if pred["sentiment"] == "Negative":
            issue_note = (
                f" Issues flagged in: {', '.join(neg_aspects)}."
                if neg_aspects
                else ""
            )
            buy_recommendation = {
                "verdict": "Not Recommended to Buy",
                "message": f"Negative review detected ({pred['stars']}/5 stars) — this product is not recommended to buy.{issue_note}",
            }
        elif pred["sentiment"] == "Neutral":
            buy_recommendation = {
                "verdict": "Mixed — Check Details",
                "message": f"Mixed sentiment ({pred['stars']}/5 stars) — weigh pros and cons before buying.",
            }
        else:
            buy_recommendation = {
                "verdict": "Recommended to Buy",
                "message": f"Positive customer feedback ({pred['stars']}/5 stars) — this product is recommended to buy.",
            }

        latency_ms = round((time.perf_counter() - start) * 1000.0, 2)
        return ReviewAnalyzeResponse(
            sentiment=pred["sentiment"],
            confidence=pred["confidence"],
            stars=pred["stars"],
            star_probs=pred["star_probs"],
            explanation=explanation,
            attention_explanation=attention_explanation,
            aspects=aspects,
            emotions=emotions,
            helpfulness=helpfulness,
            buy_recommendation=buy_recommendation,
            latency_ms=latency_ms,
            model_mode=get_model_mode(),
        )
    except Exception as exc:
        logger.exception("Review analysis failed")
        raise HTTPException(status_code=500, detail=f"Review analysis failed: {exc}") from exc
