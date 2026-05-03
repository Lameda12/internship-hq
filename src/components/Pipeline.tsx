import type { ReactElement } from 'react'
import { useState } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus } from 'lucide-react'
import type { Application, Stage } from '../types'
import { useAppStore } from '../store/useAppStore'
import { createFollowUp } from '../lib/db'
import { addBusinessDays, todayISO } from '../lib/dates'
import ApplicationCard from './ApplicationCard'

const COLUMNS: { id: Stage; label: string }[] = [
  { id: 'saved', label: 'Saved' },
  { id: 'applied', label: 'Applied' },
  { id: 'interview', label: 'Interview' },
  { id: 'offer', label: 'Offer' },
  { id: 'rejected', label: 'Rejected / Ghosted' },
]

function EmptyColumn(): ReactElement {
  return (
    <div className="flex-1 flex items-center justify-center py-8">
      <p className="text-zinc-700 text-xs font-mono">empty</p>
    </div>
  )
}

interface ColumnProps {
  stage: Stage
  label: string
  apps: Application[]
  onAdd?: () => void
  isGlobalEmpty?: boolean
}

function WelcomeCard(): ReactElement {
  return (
    <div className="bg-zinc-800/50 border border-dashed border-zinc-700 rounded-lg p-4 text-center">
      <p className="text-zinc-400 text-xs font-mono mb-1">Welcome to Internship HQ</p>
      <p className="text-zinc-600 text-xs">Click + to add your first application</p>
    </div>
  )
}

function KanbanColumn({ stage, label, apps, onAdd, isGlobalEmpty }: ColumnProps): ReactElement {
  const ids = apps.map((a) => a.id)

  return (
    <div className="flex flex-col w-56 shrink-0">
      <div className="flex items-center justify-between px-1 mb-2">
        <span className="text-zinc-400 text-xs uppercase tracking-widest font-mono">
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          <span className="text-zinc-600 text-xs font-mono">{apps.length}</span>
          {onAdd && (
            <button
              onClick={onAdd}
              className="p-0.5 rounded text-zinc-500 hover:text-emerald-400 hover:bg-zinc-800 transition-colors"
              aria-label="Add application"
            >
              <Plus size={14} />
            </button>
          )}
        </div>
      </div>

      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <div className="flex flex-col gap-2 min-h-[120px]">
          {apps.length === 0 ? (
            stage === 'saved' && isGlobalEmpty ? <WelcomeCard /> : <EmptyColumn />
          ) : (
            apps.map((app) => <ApplicationCard key={app.id} app={app} />)
          )}
        </div>
      </SortableContext>
    </div>
  )
}

export default function Pipeline(): ReactElement {
  const { applications, updateApp, openModal, addApp } = useAppStore()
  const [activeApp, setActiveApp] = useState<Application | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  )

  const appsByStage = (stage: Stage): Application[] =>
    applications
      .filter((a) => a.stage === stage)
      .sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at))

  function handleDragStart(event: DragStartEvent): void {
    const app = applications.find((a) => a.id === event.active.id)
    setActiveApp(app ?? null)
  }

  async function handleDragEnd(event: DragEndEvent): Promise<void> {
    const { active, over } = event
    setActiveApp(null)

    if (!over || active.id === over.id) return

    const draggedApp = applications.find((a) => a.id === active.id)
    if (!draggedApp) return

    // Determine target stage: over could be a card id or a column id
    const overApp = applications.find((a) => a.id === over.id)
    const newStage: Stage = overApp ? overApp.stage : (over.id as Stage)

    if (draggedApp.stage === newStage) return

    const updates: Parameters<typeof updateApp>[1] = { stage: newStage }

    if (newStage === 'applied' && !draggedApp.applied_at) {
      updates.applied_at = todayISO()
    }

    await updateApp(draggedApp.id, updates)

    if (newStage === 'applied' && !draggedApp.applied_at) {
      const dueDate = addBusinessDays(new Date(), 5).toISOString().slice(0, 10)
      await createFollowUp(draggedApp.id, dueDate)
      await useAppStore.getState().refreshFollowUps()
    }
  }

  const handleAddNew = (): void => {
    openModal()
  }

  const isGlobalEmpty = applications.length === 0

  return (
    <div className="h-full flex flex-col">
      <div className="px-6 py-4 border-b border-zinc-800">
        <h1 className="text-zinc-100 font-semibold tracking-tight">Pipeline</h1>
      </div>

      <div className="flex-1 overflow-x-auto">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-4 p-6 h-full">
            {COLUMNS.map(({ id, label }) => (
              <KanbanColumn
                key={id}
                stage={id}
                label={label}
                apps={appsByStage(id)}
                onAdd={id === 'saved' ? handleAddNew : undefined}
                isGlobalEmpty={isGlobalEmpty}
              />
            ))}
          </div>

          <DragOverlay>
            {activeApp ? <ApplicationCard app={activeApp} isDragOverlay /> : null}
          </DragOverlay>
        </DndContext>
      </div>
    </div>
  )
}
