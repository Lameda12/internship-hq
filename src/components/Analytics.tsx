import type { ReactElement } from 'react'
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import { useAppStore } from '../store/useAppStore'
import type { Stage, Application } from '../types'

const STAGE_ORDER: Stage[] = ['saved', 'applied', 'interview', 'offer', 'rejected', 'ghosted']

const stageColors: Record<string, string> = {
  saved: '#52525b',
  applied: '#0c4a6e',
  interview: '#78350f',
  offer: '#064e3b',
  rejected: '#3f3f46',
  ghosted: '#3f3f46',
}

const AXIS_FILL = '#a1a1aa'
const GRID_STROKE = '#3f3f46'

function getISOWeek(dateStr: string): number {
  const date = new Date(dateStr)
  const jan1 = new Date(date.getFullYear(), 0, 1)
  const dayOfYear = Math.floor((date.getTime() - jan1.getTime()) / 86400000) + 1
  return Math.ceil(dayOfYear / 7)
}

function getWeekYear(dateStr: string): string {
  const date = new Date(dateStr)
  return `${date.getFullYear()}-W${String(getISOWeek(dateStr)).padStart(2, '0')}`
}

function buildFunnelData(applications: Application[]): { stage: string; count: number }[] {
  return STAGE_ORDER.map((stage) => ({
    stage,
    count: applications.filter((a) => a.stage === stage).length,
  }))
}

function buildWeeklyData(
  applications: Application[]
): { week: string; count: number }[] {
  if (applications.length === 0) return []

  const sorted = [...applications].sort((a, b) =>
    a.created_at.localeCompare(b.created_at)
  )

  const weekCounts = new Map<string, number>()
  for (const app of sorted) {
    const key = getWeekYear(app.created_at)
    weekCounts.set(key, (weekCounts.get(key) ?? 0) + 1)
  }

  const keys = Array.from(weekCounts.keys()).sort()
  return keys.map((key, i) => ({
    week: `Week ${i + 1}`,
    count: weekCounts.get(key) ?? 0,
  }))
}

type TimeBucket = '0–7d' | '7–14d' | '14–21d' | '21–30d' | '30d+'

function buildHistogramData(
  applications: Application[]
): { bucket: TimeBucket; count: number }[] {
  const buckets: Record<TimeBucket, number> = {
    '0–7d': 0,
    '7–14d': 0,
    '14–21d': 0,
    '21–30d': 0,
    '30d+': 0,
  }

  const responded = applications.filter(
    (a) => (a.stage === 'rejected' || a.stage === 'interview') && a.applied_at
  )

  for (const app of responded) {
    const start = new Date(app.applied_at as string).getTime()
    const end = new Date(app.updated_at).getTime()
    const days = Math.max(0, Math.floor((end - start) / 86400000))

    if (days <= 7) buckets['0–7d']++
    else if (days <= 14) buckets['7–14d']++
    else if (days <= 21) buckets['14–21d']++
    else if (days <= 30) buckets['21–30d']++
    else buckets['30d+']++
  }

  return (Object.keys(buckets) as TimeBucket[]).map((bucket) => ({
    bucket,
    count: buckets[bucket],
  }))
}

const EMPTY_MESSAGE = 'Not enough data yet. Apply to more roles to see patterns.'

export default function Analytics(): ReactElement {
  const applications = useAppStore((s) => s.applications)

  const funnelData = buildFunnelData(applications)
  const weeklyData = buildWeeklyData(applications)
  const histogramData = buildHistogramData(applications)

  const hasAnyApps = applications.length > 0
  const hasWeeklyData = weeklyData.length >= 2
  const hasHistogramData = histogramData.some((d) => d.count > 0)

  return (
    <div className="h-full overflow-y-auto flex flex-col">
      <div className="px-6 py-4 border-b border-zinc-800 shrink-0">
        <h1 className="text-zinc-100 font-semibold tracking-tight">Analytics</h1>
      </div>

      <div className="flex-1 px-6 py-6 space-y-8">
        {/* Chart 1 — Funnel */}
        <div>
          <h2 className="text-zinc-300 text-sm font-semibold mb-3">Application Funnel</h2>
          {hasAnyApps ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                layout="vertical"
                data={funnelData}
                margin={{ top: 0, right: 16, left: 8, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: AXIS_FILL, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="stage"
                  width={72}
                  tick={{ fill: AXIS_FILL, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  contentStyle={{
                    background: '#18181b',
                    border: '1px solid #3f3f46',
                    borderRadius: 6,
                    fontSize: 12,
                    color: '#a1a1aa',
                  }}
                />
                <Bar dataKey="count" radius={[0, 3, 3, 0]}>
                  {funnelData.map((entry) => (
                    <Cell
                      key={entry.stage}
                      fill={stageColors[entry.stage] ?? '#3f3f46'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-zinc-600 text-xs font-mono">{EMPTY_MESSAGE}</p>
          )}
        </div>

        {/* Chart 2 — Applications over time */}
        <div>
          <h2 className="text-zinc-300 text-sm font-semibold mb-3">Applications Over Time</h2>
          {hasWeeklyData ? (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart
                data={weeklyData}
                margin={{ top: 4, right: 16, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                <XAxis
                  dataKey="week"
                  tick={{ fill: AXIS_FILL, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: AXIS_FILL, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                <Tooltip
                  contentStyle={{
                    background: '#18181b',
                    border: '1px solid #3f3f46',
                    borderRadius: 6,
                    fontSize: 12,
                    color: '#a1a1aa',
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: 11, color: AXIS_FILL }}
                />
                <Line
                  type="monotone"
                  dataKey="count"
                  name="New applications"
                  stroke="#34d399"
                  strokeWidth={2}
                  dot={{ fill: '#34d399', r: 3 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-zinc-600 text-xs font-mono">{EMPTY_MESSAGE}</p>
          )}
        </div>

        {/* Chart 3 — Time-to-response histogram */}
        <div>
          <h2 className="text-zinc-300 text-sm font-semibold mb-3">Time to Response</h2>
          {hasHistogramData ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                data={histogramData}
                margin={{ top: 4, right: 16, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                <XAxis
                  dataKey="bucket"
                  tick={{ fill: AXIS_FILL, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: AXIS_FILL, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: '#18181b',
                    border: '1px solid #3f3f46',
                    borderRadius: 6,
                    fontSize: 12,
                    color: '#a1a1aa',
                  }}
                />
                <Bar dataKey="count" fill="#6366f1" radius={[3, 3, 0, 0]} name="Applications" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-zinc-600 text-xs font-mono">{EMPTY_MESSAGE}</p>
          )}
        </div>
      </div>
    </div>
  )
}
