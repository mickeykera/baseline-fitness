import { useMemo, useState } from 'react'
import { nutritionForDay, waterForDay, todayISO, isoAddDays, formatDate } from '../lib'
import { useApp } from '../store'
import { Field, Icon, MacroBar, Modal, Ring } from '../ui'

const PRESETS = [
  { name: 'Chicken breast, 200 g', kcal: 330, protein: 62, carbs: 0, fat: 7 },
  { name: 'Greek yogurt, 200 g', kcal: 130, protein: 20, carbs: 8, fat: 2 },
  { name: '3 whole eggs', kcal: 215, protein: 19, carbs: 1, fat: 15 },
  { name: 'Whey scoop', kcal: 120, protein: 24, carbs: 3, fat: 1.5 },
  { name: 'Cooked rice, 200 g', kcal: 260, protein: 5, carbs: 56, fat: 1 },
  { name: 'Oats, 80 g', kcal: 300, protein: 10, carbs: 54, fat: 6 },
  { name: 'Salmon, 150 g', kcal: 310, protein: 34, carbs: 0, fat: 19 },
  { name: 'Firm tofu, 200 g', kcal: 290, protein: 34, carbs: 6, fat: 16 },
  { name: 'Banana', kcal: 105, protein: 1, carbs: 27, fat: 0 },
  { name: 'Protein bar', kcal: 200, protein: 20, carbs: 20, fat: 7 },
]

