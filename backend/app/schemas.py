from typing import Literal, Optional
from pydantic import BaseModel, Field, field_validator


class HealthResponse(BaseModel):
    status: str
    device: str
    model_mode: Literal["zero-shot", "fine-tuned"]
    sentiment_model: str
    classifier_model: str


class LabelScore(BaseModel):
    label: str
    confidence: float


class PredictionResult(BaseModel):
    label: str
    confidence: float
    top5: list[LabelScore]


class TokenScore(BaseModel):
    token: str
    score: float


class BuyerInsights(BaseModel):
    clarity_score: int = Field(..., ge=0, le=100)
    verdict: Literal["Recommended", "Worth Considering", "Inspect Carefully", "Not Recommended to Buy"]
    summary: str
    highlights: list[str]
    watchouts: list[str]


class ProductAnalyzeRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=2000)
    description: str = Field(default="", max_length=10000)
    review: str = Field(default="", max_length=10000)

    @field_validator("title")
    @classmethod
    def title_must_not_be_blank(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Product title cannot be empty or whitespace.")
        return cleaned

    @field_validator("description", "review")
    @classmethod
    def clean_description(cls, v: str) -> str:
        return v.strip()


class ProductAnalyzeResponse(BaseModel):
    category: PredictionResult
    brand: PredictionResult
    keywords: list[str]
    explanation: list[TokenScore]
    buyer_insights: BuyerInsights
    latency_ms: float
    model_mode: Literal["zero-shot", "fine-tuned"]


class ReviewAnalyzeRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=10000)

    @field_validator("text")
    @classmethod
    def text_must_not_be_blank(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Review text cannot be empty or whitespace.")
        return cleaned


class AspectSentiment(BaseModel):
    aspect: str
    sentiment: Literal["positive", "neutral", "negative"]
    score: float
    evidence: str


class EmotionScore(BaseModel):
    label: str
    score: float


class HelpfulnessScore(BaseModel):
    score: int = Field(..., ge=0, le=100)
    label: str
    word_count: int
    lexical_diversity: float


class BuyRecommendation(BaseModel):
    verdict: Literal["Recommended to Buy", "Mixed — Check Details", "Not Recommended to Buy"]
    message: str


class ReviewAnalyzeResponse(BaseModel):
    sentiment: Literal["Positive", "Neutral", "Negative"]
    confidence: float
    stars: int = Field(..., ge=1, le=5)
    star_probs: list[float] = Field(..., min_length=5, max_length=5)
    explanation: list[TokenScore]
    attention_explanation: list[TokenScore] = Field(default_factory=list)
    aspects: list[AspectSentiment]
    emotions: list[EmotionScore] = Field(default_factory=list)
    helpfulness: Optional[HelpfulnessScore] = None
    buy_recommendation: Optional[BuyRecommendation] = None
    latency_ms: float
    model_mode: Literal["zero-shot", "fine-tuned"]


class BatchRowResult(BaseModel):
    row_index: int
    title: Optional[str] = None
    description: Optional[str] = None
    review: Optional[str] = None
    category: Optional[str] = None
    category_confidence: Optional[float] = None
    brand: Optional[str] = None
    brand_confidence: Optional[float] = None
    sentiment: Optional[str] = None
    sentiment_confidence: Optional[float] = None
    stars: Optional[int] = None
    cluster_id: Optional[int] = None
    pca_x: Optional[float] = None
    pca_y: Optional[float] = None


class ClusterSummary(BaseModel):
    cluster_id: int
    label: str
    size: int


class CategoryCount(BaseModel):
    category: str
    count: int


class BrandCount(BaseModel):
    brand: str
    count: int
    avg_confidence: float


class SentimentByCategory(BaseModel):
    category: str
    Positive: int
    Neutral: int
    Negative: int


class KeywordCount(BaseModel):
    word: str
    count: int


class BatchSummary(BaseModel):
    total_rows: int
    processed_rows: int
    sentiment_counts: dict[str, int]
    positive_pct: float
    avg_stars: Optional[float] = None
    top_category: Optional[str] = None
    category_distribution: list[CategoryCount]
    brand_leaderboard: list[BrandCount]
    sentiment_by_category: list[SentimentByCategory]
    top_positive_keywords: list[KeywordCount]
    top_negative_keywords: list[KeywordCount]
    clusters: list[ClusterSummary] = Field(default_factory=list)


class BatchAnalyzeResponse(BaseModel):
    summary: BatchSummary
    rows: list[BatchRowResult]
    latency_ms: float
    model_mode: Literal["zero-shot", "fine-tuned"]


class ClassMetric(BaseModel):
    label: str
    precision: float
    recall: float
    f1: float
    support: int


class ModelBenchmark(BaseModel):
    model: str
    accuracy: float
    macro_f1: float
    avg_latency_ms: float


class MetricsResponse(BaseModel):
    is_demo_evaluation: bool
    note: str
    model_mode: Literal["zero-shot", "fine-tuned"]
    accuracy: float
    macro_f1: float
    labels: list[str]
    confusion_matrix: list[list[int]]
    per_class: list[ClassMetric]
    model_comparison: list[ModelBenchmark] = Field(default_factory=list)


class SampleItem(BaseModel):
    id: str
    label: str
    title: Optional[str] = None
    description: Optional[str] = None
    text: Optional[str] = None


class SamplesResponse(BaseModel):
    products: list[SampleItem]
    reviews: list[SampleItem]
