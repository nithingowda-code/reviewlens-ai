import { motion } from 'framer-motion'

interface RingProgressProps {
  value: number // 0 to 1
  label: string
  sublabel?: string
  accent?: 'cyan' | 'violet' | 'pink'
}

export function RingProgress({
  value,
  label,
  sublabel,
  accent = 'cyan',
}: RingProgressProps) {
  const pct = Math.round(Math.min(Math.max(value, 0), 1) * 100)
  const radius = 44
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - Math.min(Math.max(value, 0), 1))

  const colors = {
    cyan: ['#22d3ee', '#3b82f6'],
    violet: ['#8b5cf6', '#ec4899'],
    pink: ['#ec4899', '#f97316'],
  }[accent]

  const gradId = `ring-grad-${accent}-${label.replace(/\W+/g, '')}`

  return (
    <div className="flex items-center gap-4">
      <div className="relative w-24 h-24 shrink-0">
        <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={colors[0]} />
              <stop offset="100%" stopColor={colors[1]} />
            </linearGradient>
          </defs>
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            className="text-slate-200 dark:text-white/10"
          />
          <motion.circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="font-display font-bold text-lg">{pct}%</span>
        </div>
      </div>
      <div className="min-w-0">
        {sublabel && (
          <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {sublabel}
          </p>
        )}
        <p className="font-display font-bold text-xl truncate">{label}</p>
      </div>
    </div>
  )
}
