import re
from typing import Any

from app.services.classifier import STOPWORDS, classifier_service
from app.services.sentiment import sentiment_service


def _tokenize_with_order(text: str) -> list[str]:
    return re.findall(r"\S+", text)


def _normalize_scores(raw_scores: list[float]) -> list[float]:
    max_abs = max((abs(s) for s in raw_scores), default=0.0)
    if max_abs < 1e-6:
        return [0.0 for _ in raw_scores]
    return [round(s / max_abs, 4) for s in raw_scores]


def explain_sentiment(text: str, base_expected_stars: float, max_eval_tokens: int = 24) -> list[dict[str, Any]]:
    """Leave-one-out token occlusion for review sentiment."""
    tokens = _tokenize_with_order(text)
    if not tokens:
        return []

    if len(tokens) == 1:
        val = 1.0 if base_expected_stars >= 3.0 else -1.0
        return [{"token": tokens[0], "score": val}]

    # Pick informative tokens to occlude (skip pure stopwords unless short text)
    eval_indices: list[int] = []
    for idx, tok in enumerate(tokens):
        clean = re.sub(r"[^a-zA-Z0-9]", "", tok).lower()
        if not clean:
            continue
        if len(tokens) <= max_eval_tokens or clean not in STOPWORDS:
            eval_indices.append(idx)
    eval_indices = eval_indices[:max_eval_tokens]

    occluded_texts = []
    for idx in eval_indices:
        reduced = " ".join(t for j, t in enumerate(tokens) if j != idx)
        occluded_texts.append(reduced or ".")

    batch_preds = sentiment_service.predict_batch(occluded_texts, batch_size=16)

    raw_scores = [0.0] * len(tokens)
    for idx, pred in zip(eval_indices, batch_preds):
        # If removing token lowers expected stars, token had positive push (>0)
        # If removing token raises expected stars, token had negative push (<0)
        delta = base_expected_stars - pred["expected_stars"]
        raw_scores[idx] = delta

    norm_scores = _normalize_scores(raw_scores)
    return [{"token": tok, "score": sc} for tok, sc in zip(tokens, norm_scores)]


def explain_sentiment_attention(text: str) -> list[dict[str, Any]]:
    """Extract normalized final-layer [CLS] self-attention weights from BERT."""
    return sentiment_service.extract_cls_attention(text)


def explain_product(
    title: str,
    description: str,
    predicted_category: str,
    base_confidence: float,
    max_eval_tokens: int = 10,
) -> list[dict[str, Any]]:
    """Batched leave-one-out token occlusion for product category classification."""
    combined = f"{title}. {description}".strip()
    tokens = _tokenize_with_order(combined)
    if not tokens:
        return []

    if len(tokens) == 1:
        return [{"token": tokens[0], "score": 1.0}]

    eval_indices: list[int] = []
    for idx, tok in enumerate(tokens):
        clean = re.sub(r"[^a-zA-Z0-9]", "", tok).lower()
        if not clean:
            continue
        if len(tokens) <= max_eval_tokens or clean not in STOPWORDS:
            eval_indices.append(idx)
    eval_indices = eval_indices[:max_eval_tokens]

    occluded_texts = [
        " ".join(t for j, t in enumerate(tokens) if j != idx) or "."
        for idx in eval_indices
    ]
    new_confs = classifier_service.predict_category_scores_batch(
        occluded_texts, predicted_category, batch_size=16
    )

    raw_scores = [0.0] * len(tokens)
    for idx, new_conf in zip(eval_indices, new_confs):
        raw_scores[idx] = base_confidence - new_conf

    norm_scores = _normalize_scores(raw_scores)
    return [{"token": tok, "score": sc} for tok, sc in zip(tokens, norm_scores)]


def explain_sentiment_attention(text: str) -> list[dict[str, Any]]:
    """Extract normalized final-layer [CLS] self-attention weights from BERT."""
    return sentiment_service.extract_cls_attention(text)
