import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowRight, BrainCircuit, Cpu, Layers, Sparkles, Star } from 'lucide-react'
import { useReducedMotionPref } from '../lib/utils'

gsap.registerPlugin(ScrollTrigger)

const Hero3D = lazy(() => import('../components/Hero3D'))

const HEADLINE_WORDS = ['Understand', 'every', 'product.', 'Hear', 'every', 'customer.']

const STATS = [
  { target: 10, suffix: '+', label: 'Product Categories' },
  { target: 3, suffix: '', label: 'Sentiment Classes' },
  { target: 5, suffix: '-Star', label: 'BERT Probability Scale' },
  { target: 512, suffix: ' tok', label: 'Transformer Context' },
]

const MARQUEE_ITEMS = [
  'Electronics · 96% conf',
  '★★★★★ Positive · 4.9/5',
  'Home & Kitchen · Instant Pot',
  '★★★★☆ Positive · Quality +0.92',
  'Beauty · CeraVe',
  '★☆☆☆☆ Negative · Delivery -0.84',
  'Sports · Nike',
  'Books · Atomic Habits',
  '★★★☆☆ Neutral · Mixed Aspects',
]

function AnimatedCounter({ target, suffix }: { target: number; suffix: string }) {
  const [val, setVal] = useState(0)
  useEffect(() => {
    let start = 0
    const duration = 900
    const stepTime = 20
    const steps = duration / stepTime
    const inc = target / steps
    const timer = setInterval(() => {
      start += inc
      if (start >= target) {
        setVal(target)
        clearInterval(timer)
      } else {
        setVal(Math.round(start))
      }
    }, stepTime)
    return () => clearInterval(timer)
  }, [target])
  return (
    <span>
      {val}
      {suffix}
    </span>
  )
}

