import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { fcfs } from './algorithms/fcfs'
import { sstf } from './algorithms/sstf'
import { scan } from './algorithms/scan'
import { exportToPDF } from './utils/exportPDF'

const TABS = ['FCFS', 'SSTF', 'SCAN', 'COMPARE']

function parseRequests(raw, diskSize) {
  const nums = raw
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)
    .map((n) => Number(n))
    .filter((n) => !Number.isNaN(n) && n >= 0 && n < diskSize)

  return nums
}

function buildChartData(steps) {
  let time = 0
  return steps.map((step, idx) => {
    const start = time
    time += step.distance
    return {
      step: idx + 1,
      from: step.from,
      to: step.to,
      duration: step.distance,
      start,
      end: time,
      label: `${step.from} → ${step.to}`,
    }
  })
}

function DiskTrack({ path, diskSize, currentIndex }) {
  if (!path || path.length === 0 || diskSize <= 1) {
    return (
      <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-950/40 text-xs text-slate-500">
        Provide valid input and run an algorithm to see the visualization.
      </div>
    )
  }

  const current = path[Math.min(currentIndex, path.length - 1)]
  const safeMax = Math.max(diskSize - 1, 1)
  const normalized = current / safeMax
  const x = normalized * 420

  const minLabel = 0
  const maxLabel = safeMax

  return (
    <div className="relative h-40 overflow-hidden rounded-xl border border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950 px-4 py-5">
      <div className="absolute inset-x-4 top-1/2 h-px -translate-y-1/2 bg-slate-700/80" />

      <div className="absolute inset-x-4 top-1/2 -translate-y-1/2">
        <div className="flex justify-between text-[10px] font-medium text-slate-400">
          <span>{minLabel}</span>
          <span>Head position</span>
          <span>{maxLabel}</span>
        </div>
      </div>

      <motion.div
        className="absolute left-4 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-sky-400 shadow-lg shadow-sky-500/40"
        animate={{ x }}
        transition={{ type: 'spring', stiffness: 160, damping: 20 }}
      />

      <div className="absolute bottom-3 left-4 right-4 flex justify-between text-[11px] text-slate-400">
        <span>Current: {current}</span>
        <span>Track length: {diskSize} cylinders</span>
      </div>
    </div>
  )
}

