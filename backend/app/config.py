import logging
import os
from pathlib import Path
import torch

os.environ.setdefault("HF_HUB_DISABLE_XET", "1")

BASE_DIR = Path(__file__).resolve().parent.parent
MODELS_DIR = BASE_DIR / "models"
CATEGORY_MODEL_DIR = MODELS_DIR / "category_clf"
BRAND_MODEL_DIR = MODELS_DIR / "brand_clf"
METRICS_PATH = MODELS_DIR / "metrics.json"
DATA_DIR = BASE_DIR / "data"
SAMPLE_CSV_PATH = DATA_DIR / "sample.csv"

HOST = os.getenv("HOST", "0.0.0.0")
PORT = int(os.getenv("PORT", "8000"))
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173",
    ).split(",")
    if origin.strip()
]
LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO").upper()

SENTIMENT_MODEL = os.getenv(
    "SENTIMENT_MODEL", "nlptown/bert-base-multilingual-uncased-sentiment"
)
SENTIMENT_FALLBACK_MODEL = os.getenv(
    "SENTIMENT_FALLBACK_MODEL", "distilbert-base-uncased-finetuned-sst-2-english"
)
ZEROSHOT_MODEL = os.getenv(
    "ZEROSHOT_MODEL", "MoritzLaurer/deberta-v3-base-zeroshot-v2.0"
)
ZEROSHOT_FALLBACK_MODEL = os.getenv(
    "ZEROSHOT_FALLBACK_MODEL", "facebook/bart-large-mnli"
)

MAX_TOKENS = int(os.getenv("MAX_TOKENS", "512"))
BATCH_MAX_ROWS = int(os.getenv("BATCH_MAX_ROWS", "2000"))
BATCH_CHUNK_SIZE = int(os.getenv("BATCH_CHUNK_SIZE", "16"))

CANDIDATE_CATEGORIES = [
    "Electronics",
    "Books",
    "Home & Kitchen",
    "Clothing",
    "Beauty",
    "Sports",
    "Toys",
    "Automotive",
    "Grocery",
    "Health",
]

CANDIDATE_BRANDS = [
    "Apple",
    "Samsung",
    "Sony",
    "Anker",
    "Logitech",
    "Bose",
    "JBL",
    "Nike",
    "Adidas",
    "Levi's",
    "Instant Pot",
    "Ninja",
    "Keurig",
    "Dyson",
    "CeraVe",
    "Neutrogena",
    "L'Oreal",
    "Lego",
    "Philips",
    "Dell",
    "HP",
    "Kindle",
    "Amazon Basics",
    "KitchenAid",
    "Fitbit",
    "Generic",
]

KNOWN_BRAND_PATTERNS: dict[str, str] = {
    "Apple": r"\b(?:apple|iphone|ipad|macbook|airpods)\b",
    "Samsung": r"\bsamsung\b|\bgalaxy\b",
    "Sony": r"\bsony\b|\bplaystation\b|\bbravia\b",
    "Anker": r"\banker\b|\bsoundcore\b",
    "Logitech": r"\blogitech\b",
    "Bose": r"\bbose\b|\bquietcomfort\b",
    "JBL": r"\bjbl\b",
    "Nike": r"\bnike\b|\bair\s*max\b",
    "Adidas": r"\badidas\b|\bultraboost\b",
    "Levi's": r"\blevi'?s\b",
    "Instant Pot": r"\binstant\s*pot\b",
    "Ninja": r"\bninja\b",
    "Keurig": r"\bkeurig\b",
    "Dyson": r"\bdyson\b",
    "CeraVe": r"\bcerave\b",
    "Neutrogena": r"\bneutrogena\b",
    "L'Oreal": r"\bl'?or[eé]al\b",
    "Lego": r"\blego\b",
    "Philips": r"\bphilips\b|\bsonicare\b",
    "Dell": r"\bdell\b|\bxps\b",
    "HP": r"\bhp\b|\bpavilion\b|\benvy\b",
    "Kindle": r"\bkindle\b",
    "Amazon Basics": r"\bamazon\s*basics\b",
    "KitchenAid": r"\bkitchenaid\b",
    "Fitbit": r"\bfitbit\b",
    "Garmin": r"\bgarmin\b",
    "Canon": r"\bcanon\b",
    "YETI": r"\byeti\b",
    "Hydro Flask": r"\bhydro\s*flask\b",
    "Brita": r"\bbrita\b",
    "DeWalt": r"\bdewalt\b",
    "Bosch": r"\bbosch\b",
}


def detect_device() -> str:
    """Detect best available compute device: cuda, mps, or cpu."""
    if torch.cuda.is_available():
        return "cuda"
    if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        return "mps"
    return "cpu"


def get_pipeline_device():
    """Return device argument compatible with Hugging Face pipelines."""
    dev = detect_device()
    if dev == "cuda":
        return 0
    if dev == "mps":
        return "mps"
    return -1


def get_model_mode() -> str:
    """Return 'fine-tuned' if trained models exist on disk, otherwise 'zero-shot'."""
    cat_ok = (CATEGORY_MODEL_DIR / "config.json").exists()
    brand_ok = (BRAND_MODEL_DIR / "config.json").exists()
    if cat_ok and brand_ok:
        return "fine-tuned"
    return "zero-shot"


def configure_logging() -> logging.Logger:
    logging.basicConfig(
        level=getattr(logging, LOG_LEVEL, logging.INFO),
        format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
    )
    return logging.getLogger("reviewlens")
