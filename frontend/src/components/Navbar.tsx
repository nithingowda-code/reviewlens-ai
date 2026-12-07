import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu, Moon, Sun, X } from 'lucide-react'
import { api, HealthResponse } from '../lib/api'
import { useTheme } from './ThemeContext'
import { cn } from '../lib/utils'

const NAV_LINKS = [
  { to: '/', label: 'Overview' },
  { to: '/analyzer', label: 'Analyzer' },
  { to: '/dashboard', label: 'Batch' },
  { to: '/insights', label: 'Model' },
  { to: '/about', label: 'About' },
]

export function Navbar() {
  const { pathname } = useLocation()
  const { theme, toggleTheme } = useTheme()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [offline, setOffline] = useState(false)

  useEffect(() => {
    let active = true
    api
      .health()
      .then((res) => {
        if (active) {
          setHealth(res)
          setOffline(false)
        }
      })
      .catch(() => {
        if (active) setOffline(true)
      })
    return () => {
      active = false
    }
  }, [pathname])

  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-[#f5f4f0]/85 dark:bg-[#0b0b0d]/85 border-b border-black/10 dark:border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link
          to="/"
          className="flex items-center gap-2.5 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4D00] rounded-lg px-1"
        >
          <div className="w-8 h-8 rounded-lg bg-[#111113] dark:bg-[#f4f4f5] text-white dark:text-[#111113] flex items-center justify-center font-display font-bold text-sm tracking-tighter group-hover:bg-[#FF4D00] group-hover:text-white transition-colors">
            RL
          </div>
          <span className="font-display font-bold text-lg tracking-tight">
            ReviewLens
          </span>
        </Link>

        {/* Desktop Segmented Nav */}
        <nav
          aria-label="Main navigation"
          className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-black/[0.04] dark:bg-white/[0.04] border border-black/5 dark:border-white/10"
        >
          {NAV_LINKS.map((item) => {
            const active = pathname === item.to
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  'relative px-3.5 py-1.5 text-sm font-medium rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4D00]',
                  active
                    ? 'text-[#111113] dark:text-white'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-[#111113] dark:hover:text-white'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-lg bg-white dark:bg-[#1c1c22] shadow-sm border border-black/5 dark:border-white/10"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          {health && (
            <span
              title={`Device: ${health.device.toUpperCase()} | Sentiment: ${health.sentiment_model}`}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.05] border border-black/10 dark:border-white/10"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {health.model_mode === 'fine-tuned' ? 'fine-tuned' : 'zero-shot'}
            </span>
          )}
          {offline && (
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-500 border border-rose-500/25">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
              offline
            </span>
          )}

          <button
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="p-2 rounded-lg border border-black/10 dark:border-white/10 hover:border-[#FF4D00]/60 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4D00]"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-zinc-300" />
            ) : (
              <Moon className="w-4 h-4 text-zinc-700" />
            )}
          </button>

          <button
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="md:hidden p-2 rounded-lg border border-black/10 dark:border-white/10"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm md:hidden"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="fixed top-0 right-0 bottom-0 z-50 w-72 bg-[#f5f4f0] dark:bg-[#111115] border-l border-black/10 dark:border-white/10 p-6 flex flex-col gap-4 md:hidden"
            >
              <div className="flex items-center justify-between pb-4 border-b border-black/10 dark:border-white/10">
                <span className="font-display font-bold text-lg">Navigation</span>
                <button
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex flex-col gap-1.5">
                {NAV_LINKS.map((item) => {
                  const active = pathname === item.to
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={cn(
                        'px-4 py-3 rounded-xl text-sm font-medium transition-colors',
                        active
                          ? 'bg-[#FF4D00] text-white'
                          : 'text-zinc-600 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/5'
                      )}
                    >
                      {item.label}
                    </Link>
                  )
                })}
              </nav>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </header>
  )
}
