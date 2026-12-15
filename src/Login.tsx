import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, CalendarDays, Check, CheckCheck, CircleHelp, Eye, EyeOff, LockKeyhole, Mail, Plus, SlidersHorizontal, X } from 'lucide-react'
import { api, ApiError } from './api.ts'
import { Illustration } from './Illustration.tsx'

const appName = 'Evarise'
document.title = appName + ' - Мои задачи'

// Регистрация сразу открывает первый сеанс. Сигнал нужен только до появления шапки.
let welcomePending = false

export function Brand({ poster = false }: { poster?: boolean }) {
  const [showGuide, setShowGuide] = useState(false)
  useEffect(() => {
    if (!poster && welcomePending) {
      welcomePending = false
      setShowGuide(true)
    }
  }, [poster])

  return <>
    <div className="brand">
      <span><CheckCheck strokeWidth={2.6} /></span>{appName}
      {!poster && <button className="icon guide-help" title="Как пользоваться трекером"
        aria-haspopup="dialog" onClick={() => setShowGuide(true)}><CircleHelp /></button>}
    </div>
    {showGuide && <Guide close={() => setShowGuide(false)} />}
  </>
}

const steps = [
  {
    title: `Добро пожаловать в ${appName}!`,
    text: 'Это ваш личный список задач. За четыре шага вы узнаете, как им пользоваться. Учебная задача останется только в этом окне.'
  },
  {
    title: 'Добавьте задачу',
    text: 'Введите название и нажмите плюс, "Добавить" или Enter. Здесь название уже есть. Нажмите плюс.'
  },
  {
    title: 'Выберите срок',
    text: 'В агенде задачи разбиты по срокам. Кнопка с ползунками открывает детали задачи. Выберите "Завтра".'
  },
  {
    title: 'Смените статус',
    text: 'Канбан показывает те же задачи по статусам. Перетащите карточку или выберите статус. Здесь нажмите "В работе".'
  },
  {
    title: 'Завершите задачу',
    text: 'Нажмите кружок слева. Задача перейдет в "Готово" в обоих видах. Повторное нажатие вернет ее в работу.'
  }
]

