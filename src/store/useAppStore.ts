import { create } from 'zustand'
import type { Application, Resume, FollowUpWithApp } from '../types'
import {
  getApplications,
  createApplication,
  updateApplication,
  deleteApplication,
  getResumes,
  deleteResume,
  getFollowUpsDue,
  type CreateApplicationInput,
  type UpdateApplicationInput,
} from '../lib/db'

export type ActiveView = 'pipeline' | 'deadlines' | 'covers' | 'analytics' | 'settings'

interface AppStore {
  applications: Application[]
  resumes: Resume[]
  followUpsDue: FollowUpWithApp[]
  selectedApp: Application | null
  isModalOpen: boolean
  activeView: ActiveView
  isLoading: boolean
  error: string | null

  setActiveView: (view: ActiveView) => void
  openModal: (app?: Application) => void
  closeModal: () => void

  loadAll: () => Promise<void>
  addApp: (data: CreateApplicationInput) => Promise<string>
  updateApp: (id: string, data: UpdateApplicationInput) => Promise<void>
  deleteApp: (id: string) => Promise<void>
  deleteResume: (id: string) => Promise<void>
  refreshFollowUps: () => Promise<void>
}

export const useAppStore = create<AppStore>((set, get) => ({
  applications: [],
  resumes: [],
  followUpsDue: [],
  selectedApp: null,
  isModalOpen: false,
  activeView: 'pipeline',
  isLoading: false,
  error: null,

  setActiveView: (view) => set({ activeView: view }),

  openModal: (app) => set({ selectedApp: app ?? null, isModalOpen: true }),
  closeModal: () => set({ isModalOpen: false, selectedApp: null }),

  loadAll: async () => {
    set({ isLoading: true, error: null })
    try {
      const [applications, resumes, followUpsDue] = await Promise.all([
        getApplications(),
        getResumes(),
        getFollowUpsDue(),
      ])
      set({ applications, resumes, followUpsDue, isLoading: false })
    } catch (err) {
      set({ error: String(err), isLoading: false })
    }
  },

  addApp: async (data) => {
    const id = await createApplication(data)
    const apps = await getApplications()
    set({ applications: apps })
    return id
  },

  updateApp: async (id, data) => {
    await updateApplication(id, data)
    const apps = await getApplications()
    set({ applications: apps })
    await get().refreshFollowUps()
  },

  deleteApp: async (id) => {
    await deleteApplication(id)
    const apps = await getApplications()
    set({ applications: apps })
    await get().refreshFollowUps()
  },

  deleteResume: async (id) => {
    await deleteResume(id)
    const resumes = await getResumes()
    set({ resumes })
  },

  refreshFollowUps: async () => {
    const followUpsDue = await getFollowUpsDue()
    set({ followUpsDue })
  },
}))
