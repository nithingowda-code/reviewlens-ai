import { useEffect, useState } from 'react'
import { motion, useScroll, useSpring } from 'framer-motion'
import { useReducedMotionPref } from '../lib/utils'

export function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 220, damping: 32, restDelta: 0.001 })
  const reduced = useReducedMotionPref()
  const [cursor, setCursor] = useState<{ x: number; y: number; visible: boolean }>({
    x: -200,
    y: -200,
    visible: false,
  })

  useEffect(() => {
    if (reduced || window.innerWidth < 1024) return
    const onMove = (e: MouseEvent) => {
      setCursor({ x: e.clientX, y: e.clientY, visible: true })
    }
    const onLeave = () => setCursor((prev) => ({ ...prev, visible: false }))
    window.addEventListener('mousemove', onMove, { passive: true })
    document.addEventListener('mouseleave', onLeave)
    return () => {
      window.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseleave', onLeave)
    }
  }, [reduced])

  return (
    <>
      <motion.div
        style={{ scaleX }}
        className="fixed top-0 left-0 right-0 h-[3px] origin-left z-50 bg-gradient-to-r from-cyan-400 via-violet-500 to-pink-500"
      />
      {!reduced && cursor.visible && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 hidden lg:block transition-opacity duration-300"
          style={{
            background: `radial-gradient(420px circle at ${cursor.x}px ${cursor.y}px, rgba(34, 211, 238, 0.07), rgba(139, 92, 246, 0.04) 40%, transparent 70%)`,
          }}
        />
      )}
    </>
  )
}
