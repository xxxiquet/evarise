export const statuses = ['К выполнению', 'В работе', 'Готово'] as const
export type Status = typeof statuses[number]
export type Fields = {
  title: string
  description: string
  due: string | null
  status: Status
}
export type Task = Fields & { id: string }

export const blank: Fields = { title: '', description: '', due: null, status: 'К выполнению' }

export function validFields(value: unknown): value is Fields {
  if (!value || typeof value !== 'object') return false
  const { title, description, due, status } = value as Fields
  return typeof title === 'string' && !!title.trim() && typeof description === 'string'
    && statuses.includes(status) && (due === null || isDate(due))
}

function isDate(value: string) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

// Срок - календарная дата. Только часы устройства определяют, какое сегодня число.
export function localDay(now = new Date(), offset = 0) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 12)
  const pad = (n: number) => String(n).padStart(2, '0')
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-')
}

export const groups = ['Просрочено', 'Сегодня', 'Завтра', 'Позже', 'Без срока', 'Готово'] as const

export function agenda(tasks: Task[], now: Date) {
  const today = localDay(now)
  const tomorrow = localDay(now, 1)
  function group(task: Task) {
    if (task.status === 'Готово') return 'Готово'
    if (!task.due) return 'Без срока'
    if (task.due < today) return 'Просрочено'
    if (task.due === today) return 'Сегодня'
    if (task.due === tomorrow) return 'Завтра'
    return 'Позже'
  }
  return groups.map(label => ({
    label,
    tasks: tasks.filter(task => group(task) === label)
      .sort((a, b) => (a.due ?? 'z').localeCompare(b.due ?? 'z'))
  })).filter(section => section.tasks.length)
}
