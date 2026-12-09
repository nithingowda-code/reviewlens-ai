import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import confetti from 'canvas-confetti'
import {
  Check,
  Clock,
  Copy,
  Cpu,
  Download,
  Layers,
  Package,
  Plus,
  Send,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react'
import {
  api,
  ProductAnalyzeResponse,
  ReviewAnalyzeResponse,
  SampleItem,
} from '../lib/api'
import { cn, copyToClipboard, downloadJson } from '../lib/utils'
import { useToast } from '../components/ToastContext'
import { NeuralLoader } from '../components/NeuralLoader'
import { RingProgress } from '../components/RingProgress'
import { SentimentGauge } from '../components/Gauge'
import { HighlightedText } from '../components/HighlightedText'

type Tab = 'product' | 'review'

export default function Analyzer() {
  const { showToast } = useToast()
  const [tab, setTab] = useState<Tab>('product')
  const [samples, setSamples] = useState<{ products: SampleItem[]; reviews: SampleItem[] }>({
    products: [],
    reviews: [],
  })

  // Product state
  const [productMode, setProductMode] = useState<'single' | 'compare'>('single')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [productReview, setProductReview] = useState('')
  const [productLoading, setProductLoading] = useState(false)
  const [productResult, setProductResult] = useState<ProductAnalyzeResponse | null>(null)
  const [productError, setProductError] = useState<string | null>(null)

  // Multi-product compare state (3+ products)
  const [compareItems, setCompareItems] = useState<{ title: string; description: string }[]>([
    { title: '', description: '' },
    { title: '', description: '' },
    { title: '', description: '' },
  ])
  const [compareLoading, setCompareLoading] = useState(false)
  const [compareResults, setCompareResults] = useState<
    { title: string; result: ProductAnalyzeResponse }[]
  >([])
  const [compareError, setCompareError] = useState<string | null>(null)

  // Review state
  const [reviewText, setReviewText] = useState('')
  const [reviewLoading, setReviewLoading] = useState(false)
  const [reviewResult, setReviewResult] = useState<ReviewAnalyzeResponse | null>(null)
  const [reviewError, setReviewError] = useState<string | null>(null)
  const [shakeNegative, setShakeNegative] = useState(false)
  const [copied, setCopied] = useState(false)
  const [xaiMode, setXaiMode] = useState<'occlusion' | 'attention'>('occlusion')

  const typingTimerRef = useRef<number | null>(null)

  useEffect(() => {
    api
      .samples()
      .then((res) => setSamples(res))
      .catch(() => {
        // Fallback samples if backend is momentarily offline
        setSamples({
          products: [
            {
              id: 'fb-p1',
              label: 'Sony Headphones',
              title: 'Sony WH-1000XM5 Wireless Noise Canceling Headphones',
              description:
                '30-hour battery life, multipoint Bluetooth, crystal clear hands-free calling.',
            },
          ],
          reviews: [
            {
              id: 'fb-r1',
              label: 'Glowing 5-Star',
              text: 'Absolutely love this product! Build quality is solid, great price, and delivery was super fast.',
            },
          ],
        })
      })
    return () => {
      if (typingTimerRef.current) window.clearInterval(typingTimerRef.current)
    }
  }, [])

  const typeAnimate = (text: string, setter: (v: string) => void, onDone?: () => void) => {
    if (typingTimerRef.current) window.clearInterval(typingTimerRef.current)
    let i = 0
    setter('')
    typingTimerRef.current = window.setInterval(() => {
      i += Math.max(1, Math.ceil(text.length / 32))
      if (i >= text.length) {
        setter(text)
        if (typingTimerRef.current) window.clearInterval(typingTimerRef.current)
        onDone?.()
      } else {
        setter(text.slice(0, i))
      }
    }, 16)
  }

  const fillProductSample = (sample: SampleItem) => {
    setProductError(null)
    typeAnimate(sample.title || '', setTitle, () => {
      typeAnimate(sample.description || '', setDescription)
    })
  }

  const fillReviewSample = (sample: SampleItem) => {
    setReviewError(null)
    typeAnimate(sample.text || '', setReviewText)
  }

  const handleAnalyzeProduct = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      const msg = 'Please enter a product title before analyzing.'
      setProductError(msg)
      showToast(msg, 'error')
      return
    }
    setProductError(null)
    setProductLoading(true)
    setProductResult(null)
    try {
      const res = await api.analyzeProduct(title.trim(), description.trim(), productReview.trim())
      setProductResult(res)
      showToast('Product classified successfully!', 'success')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Product analysis failed.'
      setProductError(msg)
      showToast(msg, 'error')
    } finally {
      setProductLoading(false)
    }
  }

  const handleCompareProducts = async (e: React.FormEvent) => {
    e.preventDefault()
    const valid = compareItems.filter((item) => item.title.trim().length > 0)
    if (valid.length < 2) {
      const msg = 'Please enter at least 2 product titles to compare (3+ recommended).'
      setCompareError(msg)
      showToast(msg, 'error')
      return
    }
    setCompareError(null)
    setCompareLoading(true)
    setCompareResults([])
    try {
      const responses = await Promise.all(
        valid.map((item) => api.analyzeProduct(item.title.trim(), item.description.trim()))
      )
      setCompareResults(valid.map((item, idx) => ({ title: item.title.trim(), result: responses[idx] })))
      showToast(`Classified & compared ${valid.length} products!`, 'success')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Multi-product comparison failed.'
      setCompareError(msg)
      showToast(msg, 'error')
    } finally {
      setCompareLoading(false)
    }
  }

  const loadSampleCompare = () => {
    setCompareError(null)
    if (samples.products.length >= 3) {
      setCompareItems(
        samples.products.slice(0, 4).map((p) => ({
          title: p.title || '',
          description: p.description || '',
        }))
      )
    } else {
      setCompareItems([
        {
          title: 'Sony WH-1000XM5 Wireless Noise Canceling Headphones',
          description: '30-hour battery life, multipoint Bluetooth, crystal clear hands-free calling.',
        },
        {
          title: 'Instant Pot Duo 7-in-1 Electric Pressure Cooker, 6 Quart',
          description: 'Stainless steel slow cooker, rice cooker, steamer, and saute pan.',
        },
        {
          title: 'CeraVe Foaming Facial Cleanser for Normal to Oily Skin',
          description: 'Daily face wash with ceramides, hyaluronic acid, and niacinamide.',
        },
        {
          title: 'Nike Men\'s Pegasus 40 Road Running Shoes',
          description: 'Responsive React foam cushioning with breathable mesh upper.',
        },
      ])
    }
  }

  const handleAnalyzeReview = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reviewText.trim()) {
      const msg = 'Please enter a customer review before analyzing.'
      setReviewError(msg)
      showToast(msg, 'error')
      return
    }
    setReviewError(null)
    setReviewLoading(true)
    setReviewResult(null)
    setShakeNegative(false)
    try {
      const res = await api.analyzeReview(reviewText.trim())
      setReviewResult(res)
      if (res.sentiment === 'Positive' && res.confidence >= 0.75) {
        confetti({
          particleCount: 70,
          spread: 65,
          origin: { y: 0.65 },
          colors: ['#22d3ee', '#8b5cf6', '#ec4899', '#10b981'],
        })
      } else if (res.sentiment === 'Negative') {
        setShakeNegative(true)
        setTimeout(() => setShakeNegative(false), 600)
      }
      showToast('Review sentiment decoded!', 'success')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Review analysis failed.'
      setReviewError(msg)
      showToast(msg, 'error')
    } finally {
      setReviewLoading(false)
    }
  }

  const handleCopy = async (data: unknown) => {
    const ok = await copyToClipboard(JSON.stringify(data, null, 2))
    if (ok) {
      setCopied(true)
      showToast('Copied JSON result to clipboard.', 'success')
      setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2">
        <h1 className="font-display font-bold text-3xl sm:text-4xl">
          AI <span className="neon-gradient-text">Analyzer</span>
        </h1>
        <p className="text-slate-600 dark:text-slate-400">
          Inspect product category &amp; brand predictions or decode 5-star review sentiment with token-level explainability.
        </p>
      </div>

      {/* Sliding Underline Tabs */}
      <div className="flex gap-6 border-b border-slate-200 dark:border-white/10">
        {[
          { id: 'product' as Tab, label: 'Product Classifier', icon: Package },
          { id: 'review' as Tab, label: 'Review Sentiment', icon: Sparkles },
        ].map(({ id, label, icon: Icon }) => {
          const active = tab === id
          return (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cn(
                'relative pb-3.5 px-1 flex items-center gap-2 font-display font-semibold text-sm sm:text-base transition-colors',
                active
                  ? 'text-cyan-500 dark:text-cyan-300'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
              {active && (
                <motion.div
                  layoutId="analyzer-tab-underline"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className="absolute bottom-0 left-0 right-0 h-[3px] rounded-full bg-gradient-to-r from-cyan-400 via-violet-500 to-pink-500"
                />
              )}
            </button>
          )
        })}
      </div>

      <AnimatePresence mode="wait">
        {tab === 'product' ? (
          <motion.div
            key="product-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="space-y-8"
          >
            {/* Single vs Compare Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex p-1 rounded-xl bg-black/[0.04] dark:bg-white/[0.05] border border-black/10 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setProductMode('single')}
                  className={cn(
                    'px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors',
                    productMode === 'single'
                      ? 'bg-[#FF4D00] text-white'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  )}
                >
                  Single Product
                </button>
                <button
                  type="button"
                  onClick={() => setProductMode('compare')}
                  className={cn(
                    'px-3.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors',
                    productMode === 'compare'
                      ? 'bg-[#FF4D00] text-white'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  )}
                >
                  <Layers className="w-3.5 h-3.5" />
                  Compare Multiple (3+)
                </button>
              </div>
            </div>

            {productMode === 'compare' ? (
              <div className="space-y-6">
                <form onSubmit={handleCompareProducts} className="glass-card p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium">
                      Enter 3 or more products to classify &amp; compare side by side
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={loadSampleCompare}
                        className="text-xs px-3 py-1.5 rounded-full bg-[#FF4D00]/10 text-[#FF4D00] border border-[#FF4D00]/25 hover:bg-[#FF4D00]/20 transition-colors"
                      >
                        Load 4 Sample Products
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCompareItems((prev) => [...prev, { title: '', description: '' }])
                        }
                        className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-full glass-card hover:border-[#FF4D00]/50"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Product
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {compareItems.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl bg-white/50 dark:bg-white/[0.03] border border-black/10 dark:border-white/10 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-mono text-[#FF4D00]">
                            PRODUCT #{idx + 1}
                          </span>
                          {compareItems.length > 3 && (
                            <button
                              type="button"
                              onClick={() =>
                                setCompareItems((prev) => prev.filter((_, i) => i !== idx))
                              }
                              aria-label={`Remove product ${idx + 1}`}
                              className="text-zinc-400 hover:text-rose-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) => {
                            const val = e.target.value
                            setCompareItems((prev) =>
                              prev.map((p, i) => (i === idx ? { ...p, title: val } : p))
                            )
                          }}
                          placeholder="Product title *"
                          className="w-full px-3 py-2 text-sm rounded-lg bg-white/80 dark:bg-black/30 border border-black/10 dark:border-white/10 focus:outline-none focus:border-[#FF4D00]"
                        />
                        <textarea
                          rows={2}
                          value={item.description}
                          onChange={(e) => {
                            const val = e.target.value
                            setCompareItems((prev) =>
                              prev.map((p, i) => (i === idx ? { ...p, description: val } : p))
                            )
                          }}
                          placeholder="Description (optional)"
                          className="w-full px-3 py-2 text-xs rounded-lg bg-white/80 dark:bg-black/30 border border-black/10 dark:border-white/10 focus:outline-none focus:border-[#FF4D00] resize-none"
                        />
                      </div>
                    ))}
                  </div>

                  {compareError && (
                    <p role="alert" className="text-sm text-rose-400">
                      {compareError}
                    </p>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={compareLoading}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-display font-semibold text-white bg-[#FF4D00] hover:bg-[#e04400] active:scale-95 transition-all disabled:opacity-60"
                    >
                      <Send className="w-4 h-4" />
                      {compareLoading ? 'Classifying All...' : `Classify & Compare (${compareItems.length})`}
                    </button>
                  </div>
                </form>

                {compareLoading && (
                  <NeuralLoader label="Running parallel transformer classification across products..." />
                )}

                {compareResults.length > 0 && !compareLoading && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {compareResults.map(({ title: pTitle, result }, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.07 }}
                        className="glass-card glass-card-hover p-5 space-y-4 flex flex-col justify-between"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
                            <span>PRODUCT #{idx + 1}</span>
                            <span>{result.latency_ms.toFixed(0)} ms</span>
                          </div>
                          <h3 className="font-display font-bold text-base line-clamp-2">
                            {pTitle}
                          </h3>
                        </div>

                        <div className="space-y-3 pt-2 border-t border-black/10 dark:border-white/10">
                          <div>
                            <div className="flex justify-between text-xs mb-1">
                              <span className="text-zinc-500 dark:text-zinc-400">Category</span>
                              <span className="font-semibold text-[#FF4D00]">
                                {result.category.label} ({Math.round(result.category.confidence * 100)}%)
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                              <div
                                className="h-full bg-[#FF4D00] rounded-full"
                                style={{ width: `${Math.round(result.category.confidence * 100)}%` }}
                              />
                            </div>
                          </div>

                          <div>
                            <div className="flex justify-between text-xs mb-1">
                              <span className="text-zinc-500 dark:text-zinc-400">Brand</span>
                              <span className="font-semibold text-emerald-500">
                                {result.brand.label} ({Math.round(result.brand.confidence * 100)}%)
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                              <div
                                className="h-full bg-emerald-500 rounded-full"
                                style={{ width: `${Math.round(result.brand.confidence * 100)}%` }}
                              />
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {result.keywords.slice(0, 4).map((kw) => (
                              <span
                                key={kw}
                                className="text-[11px] px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10"
                              >
                                #{kw}
                              </span>
                            ))}
                          </div>

                          {result.buyer_insights && (
                            <div className="pt-2 border-t border-black/10 dark:border-white/10 space-y-1.5">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-mono text-zinc-400">BUYER VERDICT</span>
                                <span
                                  className={cn(
                                    'px-2 py-0.5 rounded-full font-semibold',
                                    result.buyer_insights.verdict === 'Recommended'
                                      ? 'bg-emerald-500/15 text-emerald-400'
                                      : result.buyer_insights.verdict === 'Worth Considering'
                                      ? 'bg-amber-500/15 text-amber-400'
                                      : 'bg-rose-500/15 text-rose-400'
                                  )}
                                >
                                  {result.buyer_insights.verdict} ({result.buyer_insights.clarity_score}/100)
                                </span>
                              </div>
                              <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-snug">
                                {result.buyer_insights.summary}
                              </p>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
            <>
            {/* Input Form */}
            <form onSubmit={handleAnalyzeProduct} className="glass-card p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Try an example:
                </span>
                <div className="flex flex-wrap gap-2">
                  {samples.products.map((s) => (
                    <button
                      type="button"
                      key={s.id}
                      onClick={() => fillProductSample(s)}
                      className="text-xs px-3 py-1.5 rounded-full bg-cyan-500/10 text-cyan-600 dark:text-cyan-300 border border-cyan-500/25 hover:bg-cyan-500/20 transition-colors"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label htmlFor="prod-title" className="text-sm font-medium">
                    Product Title <span className="text-rose-400">*</span>
                  </label>
                  <span className="text-xs text-slate-400 font-mono">{title.length} / 2000</span>
                </div>
                <input
                  id="prod-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={2000}
                  placeholder="e.g., Sony WH-1000XM5 Wireless Noise Canceling Headphones"
                  className="w-full px-4 py-3 rounded-xl bg-white/70 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/25 transition-all"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label htmlFor="prod-desc" className="text-sm font-medium">
                    Product Description
                  </label>
                  <span className="text-xs text-slate-400 font-mono">
                    {description.length} / 10000
                  </span>
                </div>
                <textarea
                  id="prod-desc"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={10000}
                  placeholder="Paste the Amazon product description or bullet points..."
                  className="w-full px-4 py-3 rounded-xl bg-white/70 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-400/25 transition-all resize-y"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label htmlFor="prod-review-opt" className="text-sm font-medium">
                    Customer Review <span className="text-xs text-zinc-400">(optional — factors into buy verdict)</span>
                  </label>
                  <span className="text-xs text-slate-400 font-mono">
                    {productReview.length} / 10000
                  </span>
                </div>
                <textarea
                  id="prod-review-opt"
                  rows={2}
                  value={productReview}
                  onChange={(e) => setProductReview(e.target.value)}
                  maxLength={10000}
                  placeholder="Optional: paste a customer review (if negative, product will be marked Not Recommended to Buy)..."
                  className="w-full px-4 py-2.5 rounded-xl bg-white/70 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 focus:outline-none focus:border-[#FF4D00] focus:ring-2 focus:ring-[#FF4D00]/20 transition-all resize-y text-sm"
                />
              </div>

              {productError && (
                <p role="alert" className="text-sm text-rose-400">
                  {productError}
                </p>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={productLoading}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-display font-semibold text-white bg-gradient-to-r from-cyan-500 to-violet-500 hover:shadow-lg hover:shadow-cyan-500/25 active:scale-95 transition-all disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  {productLoading ? 'Classifying...' : 'Classify Product'}
                </button>
              </div>
            </form>

            {productLoading && <NeuralLoader label="Encoding product metadata with transformer..." />}

            {productResult && !productLoading && (
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                {/* Meta & Export Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full glass-card text-cyan-400">
                      <Cpu className="w-3.5 h-3.5" />
                      {productResult.model_mode === 'fine-tuned' ? 'Fine-tuned mode' : 'Zero-shot mode'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full glass-card text-slate-400">
                      <Clock className="w-3.5 h-3.5" />
                      {productResult.latency_ms.toFixed(0)} ms
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleCopy(productResult)}
                      className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl glass-card hover:border-cyan-400/40"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      Copy JSON
                    </button>
                    <button
                      onClick={() => downloadJson(productResult, 'product-analysis.json')}
                      className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl glass-card hover:border-cyan-400/40"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download JSON
                    </button>
                  </div>
                </div>

                {/* Radial Progress Rings */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="glass-card p-6 space-y-5">
                    <RingProgress
                      value={productResult.category.confidence}
                      label={productResult.category.label}
                      sublabel="Predicted Category"
                      accent="cyan"
                    />
                    <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-white/10">
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        Top 5 Categories
                      </p>
                      {productResult.category.top5.map((item, idx) => (
                        <div key={item.label} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span>{item.label}</span>
                            <span className="font-mono">{(item.confidence * 100).toFixed(1)}%</span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${Math.round(item.confidence * 100)}%` }}
                              transition={{ delay: idx * 0.08, duration: 0.6 }}
                              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-blue-500"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="glass-card p-6 space-y-5">
                    <RingProgress
                      value={productResult.brand.confidence}
                      label={productResult.brand.label}
                      sublabel="Detected Brand"
                      accent="violet"
                    />
                    <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-white/10">
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        Top 5 Brand Candidates
                      </p>
                      {productResult.brand.top5.map((item, idx) => (
                        <div key={item.label} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span>{item.label}</span>
                            <span className="font-mono">{(item.confidence * 100).toFixed(1)}%</span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${Math.round(item.confidence * 100)}%` }}
                              transition={{ delay: idx * 0.08, duration: 0.6 }}
                              className="h-full rounded-full bg-gradient-to-r from-violet-400 to-pink-500"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Buyer Clarity & Purchase Guidance */}
                {productResult.buyer_insights && (
                  <div className="glass-card p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                          Buyer Clarity &amp; Purchase Guidance
                        </p>
                        <h3 className="font-display font-bold text-xl mt-0.5">
                          {productResult.buyer_insights.summary}
                        </h3>
                      </div>
                      <span
                        className={cn(
                          'px-3.5 py-1.5 rounded-full text-xs font-semibold border',
                          productResult.buyer_insights.verdict === 'Recommended'
                            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                            : productResult.buyer_insights.verdict === 'Worth Considering'
                            ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                            : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                        )}
                      >
                        {productResult.buyer_insights.verdict} · {productResult.buyer_insights.clarity_score}/100
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                      {productResult.buyer_insights.highlights.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-xs font-mono text-emerald-400 uppercase">Strengths</p>
                          <ul className="text-sm text-zinc-600 dark:text-zinc-300 space-y-1 list-disc pl-4">
                            {productResult.buyer_insights.highlights.map((h, i) => (
                              <li key={i}>{h}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {productResult.buyer_insights.watchouts.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-xs font-mono text-amber-400 uppercase">Things to Check</p>
                          <ul className="text-sm text-zinc-600 dark:text-zinc-300 space-y-1 list-disc pl-4">
                            {productResult.buyer_insights.watchouts.map((w, i) => (
                              <li key={i}>{w}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Keywords & Explainability */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="glass-card p-6 space-y-3">
                    <div className="flex items-center gap-2 font-display font-semibold">
                      <Tag className="w-4 h-4 text-cyan-400" />
                      Extracted Keywords
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {productResult.keywords.map((kw) => (
                        <span
                          key={kw}
                          className="text-xs px-3 py-1 rounded-full bg-violet-500/15 text-violet-600 dark:text-violet-300 border border-violet-500/25"
                        >
                          #{kw}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="glass-card p-6 space-y-3 lg:col-span-2">
                    <div className="flex items-center justify-between">
                      <span className="font-display font-semibold">
                        Token-Level Explainability
                      </span>
                      <span className="text-xs text-slate-400">
                        Hover tokens to inspect category push
                      </span>
                    </div>
                    <HighlightedText tokens={productResult.explanation} />
                  </div>
                </div>
              </motion.div>
            )}
            </>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="review-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="space-y-8"
          >
            {/* Review Form */}
            <form onSubmit={handleAnalyzeReview} className="glass-card p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Try an example:
                </span>
                <div className="flex flex-wrap gap-2">
                  {samples.reviews.map((s) => (
                    <button
                      type="button"
                      key={s.id}
                      onClick={() => fillReviewSample(s)}
                      className="text-xs px-3 py-1.5 rounded-full bg-violet-500/10 text-violet-600 dark:text-violet-300 border border-violet-500/25 hover:bg-violet-500/20 transition-colors"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label htmlFor="rev-text" className="text-sm font-medium">
                    Customer Review <span className="text-rose-400">*</span>
                  </label>
                  <span className="text-xs text-slate-400 font-mono">
                    {reviewText.length} / 10000
                  </span>
                </div>
                <textarea
                  id="rev-text"
                  rows={5}
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  maxLength={10000}
                  placeholder="Paste any customer review (English or multilingual)..."
                  className="w-full px-4 py-3 rounded-xl bg-white/70 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/25 transition-all resize-y"
                />
              </div>

              {reviewError && (
                <p role="alert" className="text-sm text-rose-400">
                  {reviewError}
                </p>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={reviewLoading}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-display font-semibold text-white bg-gradient-to-r from-violet-500 to-pink-500 hover:shadow-lg hover:shadow-pink-500/25 active:scale-95 transition-all disabled:opacity-60"
                >
                  <Sparkles className="w-4 h-4" />
                  {reviewLoading ? 'Decoding Sentiment...' : 'Analyze Sentiment'}
                </button>
              </div>
            </form>

            {reviewLoading && (
              <NeuralLoader label="Computing 5-star probabilities, aspects & token occlusion..." />
            )}

            {reviewResult && !reviewLoading && (
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn('space-y-6', shakeNegative && 'animate-shake')}
              >
                {/* Meta & Export Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full glass-card text-cyan-400">
                      <Cpu className="w-3.5 h-3.5" />
                      {reviewResult.model_mode === 'fine-tuned' ? 'Fine-tuned mode' : 'Zero-shot mode'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full glass-card text-slate-400">
                      <Clock className="w-3.5 h-3.5" />
                      {reviewResult.latency_ms.toFixed(0)} ms
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleCopy(reviewResult)}
                      className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl glass-card hover:border-cyan-400/40"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      Copy JSON
                    </button>
                    <button
                      onClick={() => downloadJson(reviewResult, 'review-sentiment.json')}
                      className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl glass-card hover:border-cyan-400/40"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download JSON
                    </button>
                  </div>
                </div>

                {/* Purchase Recommendation Banner */}
                {reviewResult.buy_recommendation && (
                  <div
                    role="status"
                    className={cn(
                      'glass-card p-5 border-l-4 flex flex-wrap items-center justify-between gap-3',
                      reviewResult.buy_recommendation.verdict === 'Not Recommended to Buy'
                        ? 'border-l-rose-500 bg-rose-500/10'
                        : reviewResult.buy_recommendation.verdict === 'Mixed — Check Details'
                        ? 'border-l-amber-500 bg-amber-500/10'
                        : 'border-l-emerald-500 bg-emerald-500/10'
                    )}
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                        Purchase Recommendation
                      </p>
                      <p className="font-display font-bold text-lg">
                        {reviewResult.buy_recommendation.verdict}
                      </p>
                      <p className="text-sm text-zinc-600 dark:text-zinc-300">
                        {reviewResult.buy_recommendation.message}
                      </p>
                    </div>
                  </div>
                )}

                {/* Gauge + 5-Star Histogram */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="glass-card p-6 flex items-center justify-center">
                    <SentimentGauge
                      sentiment={reviewResult.sentiment}
                      confidence={reviewResult.confidence}
                      stars={reviewResult.stars}
                    />
                  </div>

                  <div className="glass-card p-6 space-y-4">
                    <h3 className="font-display font-semibold text-base">
                      5-Star Probability Distribution
                    </h3>
                    <div className="space-y-3">
                      {reviewResult.star_probs.map((prob, idx) => (
                        <div key={idx} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium">{idx + 1} Star{idx > 0 ? 's' : ''}</span>
                            <span className="font-mono">{(prob * 100).toFixed(1)}%</span>
                          </div>
                          <div className="h-2.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${Math.round(prob * 100)}%` }}
                              transition={{ delay: idx * 0.08, duration: 0.55 }}
                              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-violet-500 to-pink-500"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Aspect Chips */}
                {reviewResult.aspects.length > 0 && (
                  <div className="glass-card p-6 space-y-3">
                    <h3 className="font-display font-semibold text-base">
                      Aspect-Based Sentiment
                    </h3>
                    <div className="flex flex-wrap gap-3">
                      {reviewResult.aspects.map((asp, idx) => {
                        const color =
                          asp.sentiment === 'positive'
                            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                            : asp.sentiment === 'negative'
                            ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                            : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                        return (
                          <motion.div
                            key={asp.aspect}
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ delay: idx * 0.08 }}
                            title={asp.evidence}
                            className={`px-3.5 py-2 rounded-xl border text-xs font-medium capitalize flex items-center gap-2 ${color}`}
                          >
                            <span className="font-semibold">{asp.aspect}:</span>
                            <span>{asp.sentiment}</span>
                            <span className="font-mono opacity-80">
                              ({Math.round(asp.score * 100)}%)
                            </span>
                          </motion.div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Emotions & Review Helpfulness */}
                {(reviewResult.emotions?.length || reviewResult.helpfulness) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {reviewResult.emotions && reviewResult.emotions.length > 0 && (
                      <div className="glass-card p-6 space-y-3">
                        <h3 className="font-display font-semibold text-base">
                          Emotion Breakdown (DistilRoBERTa)
                        </h3>
                        <div className="space-y-2.5">
                          {reviewResult.emotions.map((em) => (
                            <div key={em.label} className="space-y-1">
                              <div className="flex justify-between text-xs">
                                <span className="font-medium">{em.label}</span>
                                <span className="font-mono">{(em.score * 100).toFixed(1)}%</span>
                              </div>
                              <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[#FF4D00]"
                                  style={{ width: `${Math.round(em.score * 100)}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {reviewResult.helpfulness && (
                      <div className="glass-card p-6 flex flex-col justify-between space-y-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-mono uppercase text-zinc-500 dark:text-zinc-400">
                              Review Authenticity &amp; Quality
                            </p>
                            <h3 className="font-display font-bold text-xl mt-1">
                              {reviewResult.helpfulness.label}
                            </h3>
                          </div>
                          <span className="font-display font-bold text-3xl text-[#FF4D00]">
                            {reviewResult.helpfulness.score}/100
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-black/10 dark:border-white/10">
                          <div>
                            <span className="text-zinc-500 dark:text-zinc-400">Word Count</span>
                            <p className="font-mono font-semibold text-sm mt-0.5">
                              {reviewResult.helpfulness.word_count} words
                            </p>
                          </div>
                          <div>
                            <span className="text-zinc-500 dark:text-zinc-400">Lexical Diversity</span>
                            <p className="font-mono font-semibold text-sm mt-0.5">
                              {Math.round(reviewResult.helpfulness.lexical_diversity * 100)}%
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Explainability (Occlusion vs Self-Attention Toggle) */}
                <div className="glass-card p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display font-semibold text-base">
                      Token-Level Explainability
                    </h3>
                    <div className="flex items-center gap-2">
                      {reviewResult.attention_explanation &&
                        reviewResult.attention_explanation.length > 0 && (
                          <div className="inline-flex p-0.5 rounded-lg bg-black/[0.04] dark:bg-white/[0.05] border border-black/10 dark:border-white/10 text-xs">
                            <button
                              type="button"
                              onClick={() => setXaiMode('occlusion')}
                              className={cn(
                                'px-2.5 py-1 rounded-md transition-colors',
                                xaiMode === 'occlusion'
                                  ? 'bg-[#FF4D00] text-white'
                                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                              )}
                            >
                              Occlusion Impact
                            </button>
                            <button
                              type="button"
                              onClick={() => setXaiMode('attention')}
                              className={cn(
                                'px-2.5 py-1 rounded-md transition-colors',
                                xaiMode === 'attention'
                                  ? 'bg-[#FF4D00] text-white'
                                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                              )}
                            >
                              BERT [CLS] Attention
                            </button>
                          </div>
                        )}
                      <span className="text-xs text-slate-400">
                        {xaiMode === 'occlusion'
                          ? 'Green = positive push · Red = negative push'
                          : 'Intensity = final-layer [CLS] attention weight'}
                      </span>
                    </div>
                  </div>
                  <HighlightedText
                    tokens={
                      xaiMode === 'attention' && reviewResult.attention_explanation?.length
                        ? reviewResult.attention_explanation
                        : reviewResult.explanation
                    }
                  />
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
