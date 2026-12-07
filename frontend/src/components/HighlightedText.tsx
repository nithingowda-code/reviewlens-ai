import { TokenScore } from '../lib/api'

interface HighlightedTextProps {
  tokens: TokenScore[]
}

export function HighlightedText({ tokens }: HighlightedTextProps) {
  if (!tokens.length) return null

  return (
    <div className="leading-relaxed text-sm sm:text-base flex flex-wrap gap-1.5">
      {tokens.map((item, idx) => {
        const abs = Math.min(Math.abs(item.score), 1)
        const isPos = item.score > 0.08
        const isNeg = item.score < -0.08

        let bg = 'transparent'
        let border = 'transparent'
        if (isPos) {
          bg = `rgba(16, 185, 129, ${0.12 + abs * 0.35})`
          border = `rgba(16, 185, 129, ${0.25 + abs * 0.45})`
        } else if (isNeg) {
          bg = `rgba(244, 63, 94, ${0.12 + abs * 0.35})`
          border = `rgba(244, 63, 94, ${0.25 + abs * 0.45})`
        }

        return (
          <span
            key={`${idx}-${item.token}`}
            tabIndex={0}
            className="group relative inline-block px-1.5 py-0.5 rounded-md transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-cyan-400 cursor-default"
            style={{ backgroundColor: bg, border: `1px solid ${border}` }}
          >
            {item.token}
            <span className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus:opacity-100 transition-opacity absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-mono whitespace-nowrap shadow-lg z-20">
              score: {item.score > 0 ? `+${item.score.toFixed(2)}` : item.score.toFixed(2)}
            </span>
          </span>
        )
      })}
    </div>
  )
}
