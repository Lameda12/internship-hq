import type { ReactElement, FC } from 'react'
import { LayoutGrid, Calendar, FileText, BarChart2, Settings as SettingsIcon } from 'lucide-react'
import { useAppStore, type ActiveView } from '../store/useAppStore'
import { updateFollowUp } from '../lib/db'
import { daysSince, todayISO } from '../lib/dates'
import Pipeline from './Pipeline'
import ApplicationModal from './ApplicationModal'
import DeadlineHeatmap from './DeadlineHeatmap'
import Settings from './Settings'
import CoverLetterGen from './CoverLetterGen'
import Analytics from './Analytics'
import ErrorBoundary from './ErrorBoundary'

const NAV_ITEMS: { id: ActiveView; label: string; Icon: FC<{ size?: number }> }[] = [
  { id: 'pipeline', label: 'Pipeline', Icon: LayoutGrid },
  { id: 'deadlines', label: 'Deadlines', Icon: Calendar },
  { id: 'covers', label: 'Cover Letters', Icon: FileText },
  { id: 'analytics', label: 'Analytics', Icon: BarChart2 },
]

function ActiveView({ view }: { view: ActiveView }): ReactElement {
  switch (view) {
    case 'pipeline': return <ErrorBoundary><Pipeline /></ErrorBoundary>
    case 'deadlines': return <ErrorBoundary><DeadlineHeatmap /></ErrorBoundary>
    case 'covers': return <ErrorBoundary><CoverLetterGen /></ErrorBoundary>
    case 'analytics': return <ErrorBoundary><Analytics /></ErrorBoundary>
    case 'settings': return <ErrorBoundary><Settings /></ErrorBoundary>
  }
}

export default function Layout(): ReactElement {
  const { activeView, setActiveView, followUpsDue, refreshFollowUps } = useAppStore()

  const handleMarkSent = async (followUpId: string): Promise<void> => {
    await updateFollowUp(followUpId, { sent_at: todayISO() })
    await refreshFollowUps()
  }

  return (
    <div className="flex h-screen bg-zinc-950 text-zinc-100">
      <aside className="w-60 shrink-0 bg-zinc-900 border-r border-zinc-700 flex flex-col">
        <div className="px-5 py-5 border-b border-zinc-700">
          <span className="font-mono text-sm font-semibold text-emerald-400 tracking-tight">
            internship-hq
          </span>
        </div>

        <nav className="flex-1 px-2 py-4 space-y-0.5">
          {NAV_ITEMS.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setActiveView(id)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded text-sm font-medium transition-colors ${
                activeView === id
                  ? 'text-emerald-400 bg-zinc-800'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
              }`}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </nav>

        <div className="px-2 pb-4 space-y-2">
          {followUpsDue.length > 0 && (
            <div className="px-3 py-2 rounded bg-zinc-800 border border-zinc-700">
              <p className="text-[10px] text-zinc-400 uppercase tracking-widest font-mono mb-1.5">
                Follow-ups due ({followUpsDue.length})
              </p>
              <div className="space-y-2">
                {followUpsDue.map((f) => (
                  <div key={f.id} className="text-xs text-zinc-300 space-y-1">
                    <div>
                      <span className="font-mono">{f.company}</span>
                      <span className="text-zinc-500"> – {f.role}</span>
                    </div>
                    {f.applied_at && (
                      <p className="text-zinc-600 font-mono">
                        Applied {daysSince(f.applied_at)} days ago
                      </p>
                    )}
                    <button
                      onClick={() => { void handleMarkSent(f.id) }}
                      className="text-[10px] bg-zinc-700 hover:bg-zinc-600 text-zinc-300 hover:text-zinc-100 rounded px-2 py-0.5 font-mono transition-colors"
                    >
                      Mark sent
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={() => setActiveView('settings')}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded text-sm font-medium transition-colors ${
              activeView === 'settings'
                ? 'text-emerald-400 bg-zinc-800'
                : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
            }`}
          >
            <SettingsIcon size={16} />
            Settings
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-hidden bg-zinc-950">
        <ActiveView view={activeView} />
      </main>

      <ApplicationModal />
    </div>
  )
}
