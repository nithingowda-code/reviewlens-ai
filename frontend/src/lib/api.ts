const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

export interface HealthResponse {
  status: string
  device: string
  model_mode: 'zero-shot' | 'fine-tuned'
  sentiment_model: string
  classifier_model: string
}

export interface LabelScore {
  label: string
  confidence: number
}

export interface PredictionResult {
  label: string
  confidence: number
  top5: LabelScore[]
}

export interface TokenScore {
  token: string
  score: number
}

export interface BuyerInsights {
  clarity_score: number
  verdict: 'Recommended' | 'Worth Considering' | 'Inspect Carefully' | 'Not Recommended to Buy'
  summary: string
  highlights: string[]
  watchouts: string[]
}

export interface BuyRecommendation {
  verdict: 'Recommended to Buy' | 'Mixed — Check Details' | 'Not Recommended to Buy'
  message: string
}

export interface ProductAnalyzeResponse {
  category: PredictionResult
  brand: PredictionResult
  keywords: string[]
  explanation: TokenScore[]
  buyer_insights: BuyerInsights
  latency_ms: number
  model_mode: 'zero-shot' | 'fine-tuned'
}

export interface AspectSentiment {
  aspect: string
  sentiment: 'positive' | 'neutral' | 'negative'
  score: number
  evidence: string
}

export interface EmotionScore {
  label: string
  score: number
}

export interface HelpfulnessScore {
  score: number
  label: string
  word_count: number
  lexical_diversity: number
}

export interface ReviewAnalyzeResponse {
  sentiment: 'Positive' | 'Neutral' | 'Negative'
  confidence: number
  stars: number
  star_probs: number[]
  explanation: TokenScore[]
  attention_explanation?: TokenScore[]
  aspects: AspectSentiment[]
  emotions?: EmotionScore[]
  helpfulness?: HelpfulnessScore | null
  buy_recommendation?: BuyRecommendation | null
  latency_ms: number
  model_mode: 'zero-shot' | 'fine-tuned'
}

export interface BatchRowResult {
  row_index: number
  title?: string | null
  description?: string | null
  review?: string | null
  category?: string | null
  category_confidence?: number | null
  brand?: string | null
  brand_confidence?: number | null
  sentiment?: string | null
  sentiment_confidence?: number | null
  stars?: number | null
  cluster_id?: number | null
  pca_x?: number | null
  pca_y?: number | null
}

export interface ClusterSummary {
  cluster_id: number
  label: string
  size: number
}

export interface BatchSummary {
  total_rows: number
  processed_rows: number
  sentiment_counts: Record<string, number>
  positive_pct: number
  avg_stars: number | null
  top_category: string | null
  category_distribution: { category: string; count: number }[]
  brand_leaderboard: { brand: string; count: number; avg_confidence: number }[]
  sentiment_by_category: { category: string; Positive: number; Neutral: number; Negative: number }[]
  top_positive_keywords: { word: string; count: number }[]
  top_negative_keywords: { word: string; count: number }[]
  clusters?: ClusterSummary[]
}

export interface BatchAnalyzeResponse {
  summary: BatchSummary
  rows: BatchRowResult[]
  latency_ms: number
  model_mode: 'zero-shot' | 'fine-tuned'
}

export interface ClassMetric {
  label: string
  precision: number
  recall: number
  f1: number
  support: number
}

export interface ModelBenchmark {
  model: string
  accuracy: number
  macro_f1: number
  avg_latency_ms: number
}

export interface MetricsResponse {
  is_demo_evaluation: boolean
  note: string
  model_mode: 'zero-shot' | 'fine-tuned'
  accuracy: number
  macro_f1: number
  labels: string[]
  confusion_matrix: number[][]
  per_class: ClassMetric[]
  model_comparison?: ModelBenchmark[]
}

export interface SampleItem {
  id: string
  label: string
  title?: string
  description?: string
  text?: string
}

export interface SamplesResponse {
  products: SampleItem[]
  reviews: SampleItem[]
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, options)
  } catch {
    throw new Error(
      'Cannot reach the ReviewLens backend (http://localhost:8000). Please ensure the FastAPI server is running.'
    )
  }

  if (!res.ok) {
    let detail = `Request failed (${res.status})`
    try {
      const errBody = await res.json()
      if (errBody?.detail) {
        detail = typeof errBody.detail === 'string' ? errBody.detail : JSON.stringify(errBody.detail)
      }
    } catch {
      // ignore json parse failure
    }
    throw new Error(detail)
  }

  return (await res.json()) as T
}

export const api = {
  health: () => request<HealthResponse>('/api/health'),
  samples: () => request<SamplesResponse>('/api/sample'),
  metrics: () => request<MetricsResponse>('/api/metrics'),
  analyzeProduct: (title: string, description: string, review = '') =>
    request<ProductAnalyzeResponse>('/api/analyze/product', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, description, review }),
    }),
  analyzeReview: (text: string) =>
    request<ReviewAnalyzeResponse>('/api/analyze/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    }),
  analyzeBatch: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return request<BatchAnalyzeResponse>('/api/analyze/batch', {
      method: 'POST',
      body: form,
    })
  },
}
