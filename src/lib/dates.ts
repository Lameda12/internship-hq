export function addBusinessDays(date: Date, days: number): Date {
  const result = new Date(date)
  let added = 0
  while (added < days) {
    result.setDate(result.getDate() + 1)
    const dow = result.getDay()
    if (dow !== 0 && dow !== 6) added++
  }
  return result
}

export function daysUntil(isoDate: string): number {
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const target = new Date(isoDate)
  target.setHours(0, 0, 0, 0)
  return Math.round((target.getTime() - now.getTime()) / 86_400_000)
}

export function daysSince(isoDate: string): number {
  return -daysUntil(isoDate)
}

export function formatDeadline(isoDate: string): string {
  const d = daysUntil(isoDate)
  if (d < 0) return 'OVERDUE'
  if (d === 0) return 'DUE TODAY'
  if (d === 1) return 'DUE IN 1 DAY'
  if (d < 7) return `DUE IN ${d} DAYS`
  const weeks = Math.round(d / 7)
  if (weeks === 1) return 'DUE IN 1 WEEK'
  return `DUE IN ${weeks} WEEKS`
}

export function deadlineColorClass(isoDate: string): string {
  const d = daysUntil(isoDate)
  if (d < 2) return 'text-red-400 font-semibold'
  if (d < 5) return 'text-amber-400'
  if (d < 14) return 'text-zinc-300'
  return 'text-zinc-500'
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}
