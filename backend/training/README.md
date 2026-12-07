# ReviewLens Fine-Tuning Guide

By default, ReviewLens runs immediately in **Zero-shot mode** using `MoritzLaurer/deberta-v3-base-zeroshot-v2.0` (with fallback to `facebook/bart-large-mnli`).

To switch to **Fine-tuned mode** using real Amazon product metadata from `McAuley-Lab/Amazon-Reviews-2023`:

## Quick Demo Run (~5 minutes on CPU)
```bash
cd backend
source .venv/bin/activate
python training/train_classifier.py --quick
```

## Full Training Run (~20k balanced samples)
```bash
cd backend
source .venv/bin/activate
python training/train_classifier.py
```

## Outputs
- `backend/models/category_clf/` — Fine-tuned category classifier (`distilbert-base-uncased` on CPU/MPS, `bert-base-uncased` on CUDA GPU)
- `backend/models/brand_clf/` — Fine-tuned top-20 brand classifier
- `backend/models/metrics.json` — Held-out test accuracy, macro-F1, confusion matrix, and per-class precision/recall/F1 (automatically displayed in the **Model Insights** page).
