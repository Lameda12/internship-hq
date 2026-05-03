import { useState, useMemo, useCallback } from 'react'
import type { ReactElement } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { Copy, RefreshCw, AlertTriangle } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'

const BASE_STORY_KEY = 'base_story'
const GROQ_KEY = 'groq_api_key'

export default function CoverLetterGen(): ReactElement {
  const { applications } = useAppStore()

  const [selectedAppId, setSelectedAppId] = useState<string | null>(null)
  const [generatedText, setGeneratedText] = useState<string>('')
  const [isGenerating, setIsGenerating] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState<boolean>(false)

  const wordCount = useMemo((): number => {
    if (!generatedText.trim()) return 0
    return generatedText.trim().split(/\s+/).length
  }, [generatedText])

  const selectedApp = useMemo(
    () => applications.find((a) => a.id === selectedAppId) ?? null,
    [applications, selectedAppId]
  )

  const handleGenerate = useCallback(async (): Promise<void> => {
    const baseStory = localStorage.getItem(BASE_STORY_KEY) ?? ''
    const apiKey = localStorage.getItem(GROQ_KEY) ?? ''

    if (!baseStory.trim()) {
      setError('Write your base story in Settings before generating a cover letter.')
      return
    }
    if (!apiKey.trim()) {
      setError('Add your Groq API key in Settings to use AI features.')
      return
    }
    if (!selectedApp) {
      setError('Select an application first.')
      return
    }
    if (!selectedApp.jd_text.trim()) {
      setError('Paste the job description before generating.')
      return
    }

    setError(null)
    setIsGenerating(true)
    try {
      const result = await invoke<string>('generate_cover_letter', {
        baseStory,
        company: selectedApp.company,
        role: selectedApp.role,
        jdText: selectedApp.jd_text,
        apiKey,
      })
      setGeneratedText(result)
    } catch (err) {
      setError(String(err))
    } finally {
      setIsGenerating(false)
    }
  }, [selectedApp])

  const handleCopy = useCallback(async (): Promise<void> => {
    if (!generatedText) return
    await navigator.clipboard.writeText(generatedText)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [generatedText])

  const canGenerate = selectedAppId !== null && !isGenerating

  return (
    <div className="h-full flex overflow-hidden">
      {/* LEFT PANEL */}
      <div className="w-2/5 shrink-0 border-r border-zinc-700 flex flex-col overflow-y-auto p-6 space-y-6">
        <h1 className="text-zinc-100 text-lg font-semibold">Cover Letters</h1>

        {/* Application select */}
        <div>
          <label className="text-zinc-100 font-semibold text-sm mb-1 block">
            Select application
          </label>
          <select
            value={selectedAppId ?? ''}
            onChange={(e) => {
              setSelectedAppId(e.target.value || null)
              setError(null)
              setGeneratedText('')
            }}
            className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-zinc-100 text-sm focus:outline-none focus:border-zinc-500"
          >
            <option value="">— choose an application —</option>
            {applications.map((a) => (
              <option key={a.id} value={a.id}>
                {a.company} — {a.role}
              </option>
            ))}
          </select>
        </div>

        {/* JD preview */}
        {selectedApp && (
          <div>
            <label className="text-zinc-100 font-semibold text-sm mb-1 block">
              Job description
            </label>
            {selectedApp.jd_text.trim() ? (
              <div className="bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-zinc-400 text-xs max-h-48 overflow-y-auto whitespace-pre-wrap font-mono">
                {selectedApp.jd_text}
              </div>
            ) : (
              <div className="flex items-start gap-2 bg-amber-950/30 border border-amber-700/40 rounded px-3 py-2">
                <AlertTriangle size={14} className="text-amber-400 mt-0.5 shrink-0" />
                <p className="text-amber-400 text-xs">
                  No job description. Open this application and paste the JD before generating.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-start gap-2 bg-red-950/30 border border-red-700/40 rounded px-3 py-2">
            <AlertTriangle size={14} className="text-red-400 mt-0.5 shrink-0" />
            <p className="text-red-400 text-xs">{error}</p>
          </div>
        )}

        {/* Generate button */}
        <button
          onClick={() => { void handleGenerate() }}
          disabled={!canGenerate}
          className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-sm font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isGenerating ? (
            <>
              <RefreshCw size={14} className="animate-spin" />
              Generating…
            </>
          ) : (
            'Generate cover letter'
          )}
        </button>
      </div>

      {/* RIGHT PANEL */}
      <div className="flex-1 flex flex-col overflow-hidden p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-zinc-100 font-semibold text-sm">Generated cover letter</h2>
          {generatedText && (
            <span className="text-zinc-500 text-xs font-mono">{wordCount} words</span>
          )}
        </div>

        <textarea
          value={generatedText}
          onChange={(e) => setGeneratedText(e.target.value)}
          placeholder="Your cover letter will appear here. Select an application and click Generate."
          className="flex-1 bg-zinc-800 border border-zinc-700 rounded px-4 py-3 text-zinc-100 text-sm placeholder:text-zinc-600 resize-none focus:outline-none focus:border-zinc-500 leading-relaxed"
        />

        {generatedText && (
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => { void handleCopy() }}
              className="flex items-center gap-2 px-3 py-2 rounded bg-zinc-800 border border-zinc-700 hover:bg-zinc-700 text-zinc-200 text-sm font-medium transition-colors"
            >
              <Copy size={14} />
              {copied ? 'Copied!' : 'Copy to clipboard'}
            </button>
            <button
              onClick={() => { void handleGenerate() }}
              disabled={!canGenerate}
              className="flex items-center gap-2 px-3 py-2 rounded bg-zinc-800 border border-zinc-700 hover:bg-zinc-700 text-zinc-200 text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <RefreshCw size={14} />
              Regenerate
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
