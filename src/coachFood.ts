import { isLifting, type DayType } from './data'
import { sessionMinutes, todayISO, weeklySessionCount, type FoodEntry, type MealSlot, type Plan, type Profile, type Session } from './lib'
import { nutritionForDay } from './lib'
import type { FoodItem } from './foods'
import {
  canEat, fibreFoods, findFood, foodNote, foodSwaps, foodTips, mealIdeasFor, proteinFoods, workoutFuel,
} from './nutrition'

const line = (f: FoodItem) => `${f.name} (${f.serving}): ${f.protein} g protein, ${f.fiber} g fibre, ${f.kcal} kcal`
const names = (xs: FoodItem[]) => xs.map((f) => f.name.toLowerCase()).join(', ')

/** Food answers from the same rules as the Advice screen, or null when the
 *  question is about something else. Safety replies are handled before this. */
export function foodAnswer(raw: string, p: Profile, plan: Plan, foods: FoodEntry[], sessions: Session[]): string | null {
  const q = raw.toLowerCase()
  const today = todayISO()
  const eaten = nutritionForDay(foods, today)
  const left = { kcal: plan.calories - eaten.kcal, protein: plan.protein - eaten.protein }

  if (/\b(before|after|pre|post)\b.*\b(workout|train|training|gym|run|running|lift|lifting|session|exercise|cardio|yoga|ride|cycling|swim|swimming|class|match|game)\b/.test(q)
    && /\b(eat|food|meal|snack|fuel|drink|breakfast|carbs?)\b/.test(q)) {
    const wants = (types: DayType[]) => plan.days.find((d) => types.includes(d.type))
    const day = (/\b(run|running|cardio|ride|cycling|swim|swimming)\b/.test(q) && wants(['cardio', 'intervals']))
      || (/\byoga\b/.test(q) && wants(['yoga', 'stretch']))
      || (/\b(lift|lifting|gym)\b/.test(q) && plan.days.find((d) => isLifting(d.type)))
      || plan.days[weeklySessionCount(sessions) % plan.days.length]
    const f = workoutFuel(day, sessionMinutes(day, p.goal), p)
    return `For ${day.name}:\n\nBefore: ${f.before}${f.beforeFoods.length ? ` Try ${names(f.beforeFoods)}.` : ''}\nDuring: ${f.during}\nAfter: ${f.after}${f.afterFoods.length ? ` Good sources for you: ${names(f.afterFoods)}.` : ''}`
  }

  const nutrient = /\bprotein\b/.test(q) ? 'protein' : /\b(fibre|fiber)\b/.test(q) ? 'fibre' : null
  if (nutrient && /\b(high|rich|foods?|sources?|get more|best)\b/.test(q) && !/how much/.test(q)) {
    const items = nutrient === 'protein' ? proteinFoods(p, 5) : fibreFoods(p, 5)
    const target = nutrient === 'protein' ? plan.protein : plan.fiber
    return `Good ${nutrient} foods that fit how you eat:\n\n${items.map((f) => `• ${line(f)}`).join('\n')}\n\nYour target is ${target} g a day. There are more in Food, under Advice.`
  }

  const food = findFood(q)
  if (food && !['coffee', 'beer', 'wine', 'whey', 'casein'].includes(food.id)) {
    if (/\b(swap|instead|alternative|replace|healthier|substitute)\b/.test(q)) {
      const swap = foodSwaps(p, [], today, 99).find((s) => s.from.id === food.id)
      if (swap) return `Try ${swap.to.name.toLowerCase()} instead of ${food.name.toLowerCase()}. ${swap.why}.\n\nYou don't have to give up ${food.name.toLowerCase()}. Swapping it some of the time still helps.`
    }
    if (/\b(is|are|good|bad|healthy|calories|kcal|nutrition|macros|can i|should i|how much)\b/.test(q)) {
      const fits = canEat(p, food.id) ? '' : '\n\nThis may contain something you told us you avoid, so check the label.'
      const note = foodNote(food, plan).text
      return `${food.name}, ${food.serving}: ${food.kcal} kcal, ${food.protein} g protein, ${food.carbs} g carbs, ${food.fat} g fat and ${food.fiber} g fibre.${note ? `\n\n${note}` : ''}\n\nNo single food makes or breaks a plan. What counts is your usual week.${fits}`
    }
  }

  if (/\b(what (should|can|could|do) i (eat|have|cook|make)|what to eat|meal ideas?|recipes?|eat today|(dinner|lunch|breakfast|snack|meal)s?\b.*\b(ideas?|suggest|for me)|suggest.*\b(meal|dinner|lunch|breakfast|snack))/.test(q)) {
    const slot = (['breakfast', 'lunch', 'dinner', 'snack'] as MealSlot[]).find((s) => q.includes(s))
    const ideas = mealIdeasFor(p, left, slot)
    if (!ideas.length) {
      return left.kcal > 0
        ? `You have about ${Math.round(left.kcal)} kcal left today, so something small would fit: ${names(proteinFoods(p, 3))}. If you are still hungry, eat. One day over your target does no harm.`
        : `You have reached today's calorie target. If you are still hungry, eat something with protein or vegetables. One day over your target does no harm.`
    }
    return `These fit what you have left today (${Math.round(left.kcal)} kcal, ${Math.max(0, Math.round(left.protein))} g protein):\n\n${ideas.map((m) => `• ${m.name}: ${m.kcal} kcal, ${m.protein} g protein. ${m.description}`).join('\n')}`
  }

  if (/\b(food advice|nutrition advice|eat better|eat healthier|eat healthy|healthy eating|improve my (diet|eating|food|nutrition)|how is my (diet|eating|food|nutrition))\b/.test(q)) {
    const tips = foodTips(p, plan, foods, today)
    return tips.length
      ? tips.map((t) => `${t.title}. ${t.text}${t.foods?.length ? ` Try ${names(t.foods)}.` : ''}`).join('\n\n')
      : `Log your food for 3 days and I can tell you what to change. Until then: have protein at every meal, eat five portions of vegetables and fruit a day, and choose whole grains and beans often.`
  }
  return null
}
