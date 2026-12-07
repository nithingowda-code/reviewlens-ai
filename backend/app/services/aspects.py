import re
from typing import Any

from app.services.sentiment import sentiment_service

ASPECT_KEYWORDS: dict[str, list[str]] = {
    "quality": [
        "quality", "build", "material", "durable", "sturdy", "cheap", "broken",
        "defective", "flimsy", "solid", "craftsmanship", "performance", "works",
        "battery", "sound", "screen", "finish",
    ],
    "price": [
        "price", "cost", "value", "money", "worth", "expensive", "cheap",
        "overpriced", "affordable", "bargain", "deal", "budget",
    ],
    "delivery": [
        "delivery", "shipping", "arrived", "late", "fast", "quick", "delayed",
        "courier", "shipped", "on time", "days",
    ],
    "packaging": [
        "packaging", "package", "box", "wrapped", "sealed", "damaged", "crushed",
        "unboxing", "bubble",
    ],
    "support": [
        "support", "customer service", "warranty", "refund", "return", "seller",
        "helpful", "responsive", "replacement", "service",
    ],
}


def extract_aspects(text: str) -> list[dict[str, Any]]:
    """Detect aspect mentions per sentence and score each sentence with BERT sentiment."""
    sentences = [
        s.strip()
        for s in re.split(r"(?<=[.!?])\s+|\n+", text)
        if s.strip()
    ]
    if not sentences:
        sentences = [text]

    matched_pairs: list[tuple[str, str]] = []
    seen_aspects: set[str] = set()

    for sentence in sentences:
        lowered = sentence.lower()
        for aspect, keywords in ASPECT_KEYWORDS.items():
            if aspect in seen_aspects:
                continue
            if any(re.search(rf"\b{re.escape(kw)}\b", lowered) for kw in keywords):
                matched_pairs.append((aspect, sentence))
                seen_aspects.add(aspect)

    if not matched_pairs:
        return []

    batch_preds = sentiment_service.predict_batch(
        [sent for _, sent in matched_pairs], batch_size=8
    )

    aspects: list[dict[str, Any]] = []
    for (aspect, sentence), pred in zip(matched_pairs, batch_preds):
        aspects.append(
            {
                "aspect": aspect,
                "sentiment": pred["sentiment"].lower(),
                "score": round(float(pred["confidence"]), 4),
                "evidence": sentence[:160],
            }
        )
    return aspects
