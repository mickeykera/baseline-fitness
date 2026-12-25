import { generatePlan, daysAgoISO, isoAddDays, kgToDisplay, todayISO, weightUnit } from './lib'
import { ENGINE_VERSION, MEASURE_NEEDS, measureMaintenance } from './science'
import { useApp } from './store'
import { Icon } from './ui'

/** Offers new targets when the maths improved, the logs know better, or body
 *  weight moved. Nothing changes until the person accepts. */
export function TargetUpdate() {
  const { state, update, toast } = useApp()
  const profile = state.profile!
  const plan = state.plan!
  const today = todayISO()

  const lastWeek = state.weights.filter((w) => w.date > daysAgoISO(7))
  const weightKg = lastWeek.length >= 2
    ? Math.round((lastWeek.reduce((n, w) => n + w.kg, 0) / lastWeek.length) * 10) / 10
    : profile.weightKg
  const measured = measureMaintenance({ ...profile, weightKg }, state.weights, state.foods, today)

  const oldMaths = (plan.engine ?? 1) < ENGINE_VERSION
  const quiet = !oldMaths && !!plan.keptOn && today < isoAddDays(plan.keptOn, 14)
  const moved = Math.abs(weightKg - profile.weightKg) >= profile.weightKg * 0.02
  const learned = measured.tdee != null && Math.abs(measured.tdee - plan.tdee) >= 100
  if (quiet || !(oldMaths || moved || learned)) return null

  const nextProfile = { ...profile, weightKg, measuredTdee: measured.tdee ?? profile.measuredTdee }
  // Only the targets change. The training days stay exactly as they are.
  const next = { ...generatePlan(nextProfile), days: plan.days }
  const same = next.calories === plan.calories && next.protein === plan.protein
  if (same && !oldMaths) return null

  const unit = weightUnit(profile.units)
  const reason = learned
    ? `Your logs from the last 4 weeks show you burn about ${measured.tdee!.toLocaleString()} kcal a day, not ${plan.tdee.toLocaleString()}.`
    : moved
      ? `Your weekly average is now ${kgToDisplay(weightKg, profile.units).toFixed(1)} ${unit}, so your targets should move with it.`
      : 'We corrected how targets are calculated, and holds like planks now count seconds.'

  return (
    <section className="card pad target-update" aria-label="Suggested target update">
      <h2>{learned ? 'We measured your real maintenance' : moved ? 'Your weight has changed' : 'Better targets are ready'}</h2>
      <p>{reason}</p>
      <dl>
        <div><dt>Calories</dt><dd>{plan.calories.toLocaleString()} <Icon name="right" size={16} /> <b>{next.calories.toLocaleString()}</b></dd></div>
        <div><dt>Protein</dt><dd>{plan.protein} g <Icon name="right" size={16} /> <b>{next.protein} g</b></dd></div>
      </dl>
      <div className="row wrap">
        <button className="btn blue" onClick={() => { update((s) => ({ ...s, profile: nextProfile, plan: next })); toast('Targets updated', 'blue') }}>Use new targets</button>
        <button className="btn ghost" onClick={() => update((s) => ({ ...s, plan: { ...s.plan!, engine: ENGINE_VERSION, keptOn: today } }))}>Keep mine</button>
      </div>
    </section>
  )
}

/** How far the logs are from producing a measured maintenance figure. */
export function MeasureProgress() {
  const { state } = useApp()
  const m = measureMaintenance(state.profile!, state.weights, state.foods, todayISO())
  if (m.status === 'inconsistent') {
    return <p className="small dim">Your food log and weight trend don’t agree yet, so we are keeping the estimate. Check for days with missing meals.</p>
  }
  if (m.status === 'ready') {
    return <p className="small dim">Your logs put your real maintenance at about <b>{m.tdee!.toLocaleString()} kcal</b> a day.</p>
  }
  return (
    <p className="small dim">
      To measure your real maintenance, log food for {MEASURE_NEEDS.foodDays} days and weigh in {MEASURE_NEEDS.weighIns} times over 2 weeks.
      So far: {Math.min(m.foodDays, MEASURE_NEEDS.foodDays)} of {MEASURE_NEEDS.foodDays} food days, {Math.min(m.weighIns, MEASURE_NEEDS.weighIns)} of {MEASURE_NEEDS.weighIns} weigh-ins.
    </p>
  )
}
