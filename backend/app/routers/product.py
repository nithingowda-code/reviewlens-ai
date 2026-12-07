import logging
import time
from fastapi import APIRouter, HTTPException

from app.schemas import ProductAnalyzeRequest, ProductAnalyzeResponse
from app.services.classifier import classifier_service
from app.services.explain import explain_product

logger = logging.getLogger("reviewlens.router.product")
router = APIRouter(prefix="/api/analyze", tags=["product"])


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
        latency_ms = round((time.perf_counter() - start) * 1000.0, 2)
        return ProductAnalyzeResponse(
            category=result["category"],
            brand=result["brand"],
            keywords=result["keywords"],
            explanation=explanation,
            latency_ms=latency_ms,
            model_mode=result["model_mode"],
        )
    except Exception as exc:
        logger.exception("Product analysis failed")
        raise HTTPException(status_code=500, detail=f"Product analysis failed: {exc}") from exc
