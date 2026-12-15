import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { api, type Session } from './api.ts'
import { Login } from './Login.tsx'
import { Workspace } from './Workspace.tsx'
import './styles.css'

const accountEvents = new BroadcastChannel('tracker-account')

function App() {
  const [session, setSession] = useState<Session | null>()
  const [message, setMessage] = useState('')
  const [failed, setFailed] = useState(false)

  function endSession(expired: boolean) {
    if (!expired) accountEvents.postMessage('logout')
    setSession(null)
    setMessage(expired ? 'Сеанс завершен. Войдите снова.' : '')
  }

  async function load() {
    setFailed(false)
    setSession(undefined)
    try { setSession(await api.session()) }
    catch { setFailed(true) }
  }

  useEffect(() => {
    void load()
    function restored(event: PageTransitionEvent) {
      if (event.persisted) void load()
    }
    window.addEventListener('pageshow', restored)
    accountEvents.onmessage = () => endSession(true)
    return () => {
      accountEvents.onmessage = null
      window.removeEventListener('pageshow', restored)
    }
  }, [])

  useEffect(() => {
    if (!session) return
    const timer = setTimeout(() => endSession(true), Date.parse(session.expiresAt) - Date.now())
    async function check() {
      if (document.hidden) return
      try {
        const current = await api.session()
        if (current?.email !== session?.email) endSession(true)
      } catch { /* При потере связи оставляем открытый черновик. */ }
    }
    document.addEventListener('visibilitychange', check)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [session])

  if (failed) return <main className="notice">Не удалось проверить вход. <button onClick={load}>Повторить</button></main>
  if (session === undefined) return <main className="notice">Загрузка…</main>
  if (session === null) return <Login onLogin={load} message={message} />
  return <Workspace email={session.email} onExit={endSession} />
}

createRoot(document.getElementById('root')!).render(<App />)
