import { useId, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Plus, SlidersHorizontal, X } from 'lucide-react'
import { blank, localDay, statuses, type Fields, type Status, type Task } from './tasks.ts'

// Всплывающий слой остается внутри диалога редактора, но не обрезается его краями.
function usePopup() {
  const id = useId()
  const anchor = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)

  useLayoutEffect(() => {
    const popup = panel.current
    const field = anchor.current
    if (!open || !popup || !field) return
    popup.showPopover()
    const place = () => {
      const box = (field.querySelector('.date-field') ?? field).getBoundingClientRect()
      if (field.classList.contains('status-field')) popup.style.width = box.width + 'px'
      const width = document.documentElement.clientWidth
      const height = window.innerHeight
      const gap = 8
      const below = height - box.bottom - gap
      const above = box.top - gap
      const h = popup.offsetHeight
      const y = below >= h + gap || below >= above ? box.bottom + gap : box.top - gap - h
      popup.style.top = Math.max(gap, Math.min(y, height - h - gap)) + 'px'
      const x = box.left + popup.offsetWidth < width - gap ? box.left : box.right - popup.offsetWidth
      popup.style.left = Math.max(gap, Math.min(x, width - popup.offsetWidth - gap)) + 'px'
    }
    const dismiss = (event: Event) => {
      if (!field.contains(event.target as Node)) setOpen(false)
    }
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
      field.querySelector<HTMLElement>('select, input')?.focus({ preventScroll: true })
    }
    place()
    window.addEventListener('resize', place)
    document.addEventListener('scroll', place, true)
    document.addEventListener('pointerdown', dismiss, true)
    document.addEventListener('focusin', dismiss, true)
    document.addEventListener('keydown', escape, true)
    return () => {
      popup.hidePopover()
      window.removeEventListener('resize', place)
      document.removeEventListener('scroll', place, true)
      document.removeEventListener('pointerdown', dismiss, true)
      document.removeEventListener('focusin', dismiss, true)
      document.removeEventListener('keydown', escape, true)
    }
  }, [open])

  return { id, anchor, panel, open, setOpen }
}

type StatusProps = {
  value: Status
  onChange: (status: Status) => void
  compact?: boolean
  disabled?: boolean
}

export function StatusPicker({ value, onChange, compact, disabled }: StatusProps) {
  const { id, anchor, panel, open, setOpen } = usePopup()
  const current = statuses.indexOf(value)
  const [cursor, setCursor] = useState(current)
  const label = compact ? 'Статус задачи' : 'Статус'

  function toggle() {
    if (disabled) return
    anchor.current?.querySelector('select')?.focus({ preventScroll: true })
    setCursor(current)
    setOpen(!open)
  }
  function choose(next: Status) {
    setOpen(false)
    if (value !== next) onChange(next)
  }
  function keys(event: KeyboardEvent<HTMLSelectElement>) {
    const key = event.key
    if (key === 'Tab') return setOpen(false)
    if (!['ArrowDown', 'ArrowUp', 'Enter', ' ', 'Home', 'End', 'F4'].includes(key)) return
    event.preventDefault()
    if (key === 'Enter' || key === ' ') return open ? choose(statuses[cursor]) : toggle()
    if (event.altKey || key === 'F4') return toggle()
    const step = key === 'ArrowDown' ? 1 : -1
    const index = key === 'Home' ? 0 : key === 'End' ? statuses.length - 1 : (open ? cursor : current) + step
    if (statuses[index]) {
      if (open) setCursor(index)
      else choose(statuses[index])
    }
  }

  return <div ref={anchor} className={compact ? 'pill s' + current : 'status-field'}>
    <div className="status-trigger" onClick={toggle}>
      {!compact && <span className={'mark m' + current} />}
      <select aria-label={label} aria-expanded={open} aria-controls={open ? id : undefined}
        aria-activedescendant={open ? id + cursor : undefined} value={value} disabled={disabled}
        onKeyDown={keys} onChange={e => choose(e.target.value as Status)}>
        {statuses.map(s => <option key={s} aria-hidden={open}>{s}</option>)}
      </select>
      <ChevronDown size={compact ? 15 : 17} />
    </div>
    {open && <div ref={panel} id={id} className="popup status-menu" popover="manual" role="listbox" aria-label={label}>
      {statuses.map((s, i) => <button key={s} id={id + i} type="button" role="option" tabIndex={-1}
        aria-selected={s === value} className={cursor === i ? 'highlight' : ''}
        onPointerMove={() => setCursor(i)} onMouseDown={e => e.preventDefault()} onClick={() => choose(s)}>
        <span className={'mark m' + i} />{s}{value === s && <Check size={17} />}
      </button>)}
    </div>}
  </div>
}

