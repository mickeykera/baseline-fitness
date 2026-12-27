import { useMemo, useRef, useState } from 'react'
import {
  ACTIVITY_CHOICE, DAY_INFO, EXERCISES, PATTERN_LABEL, PRESETS, canDo, presetWeek,
  type DayGroup, type DayType, type Pattern, type PresetId,
} from './data'
import { generatePlan, planEntry, repUnit, sessionMinutes, setsLabel, type PlanDay, type PlanExercise, type Profile } from './lib'
import { Source } from './evidence'
import { weekCheck, type WeekNote } from './week'
import { Icon, Modal } from './ui'

const exById = new Map(EXERCISES.map((e) => [e.id, e]))
const GROUPS: DayGroup[] = ['Lifting', 'Cardio', 'Flexibility and sport']
const TYPES = Object.keys(DAY_INFO) as DayType[]

interface Item {
  type: DayType
  activity?: string
  /** Position in the current plan, while this day is untouched. */
  from?: number
}
export interface WeekChange { profile: Profile; days: PlanDay[]; from: (number | undefined)[] }

/** The chosen week as real workouts. Untouched days keep their exercises. */
export function buildWeek(profile: Profile, current: PlanDay[], items: Item[], auto: boolean): WeekChange {
  const next: Profile = {
    ...profile, days: items.length,
    week: auto ? undefined : items.map(({ type, activity }) => (activity ? { type, activity } : { type })),
  }
  const days = generatePlan(next).days.map((d, i) => {
    const from = items[i].from
    return from == null ? d : { ...current[from], name: d.name, focus: d.focus }
  })
  return { profile: next, days, from: items.map((x) => x.from) }
}

function activityOf(day: PlanDay): string | undefined {
  const pattern = ACTIVITY_CHOICE[day.type]
  return pattern && day.exercises.find((e) => e.pattern === pattern)?.exerciseId
}

export function WeekNotes({ notes }: { notes: WeekNote[] }) {
  return (
    <ul className="week-notes">
      {notes.map((n) => (
        <li key={n.text} className={n.tone}>
          <Icon name={n.tone === 'good' ? 'check' : 'info'} size={18} />
          <span>{n.text} {n.source && <Source id={n.source} />}</span>
        </li>
      ))}
    </ul>
  )
}