function App() {
  const [activeTab, setActiveTab] = useState('FCFS')
  const [initialHead, setInitialHead] = useState(50)
  const [diskSize, setDiskSize] = useState(200)
  const [requestQueue, setRequestQueue] = useState('82, 170, 43, 140, 24, 16, 190')
  const [error, setError] = useState('')

  const [results, setResults] = useState(null)
  const [currentStepIndex, setCurrentStepIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [speedMs, setSpeedMs] = useState(700)

  const singleRun = results && results.mode === 'single' ? results.run : null

  const chartData = useMemo(
    () => (singleRun && singleRun.steps ? buildChartData(singleRun.steps) : []),
    [singleRun],
  )

  useEffect(() => {
    if (!isPlaying || !singleRun || !singleRun.steps?.length) return

    if (currentStepIndex >= singleRun.steps.length) {
      setIsPlaying(false)
      return
    }

    const id = setTimeout(() => {
      setCurrentStepIndex((idx) => Math.min(idx + 1, singleRun.steps.length))
    }, speedMs)

    return () => clearTimeout(id)
  }, [isPlaying, currentStepIndex, singleRun, speedMs])

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')

    const safeDiskSize = Number.isFinite(diskSize) && diskSize > 0 ? diskSize : 1
    const safeHead = Math.min(Math.max(0, initialHead), safeDiskSize - 1)
    if (safeHead !== initialHead) {
      setInitialHead(safeHead)
    }

    const requests = parseRequests(requestQueue, safeDiskSize)

    if (!requests.length) {
      setError('Please enter at least one valid cylinder number within disk size.')
      setResults(null)
      setIsPlaying(false)
      setCurrentStepIndex(0)
      return
    }

    const runAlgorithm = (algo) => {
      if (algo === 'FCFS') return fcfs(requests, safeHead)
      if (algo === 'SSTF') return sstf(requests, safeHead)
      if (algo === 'SCAN') return scan(requests, safeHead, safeDiskSize)
      return null
    }

    if (activeTab === 'COMPARE') {
      const fcfsRun = runAlgorithm('FCFS')
      const sstfRun = runAlgorithm('SSTF')
      const scanRun = runAlgorithm('SCAN')
      setResults({
        mode: 'compare',
        runs: {
          FCFS: fcfsRun,
          SSTF: sstfRun,
          SCAN: scanRun,
        },
      })
      setIsPlaying(false)
      setCurrentStepIndex(0)
      return
    }

    const run = runAlgorithm(activeTab)
    setResults({
      mode: 'single',
      algo: activeTab,
      run,
    })
    setCurrentStepIndex(0)
    setIsPlaying(true)
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-6">
        {/* Header */}
        <header className="mb-6 border-b border-slate-800 pb-4">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl">
            Disk Scheduling Algorithms Visualizer
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Experiment with FCFS, SSTF, and SCAN disk scheduling algorithms using interactive visuals.
          </p>
        </header>

        {/* Tabs */}
        <nav className="mb-6 flex gap-2 rounded-xl bg-slate-900/60 p-1 ring-1 ring-slate-800">
          {TABS.map((tab) => {
            const isActive = tab === activeTab
            return (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setActiveTab(tab)
                  setIsPlaying(false)
                  setCurrentStepIndex(0)
                }}
                className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition
                  ${
                    isActive
                      ? 'bg-slate-100 text-slate-900 shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-slate-50'
                  }`}
              >
                {tab === 'COMPARE' ? 'Compare All' : tab}
              </button>
            )
          })}
        </nav>

        {/* Main layout */}
        <main className="grid flex-1 gap-5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.2fr)]">
          {/* Input + results panel */}
          <section className="space-y-4 rounded-2xl bg-slate-900/60 p-4 ring-1 ring-slate-800">
            <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">
              Parameters
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm">
                  <span className="text-slate-300">Initial head position</span>
                  <input
                    type="number"
                    min={0}
                    max={diskSize - 1}
                    value={initialHead}
                    onChange={(e) => setInitialHead(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm
                               text-slate-50 outline-none ring-0 transition focus:border-sky-400 focus:ring-1 focus:ring-sky-500"
                  />
                </label>

                <label className="space-y-1.5 text-sm">
                  <span className="text-slate-300">Disk size (cylinders)</span>
                  <input
                    type="number"
                    min={1}
                    value={diskSize}
                    onChange={(e) => setDiskSize(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm
                               text-slate-50 outline-none ring-0 transition focus:border-sky-400 focus:ring-1 focus:ring-sky-500"
                  />
                </label>
              </div>

              <label className="space-y-1.5 text-sm">
                <span className="text-slate-300">Request queue (comma-separated)</span>
                <textarea
                  rows={3}
                  value={requestQueue}
                  onChange={(e) => setRequestQueue(e.target.value)}
                  placeholder="e.g. 82, 170, 43, 140, 24, 16, 190"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm
                             text-slate-50 outline-none ring-0 transition focus:border-sky-400 focus:ring-1 focus:ring-sky-500"
                />
              </label>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-2 text-sm font-medium
                             text-slate-950 shadow-sm transition hover:bg-sky-400 focus-visible:outline-none
                             focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2
                             focus-visible:ring-offset-slate-950"
                >
                  {activeTab === 'COMPARE' ? 'Run Comparison' : `Run ${activeTab}`}
                </button>

                <span className="text-xs text-slate-400">
                  Results and animations will appear on the right.
                </span>
              </div>
            </form>

            {/* Results */}
            <div className="mt-3 space-y-2 rounded-xl border border-slate-800 bg-slate-950/40 p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium text-slate-200">
                  {activeTab === 'COMPARE' ? 'Comparison results' : 'Results'}
                </p>
                <div className="flex items-center gap-2">
                  {error && <p className="text-xs font-medium text-rose-400">{error}</p>}
                  {results && (
                    <button
                      type="button"
                      onClick={() =>
                        exportToPDF({
                          results,
                          initialHead,
                          diskSize,
                          requestQueue,
                          chartData: results.mode === 'single' ? chartData : [],
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700 hover:text-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                    >
                      Export to PDF
                    </button>
                  )}
                </div>
              </div>

              {!results && !error && (
                <p className="text-xs text-slate-500">
                  Enter parameters and run an algorithm to see seek time, service order, and per-step
                  details.
                </p>
              )}

              {results && results.mode === 'single' && singleRun && (
                <div className="space-y-2 text-xs text-slate-300">
                  <div className="flex flex-wrap items-center gap-4">
                    <div>
                      <span className="text-slate-400">Algorithm:</span>{' '}
                      <span className="font-semibold text-sky-400">{results.algo}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Total seek time:</span>{' '}
                      <span className="font-semibold text-emerald-400">
                        {singleRun.totalSeekTime.toFixed(0)} cylinders
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Requests served:</span>{' '}
                      <span className="font-semibold text-slate-100">
                        {singleRun.sequence.length}
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="mb-0.5 text-slate-400">Service sequence:</p>
                    <p className="break-words font-mono text-[11px] text-slate-100">
                      [{singleRun.sequence.join(' → ')}]
                    </p>
                  </div>
                </div>
              )}

              {results && results.mode === 'compare' && (
                <div className="space-y-3 text-xs text-slate-200">
                  {['FCFS', 'SSTF', 'SCAN'].map((algo) => {
                    const run = results.runs[algo]
                    if (!run) return null
                    const avg = run.sequence.length
                      ? run.totalSeekTime / run.sequence.length
                      : 0
                    return (
                      <div
                        key={algo}
                        className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="font-semibold text-sky-400">{algo}</div>
                          <div className="flex flex-wrap items-center gap-3 text-[11px]">
                            <span>
                              Total:{' '}
                              <span className="font-semibold text-emerald-400">
                                {run.totalSeekTime.toFixed(0)}
                              </span>
                            </span>
                            <span>
                              Avg / request:{' '}
                              <span className="font-semibold text-amber-400">
                                {avg.toFixed(2)}
                              </span>
                            </span>
                            <span>
                              Requests:{' '}
                              <span className="font-semibold text-slate-100">
                                {run.sequence.length}
                              </span>
                            </span>
                          </div>
                        </div>
                        <p className="mt-1.5 break-words font-mono text-[10px] text-slate-200">
                          [{run.sequence.join(' → ')}]
                        </p>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Visualization + controls */}
          <section className="flex flex-col gap-4 rounded-2xl bg-slate-900/60 p-4 ring-1 ring-slate-800">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">
                  Visualization
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Animated disk head movement and Gantt chart for the currently selected algorithm.
                </p>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <span className="hidden sm:inline">Speed</span>
                <input
                  type="range"
                  min={300}
                  max={1500}
                  step={100}
                  value={speedMs}
                  onChange={(e) => setSpeedMs(Number(e.target.value))}
                  className="h-1 w-24 cursor-pointer accent-sky-500"
                />
                <span>{(speedMs / 1000).toFixed(1)}s/step</span>
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-3">
              <DiskTrack
                path={singleRun?.path}
                diskSize={diskSize || 1}
                currentIndex={currentStepIndex}
              />

              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying((p) => !p)
                    }}
                    disabled={!singleRun || !singleRun.steps?.length}
                    className="rounded-md bg-sky-500 px-2.5 py-1 text-[11px] font-medium text-slate-950 shadow-sm transition enabled:hover:bg-sky-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
                  >
                    {isPlaying ? 'Pause' : 'Play'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentStepIndex((idx) =>
                        Math.max(0, Math.min((singleRun?.steps?.length ?? 0), idx - 1)),
                      )
                    }
                    disabled={!singleRun || !singleRun.steps?.length || currentStepIndex === 0}
                    className="rounded-md border border-slate-600 px-2 py-1 text-[11px] transition enabled:hover:bg-slate-800 disabled:cursor-not-allowed disabled:border-slate-700 disabled:text-slate-500"
                  >
                    Step back
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentStepIndex((idx) =>
                        Math.min((singleRun?.steps?.length ?? 0), idx + 1),
                      )
                    }
                    disabled={
                      !singleRun ||
                      !singleRun.steps?.length ||
                      currentStepIndex >= (singleRun.steps?.length ?? 0)
                    }
                    className="rounded-md border border-slate-600 px-2 py-1 text-[11px] transition enabled:hover:bg-slate-800 disabled:cursor-not-allowed disabled:border-slate-700 disabled:text-slate-500"
                  >
                    Step forward
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentStepIndex(0)
                      setIsPlaying(false)
                    }}
                    disabled={!singleRun || !singleRun.steps?.length}
                    className="rounded-md border border-slate-600 px-2 py-1 text-[11px] transition enabled:hover:bg-slate-800 disabled:cursor-not-allowed disabled:border-slate-700 disabled:text-slate-500"
                  >
                    Reset
                  </button>
                </div>
                <div className="flex flex-col items-end text-[11px] text-slate-400">
                  <span>
                    Step:{' '}
                    <span className="font-semibold text-slate-100">
                      {singleRun ? Math.min(currentStepIndex, singleRun.steps.length) : 0}/
                      {singleRun?.steps?.length ?? 0}
                    </span>
                  </span>
                  <span>
                    Current algo:{' '}
                    <span className="font-semibold text-sky-400">
                      {results?.mode === 'single'
                        ? results.algo
                        : activeTab === 'COMPARE'
                          ? '—'
                          : activeTab}
                    </span>
                  </span>
                </div>
              </div>

              <div className="h-32 rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-3 text-xs text-slate-400">
                <p className="mb-1.5 font-medium text-slate-300">Gantt timeline</p>
                {chartData.length === 0 ? (
                  <p className="text-[11px] text-slate-500">
                    Run an algorithm to see a bar chart of head movement durations per step.
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                      <XAxis dataKey="step" tick={{ fontSize: 10, fill: '#9ca3af' }} />
                      <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} />
                      <Tooltip
                        cursor={{ fill: 'rgba(148, 163, 184, 0.1)' }}
                        contentStyle={{
                          backgroundColor: '#020617',
                          border: '1px solid #1f2937',
                          borderRadius: '0.5rem',
                          fontSize: 11,
                          color: '#e5e7eb',
                        }}
                        formatter={(value, name, { payload }) => {
                          if (name === 'duration') {
                            return [`${value} cylinders`, payload.label]
                          }
                          return value
                        }}
                        labelFormatter={(label) => `Step ${label}`}
                      />
                      <Bar dataKey="duration" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}

export default App

