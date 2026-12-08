import logging
import re
import threading
from typing import Any
from transformers import pipeline

from app.config import MAX_TOKENS, get_pipeline_device

logger = logging.getLogger("reviewlens.emotion")

EMOTION_MODEL = "j-hartmann/emotion-english-distilroberta-base"


class EmotionAndQualityService:
    """Multi-emotion DistilRoBERTa classifier + review helpfulness/authenticity scorer."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._pipe: Any = None
        self._failed: bool = False

    def _ensure_loaded(self) -> None:
        if self._pipe is not None or self._failed:
            return
        with self._lock:
            if self._pipe is not None or self._failed:
                return
            try:
                device = get_pipeline_device()
                logger.info("Loading emotion model %s on device=%s", EMOTION_MODEL, device)
                self._pipe = pipeline(
                    "text-classification",
                    model=EMOTION_MODEL,
                    top_k=None,
                    device=device,
                )
            except Exception as exc:
                logger.warning("Failed to load emotion model %s: %s", EMOTION_MODEL, exc)
                self._failed = True

    def predict_emotions(self, text: str, sentiment: str) -> list[dict[str, Any]]:
        self._ensure_loaded()
        if self._pipe is not None:
            try:
                raw = self._pipe(text, truncation=True, max_length=MAX_TOKENS)
                items = raw[0] if isinstance(raw[0], list) else raw
                sorted_items = sorted(items, key=lambda x: x["score"], reverse=True)[:4]
                return [
                    {"label": str(x["label"]).capitalize(), "score": round(float(x["score"]), 4)}
                    for x in sorted_items
                ]
            except Exception as exc:
                logger.warning("Emotion inference failed: %s", exc)

        # Graceful deterministic fallback mapped from sentiment
        if sentiment == "Positive":
            return [{"label": "Joy", "score": 0.78}, {"label": "Neutral", "score": 0.22}]
        if sentiment == "Negative":
            return [{"label": "Anger", "score": 0.62}, {"label": "Sadness", "score": 0.38}]
        return [{"label": "Neutral", "score": 0.85}, {"label": "Surprise", "score": 0.15}]

    def score_helpfulness(self, text: str, aspect_count: int) -> dict[str, Any]:
        """Score review informativeness, lexical diversity, and spam/low-effort signals."""
        words = re.findall(r"[a-zA-Z0-9']+", text)
        word_count = len(words)
        unique_ratio = len({w.lower() for w in words}) / max(word_count, 1)

        score = 30
        if word_count >= 25:
            score += 25
        elif word_count >= 12:
            score += 15
        elif word_count < 5:
            score -= 15

        if unique_ratio >= 0.65 and word_count >= 8:
            score += 15

        score += min(aspect_count * 10, 30)

        # Penalize excessive caps or repeated punctuation spam
        caps_ratio = sum(1 for c in text if c.isupper()) / max(len(text), 1)
        if caps_ratio > 0.45 and len(text) > 10:
            score -= 15
        if re.search(r"(.)\1{4,}", text):
            score -= 10

        score = max(10, min(100, score))
        if score >= 75:
            label = "Detailed & Helpful"
        elif score >= 45:
            label = "Moderate Detail"
        else:
            label = "Low-Effort / Brief"

        return {
            "score": score,
            "label": label,
            "word_count": word_count,
            "lexical_diversity": round(unique_ratio, 2),
        }


emotion_service = EmotionAndQualityService()