/** Choose what kind of workout each day is. */
export function WeekEditor({ profile, days, onSave, onClose }: {
  profile: Profile; days: PlanDay[]; onSave: (change: WeekChange) => void; onClose: () => void
}) {
  const [items, setItems] = useState<Item[]>(() => days.map((d, from) => ({ type: d.type, activity: activityOf(d), from })))
  const [auto, setAuto] = useState(!profile.week)
  const [preset, setPreset] = useState<PresetId | null>(profile.week ? null : 'auto')
  const change = useMemo(() => buildWeek(profile, days, items, auto), [profile, days, items, auto])
  const notes = useMemo(() => weekCheck(change.days, profile), [change, profile])
  const list = useRef<HTMLOListElement>(null)

  function choosePreset(id: PresetId) {
    const range = PRESETS.find((x) => x.id === id)!.days
    const n = Math.min(range[1], Math.max(range[0], items.length))
    const week = presetWeek(id, n)
    setPreset(id)
    setAuto(!week)
    setItems(week ?? generatePlan({ ...profile, days: n, week: undefined }).days.map((d) => ({ type: d.type })))
  }
  function edit(next: Item[]) {
    setItems(next)
    setAuto(false)
    setPreset(null)
  }

  return (
    <Modal title="Change my week" onClose={onClose} wide>
      <div className="pill-row" role="group" aria-label="Ready-made weeks">
        {PRESETS.map((p) => (
          <button key={p.id} className={`chip ${preset === p.id ? 'on' : ''}`} aria-pressed={preset === p.id} title={p.desc} onClick={() => choosePreset(p.id)}>{p.label}</button>
        ))}
      </div>
      <p className="small dim" style={{ marginTop: 10 }}>
        {preset ? `${PRESETS.find((p) => p.id === preset)!.desc}. ` : ''}Change any day below. Days you don’t touch keep their exercises.
      </p>

      <ol className="week-edit" ref={list} tabIndex={-1}>
        {items.map((it, i) => {
          const pattern = ACTIVITY_CHOICE[it.type]
          const options = pattern ? EXERCISES.filter((e) => e.pattern === pattern) : []
          const built = change.days[i]
          return (
            <li key={i}>
              <span className="we-n">{i + 1}</span>
              <div className="we-fields">
                <select className="select" aria-label={`Workout ${i + 1}`} value={it.type}
                  onChange={(e) => edit(items.map((x, j) => (j === i ? { type: e.target.value as DayType } : x)))}>
                  {GROUPS.map((g) => (
                    <optgroup key={g} label={g}>
                      {TYPES.filter((t) => DAY_INFO[t].group === g).map((t) => <option key={t} value={t}>{DAY_INFO[t].label}</option>)}
                    </optgroup>
                  ))}
                </select>
                {pattern && (
                  <select className="select" aria-label={`Activity for workout ${i + 1}`} value={it.activity ?? options[0].id}
                    onChange={(e) => edit(items.map((x, j) => (j === i ? { type: it.type, activity: e.target.value } : x)))}>
                    {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                  </select>
                )}
                <span className="small dim">{built.focus}, about {sessionMinutes(built, profile.goal)} min</span>
              </div>
              <button className="icon-btn" aria-label={`Remove workout ${i + 1}`} disabled={items.length === 1}
                onClick={() => { edit(items.filter((_, j) => j !== i)); list.current?.focus() }}>
                <Icon name="trash" size={16} />
              </button>
            </li>
          )
        })}
      </ol>
      {items.length < 6 && (
        <button className="btn ghost sm" onClick={() => edit([...items, { type: 'cardio' }])}><Icon name="plus" size={14} /> Add a workout</button>
      )}

      <h4 className="we-h">How this week compares</h4>
      <WeekNotes notes={notes} />

      <div className="modal-foot">
        <button className="btn blue" onClick={() => onSave(change)}>Save my week</button>
        <button className="btn ghost" onClick={onClose}>Cancel</button>
      </div>
    </Modal>
  )
}

/** Change the exercises inside one workout. */
export function DayEditor({ day, profile, onSave, onClose }: {
  day: PlanDay; profile: Profile; onSave: (exercises: PlanExercise[]) => void; onClose: () => void
}) {
  const [items, setItems] = useState<PlanExercise[]>(day.exercises)
  const [adding, setAdding] = useState(false)
  const [area, setArea] = useState<Pattern>(day.exercises[0]?.pattern ?? 'squat')
  const list = useRef<HTMLOListElement>(null)
  const patterns = useMemo(() => [...new Set(EXERCISES.map((e) => e.pattern))].filter((p) => EXERCISES.some((e) => e.pattern === p && canDo(e, profile.equipment))), [profile.equipment])
  const choices = EXERCISES.filter((e) => e.pattern === area && canDo(e, profile.equipment) && !items.some((x) => x.exerciseId === e.id))

  const patch = (i: number, next: Partial<PlanExercise>) => setItems(items.map((x, j) => (j === i ? { ...x, ...next } : x)))
  const move = (i: number) => setItems(items.map((x, j) => (j === i - 1 ? items[i] : j === i ? items[i - 1] : x)))

  function step(i: number, dir: 1 | -1) {
    const pe = items[i]
    // One long activity gets longer or shorter. Everything else gains or loses a set.
    if (exById.get(pe.exerciseId)?.minutes && pe.sets === 1) {
      if (pe.repMin + dir * 5 < 5 || pe.repMax + dir * 5 > 180) return
      patch(i, { repMin: pe.repMin + dir * 5, repMax: pe.repMax + dir * 5 })
    } else patch(i, { sets: Math.min(10, Math.max(1, pe.sets + dir)) })
  }

  return (
    <Modal title={`Edit ${day.name}`} onClose={onClose} wide>
      <p className="small dim">Changes apply every time this workout comes round.</p>
      <ol className="day-edit" ref={list} tabIndex={-1}>
        {items.map((pe, i) => {
          const ex = exById.get(pe.exerciseId)
          const name = ex?.name ?? pe.exerciseId
          const what = repUnit(ex) === 'min' && pe.sets === 1 ? 'time' : 'sets'
          return (
            <li key={pe.exerciseId}>
              <div className="de-name"><b>{name}</b><span className="small dim">{setsLabel(ex, pe)}</span></div>
              <div className="de-tools">
                <button className="icon-btn" aria-label={`Less ${what} for ${name}`} onClick={() => step(i, -1)}><Icon name="minus" size={16} /></button>
                <button className="icon-btn" aria-label={`More ${what} for ${name}`} onClick={() => step(i, 1)}><Icon name="plus" size={16} /></button>
                <button className="icon-btn up" aria-label={`Move ${name} up`} disabled={i === 0} onClick={() => move(i)}><Icon name="right" size={16} /></button>
                <button className="icon-btn" aria-label={`Remove ${name}`} disabled={items.length === 1}
                  onClick={() => { setItems(items.filter((_, j) => j !== i)); list.current?.focus() }}><Icon name="trash" size={16} /></button>
              </div>
            </li>
          )
        })}
      </ol>

      {!adding ? (
        <button className="btn ghost sm" onClick={() => setAdding(true)}><Icon name="plus" size={14} /> Add an exercise</button>
      ) : (
        <div className="day-add">
          <label className="field"><span className="fl">Add from</span>
            <select className="select" value={area} onChange={(e) => setArea(e.target.value as Pattern)}>
              {patterns.map((p) => <option key={p} value={p}>{PATTERN_LABEL[p]}</option>)}
            </select>
          </label>
          <div className="stack-sm">
            {choices.map((ex) => (
              <button key={ex.id} className="option" onClick={() => { setItems([...items, planEntry(ex, profile, day.type)]); setAdding(false); list.current?.focus() }}>
                <div className="ot">{ex.name}</div><div className="od">{ex.primary}</div>
              </button>
            ))}
            {!choices.length && <p className="small dim">You already have everything from this area.</p>}
          </div>
        </div>
      )}

      <div className="modal-foot">
        <button className="btn blue" onClick={() => onSave(items)}>Save workout</button>
        <button className="btn ghost" onClick={onClose}>Cancel</button>
      </div>
    </Modal>
  )
}
