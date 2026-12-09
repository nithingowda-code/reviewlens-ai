import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts'
import { ArrowUpDown, Download, Search } from 'lucide-react'
import { api, BatchAnalyzeResponse, BatchRowResult } from '../lib/api'
import { exportCsv } from '../lib/utils'
import { useToast } from '../components/ToastContext'
import { UploadZone } from '../components/UploadZone'

const SENTIMENT_COLORS: Record<string, string> = {
  Positive: '#10b981',
  Neutral: '#f59e0b',
  Negative: '#f43f5e',
}

const CLUSTER_COLORS = ['#ff4d00', '#2563eb', '#10b981', '#f59e0b', '#8b5cf6']

function CountUp({ value, suffix = '' }: { value: number; suffix?: string }) {
  const [display, setDisplay] = useState(0)
  useEffect(() => {
    let curr = 0
    const step = value / 25
    const t = setInterval(() => {
      curr += step
      if (curr >= value) {
        setDisplay(value)
        clearInterval(t)
      } else {
        setDisplay(Number(curr.toFixed(1)))
      }
    }, 20)
    return () => clearInterval(t)
  }, [value])
  return (
    <span>
      {Number.isInteger(value) ? Math.round(display) : display.toFixed(1)}
      {suffix}
    </span>
  )
}

