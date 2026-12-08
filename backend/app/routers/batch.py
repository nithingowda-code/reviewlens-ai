import io
import logging
import re
import time
from collections import Counter, defaultdict
from typing import Optional
import pandas as pd
from fastapi import APIRouter, File, HTTPException, UploadFile

from app.config import BATCH_CHUNK_SIZE, BATCH_MAX_ROWS, get_model_mode
from app.schemas import BatchAnalyzeResponse, BatchRowResult, BatchSummary
from app.services.classifier import STOPWORDS, classifier_service
from app.services.embeddings import embedding_service
from app.services.sentiment import sentiment_service

logger = logging.getLogger("reviewlens.router.batch")
router = APIRouter(prefix="/api/analyze", tags=["batch"])


def _find_column(columns: list[str], candidates: list[str]) -> Optional[str]:
    lowered_map = {col.strip().lower(): col for col in columns}
    for cand in candidates:
        if cand in lowered_map:
            return lowered_map[cand]
    # Substring fallback
    for col in columns:
        low = col.strip().lower()
        for cand in candidates:
            if cand in low:
                return col
    return None


def _extract_top_keywords(texts: list[str], limit: int = 12) -> list[dict]:
    counts: Counter[str] = Counter()
    for text in texts:
        tokens = re.findall(r"[a-z]{3,}", text.lower())
        for tok in tokens:
            if tok not in STOPWORDS:
                counts[tok] += 1
    return [{"word": w, "count": c} for w, c in counts.most_common(limit)]


