import { useMemo, useState } from 'react'
import { Source } from '../evidence'
import { foodItemToEntry, mealIdeaToEntry, suggestedMealSlot, type FoodItem, type MealIdea } from '../foods'
import { nutritionForDay, sessionMinutes, todayISO, weeklySessionCount, type Avoid, type MealSlot } from '../lib'
import {
  AVOIDS, DIETS, TIP_DAYS, foodGroups, foodSwaps, foodTips, foodWeek, mealIdeasFor, workoutFuel,
} from '../nutrition'
import { useApp } from '../store'
import { Icon } from '../ui'

const SLOTS: { id: MealSlot; label: string }[] = [
  { id: 'breakfast', label: 'Breakfast' }, { id: 'lunch', label: 'Lunch' }, { id: 'dinner', label: 'Dinner' }, { id: 'snack', label: 'Snack' },
]

/** Food advice worked out from the log, the plan and what this person eats. */
export function Advice() {
  const { state, update, toast } = useApp()
  const p = state.profile!
  const plan = state.plan!
  const today = todayISO()
  const [slot, setSlot] = useState<MealSlot>(suggestedMealSlot())
  const [dayIndex, setDayIndex] = useState(() => weeklySessionCount(state.sessions) % plan.days.length)

  const week = useMemo(() => foodWeek(p, state.foods, today), [p, state.foods, today])
  const tips = useMemo(() => foodTips(p, plan, state.foods, today), [p, plan, state.foods, today])
  const groups = useMemo(() => foodGroups(p, plan), [p, plan])
  const swaps = useMemo(() => foodSwaps(p, state.foods, today), [p, state.foods, today])
  const eaten = nutritionForDay(state.foods, today)
  const left = { kcal: plan.calories - eaten.kcal, protein: plan.protein - eaten.protein }
  const ideas = mealIdeasFor(p, left, slot).filter((m) => m.slot === slot)
  const day = plan.days[Math.min(dayIndex, plan.days.length - 1)]
  const fuel = workoutFuel(day, sessionMinutes(day, p.goal), p)

  const add = (name: string, entry: ReturnType<typeof foodItemToEntry>) => {
    update((s) => ({ ...s, foods: [...s.foods, entry] }))
    toast(`${name} added to today`, 'blue')
  }
  const addFood = (f: FoodItem) => add(f.name, foodItemToEntry(f, { date: today, meal: suggestedMealSlot(), qty: 1 }))
  const addMeal = (m: MealIdea) => add(m.name, mealIdeaToEntry(m, { date: today, meal: slot }))
  const toggleAvoid = (id: Avoid) => update((s) => {
    const now = s.profile!.avoid ?? []
    return { ...s, profile: { ...s.profile!, avoid: now.includes(id) ? now.filter((x) => x !== id) : [...now, id] } }
  })

  const offers = (f: FoodItem) => [f.serving, f.protein >= 1 && `${f.protein} g protein`, f.fiber >= 1 && `${f.fiber} g fibre`].filter(Boolean).join(', ')
  const foodButtons = (foods: FoodItem[]) => foods.length > 0 && (
    <div className="pill-row">
      {foods.map((f) => (
        <button key={f.id} className="chip food-pick" onClick={() => addFood(f)} aria-label={`Add ${f.name}, ${f.serving}, to today`}>
          <span>{f.name}</span><small>{offers(f)}</small>
        </button>
      ))}
    </div>
  )

  return (
    <div className="stack advice" style={{ gap: 18 }}>
      <section className="card pad" aria-labelledby="adv-eat">
        <h2 id="adv-eat">How you eat</h2>
        <p className="small dim">Every suggestion below follows these.</p>
        <div className="pill-row" role="group" aria-label="Diet">
          {DIETS.map((d) => (
            <button key={d.id} className={`chip ${(p.diet ?? 'any') === d.id ? 'on' : ''}`} aria-pressed={(p.diet ?? 'any') === d.id}
              onClick={() => update((s) => ({ ...s, profile: { ...s.profile!, diet: d.id } }))}>{d.label}</button>
          ))}
        </div>
        <details className="how" open={!!p.avoid?.length}>
          <summary>Foods to avoid{p.avoid?.length ? ` (${p.avoid.length})` : ''}</summary>
          <div className="pill-row" role="group" aria-label="Foods to avoid">
            {AVOIDS.map((a) => (
              <button key={a.id} className={`chip ${p.avoid?.includes(a.id) ? 'on' : ''}`} aria-pressed={!!p.avoid?.includes(a.id)} onClick={() => toggleAvoid(a.id)}>{a.label}</button>
            ))}
          </div>
          <p className="small dim" style={{ marginTop: 10 }}>If you have an allergy, always check the label. Brands use different ingredients, and we can’t see traces or cross-contamination.</p>
        </details>
      </section>

      <section className="card pad" aria-labelledby="adv-tips">
        <h2 id="adv-tips">What to change first</h2>
        <p className="small dim">
          {week.days >= TIP_DAYS
            ? `Based on ${week.days} full ${week.days === 1 ? 'day' : 'days'} in your last week of food logs.`
            : `Log your food for ${TIP_DAYS} full days to get advice based on what you eat. You have ${week.days} so far. Today counts once it is over.`}
        </p>
        {tips.length > 0 && (
          <ul className="tips">
            {tips.map((t) => (
              <li key={t.id} className={t.tone}>
                <h3>{t.title}</h3>
                <p>{t.text} {t.source && <Source id={t.source} />}</p>
                {foodButtons(t.foods ?? [])}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card pad" aria-labelledby="adv-meals">
        <h2 id="adv-meals">Meals that fit today</h2>
        <p className="small dim">You have {Math.max(0, Math.round(left.kcal)).toLocaleString()} kcal and {Math.max(0, Math.round(left.protein))} g of protein left.</p>
        <div className="pill-row" role="group" aria-label="Meal">
          {SLOTS.map((s) => <button key={s.id} className={`chip ${slot === s.id ? 'on' : ''}`} aria-pressed={slot === s.id} onClick={() => setSlot(s.id)}>{s.label}</button>)}
        </div>
        {ideas.length ? (
          <ul className="meal-ideas">
            {ideas.map((m) => (
              <li key={m.id}>
                <div><h3>{m.name}</h3><p className="small dim">{m.description}</p><p className="small tnum">{m.kcal} kcal, {m.protein} g protein, {m.fiber} g fibre</p></div>
                <button className="btn ghost sm" onClick={() => addMeal(m)} aria-label={`Add ${m.name} to today`}><Icon name="plus" size={14} /> Add</button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="small" style={{ marginTop: 14 }}>
            {left.kcal > 0 ? 'None of our meals for this time fit what you have left and what you eat.' : 'You have reached today’s target.'} If you are still hungry, eat. One day over does no harm.
          </p>
        )}
      </section>

      <section className="card pad" aria-labelledby="adv-fuel">
        <h2 id="adv-fuel">Eating around a workout</h2>
        <select className="select" aria-label="Workout" value={dayIndex} onChange={(e) => setDayIndex(Number(e.target.value))}>
          {plan.days.map((d, i) => <option key={d.name} value={i}>{d.name}, about {sessionMinutes(d, p.goal)} min</option>)}
        </select>
        <dl className="fuel-steps">
          <div><dt>Before</dt><dd>{fuel.before}{foodButtons(fuel.beforeFoods)}</dd></div>
          <div><dt>During</dt><dd>{fuel.during}</dd></div>
          <div><dt>After</dt><dd>{fuel.after}{foodButtons(fuel.afterFoods)}</dd></div>
        </dl>
        <p className="small"><Source id={fuel.source} /></p>
      </section>

      <section className="card pad" aria-labelledby="adv-build">
        <h2 id="adv-build">What to build meals from</h2>
        <p className="small dim">Tap a food to add one serving to today.</p>
        {groups.map((g, i) => (
          <details key={g.id} className="how food-group" open={i === 0}>
            <summary>{g.title}</summary>
            <p>{g.text} {g.source && <Source id={g.source} />}</p>
            {foodButtons(g.foods)}
          </details>
        ))}
      </section>

      {swaps.length > 0 && (
        <section className="card pad" aria-labelledby="adv-swaps">
          <h2 id="adv-swaps">Easy swaps</h2>
          <ul className="swaps">
            {swaps.map((s) => (
              <li key={s.from.id}>
                <span>{s.from.name}</span><Icon name="right" size={16} /><b>{s.to.name}</b>
                <small>{s.why}{s.logged ? '. You logged this recently' : ''}</small>
              </li>
            ))}
          </ul>
        </section>
      )}

      {p.age >= 18 && (
        <section className="card pad" aria-labelledby="adv-supp">
          <h2 id="adv-supp">Supplements</h2>
          <p>Most people don’t need any. Three have good evidence behind them:</p>
          <ul className="plain">
            <li><b>Creatine monohydrate,</b> 3 to 5 g a day, for strength and muscle. <Source id="creatine" /></li>
            <li><b>Caffeine,</b> about 3 mg per kg of body weight an hour before training. That is around {Math.min(200, Math.round((p.weightKg * 3) / 10) * 10)} mg for you. Avoid it late in the day. <Source id="caffeine" /></li>
            <li><b>Protein powder,</b> only if it is easier than food. It works no better than protein from meals.</li>
          </ul>
          <p className="small dim">Ask a doctor or pharmacist first if you are pregnant, take medicine, or have a heart, kidney or liver condition.</p>
        </section>
      )}

      <p className="disclaimer">General advice for healthy people. If you have diabetes, kidney disease, a food allergy, an eating disorder or another condition that affects what you eat, follow your doctor or dietitian instead.</p>
    </div>
  )
}
