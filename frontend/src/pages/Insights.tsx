import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Cpu, Layers, Sparkles } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { api, MetricsResponse } from '../lib/api'
import { NeuralLoader } from '../components/NeuralLoader'

const BERT_STAGES = [
  {
    title: 'WordPiece Tokenizer',
    desc: 'Splits raw product titles & reviews into subword IDs (max 512 tokens) + attention mask.',
  },
  {
    title: 'Token + Positional Embeddings',
    desc: 'Maps each token ID into 768-dim dense vectors with learned positional encodings.',
  },
  {
    title: '12 Transformer Layers',
    desc: 'Bidirectional multi-head self-attention weighs how every word relates to every other word.',
  },
  {
    title: '[CLS] Pooled Head',
    desc: 'Aggregates sequence-level semantics into a single contextual representation vector.',
  },
  {
    title: 'Softmax Classification',
    desc: 'Projects the [CLS] vector onto calibrated probabilities for categories, brands, or 1–5 stars.',
  },
]

export default function Insights() {
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [hoveredCell, setHoveredCell] = useState<{
    actual: string
    predicted: string
    count: number
  } | null>(null)

  useEffect(() => {
    api
      .metrics()
      .then(setMetrics)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load metrics.'))
  }, [])

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="space-y-2">
        <h1 className="font-display font-bold text-3xl sm:text-4xl">
          Model <span className="neon-gradient-text">Insights &amp; Architecture</span>
        </h1>
        <p className="text-slate-600 dark:text-slate-400">
          Inspect evaluation metrics, confusion matrix heatmaps, and how ReviewLens processes text through BERT.
        </p>
      </div>

      {!metrics && !error && <NeuralLoader label="Loading model evaluation metrics..." />}
      {error && (
        <div className="glass-card p-4 border-rose-500/40 text-rose-400 text-sm">{error}</div>
      )}

      {metrics && (
        <div className="space-y-8">
          {/* Status Note */}
          <div className="glass-card p-4 flex flex-wrap items-center justify-between gap-3 border-cyan-400/25">
            <div className="flex items-center gap-2.5 text-sm">
              <Cpu className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>{metrics.note}</span>
            </div>
            <span className="text-xs px-3 py-1 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-medium">
              {metrics.is_demo_evaluation ? 'Demo Evaluation' : 'Fine-tuned Evaluation'} ·{' '}
              {metrics.model_mode}
            </span>
          </div>

          {/* Summary KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="glass-card p-6">
              <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Overall Accuracy
              </p>
              <p className="font-display font-bold text-4xl mt-1 neon-gradient-text">
                {(metrics.accuracy * 100).toFixed(1)}%
              </p>
            </div>
            <div className="glass-card p-6">
              <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Macro-F1 Score
              </p>
              <p className="font-display font-bold text-4xl mt-1 text-cyan-400">
                {(metrics.macro_f1 * 100).toFixed(1)}%
              </p>
            </div>
            <div className="glass-card p-6">
              <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Evaluated Classes
              </p>
              <p className="font-display font-bold text-4xl mt-1 text-violet-400">
                {metrics.labels.length}
              </p>
            </div>
          </div>

          {/* Model Comparison: Classical ML vs Transformer */}
          {metrics.model_comparison && metrics.model_comparison.length > 0 && (
            <div className="glass-card p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display font-semibold text-lg">
                    Model Benchmark: Classical ML vs. Transformers
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Comparing TF-IDF + LogisticRegression against Zero-Shot DeBERTa-v3 and Fine-Tuned DistilBERT.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
                <div className="lg:col-span-2 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={metrics.model_comparison.map((m) => ({
                        ...m,
                        Accuracy: Math.round(m.accuracy * 100),
                        MacroF1: Math.round(m.macro_f1 * 100),
                      }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                      <XAxis dataKey="model" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} unit="%" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#111115',
                          borderColor: 'rgba(255,255,255,0.15)',
                          borderRadius: '12px',
                          color: '#f8fafc',
                        }}
                      />
                      <Legend />
                      <Bar dataKey="Accuracy" fill="#ff4d00" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="MacroF1" fill="#2563eb" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2.5">
                  {metrics.model_comparison.map((m) => (
                    <div
                      key={m.model}
                      className="p-3 rounded-xl bg-black/[0.03] dark:bg-white/[0.03] border border-black/10 dark:border-white/10 text-xs space-y-1"
                    >
                      <p className="font-semibold">{m.model}</p>
                      <p className="font-mono text-zinc-500 dark:text-zinc-400">
                        Acc {(m.accuracy * 100).toFixed(1)}% · F1 {(m.macro_f1 * 100).toFixed(1)}% · {m.avg_latency_ms} ms
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Confusion Matrix + Per-Class Table */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="glass-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-semibold text-lg">
                  Confusion Matrix Heatmap
                </h2>
                {hoveredCell && (
                  <span className="text-xs font-mono text-cyan-400">
                    Actual: {hoveredCell.actual} → Pred: {hoveredCell.predicted} ({hoveredCell.count})
                  </span>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr>
                      <th className="p-2 text-left text-slate-400">Actual \ Pred</th>
                      {metrics.labels.map((lbl) => (
                        <th key={lbl} className="p-2 text-center font-medium truncate max-w-[70px]">
                          {lbl.split(' ')[0]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.confusion_matrix.map((row, rIdx) => {
                      const rowMax = Math.max(...row, 1)
                      return (
                        <tr key={metrics.labels[rIdx]}>
                          <td className="p-2 font-medium text-slate-500 dark:text-slate-300 whitespace-nowrap">
                            {metrics.labels[rIdx]}
                          </td>
                          {row.map((val, cIdx) => {
                            const intensity = val / rowMax
                            const isDiag = rIdx === cIdx
                            const bg = isDiag
                              ? `rgba(34, 211, 238, ${0.15 + intensity * 0.65})`
                              : `rgba(244, 63, 94, ${val > 0 ? 0.1 + intensity * 0.5 : 0.03})`
                            return (
                              <td
                                key={cIdx}
                                onMouseEnter={() =>
                                  setHoveredCell({
                                    actual: metrics.labels[rIdx],
                                    predicted: metrics.labels[cIdx],
                                    count: val,
                                  })
                                }
                                onMouseLeave={() => setHoveredCell(null)}
                                style={{ backgroundColor: bg }}
                                className="p-2.5 text-center font-mono rounded border border-white/5 cursor-default transition-transform hover:scale-105"
                              >
                                {val}
                              </td>
                            )
                          })}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="glass-card p-6 space-y-4">
              <h2 className="font-display font-semibold text-lg">Per-Class Metrics</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-white/10 text-xs uppercase text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 px-2">Category</th>
                      <th className="py-2.5 px-2">Precision</th>
                      <th className="py-2.5 px-2">Recall</th>
                      <th className="py-2.5 px-2">F1</th>
                      <th className="py-2.5 px-2">Support</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60 dark:divide-white/5">
                    {metrics.per_class.map((row) => (
                      <tr key={row.label}>
                        <td className="py-2.5 px-2 font-medium">{row.label}</td>
                        <td className="py-2.5 px-2 font-mono">{(row.precision * 100).toFixed(1)}%</td>
                        <td className="py-2.5 px-2 font-mono">{(row.recall * 100).toFixed(1)}%</td>
                        <td className="py-2.5 px-2 font-mono text-cyan-400">
                          {(row.f1 * 100).toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-2 font-mono text-slate-400">{row.support}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Animated BERT Architecture Pipeline */}
      <div className="glass-card p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-2.5">
          <Layers className="w-5 h-5 text-violet-400" />
          <h2 className="font-display font-bold text-2xl">BERT Pipeline Architecture</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-stretch">
          {BERT_STAGES.map((stage, idx) => (
            <motion.div
              key={stage.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ delay: idx * 0.1, duration: 0.45 }}
              className="relative p-4 rounded-xl bg-white/50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 flex flex-col justify-between"
            >
              <div>
                <span className="text-[11px] font-mono text-cyan-400">Stage 0{idx + 1}</span>
                <h3 className="font-display font-semibold text-sm mt-1">{stage.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                  {stage.desc}
                </p>
              </div>
              {idx < BERT_STAGES.length - 1 && (
                <ArrowRight className="hidden md:block w-4 h-4 text-violet-400 absolute -right-3 top-1/2 -translate-y-1/2 z-10" />
              )}
            </motion.div>
          ))}
        </div>

        <div className="p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex gap-3 items-start">
          <Sparkles className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <strong>What is BERT?</strong> BERT (Bidirectional Encoder Representations from Transformers)
            reads an entire sentence simultaneously from both left-to-right and right-to-left. Unlike
            bag-of-words models, it understands negations (&ldquo;not good&rdquo;), sarcasm, and domain
            context—allowing ReviewLens to map nuanced reviews to 1–5 stars and classify products even
            when descriptions are short.
          </p>
        </div>
      </div>
    </div>
  )
}
