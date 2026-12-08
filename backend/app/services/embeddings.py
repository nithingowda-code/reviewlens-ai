import logging
import re
from collections import Counter, defaultdict
from typing import Any
import numpy as np
import torch
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from transformers import AutoModel, AutoTokenizer

from app.config import MAX_TOKENS, SENTIMENT_MODEL, detect_device

logger = logging.getLogger("reviewlens.embeddings")

STOPWORDS_EMB = {
    "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for", "of",
    "with", "by", "from", "is", "are", "was", "were", "be", "been", "have",
    "has", "had", "this", "that", "it", "its", "they", "you", "your", "my",
    "very", "good", "great", "not", "just", "also", "more", "than",
}


class EmbeddingClusterService:
    """Extracts mean-pooled BERT embeddings and runs K-Means + PCA clustering."""

    def __init__(self) -> None:
        self._tokenizer: Any = None
        self._encoder: Any = None

    def _ensure_loaded(self) -> None:
        if self._encoder is not None:
            return
        dev = detect_device()
        # Use the cached multilingual BERT base encoder (no extra download required)
        self._tokenizer = AutoTokenizer.from_pretrained(SENTIMENT_MODEL)
        full_model = AutoModel.from_pretrained(SENTIMENT_MODEL)
        full_model.eval()
        if dev in {"cuda", "mps"}:
            try:
                full_model.to(dev)
            except Exception:
                pass
        self._encoder = full_model
        logger.info("Loaded BERT embedding encoder on %s", dev)

    def encode(self, texts: list[str], batch_size: int = 16) -> np.ndarray:
        if not texts:
            return np.zeros((0, 768), dtype=np.float32)
        self._ensure_loaded()
        device = next(self._encoder.parameters()).device
        all_vecs: list[np.ndarray] = []

        with torch.no_grad():
            for i in range(0, len(texts), batch_size):
                chunk = texts[i : i + batch_size]
                enc = self._tokenizer(
                    chunk,
                    padding=True,
                    truncation=True,
                    max_length=min(MAX_TOKENS, 256),
                    return_tensors="pt",
                )
                enc = {k: v.to(device) for k, v in enc.items()}
                out = self._encoder(**enc)
                token_emb = out.last_hidden_state
                mask = enc["attention_mask"].unsqueeze(-1).expand(token_emb.size()).float()
                summed = torch.sum(token_emb * mask, dim=1)
                counts = torch.clamp(mask.sum(dim=1), min=1e-9)
                mean_pooled = (summed / counts).cpu().numpy()
                all_vecs.append(mean_pooled)

        return np.vstack(all_vecs)

    def cluster_and_project(
        self, texts: list[str], n_clusters: int = 4
    ) -> dict[str, Any]:
        """Compute 2D PCA coordinates and K-Means clusters with descriptive labels."""
        if len(texts) < 3:
            return {
                "points": [{"cluster_id": 0, "pca_x": 0.0, "pca_y": 0.0} for _ in texts],
                "clusters": [],
            }

        embeddings = self.encode(texts)
        k = min(n_clusters, max(2, len(texts) // 4), len(texts))
        kmeans = KMeans(n_clusters=k, n_init="auto", random_state=42)
        cluster_ids = kmeans.fit_predict(embeddings)

        pca = PCA(n_components=2, random_state=42)
        coords = pca.fit_transform(embeddings)

        # Build human-readable cluster keywords
        cluster_tokens: defaultdict[int, Counter[str]] = defaultdict(Counter)
        cluster_sizes: Counter[int] = Counter()
        for cid, txt in zip(cluster_ids, texts):
            cid_int = int(cid)
            cluster_sizes[cid_int] += 1
            words = re.findall(r"[a-z]{3,}", txt.lower())
            for w in words:
                if w not in STOPWORDS_EMB:
                    cluster_tokens[cid_int][w] += 1

        clusters_meta = []
        for cid in sorted(cluster_sizes.keys()):
            top_words = [w for w, _ in cluster_tokens[cid].most_common(3)]
            label = " / ".join(top_words) if top_words else f"Cluster {cid + 1}"
            clusters_meta.append(
                {
                    "cluster_id": cid,
                    "label": label,
                    "size": cluster_sizes[cid],
                }
            )

        points = [
            {
                "cluster_id": int(cid),
                "pca_x": round(float(x), 4),
                "pca_y": round(float(y), 4),
            }
            for cid, (x, y) in zip(cluster_ids, coords)
        ]
        return {"points": points, "clusters": clusters_meta}


embedding_service = EmbeddingClusterService()
