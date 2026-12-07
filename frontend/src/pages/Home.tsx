import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowUpRight, Move3d, Star } from 'lucide-react'
import { useReducedMotionPref } from '../lib/utils'

gsap.registerPlugin(ScrollTrigger)

const Hero3D = lazy(() => import('../components/Hero3D'))

const LIVE_EXAMPLES = [
  {
    tag: 'Product · 98.4%',
    title: 'Sony WH-1000XM5 Wireless Headphones',
    result: 'Electronics · Brand: Sony',
  },
  {
    tag: 'Review · 5 Stars',
    title: '"Build quality is solid, delivery arrived two days early."',
    result: 'Positive · Quality +0.91 · Delivery +0.84',
  },
  {
    tag: 'Review · 1 Star',
    title: '"Charger broke in 3 days and box arrived crushed."',
    result: 'Negative · Quality -0.89 · Packaging -0.82',
  },
]

const MARQUEE_ITEMS = [
  'Electronics · 96% conf',
  '5★ Positive · Build Quality',
  'Home & Kitchen · Instant Pot',
  '4★ Positive · Fast Delivery',
  'Beauty · CeraVe',
  '1★ Negative · Damaged Box',
  'Sports · Nike',
  'Books · Atomic Habits',
]

export default function Home() {
  const reduced = useReducedMotionPref()
  const pipelineRef = useRef<HTMLDivElement>(null)
  const [sampleIdx, setSampleIdx] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setSampleIdx((i) => (i + 1) % LIVE_EXAMPLES.length)
    }, 3400)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (reduced || !pipelineRef.current) return
    const ctx = gsap.context(() => {
      gsap.from('.pipeline-node', {
        y: 28,
        opacity: 0,
        stagger: 0.16,
        duration: 0.7,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: pipelineRef.current,
          start: 'top 78%',
        },
      })
    }, pipelineRef)
    return () => ctx.revert()
  }, [reduced])

  const activeSample = LIVE_EXAMPLES[sampleIdx]

  return (
    <div className="relative overflow-hidden studio-grid">
      {/* Asymmetric Editorial Split Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-16 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 space-y-7">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-zinc-600 dark:text-zinc-400">
              <span className="w-2 h-2 rounded-full bg-[#FF4D00]" />
              Transformer NLP · Real-Time Inference
            </div>

            <h1 className="font-display font-bold text-4xl sm:text-5xl xl:text-6xl leading-[1.06] tracking-tight">
              Understand every product.{' '}
              <span className="text-[#FF4D00]">Hear every customer.</span>
            </h1>

            <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-xl">
              Classify Amazon listings by category and brand, decode 1–5 star customer
              sentiment with aspect-level precision, and inspect token-by-token attributions.
            </p>

            {/* Tactile CTAs */}
            <div className="flex flex-wrap items-center gap-3.5">
              <Link
                to="/analyzer"
                className="group inline-flex items-center gap-2 px-6 py-3.5 rounded-xl font-display font-semibold text-white bg-[#FF4D00] hover:bg-[#e04400] shadow-lg shadow-[#FF4D00]/20 active:scale-[0.98] transition-all"
              >
                Analyze now
                <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </Link>

              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl font-display font-semibold border border-black/15 dark:border-white/15 hover:border-[#FF4D00]/60 bg-white/60 dark:bg-white/[0.03] transition-colors"
              >
                Batch CSV Upload
              </Link>
            </div>

            {/* Live Cycling Inference Preview Card */}
            <div className="glass-card p-4 max-w-xl">
              <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 dark:text-zinc-400 mb-2">
                <span>LIVE OUTPUT PREVIEW</span>
                <span className="text-[#FF4D00]">{activeSample.tag}</span>
              </div>
              <AnimatePresence mode="wait">
                <motion.div
                  key={sampleIdx}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-1"
                >
                  <p className="text-sm font-medium truncate">{activeSample.title}</p>
                  <p className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                    → {activeSample.result}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Right Interactive 3D Studio Stage */}
          <div className="lg:col-span-6">
            <div className="relative h-[380px] sm:h-[460px] lg:h-[520px] rounded-3xl border border-black/10 dark:border-white/10 bg-gradient-to-br from-black/[0.03] to-black/[0.08] dark:from-white/[0.02] dark:to-white/[0.05] overflow-hidden">
              <Suspense fallback={null}>
                <Hero3D />
              </Suspense>
              <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-center justify-between text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/75 dark:bg-black/50 backdrop-blur-sm border border-black/10 dark:border-white/10">
                  <Move3d className="w-3.5 h-3.5 text-[#FF4D00]" />
                  Drag to orbit · Hover objects to interact
                </span>
                <span className="hidden sm:inline px-2.5 py-1 rounded-md bg-white/75 dark:bg-black/50 backdrop-blur-sm border border-black/10 dark:border-white/10">
                  60fps WebGL
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Crisp Ticker Strip */}
      <section
        aria-label="Sample predictions stream"
        className="py-3.5 border-y border-black/10 dark:border-white/10 bg-white/50 dark:bg-white/[0.02] overflow-hidden"
      >
        <div className="flex w-max animate-marquee gap-6">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-2 text-xs font-mono text-zinc-600 dark:text-zinc-400 whitespace-nowrap"
            >
              <Star className="w-3 h-3 text-[#FF4D00] fill-[#FF4D00]" />
              {item}
            </span>
          ))}
        </div>
      </section>

      {/* 3-Step Pipeline */}
      <section ref={pipelineRef} className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-[#FF4D00]">
              Architecture
            </p>
            <h2 className="font-display font-bold text-3xl sm:text-4xl mt-1">
              From raw text to calibrated signal
            </h2>
          </div>
          <Link
            to="/insights"
            className="text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:text-[#FF4D00] inline-flex items-center gap-1"
          >
            Inspect model metrics <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              title: 'WordPiece Tokenization',
              desc: 'Product titles, descriptions, or customer reviews are normalized, truncated to 512 tokens, and encoded with attention masks.',
            },
            {
              step: '02',
              title: 'Bidirectional BERT Encoder',
              desc: 'Multi-head self-attention captures negations, brand cues, and domain context via multilingual BERT and DeBERTa-v3.',
            },
            {
              step: '03',
              title: 'Predictions & Token XAI',
              desc: 'Returns top-5 category & brand probabilities, 1–5 star distributions, aspect chips, and leave-one-out token attribution.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="pipeline-node glass-card glass-card-hover p-7 flex flex-col justify-between gap-6"
            >
              <span className="font-mono text-xs px-2.5 py-1 rounded-md w-fit bg-[#FF4D00]/10 text-[#FF4D00] border border-[#FF4D00]/20">
                STEP {item.step}
              </span>
              <div>
                <h3 className="font-display font-bold text-xl">{item.title}</h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
