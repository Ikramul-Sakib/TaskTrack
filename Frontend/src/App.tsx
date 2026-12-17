import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  AlertCircle, CalendarDays, Check, ChevronLeft, ChevronRight, ClipboardList,
  CloudUpload, Code2, ListTodo, LoaderCircle, MoreVertical, Pencil, Plus, Trash2, X,
} from 'lucide-react'

const statuses = [
  { name: 'Not Done', icon: ListTodo, tint: 'bg-[#FEE2E2] text-[#B91C1C]', line: 'border-[#FECACA]' },
  { name: 'Done', icon: Check, tint: 'bg-[#DBEAFE] text-[#1D4ED8]', line: 'border-[#BFDBFE]' },
  { name: 'Uploaded', icon: CloudUpload, tint: 'bg-[#DCFCE7] text-[#166534]', line: 'border-[#BBF7D0]' },
] as const

type Status = (typeof statuses)[number]['name']
type Draft = { title: string; due: string; status: Status }
type Task = Draft & { id: number }
type View = 'Populated' | 'Empty' | 'Loading' | 'Error'
type Overlay = { kind: 'edit'; task?: Task } | { kind: 'delete'; task: Task }

const demo: Task[] = [
  { id: 1, title: 'ML Assignment', due: '2026-12-15', status: 'Not Done' },
  { id: 2, title: 'SPSS Lab Report', due: '2026-12-16', status: 'Done' },
  { id: 3, title: 'Software Engineering Project Report with a very long title that wraps onto several lines', due: '2026-12-20', status: 'Uploaded' },
  { id: 4, title: 'Database Quiz Preparation', due: '2026-12-22', status: 'Not Done' },
]

const blank: Draft = { title: '', due: '', status: 'Not Done' }
const filledButton = 'inline-flex items-center justify-center gap-2 rounded-[10px] px-4 font-semibold text-white'
const primary = `${filledButton} min-h-12 bg-primary text-sm hover:bg-[#4338CA] focus-visible:outline-primary`
const secondary = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-[10px] border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-canvas'
const iconButton = 'inline-flex size-12 shrink-0 items-center justify-center rounded-[10px] text-muted hover:bg-slate-100'
const dateFormat = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
const monthFormat = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' })
const asDate = (date: string) => new Date(`${date}T12:00:00`)
const asValue = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(asDate(value).getTime()) && asValue(asDate(value)) === value

function StatusSelector({ value, onChange }: { value: Status; onChange: (status: Status) => void }) {
  return (
    <div role="group" aria-label="Task status" className="flex gap-1.5">
      {statuses.map(({ name, tint, line }) => {
        const selected = value === name
        return (
          <button
            key={name}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(name)}
            className={`flex min-h-12 min-w-0 flex-1 items-center justify-center gap-1 rounded-[10px] border px-1 text-center text-sm leading-tight ${selected ? `${tint} ${line} font-bold` : 'border-transparent bg-[#F1F5F9] font-medium text-muted hover:bg-slate-200'}`}
          >
            {selected && <Check aria-hidden="true" size={14} strokeWidth={2.6} className="shrink-0" />}
            <span>{name}</span>
          </button>
        )
      })}
    </div>
  )
}

