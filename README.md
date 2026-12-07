# ReviewLens — AI Product & Sentiment Intelligence

ReviewLens is a full-stack NLP web application that classifies Amazon products by **category** and **brand**, decodes **1–5 star customer review sentiment** with **aspect-level breakdown**, provides **token-level explainability**, and processes **batch CSV uploads** with an interactive analytics dashboard.

---

## Tech Stack

- **Backend**: Python 3.10+, FastAPI, Uvicorn, Pydantic, PyTorch, Hugging Face `transformers`, `datasets`, `scikit-learn`, `pandas`
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Three.js (`@react-three/fiber`, `@react-three/drei`), GSAP + ScrollTrigger, Framer Motion, Recharts, `lucide-react`

---

## Quick Start

### One-Command Launch
```bash
./run.sh
```
On Windows:
```bat
run.bat
```
- Frontend: `http://localhost:5173`
- Backend API & Swagger Docs: `http://localhost:8000/docs`

### Manual Setup

**Backend**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

**Frontend**
```bash
cd frontend
npm install
npm run dev
```

---

## ML Pipeline

1. **Sentiment Analysis (`nlptown/bert-base-multilingual-uncased-sentiment`)**:
   - Outputs calibrated probabilities across 1–5 stars, mapped to `Negative` (1–2★), `Neutral` (3★), and `Positive` (4–5★).
   - Automatic fallback to `distilbert-base-uncased-finetuned-sst-2-english` if the primary model fails to load.
2. **Product Category & Brand Classification**:
   - **Zero-shot mode (default)**: Runs immediately using `MoritzLaurer/deberta-v3-base-zeroshot-v2.0` (with fallback to `facebook/bart-large-mnli`) combined with regex/dictionary brand matching on the title.
   - **Fine-tuned mode**: Run `python training/train_classifier.py --quick` (or full mode without `--quick`) to fine-tune `distilbert-base-uncased` / `bert-base-uncased` on Amazon Reviews 2023 metadata and save weights to `backend/models/`.
3. **Explainability & Aspects**:
   - Leave-one-out token occlusion highlights positive/negative token contributions.
   - Sentence-level aspect scoring detects `quality`, `price`, `delivery`, `packaging`, and `support`.

---

## API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service status, active compute device (`cuda`/`mps`/`cpu`), and model mode (`zero-shot`/`fine-tuned`) |
| `POST` | `/api/analyze/product` | Classify `{title, description}` into category + brand with top-5 scores, keywords, and token explanation |
| `POST` | `/api/analyze/review` | Predict `{text}` sentiment, 1–5 stars, 5-star probabilities, aspect sentiments, and token explanation |
| `POST` | `/api/analyze/batch` | Upload a `.csv` file (up to 2,000 rows) for chunked batch inference and aggregated dashboard stats |
| `GET` | `/api/metrics` | Returns evaluation accuracy, macro-F1, confusion matrix, and per-class metrics |
| `GET` | `/api/sample` | Returns sample products and reviews for the UI quick-fill buttons |

---

## Running Tests
```bash
cd backend
.venv/bin/pytest -v
```
