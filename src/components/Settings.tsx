import { useState, useEffect, useCallback } from 'react'
import type { ReactElement } from 'react'
import { Eye, EyeOff, Trash2, Upload, Check } from 'lucide-react'
import { invoke } from '@tauri-apps/api/core'
import { open } from '@tauri-apps/plugin-dialog'
import { useAppStore } from '../store/useAppStore'
import { createResume } from '../lib/db'

const BASE_STORY_KEY = 'base_story'
const GROQ_KEY = 'groq_api_key'

function SectionHeading({ children }: { children: string }): ReactElement {
  return (
    <h2 className="text-zinc-100 font-semibold text-sm mb-1">{children}</h2>
  )
}

export default function Settings(): ReactElement {
  const { resumes, loadAll, deleteResume: storeDeleteResume } = useAppStore()

  // Base story
  const [baseStory, setBaseStory] = useState<string>('')

  // Groq key
  const [apiKey, setApiKey] = useState<string>('')
  const [showKey, setShowKey] = useState<boolean>(false)
  const [keySaved, setKeySaved] = useState<boolean>(false)
  const [isTesting, setIsTesting] = useState<boolean>(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null)

  // Resume upload
  const [pendingPath, setPendingPath] = useState<string | null>(null)
  const [pendingFilename, setPendingFilename] = useState<string>('')
  const [pendingLabel, setPendingLabel] = useState<string>('')
  const [isSavingResume, setIsSavingResume] = useState<boolean>(false)

  // Load from localStorage on mount
  useEffect(() => {
    const story = localStorage.getItem(BASE_STORY_KEY) ?? ''
    const key = localStorage.getItem(GROQ_KEY) ?? ''
    setBaseStory(story)
    setApiKey(key)
  }, [])

  const handleBaseStoryChange = useCallback((val: string): void => {
    setBaseStory(val)
    localStorage.setItem(BASE_STORY_KEY, val)
  }, [])

  const handleSaveKey = useCallback((): void => {
    localStorage.setItem(GROQ_KEY, apiKey)
    setKeySaved(true)
    setTestResult(null)
    setTimeout(() => setKeySaved(false), 2000)
  }, [apiKey])

  const handleTestKey = useCallback(async (): Promise<void> => {
    const key = localStorage.getItem(GROQ_KEY) ?? ''
    if (!key) {
      setTestResult({ ok: false, msg: 'Save your API key first.' })
      return
    }
    setIsTesting(true)
    setTestResult(null)
    try {
      await invoke<boolean>('test_groq_key', { apiKey: key })
      setTestResult({ ok: true, msg: '✓ Connected' })
    } catch (err) {
      setTestResult({ ok: false, msg: String(err) })
    } finally {
      setIsTesting(false)
    }
  }, [])

  const handleUploadResume = useCallback(async (): Promise<void> => {
    const selected = await open({
      multiple: false,
      filters: [{ name: 'PDF', extensions: ['pdf'] }],
    })
    if (!selected || typeof selected !== 'string') return
    const parts = selected.split('/')
    const filename = parts[parts.length - 1] ?? selected
    setPendingPath(selected)
    setPendingFilename(filename)
    setPendingLabel(filename.replace(/\.pdf$/i, ''))
  }, [])

  const handleSaveResume = useCallback(async (): Promise<void> => {
    if (!pendingPath || !pendingLabel.trim()) return
    setIsSavingResume(true)
    try {
      await createResume({
        label: pendingLabel.trim(),
        filename: pendingFilename,
        path: pendingPath,
      })
      await loadAll()
      setPendingPath(null)
      setPendingFilename('')
      setPendingLabel('')
    } finally {
      setIsSavingResume(false)
    }
  }, [pendingPath, pendingFilename, pendingLabel, loadAll])

  const handleDeleteResume = useCallback(async (id: string): Promise<void> => {
    await storeDeleteResume(id)
  }, [storeDeleteResume])

  const handleExportCSV = useCallback(async (): Promise<void> => {
    const { applications } = useAppStore.getState()
    const headers = 'id,company,role,stage,url,deadline,applied_at,notes'
    const rows = applications.map((a) =>
      [
        a.id,
        `"${a.company.replace(/"/g, '""')}"`,
        `"${a.role.replace(/"/g, '""')}"`,
        a.stage,
        a.url ?? '',
        a.deadline ?? '',
        a.applied_at ?? '',
        `"${a.notes.replace(/"/g, '""')}"`,
      ].join(',')
    )
    const content = [headers, ...rows].join('\n')
    await invoke<void>('save_csv', { content })
  }, [])

  return (
    <div className="h-full overflow-y-auto p-8">
      <h1 className="text-zinc-100 text-lg font-semibold mb-8">Settings</h1>

      <div className="max-w-2xl space-y-10">
        {/* Section 1: Base story */}
        <section>
          <SectionHeading>Your base story</SectionHeading>
          <p className="text-zinc-400 text-xs mb-3">
            This is the raw material for AI-generated cover letters.
          </p>
          <textarea
            value={baseStory}
            onChange={(e) => handleBaseStoryChange(e.target.value)}
            rows={8}
            placeholder="Write 3–5 paragraphs about your background, skills, and what you're looking for. This is the raw material for AI-generated cover letters. Be specific. Include projects, languages, and what kind of work excites you."
            className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-zinc-100 text-sm placeholder:text-zinc-600 resize-y focus:outline-none focus:border-zinc-500"
          />
          <p className="text-zinc-600 text-xs mt-1 text-right">
            {baseStory.length} characters
          </p>
        </section>

        {/* Section 2: Groq API key */}
        <section>
          <SectionHeading>Groq API key</SectionHeading>
          <p className="text-zinc-400 text-xs mb-3">
            Used for AI cover letter generation. Get your key at{' '}
            <span className="text-sky-400">console.groq.com</span>.
          </p>
          <div className="flex gap-2 items-center">
            <div className="relative flex-1">
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="gsk_..."
                className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-zinc-100 text-sm placeholder:text-zinc-600 pr-10 focus:outline-none focus:border-zinc-500"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200"
              >
                {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <button
              onClick={handleSaveKey}
              className="px-3 py-2 rounded bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-sm font-medium transition-colors flex items-center gap-1"
            >
              {keySaved ? <Check size={14} /> : null}
              {keySaved ? 'Saved' : 'Save'}
            </button>
            <button
              onClick={() => { void handleTestKey() }}
              disabled={isTesting}
              className="px-3 py-2 rounded bg-zinc-800 border border-zinc-700 hover:bg-zinc-700 text-zinc-200 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isTesting ? 'Testing…' : 'Test connection'}
            </button>
          </div>
          {testResult && (
            <p className={`text-xs mt-2 ${testResult.ok ? 'text-emerald-400' : 'text-red-400'}`}>
              {testResult.msg}
            </p>
          )}
        </section>

        {/* Section 3: Resumes */}
        <section>
          <SectionHeading>Resumes</SectionHeading>
          <p className="text-zinc-400 text-xs mb-3">
            Upload PDF resumes to attach to applications.
          </p>

          {resumes.length > 0 && (
            <div className="mb-3 space-y-2">
              {resumes.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between bg-zinc-800 border border-zinc-700 rounded px-3 py-2"
                >
                  <div>
                    <p className="text-zinc-100 text-sm font-medium">{r.label}</p>
                    <p className="text-zinc-500 text-xs font-mono">{r.filename}</p>
                  </div>
                  <button
                    onClick={() => { void handleDeleteResume(r.id) }}
                    className="text-zinc-500 hover:text-red-400 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {pendingPath && (
            <div className="mb-3 bg-zinc-800 border border-zinc-700 rounded px-3 py-2 space-y-2">
              <p className="text-zinc-400 text-xs font-mono">{pendingFilename}</p>
              <input
                type="text"
                value={pendingLabel}
                onChange={(e) => setPendingLabel(e.target.value)}
                placeholder="Label (e.g. SWE Intern Resume)"
                className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1.5 text-zinc-100 text-sm placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => { void handleSaveResume() }}
                  disabled={isSavingResume || !pendingLabel.trim()}
                  className="px-3 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSavingResume ? 'Saving…' : 'Save'}
                </button>
                <button
                  onClick={() => { setPendingPath(null); setPendingFilename(''); setPendingLabel('') }}
                  className="px-3 py-1.5 rounded bg-zinc-700 hover:bg-zinc-600 text-zinc-200 text-sm font-medium transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <button
            onClick={() => { void handleUploadResume() }}
            className="flex items-center gap-2 px-3 py-2 rounded bg-zinc-800 border border-zinc-700 hover:bg-zinc-700 text-zinc-200 text-sm font-medium transition-colors"
          >
            <Upload size={14} />
            Upload resume
          </button>
        </section>

        {/* Section 4: Export CSV */}
        <section>
          <SectionHeading>Export data</SectionHeading>
          <p className="text-zinc-400 text-xs mb-3">
            Download all applications as a CSV file to your Downloads folder.
          </p>
          <button
            onClick={() => { void handleExportCSV() }}
            className="px-3 py-2 rounded bg-zinc-800 border border-zinc-700 hover:bg-zinc-700 text-zinc-200 text-sm font-medium transition-colors"
          >
            Export to CSV
          </button>
        </section>
      </div>
    </div>
  )
}
