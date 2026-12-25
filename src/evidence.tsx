import type { Profile } from './lib'
import { ACTIVITY_FACTOR, NOTICES, SOURCES, platesPerSide, type Energy, type NoticeId, type SourceId } from './science'
import { Icon } from './ui'

const n = (v: number) => Math.round(v).toLocaleString()

export function Source({ id }: { id: SourceId }) {
  return <a className="source" href={SOURCES[id].url} target="_blank" rel="noreferrer">{SOURCES[id].label}</a>
}

/** The day's calories loaded on a bar: each plate is as wide as its share. */
export function MacroBarbell({ energy }: { energy: Pick<Energy, 'calories' | 'protein' | 'carbs' | 'fat'> }) {
  const parts = [
    { key: 'protein', label: 'Protein', g: energy.protein, kcal: energy.protein * 4 },
    { key: 'carbs', label: 'Carbs', g: energy.carbs, kcal: energy.carbs * 4 },
    { key: 'fat', label: 'Fat', g: energy.fat, kcal: energy.fat * 9 },
  ]
  const side = (cls: string) => (
    <div className={`mb-side ${cls}`}>
      {parts.map((p) => <i key={p.key} className={`mb-plate ${p.key}`} style={{ flexGrow: p.kcal }} />)}
    </div>
  )
  return (
    <div className="macro-barbell">
      <div className="mb-bar" aria-hidden="true">
        {side('left')}
        <div className="mb-centre" />
        {side('right')}
      </div>
      <dl className="mb-legend">
        <div className="mb-total"><dt>Calories a day</dt><dd>{n(energy.calories)}</dd></div>
        {parts.map((p) => (
          <div key={p.key} className={p.key}><dt>{p.label}</dt><dd>{p.g} g</dd></div>
        ))}
      </dl>
    </div>
  )
}

/** What to put on each side of a standard bar. */
export function LoadedBar({ weight, units }: { weight: number; units: Profile['units'] }) {
  const unit = units === 'metric' ? 'kg' : 'lb'
  const { bar, plates, exact } = platesPerSide(weight, units)
  if (weight < bar) return null
  const text = plates.length ? plates.map((p) => p.size).join(' + ') : 'empty bar'
  return (
    <div className="loaded-bar">
      <div className="lb-sleeve" aria-hidden="true">
        {plates.map((p, i) => <i key={i} className={`lb-plate ${p.tone}`} style={{ height: `${Math.min(100, 38 + p.size * (units === 'metric' ? 2.6 : 1.4))}%` }} />)}
      </div>
      <span>Each side: <b>{text}</b>{plates.length ? ` ${unit}` : ''} <span className="dim">({bar} {unit} bar{exact ? '' : ', nearest plates'})</span></span>
    </div>
  )
}

/** Sessions done this week, as plates going on the bar. */
export function WeekBar({ done, total }: { done: number; total: number }) {
  const tones = ['red', 'blue', 'yellow', 'green', 'red', 'blue']
  return (
    <div className="week-bar" role="img" aria-label={`${done} of ${total} sessions done this week`}>
      {Array.from({ length: total }, (_, i) => <i key={i} className={i < done ? `on ${tones[i % tones.length]}` : ''} />)}
    </div>
  )
}

export function Notices({ ids }: { ids: NoticeId[] | undefined }) {
  if (!ids?.length) return null
  return (
    <div className="stack-sm" role="note">
      {ids.map((id) => (
        <div key={id} className={`callout ${id === 'minor' || id === 'underweight' ? 'warn' : ''}`}>
          <Icon name="info" size={18} /><div>{NOTICES[id]}</div>
        </div>
      ))}
    </div>
  )
}

/** Every step from body measurements to targets, with its source. */
export function Working({ profile: p, energy: e }: { profile: Profile; energy: Energy }) {
  const change = Math.abs(e.change)
  return (
    <ol className="working">
      <li>
        <div className="w-head"><h3>Energy at rest</h3><b>{n(e.bmr)} kcal</b></div>
        <p className="w-sum">10 × {n(p.weightKg)} kg + 6.25 × {n(p.heightCm)} cm − 5 × {p.age} years {p.sex === 'male' ? '+ 5' : '− 161'}</p>
        <p>The Mifflin-St Jeor equation came within 10% of a lab measurement for 82% of adults tested. <Source id="mifflinAccuracy" /></p>
      </li>
      <li>
        <div className="w-head"><h3>Energy to stay the same weight</h3><b>{n(e.tdee)} kcal</b></div>
        {e.measured ? (
          <p>Measured from your own food log and weight trend, which replaces the estimate.</p>
        ) : (
          <>
            <p className="w-sum">{n(e.bmr)} × {ACTIVITY_FACTOR[p.activity]} for daily activity</p>
            <p>This is the least certain step. Your real number could easily be 10% higher or lower, so treat it as a starting point.</p>
          </>
        )}
      </li>
      <li>
        <div className="w-head"><h3>Your daily target</h3><b>{n(e.calories)} kcal</b></div>
        {e.change < 0 ? (
          <>
            <p className="w-sum">{n(e.tdee)} − {n(change)}, or about {Math.abs(e.kgPerWeek).toFixed(1)} kg a week at first</p>
            <p>We use the gentlest of three limits: 20% of maintenance, 500 kcal, or 0.75% of your weight a week. Deficits above 500 kcal make it harder to keep and build muscle. <Source id="deficit" /></p>
          </>
        ) : e.change > 0 ? (
          <>
            <p className="w-sum">{n(e.tdee)} + {n(change)}</p>
            <p>A small surplus supports training. A bigger one mostly adds fat. The exact size is our judgement, not a proven number.</p>
          </>
        ) : (
          <p>You stay at maintenance and let training change your shape.</p>
        )}
      </li>
      <li>
        <div className="w-head"><h3>Protein</h3><b>{e.protein} g</b></div>
        <p className="w-sum">{e.proteinPerKg} g × {n(e.proteinWeightKg)} kg{e.proteinWeightKg < p.weightKg - 0.5 ? ' adjusted weight' : ''}{e.protein < e.proteinPerKg * e.proteinWeightKg - 2.5 ? ', limited to 35% of your calories' : ''}</p>
        <p>Muscle gain levels off at about 1.6 g per kg a day. {e.proteinPerKg > 1.6 ? 'We aim slightly above that to leave a margin.' : 'That is what we use here.'} <Source id="protein" /></p>
      </li>
      <li>
        <div className="w-head"><h3>Fat and carbs</h3><b>{e.fat} g and {e.carbs} g</b></div>
        <p>Fat is 28% of your calories and carbs take the rest. If total calories and protein are right, you can shift these to suit the food you like.</p>
      </li>
    </ol>
  )
}
