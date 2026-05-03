export type Stage = 'saved' | 'applied' | 'interview' | 'offer' | 'rejected' | 'ghosted'

export interface Application {
  id: string
  company: string
  role: string
  stage: Stage
  url: string | null
  deadline: string | null
  applied_at: string | null
  resume_id: string | null
  notes: string
  jd_text: string
  sort_order: number
  created_at: string
  updated_at: string
}

export interface Resume {
  id: string
  label: string
  filename: string
  path: string
  created_at: string
}

export interface FollowUp {
  id: string
  application_id: string
  due_at: string
  sent_at: string | null
  note: string
  created_at: string
}

export interface FollowUpWithApp extends FollowUp {
  company: string
  role: string
  applied_at: string | null
}