const shortDate = (iso: string) => iso.split('-').reverse().join('.')
function parseDate(raw: string) {
  if (!raw) return null
  const iso = raw.includes('.') ? raw.split('.').reverse().join('-') : raw
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || iso.startsWith('0000')) return undefined
  const date = new Date(iso + 'T12:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(iso) ? iso : undefined
}

// Для сетки считаем дни от полудня. Переход на летнее время не меняет число.
function shiftDate(base: Date, days: number) {
  const date = new Date(base)
  date.setDate(date.getDate() + days)
  return date
}
function calendarKey(date: Date) {
  const year = date.getFullYear()
  if (year < 1 || year > 9999) return null
  return [String(year).padStart(4, '0'), String(date.getMonth()+1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

const monthTitle = new Intl.DateTimeFormat('ru', { month: 'long' })
const fullDate = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long', year: 'numeric' })

function Deadline({ text, onChange }: { text: string; onChange: (date: string) => void }) {
  const { id, anchor, panel, open, setOpen } = usePopup()
  const input = useRef<HTMLInputElement>(null)
  const value = parseDate(text)
  const [cursor, setCursor] = useState(new Date())
  const today = localDay()
  const first = shiftDate(cursor, 1 - cursor.getDate())
  const offset = (first.getDay() + 6) % 7
  const selected = calendarKey(cursor)
  const invalid = value === undefined

  function choose(date: string | null) {
    onChange(date ? shortDate(date) : '')
    setOpen(false)
    input.current?.focus({ preventScroll: true })
  }
  function show() {
    setCursor(new Date((value ?? today) + 'T12:00:00'))
    setOpen(true)
  }
  function changeMonth(step: number) {
    const date = new Date(first)
    date.setMonth(first.getMonth() + step)
    if (date.getFullYear() < 1 || date.getFullYear() > 9999) return
    const end = new Date(date)
    end.setMonth(end.getMonth() + 1, 0)
    const last = end.getDate()
    date.setDate(Math.min(cursor.getDate(), last))
    setCursor(date)
  }
  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key]
    if (!step && !['PageUp', 'PageDown'].includes(event.key)) return
    event.preventDefault()
    if (!step) return changeMonth(event.key === 'PageUp' ? -1 : 1)
    const next = shiftDate(cursor, step)
    if (calendarKey(next)) setCursor(next)
  }
  useLayoutEffect(() => {
    if (open) panel.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus({ preventScroll: true })
  }, [open, selected, panel])

  return <div ref={anchor} className="deadline">
    <label htmlFor={id}>Срок</label>
    <div className="date-field">
      <button type="button" aria-label="Открыть календарь" aria-expanded={open}
        onClick={() => open ? setOpen(false) : show()}><CalendarDays size={18} /></button>
      <input id={id} ref={input} value={text}
        placeholder="Выберите дату" autoComplete="off" aria-invalid={invalid}
        onClick={show} onChange={e => { onChange(e.target.value); setOpen(false) }}
        onBlur={() => { if (value) onChange(shortDate(value)) }}
        onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); show() } }} />
      {value || text ? <button className="icon" type="button" aria-label="Снять срок" onClick={() => choose(null)}><X /></button>
        : <ChevronDown size={17} onClick={show} />}
    </div>
    {invalid && <span role="alert">Укажите дату в формате ДД.ММ.ГГГГ</span>}
    {open && <div popover="manual" ref={panel} className="popup calendar" role="dialog" aria-label="Календарь">
      <div className="month">
        <b aria-live="polite">{monthTitle.format(first)} {first.getFullYear()}</b>
        <button type="button" aria-label="Предыдущий месяц" onClick={() => changeMonth(-1)}><ChevronLeft size={18}/></button>
        <button type="button" aria-label="Следующий месяц" onClick={() => changeMonth(1)}><ChevronRight size={18}/></button>
      </div>
      <div className="days" onKeyDown={navigate}>
        {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(day => <span key={day}>{day}</span>)}
        {Array.from({ length: 42 }, (_, i) => {
          const date = shiftDate(first, i - offset)
          const iso = calendarKey(date)
          if (!iso) return <span key={i} />
          return <button type="button" key={iso} aria-label={fullDate.format(date)} tabIndex={iso === selected ? 0 : -1}
            aria-current={today === iso ? 'date' : undefined} aria-pressed={value === iso}
            className={date.getMonth() === first.getMonth() ? '' : 'outside'}
            onClick={() => choose(iso)}>{date.getDate()}</button>
        })}
      </div>
      <div className="shortcuts">
        <button type="button" onClick={() => choose(today)}>Сегодня</button>
        <button type="button" onClick={() => choose(localDay(new Date(), 1))}>Завтра</button>
        <button type="button" onClick={() => choose(null)}>Без срока</button>
      </div>
    </div>}
  </div>
}