@router.post("/batch", response_model=BatchAnalyzeResponse)
async def analyze_batch(file: UploadFile = File(...)) -> BatchAnalyzeResponse:
    start = time.perf_counter()
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=400,
            detail="Invalid file format. Please upload a .csv file.",
        )

    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded CSV file is empty.")

    try:
        text_content = raw_bytes.decode("utf-8-sig")
    except UnicodeDecodeError:
        try:
            text_content = raw_bytes.decode("latin-1")
        except UnicodeDecodeError as exc:
            raise HTTPException(
                status_code=400, detail="Could not decode CSV file as UTF-8 or Latin-1."
            ) from exc

    try:
        df = pd.read_csv(io.StringIO(text_content))
    except Exception as exc:
        raise HTTPException(
            status_code=400, detail=f"Failed to parse CSV file: {exc}"
        ) from exc

    if df.empty:
        raise HTTPException(status_code=400, detail="CSV contains no data rows.")

    cols = list(df.columns)
    title_col = _find_column(cols, ["title", "product_title", "name", "product_name"])
    desc_col = _find_column(cols, ["description", "product_description", "desc", "details"])
    review_col = _find_column(
        cols, ["review", "text", "review_text", "comment", "body", "content", "feedback"]
    )

    if not any([title_col, desc_col, review_col]):
        raise HTTPException(
            status_code=400,
            detail=(
                "CSV must contain at least one recognized column: "
                "'title', 'description', 'review', or 'text'."
            ),
        )

    total_rows = len(df)
    df = df.head(BATCH_MAX_ROWS).fillna("")

    rows_data: list[BatchRowResult] = []
    pos_texts: list[str] = []
    neg_texts: list[str] = []
    sentiment_counts = {"Positive": 0, "Neutral": 0, "Negative": 0}
    category_counts: Counter[str] = Counter()
    brand_scores: defaultdict[str, list[float]] = defaultdict(list)
    sent_by_cat: defaultdict[str, dict[str, int]] = defaultdict(
        lambda: {"Positive": 0, "Neutral": 0, "Negative": 0}
    )
    stars_list: list[int] = []

    # Process in chunks with batched inference
    for chunk_start in range(0, len(df), BATCH_CHUNK_SIZE):
        chunk = df.iloc[chunk_start : chunk_start + BATCH_CHUNK_SIZE]
        titles = [
            str(row[title_col]).strip() if title_col else ""
            for _, row in chunk.iterrows()
        ]
        descs = [
            str(row[desc_col]).strip() if desc_col else ""
            for _, row in chunk.iterrows()
        ]
        reviews = [
            str(row[review_col]).strip() if review_col else ""
            for _, row in chunk.iterrows()
        ]

        has_product_text = any(t or d for t, d in zip(titles, descs))
        has_review_text = any(r for r in reviews)

        prod_preds = (
            classifier_service.predict_batch(
                [t if t else d[:80] for t, d in zip(titles, descs)],
                descs,
                batch_size=BATCH_CHUNK_SIZE,
            )
            if has_product_text
            else [None] * len(chunk)
        )

        # Only run sentiment on non-empty reviews
        non_empty_rev_indices = [i for i, r in enumerate(reviews) if r]
        rev_preds_map: dict[int, dict] = {}
        if has_review_text and non_empty_rev_indices:
            rev_batch = sentiment_service.predict_batch(
                [reviews[i] for i in non_empty_rev_indices],
                batch_size=BATCH_CHUNK_SIZE,
            )
            for idx_in_chunk, pred in zip(non_empty_rev_indices, rev_batch):
                rev_preds_map[idx_in_chunk] = pred

        for i in range(len(chunk)):
            row_idx = chunk_start + i + 1
            t = titles[i] or None
            d = descs[i] or None
            r = reviews[i] or None

            cat_lbl = cat_conf = brand_lbl = brand_conf = None
            if prod_preds[i] is not None and (t or d):
                cat_lbl = prod_preds[i]["category"]["label"]
                cat_conf = prod_preds[i]["category"]["confidence"]
                brand_lbl = prod_preds[i]["brand"]["label"]
                brand_conf = prod_preds[i]["brand"]["confidence"]
                category_counts[cat_lbl] += 1
                brand_scores[brand_lbl].append(brand_conf)

            sent_lbl = sent_conf = stars_val = None
            if i in rev_preds_map:
                sp = rev_preds_map[i]
                sent_lbl = sp["sentiment"]
                sent_conf = sp["confidence"]
                stars_val = sp["stars"]
                sentiment_counts[sent_lbl] += 1
                stars_list.append(stars_val)
                if sent_lbl == "Positive" and r:
                    pos_texts.append(r)
                elif sent_lbl == "Negative" and r:
                    neg_texts.append(r)
                if cat_lbl:
                    sent_by_cat[cat_lbl][sent_lbl] += 1

            rows_data.append(
                BatchRowResult(
                    row_index=row_idx,
                    title=t,
                    description=d,
                    review=r,
                    category=cat_lbl,
                    category_confidence=cat_conf,
                    brand=brand_lbl,
                    brand_confidence=brand_conf,
                    sentiment=sent_lbl,
                    sentiment_confidence=sent_conf,
                    stars=stars_val,
                )
            )

    total_sent = sum(sentiment_counts.values())
    positive_pct = (
        round((sentiment_counts["Positive"] / total_sent) * 100.0, 1)
        if total_sent > 0
        else 0.0
    )
    avg_stars = round(sum(stars_list) / len(stars_list), 2) if stars_list else None
    top_category = category_counts.most_common(1)[0][0] if category_counts else None

    category_distribution = [
        {"category": k, "count": v} for k, v in category_counts.most_common()
    ]
    brand_leaderboard = sorted(
        [
            {
                "brand": b,
                "count": len(scores),
                "avg_confidence": round(sum(scores) / len(scores), 4),
            }
            for b, scores in brand_scores.items()
        ],
        key=lambda x: x["count"],
        reverse=True,
    )[:10]

    sentiment_by_category = [
        {
            "category": cat,
            "Positive": vals["Positive"],
            "Neutral": vals["Neutral"],
            "Negative": vals["Negative"],
        }
        for cat, vals in sent_by_cat.items()
    ]

    # Run BERT Embeddings + K-Means + 2D PCA Clustering across processed rows
    row_texts = [
        f"{r.title or ''} {r.description or ''} {r.review or ''}".strip() or "item"
        for r in rows_data
    ]
    cluster_result = embedding_service.cluster_and_project(row_texts, n_clusters=4)
    for row_obj, pt in zip(rows_data, cluster_result["points"]):
        row_obj.cluster_id = pt["cluster_id"]
        row_obj.pca_x = pt["pca_x"]
        row_obj.pca_y = pt["pca_y"]

    summary = BatchSummary(
        total_rows=total_rows,
        processed_rows=len(rows_data),
        sentiment_counts=sentiment_counts,
        positive_pct=positive_pct,
        avg_stars=avg_stars,
        top_category=top_category,
        category_distribution=category_distribution,
        brand_leaderboard=brand_leaderboard,
        sentiment_by_category=sentiment_by_category,
        top_positive_keywords=_extract_top_keywords(pos_texts),
        top_negative_keywords=_extract_top_keywords(neg_texts),
        clusters=cluster_result["clusters"],
    )

    latency_ms = round((time.perf_counter() - start) * 1000.0, 2)
    return BatchAnalyzeResponse(
        summary=summary,
        rows=rows_data,
        latency_ms=latency_ms,
        model_mode=get_model_mode(),
    )
