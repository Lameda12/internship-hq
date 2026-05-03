import Database from '@tauri-apps/plugin-sql'
import type { Application, Resume, FollowUp, FollowUpWithApp, Stage } from '../types'

let db: Database | null = null

async function getDB(): Promise<Database> {
  if (!db) {
    db = await Database.load('sqlite:internship-hq.db')
  }
  return db
}

export async function initDB(): Promise<void> {
  const conn = await getDB()

  await conn.execute(`
    CREATE TABLE IF NOT EXISTS applications (
      id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
      company     TEXT NOT NULL,
      role        TEXT NOT NULL,
      stage       TEXT NOT NULL DEFAULT 'saved',
      url         TEXT,
      deadline    TEXT,
      applied_at  TEXT,
      resume_id   TEXT,
      notes       TEXT DEFAULT '',
      jd_text     TEXT DEFAULT '',
      sort_order  INTEGER DEFAULT 0,
      created_at  TEXT DEFAULT (datetime('now')),
      updated_at  TEXT DEFAULT (datetime('now'))
    )
  `)

  await conn.execute(`
    CREATE TABLE IF NOT EXISTS resumes (
      id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
      label       TEXT NOT NULL,
      filename    TEXT NOT NULL,
      path        TEXT NOT NULL,
      created_at  TEXT DEFAULT (datetime('now'))
    )
  `)

  await conn.execute(`
    CREATE TABLE IF NOT EXISTS follow_ups (
      id              TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
      application_id  TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
      due_at          TEXT NOT NULL,
      sent_at         TEXT,
      note            TEXT DEFAULT '',
      created_at      TEXT DEFAULT (datetime('now'))
    )
  `)
}

export async function getApplications(): Promise<Application[]> {
  const conn = await getDB()
  return conn.select<Application[]>(
    'SELECT * FROM applications ORDER BY sort_order ASC, created_at ASC'
  )
}

export interface CreateApplicationInput {
  company: string
  role: string
  stage?: Stage
  url?: string | null
  deadline?: string | null
  applied_at?: string | null
  resume_id?: string | null
  notes?: string
  jd_text?: string
  sort_order?: number
}

export async function createApplication(data: CreateApplicationInput): Promise<string> {
  const conn = await getDB()
  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 16)
  await conn.execute(
    `INSERT INTO applications (id, company, role, stage, url, deadline, applied_at, resume_id, notes, jd_text, sort_order)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [
      id,
      data.company,
      data.role,
      data.stage ?? 'saved',
      data.url ?? null,
      data.deadline ?? null,
      data.applied_at ?? null,
      data.resume_id ?? null,
      data.notes ?? '',
      data.jd_text ?? '',
      data.sort_order ?? 0,
    ]
  )
  return id
}

export interface UpdateApplicationInput {
  company?: string
  role?: string
  stage?: Stage
  url?: string | null
  deadline?: string | null
  applied_at?: string | null
  resume_id?: string | null
  notes?: string
  jd_text?: string
  sort_order?: number
}

export async function updateApplication(id: string, data: UpdateApplicationInput): Promise<void> {
  const conn = await getDB()
  const fields = Object.entries(data)
    .map(([k], i) => `${k} = $${i + 2}`)
    .join(', ')
  const values = Object.values(data)
  await conn.execute(
    `UPDATE applications SET ${fields}, updated_at = datetime('now') WHERE id = $1`,
    [id, ...values]
  )
}

export async function deleteApplication(id: string): Promise<void> {
  const conn = await getDB()
  await conn.execute('DELETE FROM applications WHERE id = $1', [id])
}

export async function getResumes(): Promise<Resume[]> {
  const conn = await getDB()
  return conn.select<Resume[]>('SELECT * FROM resumes ORDER BY created_at ASC')
}

export async function createResume(data: Omit<Resume, 'id' | 'created_at'>): Promise<string> {
  const conn = await getDB()
  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 16)
  await conn.execute(
    'INSERT INTO resumes (id, label, filename, path) VALUES ($1, $2, $3, $4)',
    [id, data.label, data.filename, data.path]
  )
  return id
}

export async function deleteResume(id: string): Promise<void> {
  const conn = await getDB()
  await conn.execute('DELETE FROM resumes WHERE id = $1', [id])
}

export async function getFollowUpsDue(): Promise<FollowUpWithApp[]> {
  const conn = await getDB()
  return conn.select<FollowUpWithApp[]>(
    `SELECT f.*, a.company, a.role, a.applied_at
     FROM follow_ups f
     JOIN applications a ON a.id = f.application_id
     WHERE f.due_at <= date('now') AND f.sent_at IS NULL
     ORDER BY f.due_at ASC`
  )
}

export async function createFollowUp(
  applicationId: string,
  dueAt: string,
  note?: string
): Promise<string> {
  const conn = await getDB()
  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 16)
  await conn.execute(
    'INSERT INTO follow_ups (id, application_id, due_at, note) VALUES ($1, $2, $3, $4)',
    [id, applicationId, dueAt, note ?? '']
  )
  return id
}

export async function updateFollowUp(
  id: string,
  data: { sent_at?: string | null; note?: string; due_at?: string }
): Promise<void> {
  const conn = await getDB()
  const fields = Object.entries(data)
    .map(([k], i) => `${k} = $${i + 2}`)
    .join(', ')
  const values = Object.values(data)
  await conn.execute(`UPDATE follow_ups SET ${fields} WHERE id = $1`, [id, ...values])
}

export async function getFollowUpsForApp(applicationId: string): Promise<FollowUp[]> {
  const conn = await getDB()
  return conn.select<FollowUp[]>(
    'SELECT * FROM follow_ups WHERE application_id = $1 ORDER BY due_at ASC',
    [applicationId]
  )
}

export async function deleteFollowUp(id: string): Promise<void> {
  const conn = await getDB()
  await conn.execute('DELETE FROM follow_ups WHERE id = $1', [id])
}