function Guide({ close }: { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [step, setStep] = useState(0)
  const last = step === steps.length - 1

  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

  function finish() {
    dialog.current?.close()
    close()
  }

  return <dialog ref={dialog} className="guide" aria-labelledby="guide-title"
    onCancel={event => { event.preventDefault(); finish() }}>
    <div className="guide-cover">
      <svg viewBox="0 0 500 130" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <circle cx="324" cy="65" r="42" fill="#ff6337"/>
        <path fill="#fff9e7" d="M226 67h163l-34-5q-9-8-25-5-16-14-40 0l-23 5z"/>
        <path fill="#87b3c0" d="M0 86l48-15 58 19 30-7 72 21 90-17 48 5 59-30 35 13 60-21v76H0z"/>
        <path fill="#41768c" d="M55 130l80-39 31-9 29-28 18 3 32-36 22 19 18 27 26 9 67 54Z"/>
        <path fill="#fff9e7" d="M166 82l29-28 18 3 32-36 22 19 18 27-25-18 6 13-21-25-17 27 7-18-20 26-17-6z"/>
        <path fill="#26675f" d="M0 85q78 0 189 38l150-24 87-10 74-17v58H0z"/>
        <path fill="#153f39" d="M0 103l68 11 8-37 8 39 11-24 5 24 76 14h324V96l-53 9-8-42-12 45-9-27-7 31-97 18H0z"/>
        <path d="M49 113Q66 69 117 72T190 49L242 19" stroke="#163933" strokeWidth="1.8" strokeDasharray="3 6" strokeLinecap="round" fill="none"/>
        <circle cx="49" cy="113" r="5" fill="white" stroke="#cb4422" strokeWidth="3"/>
        <path d="M245 23V4" stroke="#163933" strokeWidth="2"/>
        <path d="M246 4l22 5-22 6z" fill="#cb4422"/>
      </svg>
      <button className="icon" aria-label="Закрыть знакомство" onClick={finish}><X /></button>
    </div>
    <div className="guide-body">
      <div className="guide-progress" aria-hidden="true">
        {steps.map((item, i) => <i key={item.title} className={i <= step ? 'passed' : ''} />)}
      </div>
      <div aria-live="polite" aria-atomic="true">
        <h2 id="guide-title">{steps[step].title}</h2>
        <p>{steps[step].text}</p>
      </div>
      {step > 0 && <Example key={step} step={step} />}
      <div className="guide-actions">
        {step === 0 ? <button onClick={finish}>Пропустить</button>
          : <button onClick={() => setStep(step - 1)}>Назад</button>}
        <button className="primary" onClick={() => last ? finish() : setStep(step + 1)}>
          {last ? 'К задачам' : step === 0 ? 'Попробовать' : 'Далее'} <ArrowRight size={17} />
        </button>
      </div>
    </div>
  </dialog>
}

// Учебная карточка меняется только внутри окна. Сервер здесь не вызывается.
function Example({ step }: { step: number }) {
  const [active, setActive] = useState(false)
  const title = 'Собрать рюкзак'
  const completed = step === 4 && active
  return <div className="example" aria-live="polite">
    {step === 2 && <div className="example-line">
      <SlidersHorizontal size={17} /> Срок
      <button aria-pressed={active} onClick={() => setActive(!active)}><CalendarDays size={15} /> Завтра</button>
    </div>}
    {step === 3 && <div className="example-line">
      <button aria-pressed={!active} onClick={() => setActive(false)}>К выполнению</button>
      <button aria-pressed={active} onClick={() => setActive(true)}>В работе</button>
    </div>}
    <div className="sample-task">
      {step === 1 && !active && <button className="plus" aria-label="Добавить пример" onClick={() => setActive(true)}><Plus size={21} /></button>}
      {step === 2 && <b>{active ? 'Завтра' : 'Без срока'}</b>}
      {step === 4 && <button className="sample-check" aria-label={active ? 'Вернуть пример в работу' : 'Завершить пример'}
        aria-pressed={active} onClick={() => setActive(!active)}>{active && <Check size={15} />}</button>}
      {completed ? <s>{title}</s> : title}
      {step === 1 && active && <em><Check size={16} /> Добавлено</em>}
      {step >= 3 && <em>{completed ? 'Готово' : step === 4 || active ? 'В работе' : 'К выполнению'}</em>}
    </div>
  </div>
}

export function Login({ onLogin, message }: { onLogin: () => void; message: string }) {
  const [register, setRegister] = useState(false)
  const [visible, setVisible] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(message)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const form = new FormData(event.currentTarget)
    setPending(true)
    setError('')
    try {
      await api.login(register, String(form.get('email')).trim(), String(form.get('password')), form.has('remember'))
      welcomePending = register
      onLogin()
    } catch (e) {
      if (!(e instanceof ApiError) || e.status >= 500) setError('Нет связи с сервером. Повторите попытку.')
      else if (e.status === 429) setError('Слишком много попыток. Попробуйте через минуту.')
      else setError(register ? 'Не удалось создать аккаунт. Проверьте данные или войдите.' : 'Неверная почта или пароль.')
    } finally {
      setPending(false)
    }
  }

  return <main className="login">
    <section className="poster">
      <Brand poster />
      <Illustration />
      <div className="slogan">Все задачи<br />на своих местах<span>.</span></div>
    </section>
    <section className="form-side">
      <form onSubmit={submit} key={String(register)}>
        <h1>{register ? 'Регистрация' : 'Вход'}</h1>
        <p>{register ? 'Создайте личный список задач' : 'Войдите, чтобы перейти к задачам'}</p>
        <label htmlFor="email">Электронная почта</label>
        <div className="field">
          <Mail size={19} />
          <input type="email" id="email" name="email" placeholder="name@example.com" autoComplete="email" maxLength={254} required />
        </div>
        <label htmlFor="password">Пароль</label>
        <div className="field">
          <LockKeyhole size={19} />
          <input id="password" name="password" placeholder={register ? 'Не менее 8 символов' : 'Введите пароль'}
            type={visible ? 'text' : 'password'} required minLength={register ? 8 : 1} maxLength={128}
            autoComplete={register ? 'new-password' : 'current-password'} />
          <button type="button" className="icon" onClick={() => setVisible(!visible)}
            aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}>{visible ? <EyeOff /> : <Eye />}</button>
        </div>
        <label className="remember"><input type="checkbox" name="remember" /> Запомнить меня</label>
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={pending}>
          {pending ? 'Подождите…' : register ? 'Создать аккаунт' : 'Войти'} <ArrowRight size={19} />
        </button>
        <div className="switch">{register ? 'Уже есть аккаунт?' : 'Нет аккаунта?'}{' '}
          <button type="button" disabled={pending} onClick={() => {
            setError('')
            setVisible(false)
            setRegister(!register)
          }}>{register ? 'Войти' : 'Зарегистрироваться'}</button>
        </div>
      </form>
    </section>
  </main>
}
