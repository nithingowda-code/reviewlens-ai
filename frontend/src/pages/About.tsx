import { motion } from 'framer-motion'
import { AlertTriangle, Cpu, Database, Layers, Target } from 'lucide-react'

const CARDS = [
  {
    icon: Target,
    title: 'Problem Statement',
    color: 'text-cyan-400',
    body: 'E-commerce teams and analysts process millions of noisy product listings and customer reviews. ReviewLens automates product taxonomy tagging (category & brand), 5-star sentiment scoring, aspect extraction, and token-level explainability in one unified workspace.',
  },
  {
    icon: Database,
    title: 'Dataset & Training',
    color: 'text-violet-400',
    body: 'Built around Amazon Reviews 2023 product metadata and multilingual customer reviews. Out of the box, ReviewLens runs in Zero-shot mode using DeBERTa-v3 NLI; running train_classifier.py fine-tunes DistilBERT/BERT on a balanced 20k subset across top categories and brands.',
  },
  {
    icon: Layers,
    title: 'ML Approach',
    color: 'text-pink-400',
    body: 'Sentiment uses nlptown/bert-base-multilingual-uncased-sentiment (1–5 stars mapped to Negative/Neutral/Positive) with SST-2 fallback. Brand detection combines transformer classification with regex title matching. Explainability uses leave-one-out token occlusion.',
  },
  {
    icon: Cpu,
    title: 'Tech Stack',
    color: 'text-emerald-400',
    body: 'Backend: Python, FastAPI, Pydantic, PyTorch, Hugging Face Transformers, Scikit-Learn, Pandas. Frontend: React 18, TypeScript, Vite, Tailwind CSS, Three.js (@react-three/fiber), GSAP ScrollTrigger, Framer Motion, and Recharts.',
  },
]

export default function About() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2">
        <h1 className="font-display font-bold text-3xl sm:text-4xl">
          About <span className="neon-gradient-text">ReviewLens</span>
        </h1>
        <p className="text-slate-600 dark:text-slate-400">
          Architecture, datasets, modeling choices, and known limitations.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {CARDS.map((card, idx) => {
          const Icon = card.icon
          return (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.08 }}
              className="glass-card glass-card-hover p-6 space-y-3"
            >
              <div className="flex items-center gap-2.5">
                <Icon className={`w-5 h-5 ${card.color}`} />
                <h2 className="font-display font-bold text-xl">{card.title}</h2>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {card.body}
              </p>
            </motion.div>
          )
        })}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="glass-card p-6 space-y-3 border-amber-500/25"
      >
        <div className="flex items-center gap-2.5 text-amber-400">
          <AlertTriangle className="w-5 h-5" />
          <h2 className="font-display font-bold text-lg">Known Limitations</h2>
        </div>
        <ul className="list-disc pl-5 text-sm text-slate-600 dark:text-slate-300 space-y-1.5">
          <li>Inputs longer than 512 WordPiece tokens are truncated to fit BERT&apos;s maximum context window.</li>
          <li>Leave-one-out token occlusion evaluates up to 24 key tokens per text to keep interactive latency low.</li>
          <li>Zero-shot brand detection is strongest for major brands in the built-in pattern &amp; candidate list; fine-tuning expands brand coverage.</li>
          <li>Batch CSV uploads are capped at 2,000 rows per request for responsive browser-to-API execution.</li>
        </ul>
      </motion.div>
    </div>
  )
}