export default function Home() {
  const reduced = useReducedMotionPref()
  const pipelineRef = useRef<HTMLDivElement>(null)
  const lineRef = useRef<SVGLineElement>(null)
  const dotRef = useRef<HTMLDivElement>(null)
  const ctaRef = useRef<HTMLAnchorElement>(null)
  const [ctaOffset, setCtaOffset] = useState({ x: 0, y: 0 })

  useEffect(() => {
    if (reduced || !pipelineRef.current) return
    const ctx = gsap.context(() => {
      if (lineRef.current) {
        gsap.fromTo(
          lineRef.current,
          { strokeDashoffset: 600 },
          {
            strokeDashoffset: 0,
            duration: 1.4,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: pipelineRef.current,
              start: 'top 75%',
            },
          }
        )
      }

      gsap.from('.pipeline-node', {
        y: 36,
        opacity: 0,
        stagger: 0.22,
        duration: 0.75,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: pipelineRef.current,
          start: 'top 75%',
        },
      })

      if (dotRef.current) {
        gsap.to(dotRef.current, {
          xPercent: 220,
          duration: 2.2,
          repeat: -1,
          ease: 'power1.inOut',
        })
      }
    }, pipelineRef)

    return () => ctx.revert()
  }, [reduced])

  const handleMagneticMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (reduced || !ctaRef.current) return
    const rect = ctaRef.current.getBoundingClientRect()
    const x = (e.clientX - rect.left - rect.width / 2) * 0.22
    const y = (e.clientY - rect.top - rect.height / 2) * 0.22
    setCtaOffset({ x, y })
  }

  return (
    <div className="relative overflow-hidden">
      {/* Full-Screen Hero */}
      <section className="relative min-h-[88vh] flex items-center justify-center px-4 sm:px-6 py-20 overflow-hidden">
        {/* Animated Aurora Background */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="animate-aurora-slow absolute -top-1/3 -left-1/4 w-[65vw] h-[65vw] rounded-full bg-violet-600/20 blur-[120px]" />
          <div className="animate-aurora-slow absolute -bottom-1/3 -right-1/4 w-[60vw] h-[60vw] rounded-full bg-cyan-500/20 blur-[120px]" />
          <div className="animate-aurora-slow absolute top-1/3 left-1/3 w-[40vw] h-[40vw] rounded-full bg-pink-500/10 blur-[120px]" />
        </div>

        {/* Lazy Three.js 3D Scene */}
        <Suspense fallback={null}>
          <Hero3D />
        </Suspense>

        <div className="relative z-10 max-w-4xl mx-auto text-center space-y-8 pointer-events-none">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-card text-xs sm:text-sm font-medium text-cyan-600 dark:text-cyan-300 border border-cyan-400/30"
          >
            <Sparkles className="w-4 h-4" />
            BERT-Powered Product &amp; Sentiment Intelligence
          </motion.div>

          {/* Word-by-word reveal headline */}
          <h1 className="font-display font-bold text-4xl sm:text-6xl lg:text-7xl tracking-tight leading-[1.08]">
            {HEADLINE_WORDS.map((word, idx) => (
              <motion.span
                key={idx}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12 + idx * 0.08, duration: 0.5, ease: 'easeOut' }}
                className={`inline-block mr-3 ${
                  idx >= 3 ? 'neon-gradient-text' : ''
                }`}
              >
                {word}
              </motion.span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.65, duration: 0.5 }}
            className="max-w-2xl mx-auto text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed"
          >
            Classify Amazon products by category and brand, decode 5-star review sentiment with
            aspect-level precision, and inspect token-level explainability in real time.
          </motion.p>

          {/* Magnetic CTA */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.78, duration: 0.45 }}
            className="flex flex-wrap items-center justify-center gap-4 pointer-events-auto"
          >
            <Link
              ref={ctaRef}
              to="/analyzer"
              onMouseMove={handleMagneticMove}
              onMouseLeave={() => setCtaOffset({ x: 0, y: 0 })}
              style={{
                transform: `translate3d(${ctaOffset.x}px, ${ctaOffset.y}px, 0)`,
              }}
              className="group relative inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl font-display font-semibold text-white bg-gradient-to-r from-cyan-500 via-violet-500 to-pink-500 shadow-[0_0_32px_rgba(34,211,238,0.4)] hover:shadow-[0_0_46px_rgba(139,92,246,0.65)] transition-all duration-200 active:scale-95"
            >
              <span>Analyze now</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>

            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 px-7 py-4 rounded-2xl font-display font-semibold glass-card glass-card-hover"
            >
              Batch CSV Dashboard
            </Link>
          </motion.div>

          {/* Animated Stat Counters */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-6">
            {STATS.map((stat) => (
              <div key={stat.label} className="glass-card p-4 text-center">
                <p className="font-display font-bold text-2xl sm:text-3xl neon-gradient-text">
                  <AnimatedCounter target={stat.target} suffix={stat.suffix} />
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Infinite Marquee */}
      <section aria-label="Sample predictions stream" className="py-5 border-y border-slate-200/70 dark:border-white/10 bg-white/40 dark:bg-white/[0.02] overflow-hidden">
        <div className="flex w-max animate-marquee gap-4">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium glass-card whitespace-nowrap"
            >
              <Star className="w-3.5 h-3.5 text-cyan-400 fill-cyan-400/40" />
              {item}
            </span>
          ))}
        </div>
      </section>

      {/* GSAP ScrollTrigger 3-Step Pipeline */}
      <section ref={pipelineRef} className="max-w-6xl mx-auto px-4 sm:px-6 py-24">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="font-display font-bold text-3xl sm:text-4xl">
            How <span className="neon-gradient-text">ReviewLens</span> Works
          </h2>
          <p className="text-slate-600 dark:text-slate-400 mt-3">
            From raw product copy or customer feedback to calibrated probabilities and token-level attributions.
          </p>
        </div>

        <div className="relative">
          {/* Connecting SVG Line on desktop */}
          <svg
            className="hidden md:block absolute top-14 left-0 w-full h-12 pointer-events-none"
            viewBox="0 0 600 40"
            preserveAspectRatio="none"
          >
            <line
              ref={lineRef}
              x1="60"
              y1="20"
              x2="540"
              y2="20"
              stroke="url(#pipeGrad)"
              strokeWidth="3"
              strokeDasharray="600"
              strokeLinecap="round"
            />
            <defs>
              <linearGradient id="pipeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#22d3ee" />
                <stop offset="50%" stopColor="#8b5cf6" />
                <stop offset="100%" stopColor="#ec4899" />
              </linearGradient>
            </defs>
          </svg>

          {/* Animated flowing data dot */}
          {!reduced && (
            <div className="hidden md:block absolute top-[69px] left-[18%] w-1/3 pointer-events-none">
              <div
                ref={dotRef}
                className="w-3 h-3 rounded-full bg-cyan-400 shadow-[0_0_12px_#22d3ee]"
              />
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
            <div className="pipeline-node glass-card glass-card-hover p-7 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center">
                <Layers className="w-6 h-6 text-cyan-400" />
              </div>
              <span className="text-xs font-mono uppercase tracking-wider text-cyan-400">
                Step 01 · Input
              </span>
              <h3 className="font-display font-bold text-xl">Text &amp; Tokenization</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Product titles, descriptions, or customer reviews are cleaned, truncated to 512 tokens, and tokenized into WordPiece subwords.
              </p>
            </div>

            <div className="pipeline-node glass-card glass-card-hover p-7 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-violet-500/15 border border-violet-400/30 flex items-center justify-center">
                <BrainCircuit className="w-6 h-6 text-violet-400" />
              </div>
              <span className="text-xs font-mono uppercase tracking-wider text-violet-400">
                Step 02 · Transformer
              </span>
              <h3 className="font-display font-bold text-xl">BERT Encoder</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Multi-head self-attention layers encode bidirectional context using fine-tuned DistilBERT/BERT or zero-shot DeBERTa-v3.
              </p>
            </div>

            <div className="pipeline-node glass-card glass-card-hover p-7 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-pink-500/15 border border-pink-400/30 flex items-center justify-center">
                <Cpu className="w-6 h-6 text-pink-400" />
              </div>
              <span className="text-xs font-mono uppercase tracking-wider text-pink-400">
                Step 03 · Intelligence
              </span>
              <h3 className="font-display font-bold text-xl">Predictions &amp; XAI</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Outputs calibrated probabilities, 1–5 star distributions, aspect sentiment chips, and leave-one-out token importance scores.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
