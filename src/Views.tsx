import { StatusPicker } from './Editor.tsx'
import { useState } from 'react'
import { CalendarDays, Check, ClipboardList, GripVertical, Trash2 } from 'lucide-react'
import { agenda, localDay, statuses, type Status, type Task } from './tasks.ts'

type Actions = {
  busy: boolean
  edit: (task: Task) => void
  remove: (task: Task) => void
  status: (task: Task, next: Status) => void
}
type Props = Actions & { tasks: Task[]; board: boolean; now: Date }

function Card({ task, board, today, busy, edit, remove, status }: Actions & { task: Task; board: boolean; today: string }) {
  const done = task.status === 'Готово'
  const toggle = done ? 'Вернуть в работу' : 'Завершить'
  return <article className={done ? 'card done' : 'card'} draggable={board && !busy}
    onDragStart={e => {
      e.dataTransfer.effectAllowed = 'move'
      e.dataTransfer.setData('application/x-task', task.id)
    }}>
    <button className="toggle" aria-label={toggle} title={toggle} disabled={busy}
      onClick={() => status(task, done ? 'В работе' : 'Готово')}><span><Check size={14} /></span></button>
    <button className="content" onClick={() => edit(task)} disabled={busy}>
      <strong>{task.title}</strong>
      {task.description && <span>{task.description}</span>}
    </button>
    {board && <GripVertical className="grip" size={17} />}
    {task.due && <time dateTime={task.due} className={!done && task.due < today ? 'late' : ''}>
      <CalendarDays size={15} />{task.due.split('-').reverse().join('.')}
    </time>}
    <StatusPicker compact value={task.status} disabled={busy} onChange={next => status(task, next)} />
    <button className="icon delete" title="Удалить задачу" disabled={busy} onClick={() => remove(task)}><Trash2 /></button>
  </article>
}

export function Views({ tasks, board, now, ...actions }: Props) {
  const [target, setTarget] = useState('')
  const sections = board
    ? statuses.map(label => ({ label, tasks: tasks.filter(task => task.status === label) }))
    : agenda(tasks, now)

  if (!board && !tasks.length) return <div className="empty">
    <ClipboardList size={40} /><h2>Пока нет задач</h2>
    <p>Введите название выше и нажмите Enter.</p>
  </div>

  return <div className="sections" onDragEnd={() => setTarget('')}>
    {sections.map(section => <section key={section.label} aria-label={section.label}
      className={target === section.label ? 'over' : ''}
      onDragOver={e => {
        if (board && e.dataTransfer.types.includes('application/x-task')) {
          e.preventDefault()
          setTarget(section.label)
        }
      }}
      onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setTarget('') }}
      onDrop={e => {
        e.preventDefault()
        setTarget('')
        const id = e.dataTransfer.getData('application/x-task')
        const task = tasks.find(t => t.id === id)
        if (board && task && task.status !== section.label) actions.status(task, section.label as Status)
      }}>
      <h2 className={section.label === 'Просрочено' ? 'late' : ''}>
        {section.label}<small>{section.tasks.length}</small>
      </h2>
      {!section.tasks.length && <div className="placeholder">Нет задач</div>}
      {section.tasks.map(task => <Card key={task.id} task={task} board={board} today={localDay(now)} {...actions} />)}
    </section>)}
  </div>
}
