import type { ReactElement } from 'react'
import { Pencil } from 'lucide-react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Application, Stage } from '../types'
import { formatDeadline, deadlineColorClass, daysSince } from '../lib/dates'
import { useAppStore } from '../store/useAppStore'

const STAGE_BADGE: Record<Stage, string> = {
  saved: 'bg-zinc-700 text-zinc-300',
  applied: 'bg-sky-900 text-sky-300',
  interview: 'bg-amber-900 text-amber-300',
  offer: 'bg-emerald-900 text-emerald-300',
  rejected: 'bg-zinc-800 text-zinc-500',
  ghosted: 'bg-zinc-800 text-zinc-500 italic',
}

interface Props {
  app: Application
  isDragOverlay?: boolean
}

export default function ApplicationCard({ app, isDragOverlay = false }: Props): ReactElement {
  const openModal = useAppStore((s) => s.openModal)

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: app.id,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const showSince = app.stage !== 'saved' && app.applied_at
  const muted = app.stage === 'rejected' || app.stage === 'ghosted'

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group relative bg-zinc-800 border border-zinc-700 rounded-lg p-3 cursor-pointer select-none transition-opacity
        ${isDragging && !isDragOverlay ? 'opacity-30' : 'opacity-100'}
        ${muted ? 'opacity-60' : ''}
        hover:border-zinc-500`}
      onClick={() => openModal(app)}
      {...attributes}
      {...listeners}
    >
      <button
        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-1 rounded text-zinc-500 hover:text-zinc-200 transition-opacity"
        onClick={(e) => {
          e.stopPropagation()
          openModal(app)
        }}
        aria-label="Edit"
      >
        <Pencil size={12} />
      </button>

      <p className="font-mono text-sm text-zinc-100 font-medium pr-5 truncate">{app.company}</p>
      <p className="text-xs text-zinc-400 truncate mt-0.5">{app.role}</p>

      <div className="flex flex-wrap gap-1.5 mt-2">
        {app.deadline && (
          <span className={`text-[10px] font-mono uppercase ${deadlineColorClass(app.deadline)}`}>
            {formatDeadline(app.deadline)}
          </span>
        )}

        {showSince && (
          <span className="text-[10px] text-zinc-500 font-mono">
            {daysSince(app.applied_at!)}d ago
          </span>
        )}
      </div>

      <div className="mt-2 flex items-center gap-1.5">
        <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono uppercase ${STAGE_BADGE[app.stage]}`}>
          {app.stage}
        </span>
        {app.resume_id && (
          <span className="text-[10px] text-zinc-600 font-mono">resume</span>
        )}
      </div>
    </div>
  )
}
