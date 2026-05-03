import { useEffect, type ReactElement } from 'react'
import Layout from './components/Layout'
import { initDB } from './lib/db'
import { useAppStore } from './store/useAppStore'

function App(): ReactElement {
  const loadAll = useAppStore((s) => s.loadAll)
  const isLoading = useAppStore((s) => s.isLoading)
  const openModal = useAppStore((s) => s.openModal)

  useEffect(() => {
    initDB()
      .then(() => loadAll())
      .catch((_err) => { /* DB init failed silently */ })
  }, [loadAll])

  useEffect(() => {
    const handler = (e: KeyboardEvent): void => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'n') {
        e.preventDefault()
        openModal()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [openModal])

  if (isLoading) {
    return (
      <div className="flex h-screen bg-zinc-950 items-center justify-center">
        <p className="text-zinc-500 font-mono text-sm">loading...</p>
      </div>
    )
  }

  return <Layout />
}

export default App
