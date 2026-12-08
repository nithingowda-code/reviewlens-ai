import logging
import threading
from typing import Any
import torch
from transformers import AutoTokenizer, pipeline

from app.config import (
    MAX_TOKENS,
    SENTIMENT_FALLBACK_MODEL,
    SENTIMENT_MODEL,
    get_pipeline_device,
)

logger = logging.getLogger("reviewlens.sentiment")


class SentimentService:
    """Lazy-loaded, thread-safe BERT sentiment analyzer (5-star + 3-class mapping)."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._pipe: Any = None
        self._tokenizer: Any = None
        self._model_name: str = SENTIMENT_MODEL
        self._is_fallback: bool = False

    @property
    def model_name(self) -> str:
        return self._model_name

    def _ensure_loaded(self) -> None:
        if self._pipe is not None:
            return
        with self._lock:
            if self._pipe is not None:
                return
            device = get_pipeline_device()
            for candidate, is_fb in [
                (SENTIMENT_MODEL, False),
                (SENTIMENT_FALLBACK_MODEL, True),
            ]:
                try:
                    logger.info("Loading sentiment model %s on device=%s", candidate, device)
                    tok = AutoTokenizer.from_pretrained(candidate)
                    pipe = pipeline(
                        "text-classification",
                        model=candidate,
                        tokenizer=tok,
                        top_k=None,
                        device=device,
                        model_kwargs={"attn_implementation": "eager"},
                    )
                    self._tokenizer = tok
                    self._pipe = pipe
                    self._model_name = candidate
                    self._is_fallback = is_fb
                    logger.info("Loaded sentiment model %s", candidate)
                    return
                except Exception as exc:
                    logger.warning(
                        "Failed to load sentiment model %s: %s", candidate, exc
                    )
            raise RuntimeError("Could not load primary or fallback sentiment model.")

    def _parse_scores(self, raw_scores: list[dict[str, Any]]) -> dict[str, Any]:
        if not self._is_fallback:
            # nlptown labels: "1 star", "2 stars", "3 stars", "4 stars", "5 stars"
            probs = [0.0] * 5
            for item in raw_scores:
                label = str(item["label"]).lower()
                for idx in range(1, 6):
                    if label.startswith(str(idx)):
                        probs[idx - 1] = float(item["score"])
                        break
            total = sum(probs) or 1.0
            probs = [round(p / total, 4) for p in probs]
            stars = int(max(range(5), key=lambda i: probs[i]) + 1)
            if stars <= 2:
                sentiment = "Negative"
                confidence = round(probs[0] + probs[1], 4)
            elif stars == 3:
                sentiment = "Neutral"
                confidence = round(probs[2], 4)
            else:
                sentiment = "Positive"
                confidence = round(probs[3] + probs[4], 4)
            expected_stars = sum((i + 1) * probs[i] for i in range(5))
        else:
            # SST-2 fallback: POSITIVE / NEGATIVE
            pos_p, neg_p = 0.5, 0.5
            for item in raw_scores:
                lbl = str(item["label"]).upper()
                if "POS" in lbl:
                    pos_p = float(item["score"])
                elif "NEG" in lbl:
                    neg_p = float(item["score"])
            if abs(pos_p - neg_p) < 0.15:
                sentiment = "Neutral"
                stars = 3
                confidence = round(1.0 - abs(pos_p - neg_p), 4)
                probs = [0.1, 0.15, 0.5, 0.15, 0.1]
            elif pos_p >= neg_p:
                sentiment = "Positive"
                stars = 5 if pos_p > 0.85 else 4
                confidence = round(pos_p, 4)
                probs = [0.02, 0.03, 0.1, round(0.35 * pos_p, 4), round(0.5 * pos_p, 4)]
            else:
                sentiment = "Negative"
                stars = 1 if neg_p > 0.85 else 2
                confidence = round(neg_p, 4)
                probs = [round(0.5 * neg_p, 4), round(0.35 * neg_p, 4), 0.1, 0.03, 0.02]
            expected_stars = sum((i + 1) * probs[i] for i in range(5))

        return {
            "sentiment": sentiment,
            "confidence": min(max(confidence, 0.0), 1.0),
            "stars": stars,
            "star_probs": probs,
            "expected_stars": expected_stars,
        }

    def predict(self, text: str) -> dict[str, Any]:
        self._ensure_loaded()
        outputs = self._pipe(text, truncation=True, max_length=MAX_TOKENS)
        raw = outputs[0] if isinstance(outputs[0], list) else outputs
        return self._parse_scores(raw)

    def predict_batch(self, texts: list[str], batch_size: int = 16) -> list[dict[str, Any]]:
        if not texts:
            return []
        self._ensure_loaded()
        outputs = self._pipe(
            texts,
            truncation=True,
            max_length=MAX_TOKENS,
            batch_size=batch_size,
        )
        results = []
        for out in outputs:
            raw = out if isinstance(out, list) else [out]
            results.append(self._parse_scores(raw))
        return results

    def extract_cls_attention(self, text: str) -> list[dict[str, Any]]:
        """Extract final-layer [CLS] self-attention weights aggregated to whole words."""
        self._ensure_loaded()
        try:
            model = self._pipe.model
            device = next(model.parameters()).device
            enc = self._tokenizer(
                text,
                truncation=True,
                max_length=MAX_TOKENS,
                return_tensors="pt",
            )
            enc_dev = {k: v.to(device) for k, v in enc.items()}
            with torch.no_grad():
                out = model(**enc_dev, output_attentions=True)
            if not out.attentions:
                return []
            # Average across all attention heads in the last layer for [CLS] (index 0)
            last_attn = out.attentions[-1][0].mean(dim=0)[0].detach().cpu().tolist()
            input_ids = enc["input_ids"][0].tolist()
            tokens = self._tokenizer.convert_ids_to_tokens(input_ids)

            words: list[dict[str, Any]] = []
            for tok, weight in zip(tokens, last_attn):
                if tok in {"[CLS]", "[SEP]", "[PAD]", "<s>", "</s>", "<pad>"}:
                    continue
                if tok.startswith("##") and words:
                    words[-1]["token"] += tok[2:]
                    words[-1]["score"] = max(words[-1]["score"], float(weight))
                elif tok.startswith("▁") or tok.startswith("Ġ"):
                    words.append({"token": tok[1:], "score": float(weight)})
                else:
                    words.append({"token": tok, "score": float(weight)})

            max_w = max((w["score"] for w in words), default=0.0) or 1.0
            return [
                {"token": w["token"], "score": round(w["score"] / max_w, 4)}
                for w in words
                if w["token"]
            ]
        except Exception as exc:
            logger.warning("Attention extraction failed: %s", exc)
            return []


sentiment_service = SentimentService()
