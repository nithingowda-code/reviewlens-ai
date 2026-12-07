import { motion } from 'framer-motion'
import { Star } from 'lucide-react'

interface GaugeProps {
  sentiment: 'Positive' | 'Neutral' | 'Negative'
  confidence: number
  stars: number
}

export function SentimentGauge({ sentiment, confidence, stars }: GaugeProps) {
  // Map 1..5 stars to -75deg .. +75deg
  const targetAngle = ((stars - 1) / 4) * 150 - 75

  const emoji =
    sentiment === 'Positive' ? '😍' : sentiment === 'Neutral' ? '😐' : '😡'

  const badgeColor =
    sentiment === 'Positive'
      ? 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30'
      : sentiment === 'Neutral'
      ? 'text-amber-400 bg-amber-500/15 border-amber-500/30'
      : 'text-rose-400 bg-rose-500/15 border-rose-500/30'

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-64 h-36 flex items-end justify-center overflow-hidden">
        <svg viewBox="0 0 220 120" className="w-full h-full">
          <defs>
            <linearGradient id="gaugeArc" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f43f5e" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
          </defs>
          <path
            d="M 20 110 A 90 90 0 0 1 200 110"
            fill="none"
            stroke="currentColor"
            strokeWidth="14"
            strokeLinecap="round"
            className="text-slate-200 dark:text-white/10"
          />
          <path
            d="M 20 110 A 90 90 0 0 1 200 110"
            fill="none"
            stroke="url(#gaugeArc)"
            strokeWidth="14"
            strokeLinecap="round"
          />
        </svg>

        {/* Spring Needle */}
        <motion.div
          initial={{ rotate: -75 }}
          animate={{ rotate: targetAngle }}
          transition={{ type: 'spring', stiffness: 120, damping: 14 }}
          style={{ transformOrigin: '50% 92%' }}
          className="absolute bottom-2 w-1.5 h-24 rounded-full bg-gradient-to-t from-slate-400 to-cyan-400 shadow-lg"
        >
          <div className="w-3.5 h-3.5 rounded-full bg-cyan-400 -ml-1 -mt-1 shadow shadow-cyan-400/60" />
        </motion.div>

        <div className="absolute bottom-0 w-5 h-5 rounded-full bg-slate-900 dark:bg-white border-2 border-cyan-400" />
      </div>

      {/* Morphing Emoji + Label */}
      <motion.div
        key={sentiment}
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 16 }}
        className="mt-3 flex items-center gap-3"
      >
        <span className="text-4xl" role="img" aria-label={sentiment}>
          {emoji}
        </span>
        <div>
          <span className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full border ${badgeColor}`}>
            {sentiment}
          </span>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {Math.round(confidence * 100)}% confidence
          </p>
        </div>
      </motion.div>

      {/* Animated Stars filling one by one */}
      <div className="flex items-center gap-1.5 mt-3" aria-label={`${stars} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((idx) => {
          const filled = idx <= stars
          return (
            <motion.div
              key={idx}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: idx * 0.09, type: 'spring', stiffness: 320, damping: 18 }}
            >
              <Star
                className={`w-6 h-6 ${
                  filled
                    ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]'
                    : 'text-slate-300 dark:text-slate-700'
                }`}
              />
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
