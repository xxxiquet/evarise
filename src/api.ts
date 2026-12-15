import type { Fields, Task } from './tasks.ts'

export type Session = { email: string; expiresAt: string }
export class ApiError extends Error {
  status: number
  constructor(status: number) {
    super()
    this.status = status
  }
}

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch('/api/' + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000)
  })
  if (!response.ok) throw new ApiError(response.status)
  return response.json()
}

export const api = {
  session: () => request<Session | null>('session'),
  login: (register: boolean, email: string, password: string, rememberMe: boolean) =>
    request('auth/' + (register ? 'sign-up' : 'sign-in') + '/email', 'POST', { email, password, rememberMe }),
  logout: () => request('auth/sign-out', 'POST', {}),
  list: () => request<Task[]>('tasks'),
  add: (fields: Fields) => request<Task>('tasks', 'POST', fields),
  change: (id: string, fields: Partial<Fields>) => request<Task>('tasks/' + id, 'PATCH', fields),
  remove: (id: string) => request('tasks/' + id, 'DELETE')
}