export function Fuel() {
  const { state, update, toast, go } = useApp()
  const plan = state.plan!
  const [date, setDate] = useState(todayISO())
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', kcal: '', protein: '', carbs: '', fat: '' })

  const nutrition = nutritionForDay(state.foods, date)
  const dayFoods = state.foods.filter((f) => f.date === date)
  const dayWater = waterForDay(state.water ?? [], date)
  const remainingKcal = plan.calories - nutrition.kcal
  const remainingProtein = plan.protein - nutrition.protein
  const waterPct = plan.waterMl > 0 ? Math.min(100, Math.round((dayWater / plan.waterMl) * 100)) : 0

  const ideas = useMemo(() => {
    if (remainingProtein <= 0) return []
    return [
      { t: 'Yogurt bowl', d: '200 g Greek yogurt + berries + 30 g oats', p: 23, k: 290 },
      { t: 'Simple plate', d: '150 g chicken or tofu + rice + greens', p: 45, k: 520 },
      { t: 'Fast option', d: 'Whey shake + banana', p: 25, k: 225 },
      { t: 'Egg meal', d: '3 eggs + 2 toast + fruit', p: 25, k: 480 },
    ].slice(0, 3)
  }, [remainingProtein])

  function saveFood() {
    const kcal = Number(form.kcal) || 0
    if (!form.name.trim() || kcal <= 0) { toast('Add a name and calories'); return }
    update((s) => ({
      ...s,
      foods: [...s.foods, {
        id: `${Date.now()}`,
        date,
        name: form.name.trim(),
        kcal,
        protein: Number(form.protein) || 0,
        carbs: Number(form.carbs) || 0,
        fat: Number(form.fat) || 0,
      }],
    }))
    setForm({ name: '', kcal: '', protein: '', carbs: '', fat: '' })
    setOpen(false)
    toast('Food logged', 'blue')
  }

  function quickAdd(p: typeof PRESETS[number]) {
    update((s) => ({
      ...s,
      foods: [...s.foods, { id: `${Date.now()}`, date, ...p }],
    }))
    toast(`${p.name} added`, 'blue')
  }

  function addWater(ml: number) {
    update((s) => ({
      ...s,
      water: [...(s.water ?? []), { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, date, ml }],
    }))
    toast(`${ml} ml logged`, 'blue')
  }

  function undoWater() {
    update((s) => {
      const list = s.water ?? []
      let lastIdx = -1
      list.forEach((w, i) => { if (w.date === date) lastIdx = i })
      if (lastIdx < 0) return s
      return { ...s, water: list.filter((_, i) => i !== lastIdx) }
    })
  }

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="page-head" style={{ marginBottom: 2 }}>
        <div>
          <div className="eyebrow">Fuel</div>
          <h1>Eat for the goal.</h1>
          <div className="sub">Targets from your bodyweight and goal. Log roughly, adjust weekly.</div>
        </div>
        <button className="btn blue" onClick={() => setOpen(true)}><Icon name="plus" size={15} /> Log food</button>
      </div>

      <div className="row between">
        <div className="seg">
          <button onClick={() => setDate(isoAddDays(date, -1))} aria-label="Previous day"><Icon name="left" size={14} /></button>
          <button className={date === todayISO() ? 'on' : ''} onClick={() => setDate(todayISO())}>{date === todayISO() ? 'Today' : formatDate(date)}</button>
          <button onClick={() => setDate(isoAddDays(date, 1))} disabled={date >= todayISO()} aria-label="Next day"><Icon name="right" size={14} /></button>
        </div>
        <button className="btn ghost sm" onClick={() => go({ name: 'app', tab: 'settings' })}>Edit targets</button>
      </div>

      <div className="card pad">
        <div className="row" style={{ gap: 28, flexWrap: 'wrap' }}>
          <Ring value={nutrition.kcal} max={plan.calories} size={150} stroke={11} color="var(--blue-deep)">
            <b>{Math.max(0, Math.round(remainingKcal))}</b>
            <span>kcal remaining</span>
          </Ring>
          <div className="macro-bars" style={{ minWidth: 220 }}>
            <MacroBar label="Protein" value={nutrition.protein} max={plan.protein} color="var(--blue)" />
            <MacroBar label="Carbs" value={nutrition.carbs} max={plan.carbs} color="var(--navy)" />
            <MacroBar label="Fat" value={nutrition.fat} max={plan.fat} color="var(--periwinkle)" />
            <div className="row between tiny dim" style={{ paddingTop: 2 }}>
              <span>{Math.round(nutrition.kcal)} eaten</span>
              <span>{plan.calories} target</span>
            </div>
          </div>
        </div>
        <div className="divider" style={{ margin: '18px 0 14px' }} />
        <div className="kpi-row">
          <div className="kpi"><div className="k">Maintenance</div><div className="v">{plan.tdee.toLocaleString()} <small className="tiny dim">kcal</small></div></div>
          <div className="kpi"><div className="k">Fibre</div><div className="v">{plan.fiber} <small className="tiny dim">g</small></div></div>
          <div className="kpi"><div className="k">Water</div><div className="v">{(dayWater / 1000).toFixed(1)} <small className="tiny dim">/ {(plan.waterMl / 1000).toFixed(1)} L</small></div></div>
          <div className="kpi"><div className="k">Protein / kg</div><div className="v">{(plan.protein / (state.profile?.weightKg || 1)).toFixed(1)} <small className="tiny dim">g</small></div></div>
        </div>
      </div>

      <div className="grid two">
        <div className="card pad">
          <div className="row between" style={{ marginBottom: 8 }}>
            <h3 style={{ fontWeight: 650, fontSize: 15 }}>Logged {date === todayISO() ? 'today' : formatDate(date)}</h3>
            <span className="badge">{dayFoods.length} items</span>
          </div>
          {dayFoods.length === 0 ? (
            <div className="empty" style={{ padding: '26px 10px' }}>
              <div className="eicon"><Icon name="fork" /></div>
              <h4>Nothing logged yet</h4>
              <p>Precision isn’t the point. Logging is.</p>
            </div>
          ) : (
            <div>
              {dayFoods.map((f) => (
                <div className="food-row" key={f.id}>
                  <div style={{ minWidth: 0 }}>
                    <div className="fname">{f.name}</div>
                    <div className="fmeta">{Math.round(f.protein)} P · {Math.round(f.carbs)} C · {Math.round(f.fat)} F</div>
                  </div>
                  <div className="fkcal">{Math.round(f.kcal)}</div>
                  <button className="icon-btn" style={{ width: 30, height: 30 }} aria-label={`Remove ${f.name}`}
                    onClick={() => update((s) => ({ ...s, foods: s.foods.filter((x) => x.id !== f.id) }))}>
                    <Icon name="trash" size={13} />
                  </button>
                </div>
              ))}
              <div className="row between" style={{ paddingTop: 10 }}>
                <span className="small dim">Total</span>
                <span className="mono strong">{Math.round(nutrition.kcal)} kcal</span>
              </div>
            </div>
          )}
          <button className="btn ghost block" style={{ marginTop: 12 }} onClick={() => setOpen(true)}>
            <Icon name="plus" size={15} /> Add food
          </button>
        </div>

        <div className="stack">
          <div className="card pad">
            <div className="row between" style={{ marginBottom: 8 }}>
              <div>
                <h3 style={{ fontWeight: 650, fontSize: 15 }}>Water</h3>
                <div className="tiny dim">{dayWater >= plan.waterMl ? 'Target reached' : `${Math.max(0, Math.round((plan.waterMl - dayWater) / 100) / 10)} L to go`}</div>
              </div>
              <span className="badge line">{(dayWater / 1000).toFixed(1)} / {(plan.waterMl / 1000).toFixed(1)} L</span>
            </div>
            <div className="meter"><i style={{ width: `${waterPct}%`, background: 'var(--blue)' }} /></div>
            <div className="row wrap" style={{ gap: 8, marginTop: 12 }}>
              <button className="btn sm ghost" onClick={() => addWater(250)}><Icon name="plus" size={13} /> 250 ml</button>
              <button className="btn sm ghost" onClick={() => addWater(500)}><Icon name="plus" size={13} /> 500 ml</button>
              {dayWater > 0 && <button className="btn sm ghost" onClick={undoWater}>Undo</button>}
            </div>
          </div>

          <div className="card pad">
            <h3 style={{ fontWeight: 650, fontSize: 15, marginBottom: 4 }}>
              {remainingProtein > 0 ? `${Math.round(remainingProtein)} g protein to go` : 'Protein target hit'}
            </h3>
            <p className="tiny dim" style={{ marginBottom: 12 }}>
              {remainingKcal > 0 ? `${Math.round(remainingKcal)} kcal left.` : 'You are at target for today.'} Practical ways to close the gap:
            </p>
            <div className="stack-sm">
              {ideas.length === 0 && <p className="small dim">Nice work. Stop eating on autopilot and let hunger guide the rest.</p>}
              {ideas.map((i) => (
                <div key={i.t} className="row between" style={{ border: '1px solid var(--line)', borderRadius: 10, padding: '9px 11px' }}>
                  <div>
                    <div className="small strong">{i.t}</div>
                    <div className="tiny dim">{i.d}</div>
                  </div>
                  <div className="tiny mono dim" style={{ textAlign: 'right' }}>{i.p}g<br />{i.k}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="card pad">
            <h3 style={{ fontWeight: 650, fontSize: 15, marginBottom: 10 }}>Quick add</h3>
            <div className="pill-row">
              {PRESETS.slice(0, 7).map((p) => (
                <button key={p.name} className="chip" onClick={() => quickAdd(p)}>
                  <Icon name="plus" size={12} /> {p.name.split(',')[0]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="callout info">
        <Icon name="info" size={16} />
        <div><b>Judgement rule.</b> If your 7-day average weight hasn’t moved in three weeks, adjust by ~150–200 kcal — not by 800. If it’s moving faster than 1% of bodyweight per week, eat a little more.</div>
      </div>

      {open && (
        <Modal title="Log food" onClose={() => setOpen(false)}>
          <div className="stack" style={{ gap: 12 }}>
            <Field label="What did you eat?">
              <input className="input" autoFocus value={form.name} placeholder="Chicken and rice"
                onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <div className="pill-row" style={{ maxHeight: 84, overflowY: 'auto' }}>
              {PRESETS.map((p) => (
                <button key={p.name} className="chip" onClick={() => setForm({
                  name: p.name, kcal: String(p.kcal), protein: String(p.protein), carbs: String(p.carbs), fat: String(p.fat),
                })}>{p.name.split(',')[0]}</button>
              ))}
            </div>
            <div className="grid four keep">
              <Field label="kcal"><input className="input" type="number" inputMode="numeric" value={form.kcal} onChange={(e) => setForm({ ...form, kcal: e.target.value })} /></Field>
              <Field label="Protein"><input className="input" type="number" inputMode="numeric" value={form.protein} onChange={(e) => setForm({ ...form, protein: e.target.value })} /></Field>
              <Field label="Carbs"><input className="input" type="number" inputMode="numeric" value={form.carbs} onChange={(e) => setForm({ ...form, carbs: e.target.value })} /></Field>
              <Field label="Fat"><input className="input" type="number" inputMode="numeric" value={form.fat} onChange={(e) => setForm({ ...form, fat: e.target.value })} /></Field>
            </div>
            <div className="row" style={{ gap: 10 }}>
              <button className="btn ghost" onClick={() => setOpen(false)}>Cancel</button>
              <button className="btn blue" style={{ flex: 1 }} onClick={saveFood}>Add to {date === todayISO() ? 'today' : formatDate(date)}</button>
            </div>
            <p className="disclaimer">Estimates are fine. Consistency in logging beats precision in any single meal.</p>
          </div>
        </Modal>
      )}
    </div>
  )
}