function TaskCard({ task, index, menu, onMenu, onStatus, onAction }: {
  task: Task
  index: number
  menu: boolean
  onMenu: (open: boolean) => void
  onStatus: (status: Status) => void
  onAction: (kind: Overlay['kind']) => void
}) {
  const anchor = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const firstAction = useRef<HTMLButtonElement>(null)
  const [menuAbove, setMenuAbove] = useState(false)

  useEffect(() => {
    if (!menu) return
    firstAction.current?.focus()
    function outside(event: PointerEvent) {
      if (!anchor.current?.contains(event.target as Node)) onMenu(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onMenu(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [menu, onMenu])

  return (
    <li className="rounded-xl border border-line bg-white p-4 shadow-[0_1px_2px_#0f172a06]">
      <div className="mb-3 flex items-start gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-xs font-bold tabular-nums text-[#4338CA]">
          {String(index + 1).padStart(2, '0')}
        </span>
        <div className="min-w-0 flex-1 pt-1">
          <h3 className="text-base leading-5 font-semibold wrap-anywhere">{task.title}</h3>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm leading-5 text-muted">
            <CalendarDays aria-hidden="true" size={15} className="shrink-0" />
            <span>Due: <time dateTime={task.due}>{dateFormat.format(asDate(task.due))}</time></span>
          </p>
        </div>
        <div ref={anchor} className="relative -mt-2 -mr-2">
          <button
            ref={trigger}
            type="button"
            aria-label={`Actions for ${task.title}`}
            aria-expanded={menu}
            aria-controls={menu ? `task-actions-${task.id}` : undefined}
            className={`${iconButton} ${menu ? 'bg-slate-100' : ''}`}
            onClick={() => {
              const scroller = anchor.current?.closest('[data-task-scroll]')
              const edge = anchor.current?.getBoundingClientRect().bottom ?? 0
              setMenuAbove(Boolean(scroller && scroller.getBoundingClientRect().bottom - edge < 104 &&
                edge - scroller.getBoundingClientRect().top > 152))
              onMenu(!menu)
            }}
          >
            <MoreVertical aria-hidden="true" size={20} />
          </button>
          {menu && (
            <div
              id={`task-actions-${task.id}`}
              role="group"
              aria-label="Task actions"
              onBlur={(event) => {
                if (event.relatedTarget && !anchor.current?.contains(event.relatedTarget)) onMenu(false)
              }}
              className={`absolute right-0 z-20 w-36 rounded-xl border border-line bg-white p-1 shadow-lg ${menuAbove ? 'bottom-full' : 'top-full'}`}
            >
              <button ref={firstAction} type="button" className="flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium hover:bg-canvas" onClick={() => onAction('edit')}>
                <Pencil aria-hidden="true" size={16} /> Edit
              </button>
              <button type="button" className="flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-danger hover:bg-red-50" onClick={() => onAction('delete')}>
                <Trash2 aria-hidden="true" size={16} /> Delete
              </button>
            </div>
          )}
        </div>
      </div>
      <StatusSelector value={task.status} onChange={onStatus} />
    </li>
  )
}

function Dialog({ children, onClose, sheet = false }: {
  children: ReactNode; onClose: () => void; sheet?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(event) => { event.preventDefault(); onClose() }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
      className={`fixed inset-x-0 mx-auto w-[calc(100%-32px)] max-w-[380px] overflow-auto border border-line bg-white p-0 text-ink shadow-xl backdrop:bg-slate-950/35 ${sheet ? 'top-auto bottom-0 max-h-[calc(100dvh-12px)] rounded-t-[24px] sm:bottom-[max(32px,calc((100dvh-880px)/2))] sm:max-h-[calc(100dvh-64px)] sm:rounded-[24px]' : 'inset-y-0 my-auto max-h-[calc(100dvh-32px)] rounded-[20px]'}`}
    >
      <div>{children}</div>
    </dialog>
  )
}

function Calendar({ value, onCancel, onSelect }: {
  value: string; onCancel: () => void; onSelect: (value: string) => void
}) {
  const start = validDate(value) ? asDate(value) : new Date()
  const [month, setMonth] = useState(() => new Date(start.getFullYear(), start.getMonth(), 1))
  const [selected, setSelected] = useState(() => validDate(value) ? value : asValue(start))
  const initialDay = useRef<HTMLButtonElement>(null)
  useEffect(() => { initialDay.current?.focus() }, [])
  const today = asValue(new Date())
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const minYear = Math.min(1900, year)
  const maxYear = Math.max(2100, year)
  const offset = (month.getDay() + 6) % 7
  const days = new Date(year, monthIndex + 1, 0).getDate()
  function move(delta: number) {
    setMonth(new Date(year, monthIndex + delta, 1))
  }

  return (
    <>
      <div className="bg-[#EEF2FF] px-5 pt-4 pb-5 text-[#3730A3]">
        <div className="mx-auto mb-3 h-1 w-8 rounded-full bg-indigo-300" aria-hidden="true" />
        <h2 id="dialog-title" className="text-sm font-semibold">Select submission date</h2>
        <p className="mt-1 text-2xl font-bold" aria-live="polite">{dateFormat.format(asDate(selected))}</p>
      </div>
      <div className="px-2 pt-2">
        <div className="flex items-center justify-between gap-1">
          <button type="button" aria-label="Previous month" className={iconButton} onClick={() => move(-1)} disabled={year <= 1900 && monthIndex === 0}><ChevronLeft aria-hidden="true" size={20} /></button>
          <div className="flex min-w-0 items-center justify-center gap-2">
            <span className="text-sm font-semibold">{monthFormat.format(month).replace(/ \d+$/, '')}</span>
            <select aria-label="Calendar year" value={year} className="min-h-12 min-w-16 rounded-lg bg-canvas px-2 text-sm font-semibold" onChange={(event) => setMonth(new Date(Number(event.target.value), monthIndex, 1))}>
              {Array.from({ length: maxYear - minYear + 1 }, (_, i) => minYear + i).map((option) => <option key={option}>{option}</option>)}
            </select>
          </div>
          <button type="button" aria-label="Next month" className={iconButton} onClick={() => move(1)} disabled={year >= 2100 && monthIndex === 11}><ChevronRight aria-hidden="true" size={20} /></button>
        </div>
        <div className="-mx-2 grid grid-cols-7 px-px text-center" role="group" aria-label={monthFormat.format(month)}>
          {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((day) => <span key={day} aria-hidden="true" className="py-2 text-sm text-muted">{day}</span>)}
          {Array.from({ length: offset }, (_, i) => <span key={`blank-${i}`} />)}
          {Array.from({ length: days }, (_, i) => {
            const date = new Date(year, monthIndex, i + 1)
            const key = asValue(date)
            return (
              <button
                ref={selected === key ? initialDay : undefined}
                key={key}
                type="button"
                aria-label={dateFormat.format(date)}
                aria-pressed={selected === key}
                aria-current={today === key ? 'date' : undefined}
                onClick={() => setSelected(key)}
                className={`min-h-12 rounded-full border text-sm ${selected === key ? 'border-primary bg-primary font-bold text-white focus-visible:outline-primary' : today === key ? 'border-indigo-200 font-bold text-primary hover:bg-indigo-50' : 'border-transparent hover:bg-indigo-50'}`}
              >{i + 1}</button>
            )
          })}
        </div>
      </div>
      <div className="flex justify-end gap-2 px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">
        <button type="button" className={secondary} onClick={onCancel}>Cancel</button>
        <button type="button" className={`${primary} min-w-16`} onClick={() => onSelect(selected)}>OK</button>
      </div>
    </>
  )
}

function TaskForm({ task, onClose, onSave }: {
  task?: Task; onClose: () => void; onSave: (draft: Draft) => boolean
}) {
  const [draft, setDraft] = useState<Draft>(task ?? blank)
  const [submitted, setSubmitted] = useState(false)
  const [calendar, setCalendar] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const dateTrigger = useRef<HTMLButtonElement>(null)
  const nameInput = useRef<HTMLInputElement>(null)
  const returning = useRef(false)
  const badName = !draft.title.trim() || draft.title.trim().length > 150
  const badDate = !validDate(draft.due)

  useEffect(() => {
    if (!calendar && returning.current) dateTrigger.current?.focus()
  }, [calendar])

  function closeCalendar() {
    returning.current = true
    setCalendar(false)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    if (badName || badDate) {
      if (badName) nameInput.current?.focus()
      else dateTrigger.current?.focus()
      return
    }
    if (!onSave({ ...draft, title: draft.title.trim() })) setSaveError(true)
  }

  return (
    <Dialog onClose={calendar ? closeCalendar : onClose} sheet={calendar}>
      {calendar ? <Calendar value={draft.due} onCancel={closeCalendar} onSelect={(due) => { setDraft({ ...draft, due }); closeCalendar() }} /> : (
        <form onSubmit={submit} noValidate className="p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 id="dialog-title" className="text-xl font-bold">{task ? 'Edit Task' : 'Add New Task'}</h2>
            <button type="button" aria-label="Close" onClick={onClose} className={`${iconButton} -mr-2`}><X aria-hidden="true" size={21} /></button>
          </div>
          {saveError && <p role="alert" className="mb-4 flex gap-2 rounded-[10px] border border-red-200 bg-red-50 p-3 text-sm text-danger"><AlertCircle aria-hidden="true" size={18} className="shrink-0" />Could not save changes. Try again.</p>}
          <div className="flex flex-col gap-4">
            <div>
              <label htmlFor="task-name" className="mb-2 block text-sm font-semibold">Task Name <span className="text-danger">*</span></label>
              <input
                ref={nameInput}
                id="task-name"
                required
                placeholder="Enter task name"
                value={draft.title}
                onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                aria-invalid={submitted && badName}
                aria-describedby={submitted && badName ? 'task-name-error' : undefined}
                className={`min-h-12 w-full rounded-[10px] border bg-canvas px-3 text-base placeholder:text-muted ${submitted && badName ? 'border-danger' : 'border-line'}`}
              />
              {submitted && badName && <p id="task-name-error" className="mt-1.5 text-sm text-danger">Enter a task name (1–150 characters).</p>}
            </div>
            <div>
              <span id="date-label" className="mb-2 block text-sm font-semibold">Last Submission Date <span className="text-danger">*</span></span>
              <button
                ref={dateTrigger}
                type="button"
                aria-labelledby="date-label date-value"
                aria-haspopup="dialog"
                aria-invalid={submitted && badDate}
                aria-describedby={submitted && badDate ? 'task-date-error' : undefined}
                onClick={() => setCalendar(true)}
                className={`flex min-h-12 w-full items-center gap-2 rounded-[10px] border bg-canvas px-3 text-left text-sm ${draft.due ? 'text-ink' : 'text-muted'} ${submitted && badDate ? 'border-danger' : 'border-line'}`}
              ><CalendarDays aria-hidden="true" size={18} /><span id="date-value">{draft.due ? dateFormat.format(asDate(draft.due)) : 'Select submission date'}</span></button>
              {submitted && badDate && <p id="task-date-error" className="mt-1.5 text-sm text-danger">Select a valid submission date.</p>}
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold">Task Status</p>
              <StatusSelector value={draft.status} onChange={(status) => setDraft({ ...draft, status })} />
            </div>
          </div>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" className={secondary} onClick={onClose}>Cancel</button>
            <button type="submit" className={primary}>{task ? 'Save Changes' : 'Save Task'}</button>
          </div>
        </form>
      )}
    </Dialog>
  )
}

export default function App() {
  const [tasks, setTasks] = useState<Task[]>(demo)
  const [view, setView] = useState<View>('Populated')
  const [menu, setMenu] = useState<number | null>(null)
  const [overlay, setOverlay] = useState<Overlay | null>(null)
  const [devOpen, setDevOpen] = useState(false)
  const [failNext, setFailNext] = useState(false)
  const [banner, setBanner] = useState(false)
  const nextId = useRef(5)
  const retryTimer = useRef<number | undefined>(undefined)
  const addButton = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const shown = view === 'Populated' ? tasks : []
  const listAvailable = view === 'Populated' || view === 'Empty'

  useEffect(() => () => window.clearTimeout(retryTimer.current), [])

  function switchView(value: View) {
    window.clearTimeout(retryTimer.current)
    setView(value)
    setMenu(null)
    setBanner(false)
  }

  function retry() {
    switchView('Loading')
    retryTimer.current = window.setTimeout(() => setView('Populated'), 650)
  }

  function open(next: Overlay, focus: HTMLElement | null) {
    setMenu(null)
    setDevOpen(false)
    returnFocus.current = focus
    setOverlay(next)
  }

  function close() {
    setOverlay(null)
    requestAnimationFrame(() => {
      const target = returnFocus.current
      if (target?.isConnected) target.focus()
      else addButton.current?.focus()
    })
  }

  function canSave(showBanner: boolean) {
    if (!failNext) {
      setBanner(false)
      return true
    }
    setFailNext(false)
    if (showBanner) setBanner(true)
    return false
  }

  function save(draft: Draft) {
    if (!canSave(false)) return false
    if (overlay?.kind === 'edit' && overlay.task) {
      const id = overlay.task.id
      setTasks((previous) => previous.map((task) => task.id === id ? { ...draft, id } : task))
    } else {
      const id = nextId.current++
      setTasks((previous) => [...(view === 'Empty' ? [] : previous), { ...draft, id }])
    }
    setView('Populated')
    close()
    return true
  }

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center bg-[#E9EDF8] sm:bg-[radial-gradient(ellipse_at_50%_5%,#F5F4FF_0%,transparent_68%),radial-gradient(#C9D2E9_1px,transparent_1px)] sm:bg-size-[100%_100%,20px_20px] sm:py-8">
      <section aria-label="TaskTrack app" className="relative flex h-dvh w-full max-w-[412px] flex-col overflow-hidden bg-canvas sm:h-[min(880px,calc(100dvh-64px))] sm:rounded-[28px] sm:border sm:border-white sm:shadow-[0_20px_65px_#25346a24,0_0_0_5px_#ffffff80]">
        <header className="shrink-0 px-4 pt-6">
          <div className="flex items-center gap-3">
            <div aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-primary text-white shadow-[0_3px_8px_#4f46e52b]">
              <ClipboardList size={25} strokeWidth={1.9} />
            </div>
            <div>
              <h1 className="text-[28px] leading-8 font-bold tracking-[-0.035em]">TaskTrack</h1>
              <p className="mt-1 text-sm leading-5 text-muted">Manage your tasks</p>
            </div>
          </div>
          <dl aria-label="Task summary" className="mt-6 flex gap-2" aria-live="polite">
            {statuses.map(({ name, icon: Icon, tint, line }) => (
              <div key={name} className={`flex min-w-0 flex-1 flex-col rounded-xl border px-3 py-2.5 ${tint} ${line}`}>
                <dt className="order-2 mt-1 text-sm leading-5 font-semibold">{name}</dt>
                <dd className="flex items-center justify-between gap-1 text-[26px] leading-7 font-bold tracking-tight tabular-nums">
                  {listAvailable ? shown.filter((task) => task.status === name).length : '—'}
                  <Icon aria-hidden="true" size={17} strokeWidth={2} className="shrink-0" />
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 mb-3 flex items-center justify-between gap-2">
            <h2 id="tasks-heading" className="text-lg leading-6 font-semibold tracking-[-0.015em]">My Tasks</h2>
            {listAvailable && <p className="rounded-full border border-line bg-white px-2.5 py-0.5 text-sm font-medium text-muted">{shown.length} {shown.length === 1 ? 'task' : 'tasks'}</p>}
          </div>
          {banner && <p role="alert" className="mb-3 flex gap-2 rounded-[10px] border border-red-200 bg-red-50 p-3 text-sm text-danger"><AlertCircle aria-hidden="true" size={18} className="shrink-0" />Could not save changes. Try again.</p>}
        </header>

        <div data-task-scroll className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 [scrollbar-width:thin] [scrollbar-color:#cbd5e1_transparent]">
          {shown.length > 0 ? (
            <ul aria-labelledby="tasks-heading" className="flex flex-col gap-3">
              {shown.map((task, index) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  index={index}
                  menu={menu === task.id}
                  onMenu={(active) => setMenu((current) => active ? task.id : current === task.id ? null : current)}
                  onStatus={(status) => {
                    if (status !== task.status && canSave(true)) setTasks((previous) => previous.map((item) => item.id === task.id ? { ...item, status } : item))
                  }}
                  onAction={(kind) => open({ kind, task }, document.querySelector<HTMLElement>(`button[aria-controls="task-actions-${task.id}"]`))}
                />
              ))}
            </ul>
          ) : (
            <div className="flex min-h-full flex-col items-center justify-center px-3 py-8 text-center">
              {view === 'Loading' ? (
                <div role="status" className="flex flex-col items-center gap-3 text-sm font-medium text-muted">
                  <LoaderCircle aria-hidden="true" className="animate-spin text-primary" size={28} /> Loading tasks…
                </div>
              ) : view === 'Error' ? (
                <>
                  <div className="mb-4 rounded-2xl bg-red-100 p-4 text-danger"><AlertCircle aria-hidden="true" size={25} /></div>
                  <p role="alert" className="mb-4 text-sm font-medium text-muted">Could not load tasks. Try again.</p>
                  <button type="button" onClick={retry} className={secondary}>Retry</button>
                </>
              ) : (
                <>
                  <div className="mb-4 rounded-2xl bg-[#EEF2FF] p-4 text-primary"><ClipboardList aria-hidden="true" size={27} /></div>
                  <h3 className="text-lg font-semibold">No tasks yet</h3>
                  <p className="mt-1 text-sm text-muted">Add your first task to get started.</p>
                </>
              )}
            </div>
          )}
        </div>

        <footer className="shrink-0 border-t border-line bg-white px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">
          <button ref={addButton} type="button" onClick={() => open({ kind: 'edit' }, addButton.current)} className={`${filledButton} min-h-[52px] w-full bg-primary text-base hover:bg-[#4338CA] focus-visible:outline-primary`}>
            <Plus aria-hidden="true" size={20} /> Add New Task
          </button>
        </footer>
      </section>

      <aside aria-label="Prototype controls" className="relative flex w-full max-w-[412px] justify-end p-2 min-[740px]:absolute min-[740px]:right-4 min-[740px]:bottom-3 min-[740px]:w-auto min-[740px]:p-0">
        <div className="relative">
          {devOpen && (
            <div id="preview-controls" className="absolute right-0 bottom-full z-30 mb-2 w-56 rounded-xl border border-line bg-white p-3 shadow-lg">
              <label htmlFor="preview-view" className="mb-2 block text-sm font-semibold">Preview state</label>
              <select id="preview-view" value={view} onChange={(event) => switchView(event.target.value as View)} className="min-h-12 w-full rounded-lg border border-line bg-canvas px-2 text-sm">
                {(['Populated', 'Empty', 'Loading', 'Error'] as const).map((value) => <option key={value}>{value}</option>)}
              </select>
              <button type="button" aria-pressed={failNext} onClick={() => setFailNext(!failNext)} className="mt-2 flex min-h-12 w-full items-center justify-between gap-2 rounded-lg px-2 text-left text-sm text-ink hover:bg-canvas">
                Fail next save <span aria-hidden="true" className={`rounded-full px-2 py-1 text-xs font-semibold ${failNext ? 'bg-indigo-100 text-primary' : 'bg-slate-100 text-muted'}`}>{failNext ? 'On' : 'Off'}</span>
              </button>
            </div>
          )}
          <button type="button" aria-label="Prototype preview controls" aria-expanded={devOpen} aria-controls={devOpen ? 'preview-controls' : undefined} onClick={() => setDevOpen(!devOpen)} className="inline-flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-xl border border-[#D5DDEE] bg-[#F6F8FD] px-3 text-sm font-medium text-muted hover:bg-white">
            <Code2 aria-hidden="true" size={16} /> Preview
          </button>
        </div>
      </aside>

      {overlay?.kind === 'edit' && <TaskForm task={overlay.task} onClose={close} onSave={save} />}
      {overlay?.kind === 'delete' && (
        <Dialog onClose={close}>
          <div className="p-5">
            <div className="mb-3 inline-flex rounded-xl bg-red-100 p-3 text-danger"><Trash2 aria-hidden="true" size={20} /></div>
            <h2 id="dialog-title" className="text-xl font-bold">Delete task?</h2>
            <p className="mt-2 text-sm leading-6 wrap-anywhere text-muted">Delete &quot;{overlay.task.title}&quot;? This cannot be undone.</p>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className={secondary} onClick={close}>Cancel</button>
              <button type="button" className={`${filledButton} min-h-12 bg-danger text-sm hover:bg-red-800 focus-visible:outline-danger`} onClick={() => {
                if (canSave(true)) setTasks((previous) => previous.filter((task) => task.id !== overlay.task.id))
                close()
              }}>Delete</button>
            </div>
          </div>
        </Dialog>
      )}
    </main>
  )
}