type EditorProps = {
  task?: Task
  busy: boolean
  save: (fields: Fields) => Promise<boolean>
  cancel?: () => void
}

export function Editor({ task, busy, save, cancel }: EditorProps) {
  const titleInput = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState<Fields>(task ?? blank)
  const [expanded, setExpanded] = useState(!!task)
  const [invalid, setInvalid] = useState(false)
  const [failed, setFailed] = useState(false)
  const { title, description, status } = draft
  const [dateText, setDateText] = useState(task?.due ? shortDate(task.due) : '')

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const due = parseDate(dateText)
    if (due === undefined) return setExpanded(true)
    if (!title.trim()) return setInvalid(true)
    setFailed(false)
    if (await save({ title: title.trim(), description, due, status })) {
      setDraft(blank)
      setDateText('')
      setExpanded(false)
    } else setFailed(true)
  }

  return <form className="editor" onSubmit={submit}>
    <div className="quick">
      {!task && <button type="button" className="plus" aria-label="Добавить задачу" disabled={busy}
        onClick={event => {
          if (event.detail > 1) return
          if (title.trim()) event.currentTarget.form?.requestSubmit()
          else titleInput.current?.focus()
        }}><Plus size={21} /></button>}
      <input ref={titleInput} autoFocus={!!task} aria-label="Название" placeholder="Новая задача" value={title}
        aria-invalid={invalid} onChange={e => { setInvalid(false); setDraft({ ...draft, title: e.target.value }) }} />
      {!task && <>
        <button type="button" className="icon" title="Описание, срок и статус" aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}><SlidersHorizontal /></button>
        <button className="primary" disabled={busy}
          onClick={e => { if (e.detail > 1) e.preventDefault() }}>Добавить</button>
      </>}
    </div>
    {invalid && <p role="alert">Введите название задачи.</p>}
    {expanded && <div className="details">
      <label>Описание
        <textarea aria-label="Описание" rows={4} value={description} placeholder="Добавьте подробности"
          onChange={e => setDraft({ ...draft, description: e.target.value })} />
      </label>
      <div className="fields">
        <Deadline text={dateText} onChange={setDateText} />
        <div>
          <label>Статус</label>
          <StatusPicker value={status} onChange={status => setDraft({ ...draft, status })} />
        </div>
      </div>
    </div>}
    {failed && <p role="alert">Не удалось сохранить задачу. Проверьте данные и соединение. Повторите попытку.</p>}
    {task && <div className="actions">
      <button type="button" disabled={busy} onClick={cancel}>Отмена</button>
      <button className="primary" disabled={busy}>Сохранить</button>
    </div>}
  </form>
}