export default function Dashboard() {
  const { showToast } = useToast()
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [rowHint, setRowHint] = useState<number | null>(null)
  const [data, setData] = useState<BatchAnalyzeResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Table state
  const [search, setSearch] = useState('')
  const [sentFilter, setSentFilter] = useState<'All' | 'Positive' | 'Neutral' | 'Negative'>('All')
  const [sortField, setSortField] = useState<'row_index' | 'stars' | 'category'>('row_index')
  const [sortAsc, setSortAsc] = useState(true)
  const [page, setPage] = useState(1)
  const pageSize = 10

  const handleFile = async (file: File) => {
    setError(null)
    if (!file.name.toLowerCase().endsWith('.csv')) {
      const msg = 'Invalid file format. Please upload a .csv file.'
      setError(msg)
      showToast(msg, 'error')
      return
    }

    // Quick local row count hint
    try {
      const text = await file.text()
      const lineCount = Math.max(0, text.split(/\r?\n/).filter(Boolean).length - 1)
      setRowHint(Math.min(lineCount, 2000))
    } catch {
      setRowHint(null)
    }

    setLoading(true)
    setProgress(12)
    const timer = window.setInterval(() => {
      setProgress((p) => (p < 88 ? p + 6 : p))
    }, 450)

    try {
      const res = await api.analyzeBatch(file)
      setProgress(100)
      setData(res)
      setPage(1)
      showToast(`Processed ${res.summary.processed_rows} rows in ${(res.latency_ms / 1000).toFixed(1)}s`, 'success')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Batch upload failed.'
      setError(msg)
      showToast(msg, 'error')
    } finally {
      window.clearInterval(timer)
      setLoading(false)
    }
  }

  const donutData = useMemo(() => {
    if (!data) return []
    return Object.entries(data.summary.sentiment_counts).map(([name, value]) => ({
      name,
      value,
    }))
  }, [data])

  const filteredRows = useMemo(() => {
    if (!data) return []
    let rows = [...data.rows]
    if (sentFilter !== 'All') {
      rows = rows.filter((r) => r.sentiment === sentFilter)
    }
    if (search.trim()) {
      const q = search.toLowerCase()
      rows = rows.filter(
        (r) =>
          (r.title && r.title.toLowerCase().includes(q)) ||
          (r.review && r.review.toLowerCase().includes(q)) ||
          (r.category && r.category.toLowerCase().includes(q)) ||
          (r.brand && r.brand.toLowerCase().includes(q))
      )
    }
    rows.sort((a, b) => {
      const av = a[sortField] ?? ''
      const bv = b[sortField] ?? ''
      if (av < bv) return sortAsc ? -1 : 1
      if (av > bv) return sortAsc ? 1 : -1
      return 0
    })
    return rows
  }, [data, sentFilter, search, sortField, sortAsc])

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize))
  const pagedRows = filteredRows.slice((page - 1) * pageSize, page * pageSize)

  const toggleSort = (field: 'row_index' | 'stars' | 'category') => {
    if (sortField === field) {
      setSortAsc(!sortAsc)
    } else {
      setSortField(field)
      setSortAsc(true)
    }
  }

  const handleExport = () => {
    if (!filteredRows.length) return
    exportCsv(
      filteredRows.map((r: BatchRowResult) => ({
        row_index: r.row_index,
        title: r.title || '',
        category: r.category || '',
        brand: r.brand || '',
        sentiment: r.sentiment || '',
        stars: r.stars ?? '',
        review: r.review || '',
      })),
      'reviewlens-batch-results.csv'
    )
    showToast('Exported filtered results to CSV.', 'success')
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2">
        <h1 className="font-display font-bold text-3xl sm:text-4xl">
          Batch <span className="neon-gradient-text">Analytics Dashboard</span>
        </h1>
        <p className="text-slate-600 dark:text-slate-400">
          Upload a CSV of Amazon products or customer reviews to generate interactive distributions, brand leaderboards, and exportable predictions.
        </p>
      </div>

      <UploadZone
        onFileSelected={handleFile}
        loading={loading}
        progress={progress}
        rowCountHint={rowHint}
      />

      {error && (
        <div role="alert" className="glass-card p-4 border-rose-500/40 text-rose-400 text-sm">
          {error}
        </div>
      )}

      {data && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-8"
        >
          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-card p-5">
              <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Processed Rows
              </p>
              <p className="font-display font-bold text-3xl mt-1 neon-gradient-text">
                <CountUp value={data.summary.processed_rows} />
              </p>
            </div>
            <div className="glass-card p-5">
              <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                % Positive
              </p>
              <p className="font-display font-bold text-3xl mt-1 text-emerald-400">
                <CountUp value={data.summary.positive_pct} suffix="%" />
              </p>
            </div>
            <div className="glass-card p-5">
              <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Avg Star Rating
              </p>
              <p className="font-display font-bold text-3xl mt-1 text-amber-400">
                {data.summary.avg_stars !== null ? (
                  <CountUp value={data.summary.avg_stars} suffix=" ★" />
                ) : (
                  'N/A'
                )}
              </p>
            </div>
            <div className="glass-card p-5">
              <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Top Category
              </p>
              <p className="font-display font-bold text-2xl mt-1 truncate text-cyan-400">
                {data.summary.top_category || 'N/A'}
              </p>
            </div>
          </div>

          {/* Charts Row 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="glass-card p-6 space-y-4">
              <h2 className="font-display font-semibold text-lg">Sentiment Breakdown</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={60}
                      outerRadius={95}
                      paddingAngle={4}
                    >
                      {donutData.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={SENTIMENT_COLORS[entry.name] || '#8b5cf6'}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: 'rgba(255,255,255,0.15)',
                        borderRadius: '12px',
                        color: '#f8fafc',
                      }}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-card p-6 space-y-4">
              <h2 className="font-display font-semibold text-lg">Category Distribution</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.summary.category_distribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                    <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: 'rgba(255,255,255,0.15)',
                        borderRadius: '12px',
                        color: '#f8fafc',
                      }}
                    />
                    <Bar dataKey="count" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Charts Row 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="glass-card p-6 space-y-4">
              <h2 className="font-display font-semibold text-lg">Sentiment by Category</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.summary.sentiment_by_category}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                    <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: 'rgba(255,255,255,0.15)',
                        borderRadius: '12px',
                        color: '#f8fafc',
                      }}
                    />
                    <Legend />
                    <Bar dataKey="Positive" stackId="a" fill="#10b981" />
                    <Bar dataKey="Neutral" stackId="a" fill="#f59e0b" />
                    <Bar dataKey="Negative" stackId="a" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-card p-6 space-y-4">
              <h2 className="font-display font-semibold text-lg">Brand Leaderboard</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.summary.brand_leaderboard} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis dataKey="brand" type="category" width={95} tick={{ fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: 'rgba(255,255,255,0.15)',
                        borderRadius: '12px',
                        color: '#f8fafc',
                      }}
                    />
                    <Bar dataKey="count" fill="#8b5cf6" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* BERT Embeddings + K-Means + 2D PCA Semantic Cluster Map */}
          {data.summary.clusters && data.summary.clusters.length > 0 && (
            <div className="glass-card p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display font-semibold text-lg">
                    2D Semantic Cluster Map (BERT Embeddings + K-Means + PCA)
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Each dot represents a product/review projected from 768-dim BERT embeddings into 2D space.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {data.summary.clusters.map((cl, idx) => (
                    <span
                      key={cl.cluster_id}
                      className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10"
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: CLUSTER_COLORS[idx % CLUSTER_COLORS.length] }}
                      />
                      {cl.label} ({cl.size})
                    </span>
                  ))}
                </div>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                    <XAxis type="number" dataKey="pca_x" name="PCA-1" tick={{ fontSize: 11 }} />
                    <YAxis type="number" dataKey="pca_y" name="PCA-2" tick={{ fontSize: 11 }} />
                    <ZAxis range={[60, 60]} />
                    <Tooltip
                      cursor={{ strokeDasharray: '3 3' }}
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null
                        const pt = payload[0].payload as BatchRowResult
                        return (
                          <div className="p-2.5 rounded-xl bg-zinc-900 text-white text-xs border border-white/15 shadow-xl max-w-xs space-y-1">
                            <p className="font-semibold truncate">{pt.title || pt.review || `Row #${pt.row_index}`}</p>
                            <p className="text-zinc-300">
                              {pt.category || '—'} · {pt.sentiment || '—'}
                            </p>
                          </div>
                        )
                      }}
                    />
                    {data.summary.clusters.map((cl, idx) => (
                      <Scatter
                        key={cl.cluster_id}
                        name={cl.label}
                        data={data.rows.filter((r) => r.cluster_id === cl.cluster_id)}
                        fill={CLUSTER_COLORS[idx % CLUSTER_COLORS.length]}
                      />
                    ))}
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Keywords Cloud */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="glass-card p-6 space-y-3">
              <h3 className="font-display font-semibold text-emerald-400">
                Top Positive Review Keywords
              </h3>
              <div className="flex flex-wrap gap-2">
                {data.summary.top_positive_keywords.map((kw) => (
                  <span
                    key={kw.word}
                    className="px-3 py-1 rounded-full text-xs bg-emerald-500/15 text-emerald-400 border border-emerald-500/25"
                  >
                    {kw.word} ({kw.count})
                  </span>
                ))}
              </div>
            </div>

            <div className="glass-card p-6 space-y-3">
              <h3 className="font-display font-semibold text-rose-400">
                Top Negative Review Keywords
              </h3>
              <div className="flex flex-wrap gap-2">
                {data.summary.top_negative_keywords.map((kw) => (
                  <span
                    key={kw.word}
                    className="px-3 py-1 rounded-full text-xs bg-rose-500/15 text-rose-400 border border-rose-500/25"
                  >
                    {kw.word} ({kw.count})
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Data Table */}
          <div className="glass-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setPage(1)
                  }}
                  placeholder="Search title, brand, category, or review..."
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-white/70 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(['All', 'Positive', 'Neutral', 'Negative'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => {
                      setSentFilter(f)
                      setPage(1)
                    }}
                    className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                      sentFilter === f
                        ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/50'
                        : 'border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {f}
                  </button>
                ))}

                <button
                  onClick={handleExport}
                  className="inline-flex items-center gap-1.5 text-xs px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-500 text-white font-medium"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export CSV
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/10 text-xs uppercase text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-3">
                      <button
                        onClick={() => toggleSort('row_index')}
                        className="inline-flex items-center gap-1 hover:text-cyan-400"
                      >
                        # <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-3">Product</th>
                    <th className="py-3 px-3">
                      <button
                        onClick={() => toggleSort('category')}
                        className="inline-flex items-center gap-1 hover:text-cyan-400"
                      >
                        Category <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-3">Brand</th>
                    <th className="py-3 px-3">Sentiment</th>
                    <th className="py-3 px-3">Recommendation</th>
                    <th className="py-3 px-3">
                      <button
                        onClick={() => toggleSort('stars')}
                        className="inline-flex items-center gap-1 hover:text-cyan-400"
                      >
                        Stars <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 dark:divide-white/5">
                  {pagedRows.map((row) => (
                    <tr key={row.row_index} className="hover:bg-white/5">
                      <td className="py-3 px-3 font-mono text-xs text-slate-400">
                        {row.row_index}
                      </td>
                      <td className="py-3 px-3 max-w-xs truncate font-medium">
                        {row.title || row.review || '—'}
                      </td>
                      <td className="py-3 px-3 text-xs">{row.category || '—'}</td>
                      <td className="py-3 px-3 text-xs">{row.brand || '—'}</td>
                      <td className="py-3 px-3">
                        {row.sentiment ? (
                          <span
                            className={`text-xs px-2.5 py-0.5 rounded-full ${
                              row.sentiment === 'Positive'
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : row.sentiment === 'Negative'
                                ? 'bg-rose-500/15 text-rose-400'
                                : 'bg-amber-500/15 text-amber-400'
                            }`}
                          >
                            {row.sentiment}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3 px-3">
                        {row.sentiment === 'Negative' ? (
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-400 font-medium">
                            Not Recommended
                          </span>
                        ) : row.sentiment === 'Positive' ? (
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-medium">
                            Recommended
                          </span>
                        ) : row.sentiment === 'Neutral' ? (
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 font-medium">
                            Mixed
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs">
                        {row.stars ? `${row.stars} ★` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between pt-2 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Showing {filteredRows.length === 0 ? 0 : (page - 1) * pageSize + 1}–
                {Math.min(page * pageSize, filteredRows.length)} of {filteredRows.length} rows
              </span>
              <div className="flex gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="px-3 py-1 rounded-lg glass-card disabled:opacity-40"
                >
                  Prev
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1 rounded-lg glass-card disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  )
}
