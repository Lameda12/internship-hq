import type { ReactElement } from 'react'
import { useAppStore } from '../store/useAppStore'
import { formatDeadline, deadlineColorClass, daysUntil } from '../lib/dates'
import type { Application } from '../types'

type Bucket = 'overdue' | 'thisWeek' | 'nextWeek' | 'later' | 'none'

function getBucket(app: Application): Bucket {
  if (!app.deadline) return 'none'
  const d = daysUntil(app.deadline)
  if (d < 0) return 'overdue'
  if (d <= 7) return 'thisWeek'
  if (d <= 14) return 'nextWeek'
  return 'later'
}

const BUCKET_LABELS: Record<Bucket, string> = {
  overdue: 'OVERDUE',
  thisWeek: 'THIS WEEK',
  nextWeek: 'NEXT WEEK',
  later: 'LATER',
  none: 'NO DEADLINE SET',
}

const BUCKET_ORDER: Bucket[] = ['overdue', 'thisWeek', 'nextWeek', 'later', 'none']

interface BucketGroup {
  bucket: Bucket
  apps: Application[]
}

export default function DeadlineHeatmap(): ReactElement {
  const { applications, openModal } = useAppStore()

  const sorted = [...applications].sort((a, b) => {
    if (!a.deadline && !b.deadline) return 0
    if (!a.deadline) return 1
    if (!b.deadline) return -1
    return a.deadline.localeCompare(b.deadline)
  })

  const groups: BucketGroup[] = BUCKET_ORDER.map((bucket) => ({
    bucket,
    apps: sorted.filter((app) => getBucket(app) === bucket),
  })).filter((g) => g.apps.length > 0)

  if (applications.length === 0) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <p className="text-zinc-500 text-sm font-mono text-center">
          No applications yet. Add your first one in the Pipeline.
        </p>
      </div>
    )
  }

  const appsWithDeadline = applications.filter((a) => a.deadline)
  if (appsWithDeadline.length === 0) {
    return (
      <div className="p-6">
        <p className="text-zinc-500 text-sm font-mono">No deadlines set on any applications.</p>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-sm font-mono font-semibold text-zinc-100">Deadlines</h1>
      {groups.map(({ bucket, apps }) => (
        <div key={bucket}>
          <p className="text-zinc-500 text-xs uppercase tracking-widest font-mono mb-1">
            {BUCKET_LABELS[bucket]}
          </p>
          <div className="space-y-0">
            {apps.map((app) => (
              <div
                key={app.id}
                onClick={() => openModal(app)}
                className="flex justify-between items-center px-4 py-2.5 rounded hover:bg-zinc-800 cursor-pointer border-b border-zinc-800/50"
              >
                <div>
                  <span className="font-mono text-sm text-zinc-100">{app.company}</span>
                  <span className="text-xs text-zinc-400 ml-2">{app.role}</span>
                </div>
                {app.deadline && (
                  <span className={`text-xs font-mono ${deadlineColorClass(app.deadline)}`}>
                    {formatDeadline(app.deadline)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
