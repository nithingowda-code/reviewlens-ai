"""Fine-tune DistilBERT / BERT on Amazon product metadata for Category & Brand classification."""

import argparse
import json
import logging
import os
import time
from pathlib import Path
from typing import Any

os.environ.setdefault("HF_HUB_DISABLE_XET", "1")

import numpy as np
import torch
from datasets import Dataset, load_dataset
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from transformers import (
    AutoModelForSequenceClassification,
    AutoTokenizer,
    Trainer,
    TrainingArguments,
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s | %(levelname)s | %(message)s")
logger = logging.getLogger("train_classifier")

BACKEND_DIR = Path(__file__).resolve().parent.parent
MODELS_DIR = BACKEND_DIR / "models"
CATEGORY_DIR = MODELS_DIR / "category_clf"
BRAND_DIR = MODELS_DIR / "brand_clf"
METRICS_PATH = MODELS_DIR / "metrics.json"

CATEGORY_CONFIGS = {
    "Electronics": "raw_meta_Electronics",
    "Books": "raw_meta_Books",
    "Home & Kitchen": "raw_meta_Home_and_Kitchen",
    "Clothing": "raw_meta_Clothing_Shoes_and_Jewelry",
    "Beauty": "raw_meta_Beauty_and_Personal_Care",
    "Sports": "raw_meta_Sports_and_Outdoors",
    "Toys": "raw_meta_Toys_and_Games",
    "Automotive": "raw_meta_Automotive",
    "Grocery": "raw_meta_Grocery_and_Gourmet_Food",
    "Health": "raw_meta_Health_and_Household",
}


def load_amazon_subset(per_category: int) -> tuple[list[str], list[str], list[str]]:
    """Stream a balanced subset of Amazon Reviews 2023 product metadata."""
    texts: list[str] = []
    categories: list[str] = []
    brands: list[str] = []

    for cat_label, config_name in CATEGORY_CONFIGS.items():
        logger.info("Streaming %d samples for category: %s (%s)", per_category, cat_label, config_name)
        try:
            ds = load_dataset(
                "McAuley-Lab/Amazon-Reviews-2023",
                config_name,
                split="full",
                streaming=True,
            )
            count = 0
            for row in ds:
                title = (row.get("title") or "").strip()
                desc_list = row.get("description") or []
                desc = " ".join(desc_list) if isinstance(desc_list, list) else str(desc_list)
                brand = (row.get("store") or "Generic").strip() or "Generic"
                if not title:
                    continue
                texts.append(f"{title}. {desc}".strip()[:1200])
                categories.append(cat_label)
                brands.append(brand)
                count += 1
                if count >= per_category:
                    break
        except Exception as exc:
            logger.warning("Failed streaming %s: %s", config_name, exc)

    if not texts:
        raise RuntimeError("No samples could be loaded from Hugging Face datasets.")

    # Keep top 20 brands; map remaining to "Generic"
    brand_counts: dict[str, int] = {}
    for b in brands:
        brand_counts[b] = brand_counts.get(b, 0) + 1
    top_brands = {
        b for b, _ in sorted(brand_counts.items(), key=lambda x: x[1], reverse=True)[:20]
    }
    brands = [b if b in top_brands else "Generic" for b in brands]
    return texts, categories, brands


def train_single_classifier(
    texts: list[str],
    labels: list[str],
    model_name: str,
    output_dir: Path,
    epochs: int,
    batch_size: int,
) -> dict[str, Any]:
    unique_labels = sorted(set(labels))
    label2id = {lbl: idx for idx, lbl in enumerate(unique_labels)}
    id2label = {idx: lbl for lbl, idx in label2id.items()}
    y = [label2id[lbl] for lbl in labels]

    X_train, X_test, y_train, y_test = train_test_split(
        texts, y, test_size=0.2, random_state=42, stratify=y
    )

    tokenizer = AutoTokenizer.from_pretrained(model_name)

    def tokenize_fn(batch: dict[str, Any]) -> dict[str, Any]:
        return tokenizer(
            batch["text"],
            truncation=True,
            padding="max_length",
            max_length=192,
        )

    train_ds = Dataset.from_dict({"text": X_train, "label": y_train}).map(
        tokenize_fn, batched=True
    )
    test_ds = Dataset.from_dict({"text": X_test, "label": y_test}).map(
        tokenize_fn, batched=True
    )

    model = AutoModelForSequenceClassification.from_pretrained(
        model_name,
        num_labels=len(unique_labels),
        id2label=id2label,
        label2id=label2id,
    )

    training_args = TrainingArguments(
        output_dir=str(output_dir / "checkpoints"),
        num_train_epochs=epochs,
        per_device_train_batch_size=batch_size,
        per_device_eval_batch_size=batch_size,
        learning_rate=3e-5,
        weight_decay=0.01,
        eval_strategy="epoch",
        save_strategy="no",
        logging_steps=25,
        report_to="none",
    )

    def compute_metrics(eval_pred):
        logits, gold = eval_pred
        preds = np.argmax(logits, axis=-1)
        return {
            "accuracy": accuracy_score(gold, preds),
            "macro_f1": f1_score(gold, preds, average="macro"),
        }

    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=train_ds,
        eval_dataset=test_ds,
        compute_metrics=compute_metrics,
    )
    trainer.train()

    preds_out = trainer.predict(test_ds)
    y_pred = np.argmax(preds_out.predictions, axis=-1)

    acc = round(float(accuracy_score(y_test, y_pred)), 4)
    macro_f1 = round(float(f1_score(y_test, y_pred, average="macro")), 4)
    cm = confusion_matrix(y_test, y_pred).tolist()
    report = classification_report(
        y_test, y_pred, target_names=unique_labels, output_dict=True, zero_division=0
    )
    per_class = [
        {
            "label": lbl,
            "precision": round(float(report[lbl]["precision"]), 4),
            "recall": round(float(report[lbl]["recall"]), 4),
            "f1": round(float(report[lbl]["f1-score"]), 4),
            "support": int(report[lbl]["support"]),
        }
        for lbl in unique_labels
    ]

    output_dir.mkdir(parents=True, exist_ok=True)
    model.save_pretrained(output_dir)
    tokenizer.save_pretrained(output_dir)

    return {
        "accuracy": acc,
        "macro_f1": macro_f1,
        "labels": unique_labels,
        "confusion_matrix": cm,
        "per_class": per_class,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Train ReviewLens category & brand classifiers.")
    parser.add_argument(
        "--quick",
        action="store_true",
        help="Run a fast demo training (~1,200 samples, 1 epoch).",
    )
    args = parser.parse_args()

    has_cuda = torch.cuda.is_available()
    model_name = "bert-base-uncased" if has_cuda else "distilbert-base-uncased"
    per_category = 120 if args.quick else 2000
    epochs = 1 if args.quick else 3
    batch_size = 16 if has_cuda else 8

    logger.info("Using base model=%s | quick=%s | per_category=%d", model_name, args.quick, per_category)
    texts, categories, brands = load_amazon_subset(per_category=per_category)
    logger.info("Loaded %d total samples across %d categories", len(texts), len(set(categories)))

    # Benchmark Classical ML Baseline (TF-IDF + LogisticRegression) on the same split
    X_tr, X_te, y_tr, y_te = train_test_split(
        texts, categories, test_size=0.2, random_state=42, stratify=categories
    )
    t_base = time.perf_counter()
    tfidf_clf = Pipeline(
        [
            ("tfidf", TfidfVectorizer(max_features=12000, ngram_range=(1, 2))),
            ("lr", LogisticRegression(max_iter=500)),
        ]
    )
    tfidf_clf.fit(X_tr, y_tr)
    t_inf0 = time.perf_counter()
    base_preds = tfidf_clf.predict(X_te)
    base_lat = ((time.perf_counter() - t_inf0) * 1000.0) / max(len(X_te), 1)
    base_acc = round(float(accuracy_score(y_te, base_preds)), 4)
    base_f1 = round(float(f1_score(y_te, base_preds, average="macro")), 4)
    logger.info("TF-IDF + LogisticRegression -> Accuracy: %.4f | Macro-F1: %.4f", base_acc, base_f1)

    logger.info("=== Training Category Classifier ===")
    t_bert0 = time.perf_counter()
    cat_metrics = train_single_classifier(
        texts, categories, model_name, CATEGORY_DIR, epochs=epochs, batch_size=batch_size
    )
    bert_lat = round(((time.perf_counter() - t_bert0) * 1000.0) / max(len(X_te), 1), 2)
    logger.info(
        "Category Classifier -> Accuracy: %.4f | Macro-F1: %.4f",
        cat_metrics["accuracy"],
        cat_metrics["macro_f1"],
    )

    logger.info("=== Training Brand Classifier ===")
    brand_metrics = train_single_classifier(
        texts, brands, model_name, BRAND_DIR, epochs=epochs, batch_size=batch_size
    )
    logger.info(
        "Brand Classifier -> Accuracy: %.4f | Macro-F1: %.4f",
        brand_metrics["accuracy"],
        brand_metrics["macro_f1"],
    )

    cat_metrics["model_comparison"] = [
        {
            "model": "TF-IDF + LogisticRegression",
            "accuracy": base_acc,
            "macro_f1": base_f1,
            "avg_latency_ms": round(base_lat, 2),
        },
        {
            "model": f"Fine-Tuned {model_name}",
            "accuracy": cat_metrics["accuracy"],
            "macro_f1": cat_metrics["macro_f1"],
            "avg_latency_ms": bert_lat,
        },
    ]

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    METRICS_PATH.write_text(json.dumps(cat_metrics, indent=2), encoding="utf-8")
    logger.info("Saved evaluation metrics to %s", METRICS_PATH)


if __name__ == "__main__":
    main()
