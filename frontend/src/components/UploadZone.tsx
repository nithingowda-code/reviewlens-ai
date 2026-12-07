import React, { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { FileSpreadsheet, UploadCloud } from 'lucide-react'
import { cn } from '../lib/utils'

interface UploadZoneProps {
  onFileSelected: (file: File) => void
  loading: boolean
  progress: number
  rowCountHint?: number | null
}

export function UploadZone({
  onFileSelected,
  loading,
  progress,
  rowCountHint,
}: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const handleFiles = (files: FileList | null) => {
    if (!files || !files.length) return
    onFileSelected(files[0])
  }

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    if (!loading) handleFiles(e.dataTransfer.files)
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        if (!loading) setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      onClick={() => !loading && inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !loading) {
          e.preventDefault()
          inputRef.current?.click()
        }
      }}
      aria-label="Upload CSV file for batch analysis"
      className={cn(
        'glass-card p-8 text-center cursor-pointer border-2 border-dashed transition-all',
        dragging
          ? 'border-cyan-400 bg-cyan-500/10 scale-[1.01]'
          : 'border-slate-300 dark:border-white/20 hover:border-cyan-400/60',
        loading && 'pointer-events-none opacity-80'
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      <div className="flex flex-col items-center gap-3">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 border border-cyan-400/30 flex items-center justify-center">
          {loading ? (
            <FileSpreadsheet className="w-7 h-7 text-cyan-400 animate-pulse" />
          ) : (
            <UploadCloud className="w-7 h-7 text-cyan-400" />
          )}
        </div>
        <div>
          <p className="font-display font-semibold text-lg">
            {loading ? 'Analyzing CSV in batches...' : 'Drop your CSV here or click to browse'}
          </p>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Auto-detects <code className="text-cyan-400">title</code>,{' '}
            <code className="text-cyan-400">description</code>, and{' '}
            <code className="text-cyan-400">review</code>/<code className="text-cyan-400">text</code>{' '}
            columns (up to 2,000 rows)
          </p>
        </div>

        {loading && (
          <div className="w-full max-w-md mt-2 space-y-1.5">
            <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-cyan-400 via-violet-500 to-pink-500"
                initial={{ width: '5%' }}
                animate={{ width: `${progress}%` }}
                transition={{ ease: 'easeOut' }}
              />
            </div>
            <p className="text-xs text-cyan-400 font-mono">
              {rowCountHint ? `Processing ~${rowCountHint} rows...` : 'Running transformer batch inference...'} ({progress}%)
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
