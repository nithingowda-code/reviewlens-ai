import { motion } from 'framer-motion'

export function NeuralLoader({ label = 'Running BERT inference & token attribution...' }: { label?: string }) {
  return (
    <div className="glass-card p-6 space-y-5" role="status" aria-live="polite">
      <div className="flex items-center gap-3">
        <div className="relative w-10 h-10 flex items-center justify-center">
          <motion.span
            animate={{ scale: [1, 1.55, 1], opacity: [0.7, 0.15, 0.7] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 rounded-full bg-cyan-400/40"
          />
          <motion.span
            animate={{ scale: [1, 1.25, 1], opacity: [0.9, 0.4, 0.9] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }}
            className="w-4 h-4 rounded-full bg-gradient-to-r from-cyan-400 to-violet-500 shadow-lg shadow-cyan-500/50"
          />
        </div>
        <div>
          <p className="font-display font-semibold text-sm text-cyan-600 dark:text-cyan-300">
            Neural Pulse Active
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="h-28 rounded-xl shimmer-bg" />
        <div className="h-28 rounded-xl shimmer-bg" />
      </div>
      <div className="h-20 rounded-xl shimmer-bg" />
    </div>
  )
}
