import logging
import time
from fastapi import APIRouter, HTTPException

from app.config import get_model_mode
from app.schemas import ReviewAnalyzeRequest, ReviewAnalyzeResponse
from app.services.aspects import extract_aspects
from app.services.explain import explain_sentiment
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
        aspects = extract_aspects(payload.text)
        latency_ms = round((time.perf_counter() - start) * 1000.0, 2)
        return ReviewAnalyzeResponse(
            sentiment=pred["sentiment"],
            confidence=pred["confidence"],
            stars=pred["stars"],
            star_probs=pred["star_probs"],
            explanation=explanation,
            aspects=aspects,
            latency_ms=latency_ms,
            model_mode=get_model_mode(),
        )
    except Exception as exc:
        logger.exception("Review analysis failed")
        raise HTTPException(status_code=500, detail=f"Review analysis failed: {exc}") from exc
