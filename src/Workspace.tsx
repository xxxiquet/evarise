import { useEffect, useRef, useState } from 'react'
import { CalendarDays, Columns3, ListChecks, LogOut, Trash2, X } from 'lucide-react'
import { api, ApiError } from './api.ts'
import { Brand } from './Login.tsx'
import { Illustration } from './Illustration.tsx'
import { Editor } from './Editor.tsx'
import { Views } from './Views.tsx'
import { localDay, type Task } from './tasks.ts'

type Props = { email: string; onExit: (expired: boolean) => void }

export function Workspace({ email, onExit }: Props) {
  const [tasks, setTasks] = useState<Task[]>()
  const [board, setBoard] = useState(false)
  const [now, setNow] = useState(new Date())
  const [editing, setEditing] = useState<Task>()
  const [deleting, setDeleting] = useState<Task>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [offline, setOffline] = useState(!navigator.onLine)
  const dialog = useRef<HTMLDialogElement>(null)

  async function run(action: () => Promise<void>, failure: string) {
    if (busy) return false
    setBusy(true)
    setError('')
    try {
      await action()
      return true
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) onExit(true)
      else setError(failure)
      return false
    } finally { setBusy(false) }
  }

  function load() {
    void run(async () => setTasks(await api.list()), 'Не удалось загрузить задачи.')
  }

  useEffect(() => {
    load()
    function refresh() {
      const current = new Date()
      setNow(prev => localDay(prev) === localDay(current) ? prev : current)
      setOffline(!navigator.onLine)
    }
    const timer = setInterval(refresh, 1000)
    window.addEventListener('focus', refresh)
    window.addEventListener('online', refresh)
    window.addEventListener('offline', refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('online', refresh)
      window.removeEventListener('offline', refresh)
    }
  }, [])

  useEffect(() => {
    if (editing || deleting) dialog.current?.showModal()
    else dialog.current?.close()
  }, [editing, deleting])

  function closeDialog() {
    if (busy) return
    setEditing(undefined)
    setDeleting(undefined)
    setError('')
  }

  function confirmDelete(task: Task) {
    void run(async () => {
      await api.remove(task.id)
      setTasks(prev => prev?.filter(t => t.id !== task.id))
      setDeleting(undefined)
    }, 'Не удалось удалить задачу. Попробуйте снова.')
  }

  function replace(saved: Task) {
    setTasks(prev => prev?.map(t => t.id === saved.id ? saved : t))
  }

  return <>
    <header>
      <Brand />
      <nav aria-label="Представление">
        <button aria-pressed={!board} onClick={() => setBoard(false)}><ListChecks size={18} />Агенда</button>
        <button aria-pressed={board} onClick={() => setBoard(true)}><Columns3 size={17} />Канбан</button>
      </nav>
      <div className="account"><span>{email}</span>
        <button disabled={busy} onClick={() => run(async () => {
          await api.logout()
          onExit(false)
        }, 'Не удалось выйти. Попробуйте снова.')}><LogOut size={17} />Выйти</button>
      </div>
    </header>
    <main className={board ? 'workspace board' : 'workspace'}>
      <div className="panorama">
        <Illustration wide />
        <div className="today"><CalendarDays size={16} />
          <span>{now.toLocaleDateString('ru', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
        </div>
        <h1>Мои задачи</h1>
      </div>
      {offline && <p role="alert">Нет сети. Проверьте соединение.</p>}
      {!deleting && error && <p role="alert">{error} {!tasks && <button onClick={load}>Повторить</button>}</p>}
      {!tasks ? busy && <p>Загрузка задач…</p> : <>
        <Editor busy={busy} save={fields => run(async () => {
          const saved = await api.add(fields)
          setTasks(prev => [saved, ...prev!])
        }, '')} />
        <Views tasks={tasks} board={board} now={now} busy={busy} edit={setEditing}
          status={(task, status) => run(async () => {
            replace(await api.change(task.id, { status }))
          }, 'Не удалось изменить статус. Повторите попытку.')}
          remove={task => { setError(''); setDeleting(task) }} />
      </>}
    </main>
    <dialog ref={dialog} className={deleting ? 'confirm-delete' : undefined}
      onCancel={event => { event.preventDefault(); closeDialog() }}
      aria-labelledby={deleting ? 'delete-title' : 'edit-title'}
      aria-describedby={deleting ? 'delete-task delete-warning' : undefined}>
      {deleting && <>
        <div className="dialog-head">
          <span className="trash-icon"><Trash2 size={20} /></span>
          <h2 id="delete-title">Удалить задачу?</h2>
        </div>
        <strong id="delete-task">{deleting.title}</strong>
        <p id="delete-warning">Отменить удаление будет нельзя.</p>
        {error && <p role="alert">{error}</p>}
        <div className="actions">
          <button disabled={busy} onClick={closeDialog}>Отмена</button>
          <button className="primary" disabled={busy} onClick={() => confirmDelete(deleting)}>
            {busy ? 'Удаление…' : 'Удалить'}
          </button>
        </div>
      </>}
      {editing && <>
        <div className="dialog-head"><h2 id="edit-title">Изменить задачу</h2>
          <button className="icon" aria-label="Закрыть" disabled={busy} onClick={() => setEditing(undefined)}><X /></button>
        </div>
        <Editor task={editing} busy={busy} cancel={() => setEditing(undefined)}
          save={fields => run(async () => {
            replace(await api.change(editing.id, fields))
            setEditing(undefined)
          }, '')} />
      </>}
    </dialog>
  </>
}
