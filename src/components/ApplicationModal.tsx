import { useState, useEffect, useCallback, type ReactElement } from 'react'
import { useAppStore } from '../store/useAppStore'
import {
  updateFollowUp,
  createFollowUp,
  getFollowUpsForApp,
} from '../lib/db'
import { addBusinessDays, todayISO } from '../lib/dates'
import type { Stage, FollowUp } from '../types'
import type { CreateApplicationInput } from '../lib/db'

const STAGES: Stage[] = ['saved', 'applied', 'interview', 'offer', 'rejected', 'ghosted']

interface PendingFollowUp {
  id: string
  due_at: string
  sent_at: string | null
  note: string
  created_at: string
  application_id: string
  isPending: true
}

type FollowUpRow = FollowUp | PendingFollowUp

function isPendingRow(row: FollowUpRow): row is PendingFollowUp {
  return 'isPending' in row
}

export default function ApplicationModal(): ReactElement | null {
  const { isModalOpen, selectedApp, closeModal, addApp, updateApp, deleteApp, resumes, refreshFollowUps } =
    useAppStore()

  const isEditMode = selectedApp !== null

  const [company, setCompany] = useState('')
  const [role, setRole] = useState('')
  const [url, setUrl] = useState('')
  const [stage, setStage] = useState<Stage>('saved')
  const [deadline, setDeadline] = useState('')
  const [appliedAt, setAppliedAt] = useState('')
  const [resumeId, setResumeId] = useState('')
  const [notes, setNotes] = useState('')
  const [jdText, setJdText] = useState('')
  const [followUps, setFollowUps] = useState<FollowUpRow[]>([])
  const [isDirty, setIsDirty] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  const loadFollowUps = useCallback(async (appId: string): Promise<void> => {
    const rows = await getFollowUpsForApp(appId)
    setFollowUps(rows)
  }, [])

  useEffect(() => {
    if (!isModalOpen) return
    setIsDirty(false)
    setConfirmDelete(false)

    if (selectedApp) {
      setCompany(selectedApp.company)
      setRole(selectedApp.role)
      setUrl(selectedApp.url ?? '')
      setStage(selectedApp.stage)
      setDeadline(selectedApp.deadline ?? '')
      setAppliedAt(selectedApp.applied_at ?? '')
      setResumeId(selectedApp.resume_id ?? '')
      setNotes(selectedApp.notes)
      setJdText(selectedApp.jd_text)
      loadFollowUps(selectedApp.id)
    } else {
      setCompany('')
      setRole('')
      setUrl('')
      setStage('saved')
      setDeadline('')
      setAppliedAt('')
      setResumeId('')
      setNotes('')
      setJdText('')
      setFollowUps([])
    }
  }, [isModalOpen, selectedApp, loadFollowUps])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') closeModal()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [closeModal])

  const handleStageChange = (newStage: Stage): void => {
    setStage(newStage)
    setIsDirty(true)
    if (newStage === 'applied' && !appliedAt) {
      setAppliedAt(todayISO())
    }
  }

  const handleBackdropClick = (): void => {
    if (!isDirty) closeModal()
  }

  const handleMarkSent = async (followUpId: string): Promise<void> => {
    await updateFollowUp(followUpId, { sent_at: todayISO() })
    if (selectedApp) {
      await loadFollowUps(selectedApp.id)
    }
    await refreshFollowUps()
  }

  const handleAddFollowUpRow = (): void => {
    const pending: PendingFollowUp = {
      id: `pending-${Date.now()}`,
      due_at: todayISO(),
      sent_at: null,
      note: '',
      created_at: todayISO(),
      application_id: selectedApp?.id ?? '',
      isPending: true,
    }
    setFollowUps((prev) => [...prev, pending])
    setIsDirty(true)
  }

  const handlePendingDateChange = (rowId: string, value: string): void => {
    setFollowUps((prev) =>
      prev.map((row) => (row.id === rowId ? { ...row, due_at: value } : row))
    )
  }

  const handleSave = async (): Promise<void> => {
    if (!company.trim() || !role.trim()) return
    setIsSaving(true)
    try {
      const data: CreateApplicationInput = {
        company: company.trim(),
        role: role.trim(),
        stage,
        url: url.trim() || null,
        deadline: deadline || null,
        applied_at: appliedAt || null,
        resume_id: resumeId || null,
        notes,
        jd_text: jdText,
      }

      if (isEditMode && selectedApp) {
        await updateApp(selectedApp.id, data)

        // Save pending follow-ups
        for (const row of followUps) {
          if (isPendingRow(row)) {
            await createFollowUp(selectedApp.id, row.due_at)
          }
        }
      } else {
        const newId = await addApp(data)

        // Auto-create follow-up 5 business days out when stage is applied
        if (stage === 'applied') {
          const due = addBusinessDays(new Date(), 5)
          const dueISO = due.toISOString().slice(0, 10)
          await createFollowUp(newId, dueISO, 'Follow up on application')
        }

        // Save pending follow-ups
        for (const row of followUps) {
          if (isPendingRow(row)) {
            await createFollowUp(newId, row.due_at)
          }
        }
      }

      await refreshFollowUps()
      closeModal()
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (): Promise<void> => {
    if (!selectedApp) return
    await deleteApp(selectedApp.id)
    closeModal()
  }

  if (!isModalOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
      onClick={handleBackdropClick}
    >
      <div
        className="bg-zinc-900 border border-zinc-700 rounded-xl max-w-2xl w-full shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-700 flex items-center justify-between">
          <h2 className="text-sm font-mono font-semibold text-zinc-100">
            {isEditMode ? 'Edit Application' : 'New Application'}
          </h2>
          <button
            onClick={closeModal}
            className="text-zinc-500 hover:text-zinc-100 text-lg leading-none"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4">
          {/* Company + Role */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1 font-mono">Company *</label>
              <input
                type="text"
                value={company}
                onChange={(e) => { setCompany(e.target.value); setIsDirty(true) }}
                className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-emerald-500"
                placeholder="e.g. Shopify"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1 font-mono">Role *</label>
              <input
                type="text"
                value={role}
                onChange={(e) => { setRole(e.target.value); setIsDirty(true) }}
                className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-emerald-500"
                placeholder="e.g. Backend Engineer Intern"
              />
            </div>
          </div>

          {/* Job URL */}
          <div>
            <label className="block text-xs text-zinc-400 mb-1 font-mono">Job URL</label>
            <input
              type="text"
              value={url}
              onChange={(e) => { setUrl(e.target.value); setIsDirty(true) }}
              className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-emerald-500"
              placeholder="https://..."
            />
          </div>

          {/* Stage + Deadline + Applied */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1 font-mono">Stage</label>
              <select
                value={stage}
                onChange={(e) => handleStageChange(e.target.value as Stage)}
                className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500"
              >
                {STAGES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1 font-mono">Deadline</label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => { setDeadline(e.target.value); setIsDirty(true) }}
                className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1 font-mono">Applied date</label>
              <input
                type="date"
                value={appliedAt}
                onChange={(e) => { setAppliedAt(e.target.value); setIsDirty(true) }}
                className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Resume */}
          <div>
            <label className="block text-xs text-zinc-400 mb-1 font-mono">Resume used</label>
            <select
              value={resumeId}
              onChange={(e) => { setResumeId(e.target.value); setIsDirty(true) }}
              className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500"
            >
              <option value="">None</option>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          {/* Job Description */}
          <div>
            <label className="block text-xs text-zinc-400 mb-1 font-mono">Job description</label>
            <textarea
              value={jdText}
              onChange={(e) => { setJdText(e.target.value); setIsDirty(true) }}
              rows={4}
              className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-emerald-500 resize-none"
              placeholder="Paste the job description here..."
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs text-zinc-400 mb-1 font-mono">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => { setNotes(e.target.value); setIsDirty(true) }}
              rows={2}
              className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-emerald-500 resize-none"
              placeholder="Notes about this application..."
            />
          </div>

          {/* Follow-ups */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs text-zinc-400 font-mono uppercase tracking-widest">
                Follow-ups
              </label>
              <button
                onClick={handleAddFollowUpRow}
                className="text-xs text-emerald-400 hover:text-emerald-300 font-mono"
              >
                + Add follow-up
              </button>
            </div>
            {followUps.length === 0 && (
              <p className="text-xs text-zinc-600 font-mono">No follow-ups yet.</p>
            )}
            <div className="space-y-1.5">
              {followUps.map((row) => (
                <div
                  key={row.id}
                  className="flex items-center gap-3 bg-zinc-800 rounded px-3 py-2"
                >
                  {isPendingRow(row) ? (
                    <input
                      type="date"
                      value={row.due_at}
                      onChange={(e) => handlePendingDateChange(row.id, e.target.value)}
                      className="bg-zinc-700 border border-zinc-600 rounded px-2 py-1 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500"
                    />
                  ) : (
                    <span className="text-xs font-mono text-zinc-300">{row.due_at}</span>
                  )}
                  <span className="text-xs text-zinc-500 flex-1">
                    {row.sent_at ? (
                      <span className="text-emerald-400">Sent {row.sent_at}</span>
                    ) : (
                      <span className="text-amber-400">Pending</span>
                    )}
                  </span>
                  {!row.sent_at && !isPendingRow(row) && (
                    <button
                      onClick={() => handleMarkSent(row.id)}
                      className="text-xs bg-zinc-700 hover:bg-zinc-600 text-zinc-300 hover:text-zinc-100 rounded px-2 py-0.5 font-mono transition-colors"
                    >
                      Mark sent
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-zinc-700 flex items-center justify-between">
          {/* Left: Delete */}
          <div>
            {isEditMode && !confirmDelete && (
              <button
                onClick={() => setConfirmDelete(true)}
                className="text-xs text-red-400 hover:text-red-300 font-mono transition-colors"
              >
                Delete
              </button>
            )}
            {isEditMode && confirmDelete && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-400 font-mono">
                  Delete {selectedApp?.company} {selectedApp?.role}?
                </span>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="text-xs text-zinc-400 hover:text-zinc-100 font-mono"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  className="text-xs text-red-400 hover:text-red-300 font-mono font-semibold"
                >
                  Delete
                </button>
              </div>
            )}
          </div>

          {/* Right: Cancel + Save */}
          <div className="flex items-center gap-2">
            <button
              onClick={closeModal}
              className="text-xs text-zinc-400 hover:text-zinc-100 font-mono px-3 py-1.5 rounded transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={!company.trim() || !role.trim() || isSaving}
              className="text-xs bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-700 disabled:text-zinc-500 text-white font-mono font-semibold px-4 py-1.5 rounded transition-colors"
            >
              {isSaving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
