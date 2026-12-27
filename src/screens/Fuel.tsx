import { useEffect, useMemo, useRef, useState } from 'react'
import {
  nutritionForDay, waterForDay, todayISO, isoAddDays, formatDate, weekdayShort,
  type CustomFood, type FoodEntry, type MealSlot, type MealTemplate,
} from '../lib'
import {
  FOOD_LIBRARY, FOOD_CATEGORIES, FOOD_BY_ID, MEAL_IDEAS, searchFoods, lookupBarcode,
  scaleMacros, customFoodToEntry, foodItemToEntry, mealIdeaToEntry, suggestedMealSlot, uid,
  type FoodCategory, type FoodItem, type MealIdea, type BarcodeFood,
} from '../foods'
import { Working } from '../evidence'
import { energyFor } from '../science'
import { MeasureProgress } from '../TargetUpdate'
import { canEatMeal, foodNote, mealIdeasFor } from '../nutrition'
import { useApp } from '../store'
import { Advice } from './Advice'
import { Field, Icon, MacroBar, Modal, Ring, Toggle } from '../ui'

const MEALS: { id: MealSlot; label: string; icon: string }[] = [
  { id: 'breakfast', label: 'Breakfast', icon: 'sun' },
  { id: 'lunch', label: 'Lunch', icon: 'fork' },
  { id: 'dinner', label: 'Dinner', icon: 'moon' },
  { id: 'snack', label: 'Snacks', icon: 'zap' },
]

const MEAL_LABEL: Record<MealSlot, string> = {
  breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snack: 'Snacks',
}

const POPULAR = ['chicken-breast', 'whey', 'egg', 'banana', 'oats', 'greek-yogurt-0', 'white-rice', 'salmon']

const EMPTY_CUSTOM = { name: '', brand: '', serving: '100 g', kcal: '', protein: '', carbs: '', fat: '', fiber: '' }

type Selected =
  | { kind: 'library'; item: FoodItem }
  | { kind: 'custom'; item: CustomFood }
  | { kind: 'idea'; item: MealIdea }
  | { kind: 'barcode'; food: BarcodeFood }

function selectedBase(sel: Selected) {
  if (sel.kind === 'library') return { name: sel.item.name, brand: '', serving: sel.item.serving, kcal: sel.item.kcal, protein: sel.item.protein, carbs: sel.item.carbs, fat: sel.item.fat, fiber: sel.item.fiber, note: '' }
  if (sel.kind === 'custom') return { name: sel.item.name, brand: sel.item.brand ?? '', serving: sel.item.serving, kcal: sel.item.kcal, protein: sel.item.protein, carbs: sel.item.carbs, fat: sel.item.fat, fiber: sel.item.fiber, note: '' }
  if (sel.kind === 'idea') return { name: sel.item.name, brand: '', serving: '1 serving', kcal: sel.item.kcal, protein: sel.item.protein, carbs: sel.item.carbs, fat: sel.item.fat, fiber: sel.item.fiber, note: sel.item.description }
  return { name: sel.food.name, brand: sel.food.brand, serving: sel.food.serving, kcal: sel.food.kcal, protein: sel.food.protein, carbs: sel.food.carbs, fat: sel.food.fat, fiber: sel.food.fiber, note: `Barcode ${sel.food.barcode}` }
}

function buildEntry(sel: Selected, date: string, meal: MealSlot, qty: number): FoodEntry {
  if (sel.kind === 'library') return foodItemToEntry(sel.item, { date, meal, qty })
  if (sel.kind === 'custom') return customFoodToEntry(sel.item, { date, meal, qty })
  if (sel.kind === 'idea') return mealIdeaToEntry(sel.item, { date, meal, qty })
  const m = scaleMacros(sel.food, qty)
  return {
    id: uid('f-'),
    date,
    name: sel.food.name,
    ...m,
    meal,
    serving: qty === 1 ? sel.food.serving : `${qty} × ${sel.food.serving}`,
    qty,
    source: 'barcode',
    externalId: `bar-${sel.food.barcode}`,
  }
}

export function Fuel() {
  const { state, update, toast, go } = useApp()
  const plan = state.plan!
  const [view, setView] = useState<'log' | 'advice'>(() => (sessionStorage.getItem('baseline.food') === 'advice' ? 'advice' : 'log'))
  useEffect(() => sessionStorage.removeItem('baseline.food'), [])
  const [date, setDate] = useState(todayISO())
  const [addOpen, setAddOpen] = useState(false)
  const [addMeal, setAddMeal] = useState<MealSlot>(suggestedMealSlot())
  const [addMealSlot, setAddMealSlot] = useState<MealSlot>(suggestedMealSlot())
  const [addTab, setAddTab] = useState<'library' | 'custom' | 'barcode' | 'ideas'>('library')
  const [searchQ, setSearchQ] = useState('')
  const [category, setCategory] = useState<FoodCategory | 'All'>('All')
  const [selected, setSelected] = useState<Selected | null>(null)
  const [qty, setQty] = useState(1)
  const [customForm, setCustomForm] = useState(EMPTY_CUSTOM)
  const [barcodeCode, setBarcodeCode] = useState('')
  const [barcodeLoading, setBarcodeLoading] = useState(false)
  const [barcodeError, setBarcodeError] = useState('')
  const [barcodeResult, setBarcodeResult] = useState<BarcodeFood | null>(null)
  const [scannerOpen, setScannerOpen] = useState(false)
  const [scanError, setScanError] = useState('')
  const [templateOpen, setTemplateOpen] = useState(false)
  const [templateName, setTemplateName] = useState('')
  const [templateScope, setTemplateScope] = useState<'day' | MealSlot>('day')
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const scanTimerRef = useRef<number | null>(null)

  const nutrition = nutritionForDay(state.foods, date)
  const dayFoods = state.foods.filter((f) => f.date === date)
  const dayWater = waterForDay(state.water ?? [], date)
  const energy = energyFor(state.profile!)
  const remainingKcal = plan.calories - nutrition.kcal
  const remainingProtein = plan.protein - nutrition.protein
  const waterPct = plan.waterMl > 0 ? Math.min(100, Math.round((dayWater / plan.waterMl) * 100)) : 0
  const fiberPct = plan.fiber > 0 ? Math.min(100, Math.round((nutrition.fiber / plan.fiber) * 100)) : 0

  const filteredLibrary = useMemo(() => searchFoods(FOOD_LIBRARY, searchQ, category), [searchQ, category])

  const favorites = state.foodFavorites ?? []
  const customById = useMemo(() => new Map(state.customFoods.map((c) => [c.id, c])), [state.customFoods])

  const quickItems = useMemo(() => {
    const seen = new Set<string>()
    const out: { id: string; name: string; kcal: number; kind: 'library' | 'custom' }[] = []
    const push = (kind: 'library' | 'custom', id: string) => {
      if (seen.has(id)) return
      if (kind === 'library') {
        const item = FOOD_BY_ID.get(id)
        if (item) { seen.add(id); out.push({ id, name: item.name, kcal: item.kcal, kind }) }
      } else {
        const item = customById.get(id)
        if (item) { seen.add(id); out.push({ id, name: item.name, kcal: item.kcal, kind }) }
      }
    }
    for (const id of favorites) push(customById.has(id) ? 'custom' : 'library', id)
    for (let i = state.foods.length - 1; i >= 0 && out.length < 9; i--) {
      const f = state.foods[i]
      if ((f.source === 'library' || f.source === 'custom') && f.externalId) push(f.source, f.externalId)
    }
    if (out.length < 4) for (const id of POPULAR) push('library', id)
    return out.slice(0, 9)
  }, [favorites, customById, state.foods])

  const mealIdeasToGo = useMemo(
    () => mealIdeasFor(state.profile!, { kcal: remainingKcal, protein: remainingProtein }),
    [state.profile, remainingKcal, remainingProtein],
  )
  const allIdeas = useMemo(() => MEAL_IDEAS.filter((m) => canEatMeal(state.profile!, m.id)), [state.profile])

  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => isoAddDays(todayISO(), -(6 - i))), [])
  const weekNutrition = useMemo(() => weekDays.map((d) => ({
    date: d,
    count: state.foods.filter((f) => f.date === d).length,
    ...nutritionForDay(state.foods, d),
  })), [weekDays, state.foods])
  const loggedDays = weekNutrition.filter((d) => d.count > 0)
  const avgKcal = loggedDays.length ? Math.round(loggedDays.reduce((n, d) => n + d.kcal, 0) / loggedDays.length) : 0
  const avgProtein = loggedDays.length ? Math.round(loggedDays.reduce((n, d) => n + d.protein, 0) / loggedDays.length) : 0
  const avgFiber = loggedDays.length ? Math.round(loggedDays.reduce((n, d) => n + d.fiber, 0) / loggedDays.length) : 0
  const proteinDays = loggedDays.filter((d) => d.protein >= plan.protein * 0.9).length
  const loggingStreak = useMemo(() => {
    let n = 0
    for (let i = 0; i < 90; i++) {
      const d = isoAddDays(todayISO(), -i)
      const has = state.foods.some((f) => f.date === d)
      if (has) n++
      else if (i === 0) continue
      else break
    }
    return n
  }, [state.foods])
  const weekMax = Math.max(plan.calories * 1.2, ...weekNutrition.map((d) => d.kcal), 1)

  /* ------------------------------------------------------------ food log */

  function addEntry(entry: FoodEntry, message?: string) {
    update((s) => ({ ...s, foods: [...s.foods, entry] }))
    toast(message ?? `${entry.name} logged`, 'blue')
  }

  function toggleFavorite(id: string) {
    update((s) => {
      const has = (s.foodFavorites ?? []).includes(id)
      return { ...s, foodFavorites: has ? (s.foodFavorites ?? []).filter((x) => x !== id) : [...(s.foodFavorites ?? []), id] }
    })
  }

  function quickAddItem(kind: 'library' | 'custom', id: string) {
    const slot = suggestedMealSlot()
    const meal = date === todayISO() ? slot : 'lunch'
    if (kind === 'library') {
      const item = FOOD_BY_ID.get(id)
      if (!item) return
      addEntry(foodItemToEntry(item, { date, meal, qty: 1 }), `${item.name} added to ${MEAL_LABEL[meal].toLowerCase()}`)
    } else {
      const item = customById.get(id)
      if (!item) return
      addEntry(customFoodToEntry(item, { date, meal, qty: 1 }), `${item.name} added to ${MEAL_LABEL[meal].toLowerCase()}`)
    }
  }

  function quickAddIdea(idea: MealIdea) {
    const entry = mealIdeaToEntry(idea, { date, meal: date === todayISO() ? suggestedMealSlot() : idea.slot })
    addEntry(entry, `${idea.name} added`)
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

  function copyYesterday() {
    const prev = isoAddDays(date, -1)
    const src = state.foods.filter((f) => f.date === prev)
    if (!src.length) { toast(`Nothing logged on ${formatDate(prev)}`); return }
    const copies = src.map((f) => ({ ...f, id: uid('f-'), date }))
    update((s) => ({ ...s, foods: [...s.foods, ...copies] }))
    toast(`Copied ${copies.length} item${copies.length === 1 ? '' : 's'} from ${formatDate(prev)}`, 'blue')
  }

  /* ----------------------------------------------------------- add modal */

  function openAdd(meal?: MealSlot) {
    const slot = meal ?? suggestedMealSlot()
    setAddMeal(slot)
    setAddMealSlot(slot)
    setAddTab('library')
    setSearchQ('')
    setCategory('All')
    setSelected(null)
    setQty(1)
    setBarcodeError('')
    setBarcodeResult(null)
    setAddOpen(true)
  }

  function stopScan() {
    if (scanTimerRef.current) { clearInterval(scanTimerRef.current); scanTimerRef.current = null }
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setScannerOpen(false)
  }

  function closeAdd() {
    stopScan()
    setAddOpen(false)
    setSelected(null)
    setBarcodeError('')
  }

  function switchTab(tab: typeof addTab) {
    if (tab !== 'barcode') stopScan()
    setAddTab(tab)
    setSelected(null)
    setQty(1)
  }

  function choose(sel: Selected) {
    setSelected(sel)
    setQty(1)
    setAddMealSlot(addMeal)
  }

  function confirmAdd() {
    if (!selected) return
    const q = Math.max(0.25, Math.min(20, Number(qty) || 1))
    const entry = buildEntry(selected, date, addMealSlot, q)
    update((s) => ({ ...s, foods: [...s.foods, entry] }))
    toast(`${entry.name} added to ${MEAL_LABEL[entry.meal ?? addMealSlot].toLowerCase()}`, 'blue')
    closeAdd()
  }

  function saveCustom(logNow: boolean) {
    const kcal = Number(customForm.kcal) || 0
    if (!customForm.name.trim() || kcal <= 0) { toast('Add a food name and calories'); return }
    const food: CustomFood = {
      id: uid('cf-'),
      name: customForm.name.trim(),
      brand: customForm.brand.trim() || undefined,
      serving: customForm.serving.trim() || '1 serving',
      kcal,
      protein: Number(customForm.protein) || 0,
      carbs: Number(customForm.carbs) || 0,
      fat: Number(customForm.fat) || 0,
      fiber: Number(customForm.fiber) || 0,
      favorite: false,
      createdAt: new Date().toISOString(),
    }
    if (logNow) {
      const entry = customFoodToEntry(food, { date, meal: addMealSlot, qty: 1 })
      update((s) => ({ ...s, customFoods: [...s.customFoods, food], foods: [...s.foods, entry] }))
      toast(`${food.name} logged`, 'blue')
      setCustomForm(EMPTY_CUSTOM)
      closeAdd()
    } else {
      update((s) => ({ ...s, customFoods: [...s.customFoods, food], foodFavorites: [...(s.foodFavorites ?? []), food.id] }))
      toast('Saved to My Foods', 'blue')
      setCustomForm(EMPTY_CUSTOM)
    }
  }

  function deleteCustom(id: string) {
    update((s) => ({
      ...s,
      customFoods: s.customFoods.filter((c) => c.id !== id),
      foodFavorites: (s.foodFavorites ?? []).filter((x) => x !== id),
    }))
    if (selected?.kind === 'custom' && selected.item.id === id) setSelected(null)
  }

  function saveBarcodeCustom(food: BarcodeFood) {
    const exists = state.customFoods.some((c) => c.name === food.name && (c.brand ?? '') === food.brand)
    if (exists) { toast('Already in My Foods'); return }
    const cf: CustomFood = {
      id: uid('cf-'),
      name: food.name,
      brand: food.brand || undefined,
      serving: food.serving,
      kcal: food.kcal,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat,
      fiber: food.fiber,
      favorite: false,
      createdAt: new Date().toISOString(),
    }
    update((s) => ({ ...s, customFoods: [...s.customFoods, cf], foodFavorites: [...(s.foodFavorites ?? []), cf.id] }))
    toast('Saved to My Foods', 'blue')
  }

  /* ------------------------------------------------------------- barcode */

  async function runBarcodeLookup(rawCode?: string) {
    const code = (rawCode ?? barcodeCode).trim()
    if (!code) { setBarcodeError('Enter a barcode number first.'); return }
    setBarcodeLoading(true)
    setBarcodeError('')
    setBarcodeResult(null)
    setSelected(null)
    try {
      const food = await lookupBarcode(code)
      setBarcodeResult(food)
      setBarcodeCode(code)
      setSelected({ kind: 'barcode', food })
      setQty(1)
      setAddMealSlot(addMeal)
    } catch (e) {
      setBarcodeError(e instanceof Error ? e.message : 'Could not look up that barcode.')
    } finally {
      setBarcodeLoading(false)
    }
  }

  async function startScan() {
    setScanError('')
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setScanError('Camera access is not available in this browser. Type the barcode digits instead.')
      return
    }
    if (!('BarcodeDetector' in window)) {
      setScanError('This browser cannot scan barcodes directly. Type the digits from the package, or use Chrome on Android.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      streamRef.current = stream
      setScannerOpen(true)
    } catch {
      setScanError('Camera permission was denied. Allow camera access or type the barcode.')
    }
  }

  useEffect(() => {
    if (!scannerOpen) return
    const video = videoRef.current
    const stream = streamRef.current
    if (!video || !stream) return
    video.srcObject = stream
    void video.play().catch(() => {})
    const BD = (window as unknown as { BarcodeDetector?: new (opts?: { formats?: string[] }) => { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> } }).BarcodeDetector
    if (!BD) return
    let detector: { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> }
    try {
      detector = new BD({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'] })
    } catch {
      try { detector = new BD() } catch { return }
    }
    let busy = false
    scanTimerRef.current = window.setInterval(() => {
      const v = videoRef.current
      if (busy || !v || v.readyState < 2) return
      busy = true
      detector.detect(v).then((codes) => {
        busy = false
        const raw = codes.find((c) => c.rawValue)?.rawValue
        if (!raw) return
        const clean = raw.replace(/\D/g, '')
        if (clean.length >= 8) {
          if (navigator.vibrate) navigator.vibrate(40)
          stopScan()
          setBarcodeCode(clean)
          void runBarcodeLookup(clean)
        }
      }).catch(() => { busy = false })
    }, 300)
    return () => {
      if (scanTimerRef.current) { clearInterval(scanTimerRef.current); scanTimerRef.current = null }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scannerOpen])

  useEffect(() => () => {
    if (scanTimerRef.current) clearInterval(scanTimerRef.current)
    streamRef.current?.getTracks().forEach((t) => t.stop())
  }, [])

  /* ----------------------------------------------------------- templates */

  function openTemplates() {
    setTemplateName(date === todayISO() ? 'My usual day' : `${formatDate(date)} meals`)
    setTemplateScope('day')
    setTemplateOpen(true)
  }

  function saveTemplate() {
    const scoped = templateScope === 'day' ? dayFoods : dayFoods.filter((f) => (f.meal ?? 'lunch') === templateScope)
    if (!templateName.trim()) { toast('Give the template a name'); return }
    if (!scoped.length) { toast('Log something in that meal first'); return }
    const tpl: MealTemplate = {
      id: uid('tpl-'),
      name: templateName.trim(),
      meal: templateScope === 'day' ? undefined : templateScope,
      items: scoped.map((f) => ({
        meal: f.meal ?? 'lunch', name: f.name, kcal: f.kcal, protein: f.protein,
        carbs: f.carbs, fat: f.fat, fiber: f.fiber,
      })),
      createdAt: new Date().toISOString(),
    }
    update((s) => ({ ...s, mealTemplates: [...s.mealTemplates, tpl] }))
    toast('Meal template saved', 'blue')
    setTemplateName('')
  }

  function applyTemplate(tpl: MealTemplate) {
    const entries: FoodEntry[] = tpl.items.map((it) => ({
      id: uid('f-'),
      date,
      name: it.name,
      kcal: it.kcal,
      protein: it.protein,
      carbs: it.carbs,
      fat: it.fat,
      fiber: it.fiber,
      meal: it.meal ?? tpl.meal ?? suggestedMealSlot(),
      serving: tpl.name,
      source: 'meal',
    }))
    update((s) => ({ ...s, foods: [...s.foods, ...entries] }))
    toast(`Added ${entries.length} item${entries.length === 1 ? '' : 's'} from ${tpl.name}`, 'blue')
    setTemplateOpen(false)
  }

  function deleteTemplate(id: string) {
    update((s) => ({ ...s, mealTemplates: s.mealTemplates.filter((t) => t.id !== id) }))
  }

  /* --------------------------------------------------------------- render */

  const selectedInfo = selected ? selectedBase(selected) : null
  const libraryNote = selected?.kind === 'library' ? foodNote(selected.item, plan) : null
  const selectedMacros = selectedInfo ? scaleMacros(selectedInfo, Math.max(0.25, Number(qty) || 1)) : null
  const isFavoriteSelected = selected?.kind === 'library' ? favorites.includes(selected.item.id)
    : selected?.kind === 'custom' ? favorites.includes(selected.item.id) : false
  const selectedId = selected?.kind === 'library' || selected?.kind === 'custom' ? selected.item.id : null

  return (
    <div className="stack fuel-page" style={{ gap: 18 }}>
      <div className="page-head" style={{ marginBottom: 2 }}>
        <div>
          <h1>Food</h1>
          <div className="sub">{view === 'log' ? 'What you have eaten against today’s target.' : 'What to eat, based on your plan and your log.'}</div>
        </div>
        <div className="seg" role="group" aria-label="Food view">
          <button className={view === 'log' ? 'on' : ''} aria-pressed={view === 'log'} onClick={() => setView('log')}>Log</button>
          <button className={view === 'advice' ? 'on' : ''} aria-pressed={view === 'advice'} onClick={() => setView('advice')}>Advice</button>
        </div>
      </div>

      {view === 'advice' ? <Advice /> : <>
      <div className="row between wrap fuel-toolbar">
        <div className="seg">
          <button onClick={() => setDate(isoAddDays(date, -1))} aria-label="Previous day"><Icon name="left" size={14} /></button>
          <button className={date === todayISO() ? 'on' : ''} onClick={() => setDate(todayISO())}>{date === todayISO() ? 'Today' : formatDate(date)}</button>
          <button onClick={() => setDate(isoAddDays(date, 1))} disabled={date >= todayISO()} aria-label="Next day"><Icon name="right" size={14} /></button>
        </div>
        <div className="row wrap" style={{ gap: 8 }}>
          <button className="btn ghost sm" onClick={copyYesterday}><Icon name="copy" size={14} /> Copy yesterday</button>
          <button className="btn ghost sm" onClick={() => go({ name: 'app', tab: 'settings' })}><Icon name="edit" size={14} /> Edit targets</button>
          <button className="btn ghost sm" onClick={() => setTemplateOpen(true)}><Icon name="bookmark" size={14} /> Templates</button>
          <button className="btn blue" onClick={() => openAdd()}><Icon name="plus" size={15} /> Log food</button>
        </div>
      </div>

      <div className="card pad fuel-hero">
        <div className="fuel-hero-main">
          <Ring value={nutrition.kcal} max={plan.calories} size={154} stroke={11} color="var(--ink)">
            <b>{Math.max(0, Math.round(remainingKcal)).toLocaleString()}</b>
            <span>kcal remaining</span>
          </Ring>
          <div className="macro-bars" style={{ minWidth: 220, flex: 1 }}>
            <MacroBar label="Protein" value={nutrition.protein} max={plan.protein} color="var(--plate-red)" />
            <MacroBar label="Carbs" value={nutrition.carbs} max={plan.carbs} color="var(--plate-blue)" />
            <MacroBar label="Fat" value={nutrition.fat} max={plan.fat} color="var(--plate-yellow)" />
            <MacroBar label="Fibre" value={nutrition.fiber} max={plan.fiber} color="var(--plate-green)" />
            <div className="row between tiny dim" style={{ paddingTop: 2 }}>
              <span>{Math.round(nutrition.kcal)} eaten</span>
              <span>{plan.calories.toLocaleString()} target</span>
            </div>
          </div>
        </div>
        <div className="fuel-hero-foot">
          <div className="kpi"><div className="k">Maintenance</div><div className="v">{plan.tdee.toLocaleString()} <small className="tiny dim">kcal</small></div></div>
          <div className="kpi"><div className="k">Fibre</div><div className="v">{Math.round(nutrition.fiber)}<small className="tiny dim"> / {plan.fiber} g</small></div><div className="meter mini"><i style={{ width: `${fiberPct}%`, background: 'var(--plate-green)' }} /></div></div>
          <div className="kpi"><div className="k">Water</div><div className="v">{(dayWater / 1000).toFixed(1)} <small className="tiny dim">/ {(plan.waterMl / 1000).toFixed(1)} L</small></div></div>
          <div className="kpi"><div className="k">Protein / kg</div><div className="v">{(plan.protein / (state.profile?.weightKg || 1)).toFixed(1)} <small className="tiny dim">g</small></div></div>
        </div>
      </div>

      <details className="card pad how">
        <summary>How your targets were worked out</summary>
        {energy.calories === plan.calories
          ? <Working profile={state.profile!} energy={energy} />
          : <p className="small dim">Your saved targets come from an earlier calculation. Recalculate them in Settings to see each step.</p>}
        <MeasureProgress />
      </details>

      <div className="grid fuel-grid">
        <div className="stack" style={{ gap: 14 }}>
          <div className="card pad meals-card">
            <div className="row between" style={{ marginBottom: 6 }}>
              <div>
                <div className="eyebrow no-rule">Meals</div>
                <h3 className="section-title">{date === todayISO() ? 'Today’s meals' : `Meals · ${formatDate(date)}`}</h3>
              </div>
              <span className="badge">{dayFoods.length} item{dayFoods.length === 1 ? '' : 's'}</span>
            </div>
            {MEALS.map((meal, idx) => {
              const foods = dayFoods.filter((f) => (f.meal ?? 'lunch') === meal.id)
              const kcal = foods.reduce((n, f) => n + f.kcal, 0)
              const protein = foods.reduce((n, f) => n + f.protein, 0)
              return (
                <section className={`meal-block ${idx === 0 ? 'first' : ''}`} key={meal.id} aria-label={meal.label}>
                  <div className="meal-head">
                    <span className="meal-icon"><Icon name={meal.icon} size={16} /></span>
                    <div style={{ minWidth: 0 }}>
                      <div className="meal-title">{meal.label}</div>
                      <div className="meal-sub">{foods.length ? `${protein.toFixed(0)} g protein · ${foods.length} item${foods.length === 1 ? '' : 's'}` : 'Nothing logged yet'}</div>
                    </div>
                    <span className="meal-kcal">{Math.round(kcal)} kcal</span>
                    <button className="btn sm ghost meal-add" onClick={() => openAdd(meal.id)} aria-label={`Add to ${meal.label}`}>
                      <Icon name="plus" size={13} /> Add
                    </button>
                  </div>
                  {foods.length > 0 && (
                    <div className="meal-foods">
                      {foods.map((f) => (
                        <div className="food-row" key={f.id}>
                          <div style={{ minWidth: 0 }}>
                            <div className="fname">{f.name}</div>
                            <div className="fmeta">
                              {f.serving ? `${f.serving} · ` : ''}{Math.round(f.protein)} P · {Math.round(f.carbs)} C · {Math.round(f.fat)} F{f.fiber ? ` · ${Math.round(f.fiber)} fibre` : ''}
                            </div>
                          </div>
                          <div className="fkcal">{Math.round(f.kcal)}</div>
                          <button className="icon-btn sm-icon" aria-label={`Remove ${f.name}`}
                            onClick={() => update((s) => ({ ...s, foods: s.foods.filter((x) => x.id !== f.id) }))}>
                            <Icon name="trash" size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )
            })}
            {dayFoods.length === 0 && (
              <div className="meal-empty-cta">
                <Icon name="fork" size={16} />
                <span>Nothing logged {date === todayISO() ? 'today' : 'for this day'} yet. Search the food library, scan a barcode or copy yesterday.</span>
                <button className="btn sm blue" onClick={() => openAdd()}><Icon name="plus" size={13} /> Add food</button>
              </div>
            )}
          </div>

          <div className="card pad nutrition-week">
            <div className="row between wrap" style={{ gap: 10, marginBottom: 12 }}>
              <div>
                <div className="eyebrow no-rule">Last 7 days</div>
                <h3 className="section-title">Nutrition pattern</h3>
              </div>
              <span className="badge line"><Icon name="flame" size={12} /> {loggingStreak} day logging streak</span>
            </div>
            <div className="nutri-week-grid">
              <div className="nutri-chart-wrap">
                <div className="nutri-chart">
                  <div className="nutri-target-line" style={{ bottom: `${Math.min(100, (plan.calories / weekMax) * 100)}%` }}>
                    <span>{plan.calories.toLocaleString()} target</span>
                  </div>
                  {weekNutrition.map((d) => (
                    <div className="nutri-col" key={d.date} title={`${formatDate(d.date)}: ${Math.round(d.kcal)} kcal`}>
                      <div className="nutri-track">
                        <div className={`nutri-bar ${d.date === todayISO() ? 'today' : ''} ${d.count === 0 ? 'empty' : ''}`}
                          style={{ height: `${d.count ? Math.max(7, (d.kcal / weekMax) * 100) : 0}%` }} />
                      </div>
                      <span className="nutri-day">{weekdayShort(d.date).slice(0, 2)}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="nutri-stats">
                <div className="nutri-stat"><span>Avg intake</span><b>{loggedDays.length ? `${avgKcal.toLocaleString()} kcal` : '—'}</b><small>{loggedDays.length} of 7 days logged</small></div>
                <div className="nutri-stat"><span>Avg protein</span><b>{loggedDays.length ? `${avgProtein} g` : '—'}</b><small>{proteinDays} day{proteinDays === 1 ? '' : 's'} near target</small></div>
                <div className="nutri-stat"><span>Avg fibre</span><b>{loggedDays.length ? `${avgFiber} g` : '—'}</b><small>Target {plan.fiber} g</small></div>
                <div className="nutri-insight">
                  <Icon name="info" size={14} />
                  <span>
                    {loggedDays.length === 0
                      ? 'Log a few meals to see your weekly pattern and protein consistency.'
                      : avgProtein < plan.protein * 0.85
                        ? `Protein is running ${Math.max(0, plan.protein - avgProtein)} g short on average. Anchor each meal with 30–40 g.`
                        : avgFiber < plan.fiber * 0.75
                          ? 'Protein is solid. Add berries, beans, oats or lentils to close the fibre gap.'
                          : 'Protein and fibre look consistent. Keep the weekly average steady rather than chasing perfect days.'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="stack" style={{ gap: 14 }}>
          <div className="card pad">
            <div className="row between" style={{ marginBottom: 8 }}>
              <div>
                <div className="row" style={{ gap: 7 }}><Icon name="drop" size={16} /><h3 style={{ fontWeight: 650, fontSize: 15 }}>Water</h3></div>
                <div className="tiny dim">{dayWater >= plan.waterMl ? 'Target reached' : `${Math.max(0, Math.round((plan.waterMl - dayWater) / 100) / 10)} L to go`}</div>
              </div>
              <span className="badge line">{(dayWater / 1000).toFixed(1)} / {(plan.waterMl / 1000).toFixed(1)} L</span>
            </div>
            <div className="meter blue"><i style={{ width: `${waterPct}%` }} /></div>
            <div className="row wrap" style={{ gap: 8, marginTop: 12 }}>
              <button className="btn sm ghost" onClick={() => addWater(250)}><Icon name="plus" size={13} /> 250 ml</button>
              <button className="btn sm ghost" onClick={() => addWater(500)}><Icon name="plus" size={13} /> 500 ml</button>
              {dayWater > 0 && <button className="btn sm ghost" onClick={undoWater}>Undo</button>}
            </div>
          </div>

          <div className="card pad">
            <div className="row between" style={{ marginBottom: 4 }}>
              <h3 style={{ fontWeight: 650, fontSize: 15 }}>
                {remainingProtein > 0 ? `${Math.round(remainingProtein)} g protein to go` : 'Protein target hit'}
              </h3>
              <button className="link-btn" onClick={() => openAdd()}>Browse</button>
            </div>
            <p className="tiny dim" style={{ marginBottom: 12 }}>
              {remainingKcal > 0 ? `${Math.round(remainingKcal)} kcal left.` : 'You are at target for today.'} {mealIdeasToGo.length ? 'Meals that fit:' : 'If you are still hungry, eat something with protein or vegetables.'}
            </p>
            <div className="stack-sm">
              {mealIdeasToGo.map((idea) => (
                <div key={idea.id} className="idea-row">
                  <div style={{ minWidth: 0 }}>
                    <div className="small strong">{idea.name}</div>
                    <div className="tiny dim">{idea.kcal} kcal · {idea.protein} g P · {idea.slot}</div>
                  </div>
                  <button className="icon-btn sm-icon" onClick={() => quickAddIdea(idea)} aria-label={`Add ${idea.name}`}>
                    <Icon name="plus" size={15} />
                  </button>
                </div>
              ))}
              {remainingProtein <= 0 && <p className="small dim">Nice work. Let hunger guide the rest of the day.</p>}
            </div>
          </div>

          <div className="card pad">
            <div className="row between" style={{ marginBottom: 10 }}>
              <h3 style={{ fontWeight: 650, fontSize: 15 }}>Quick add</h3>
              <button className="link-btn" onClick={() => { switchTab('library'); openAdd() }}>All foods</button>
            </div>
            <div className="pill-row">
              {quickItems.map((item) => (
                <button key={`${item.kind}-${item.id}`} className="chip food-chip" onClick={() => quickAddItem(item.kind, item.id)}>
                  <Icon name="plus" size={12} /> {item.name.split(',')[0]} <span className="dim">{item.kcal}</span>
                </button>
              ))}
            </div>
            <p className="tiny dim" style={{ marginTop: 10 }}>Tap to add one serving to {date === todayISO() ? MEAL_LABEL[suggestedMealSlot()].toLowerCase() : 'lunch'}. Favourites appear first.</p>
          </div>
        </div>
      </div>

      <div className="callout info">
        <Icon name="info" size={16} />
        <div><b>Judgement rule.</b> If your 7-day average weight hasn’t moved in three weeks, adjust by ~150–200 kcal — not by 800. If it’s moving faster than 1% of bodyweight per week, eat a little more.</div>
      </div>

      {addOpen && (
        <Modal title={`Log food · ${MEAL_LABEL[addMealSlot]}`} onClose={closeAdd} wide>
          <div className="food-tabs" role="tablist" aria-label="Add food method">
            <button role="tab" aria-selected={addTab === 'library'} className={`food-tab ${addTab === 'library' ? 'on' : ''}`} onClick={() => switchTab('library')}><Icon name="search" size={15} /> Library</button>
            <button role="tab" aria-selected={addTab === 'custom'} className={`food-tab ${addTab === 'custom' ? 'on' : ''}`} onClick={() => switchTab('custom')}><Icon name="edit" size={15} /> My foods</button>
            <button role="tab" aria-selected={addTab === 'barcode'} className={`food-tab ${addTab === 'barcode' ? 'on' : ''}`} onClick={() => switchTab('barcode')}><Icon name="scan" size={15} /> Barcode</button>
            <button role="tab" aria-selected={addTab === 'ideas'} className={`food-tab ${addTab === 'ideas' ? 'on' : ''}`} onClick={() => switchTab('ideas')}><Icon name="coach" size={15} /> Meal ideas</button>
          </div>

          {addTab === 'library' && (
            <div className="food-tab-body">
              <div className="food-search-row">
                <div className="search-wrap">
                  <Icon name="search" size={16} />
                  <input className="input" value={searchQ} onChange={(e) => setSearchQ(e.target.value)} placeholder="Search chicken, rice, yogurt, vegan…" aria-label="Search food library" autoFocus />
                </div>
                {favorites.length > 0 && (
                  <button className={`chip ${!searchQ && category === 'All' ? '' : ''}`} onClick={() => { setSearchQ(''); setCategory('All') }}>All</button>
                )}
              </div>
              <div className="pill-row category-row">
                {(['All', ...FOOD_CATEGORIES] as (FoodCategory | 'All')[]).map((c) => (
                  <button key={c} className={`chip ${category === c && !searchQ ? 'on' : ''}`} onClick={() => { setCategory(c); setSearchQ('') }}>{c}</button>
                ))}
              </div>
              {!searchQ && category === 'All' && favorites.length > 0 && (
                <div className="fav-strip">
                  <span className="tiny dim">Favourites</span>
                  <div className="pill-row">
                    {favorites.map((id) => {
                      const item = FOOD_BY_ID.get(id)
                      const custom = customById.get(id)
                      const name = item?.name ?? custom?.name
                      if (!name) return null
                      return (
                        <button key={id} className="chip on" onClick={() => {
                          if (item) choose({ kind: 'library', item })
                          else if (custom) choose({ kind: 'custom', item: custom })
                        }}><Icon name="star" size={12} /> {name.split(',')[0]}</button>
                      )
                    })}
                  </div>
                </div>
              )}
              <div className="lib-list">
                {filteredLibrary.length === 0 && (
                  <div className="empty" style={{ padding: '24px 10px' }}>
                    <div className="eicon"><Icon name="search" /></div>
                    <h4>No match in the library</h4>
                    <p>Try another word, or add it in “My foods” or via barcode.</p>
                  </div>
                )}
                {filteredLibrary.slice(0, 80).map((item) => {
                  const fav = favorites.includes(item.id)
                  const isSel = selected?.kind === 'library' && selected.item.id === item.id
                  return (
                    <div className={`lib-row ${isSel ? 'on' : ''}`} key={item.id}>
                      <button className="lib-main" onClick={() => choose({ kind: 'library', item })}>
                        <span className="lib-name">{item.name}</span>
                        <span className="lib-meta">{item.serving} · {item.kcal} kcal · {item.protein} P · {item.carbs} C · {item.fat} F</span>
                      </button>
                      <span className="lib-tag">{item.category}</span>
                      <button className={`star-btn ${fav ? 'on' : ''}`} aria-label={fav ? `Remove ${item.name} from favourites` : `Favourite ${item.name}`} onClick={() => toggleFavorite(item.id)}>
                        <Icon name="star" size={15} />
                      </button>
                      <button className="btn sm ghost lib-add" aria-label={`Add ${item.name}`} onClick={() => addEntry(foodItemToEntry(item, { date, meal: addMealSlot, qty: 1 }))}>
                        <Icon name="plus" size={13} />
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {addTab === 'custom' && (
            <div className="food-tab-body">
              <div className="custom-form-card">
                <div className="row between" style={{ marginBottom: 10 }}>
                  <b style={{ fontSize: 14 }}>Create a food</b>
                  <span className="tiny dim">Stored on this device</span>
                </div>
                <div className="grid two keep" style={{ gap: 10 }}>
                  <Field label="Name"><input className="input" value={customForm.name} onChange={(e) => setCustomForm({ ...customForm, name: e.target.value })} placeholder="Mum’s lasagne" /></Field>
                  <Field label="Brand (optional)"><input className="input" value={customForm.brand} onChange={(e) => setCustomForm({ ...customForm, brand: e.target.value })} placeholder="Brand" /></Field>
                </div>
                <div className="grid two keep" style={{ gap: 10, marginTop: 10 }}>
                  <Field label="Serving"><input className="input" value={customForm.serving} onChange={(e) => setCustomForm({ ...customForm, serving: e.target.value })} placeholder="1 portion (250 g)" /></Field>
                  <Field label="Calories"><input className="input" type="number" inputMode="numeric" value={customForm.kcal} onChange={(e) => setCustomForm({ ...customForm, kcal: e.target.value })} placeholder="kcal" /></Field>
                </div>
                <div className="grid four keep" style={{ gap: 10, marginTop: 10 }}>
                  <Field label="Protein"><input className="input" type="number" inputMode="decimal" value={customForm.protein} onChange={(e) => setCustomForm({ ...customForm, protein: e.target.value })} /></Field>
                  <Field label="Carbs"><input className="input" type="number" inputMode="decimal" value={customForm.carbs} onChange={(e) => setCustomForm({ ...customForm, carbs: e.target.value })} /></Field>
                  <Field label="Fat"><input className="input" type="number" inputMode="decimal" value={customForm.fat} onChange={(e) => setCustomForm({ ...customForm, fat: e.target.value })} /></Field>
                  <Field label="Fibre"><input className="input" type="number" inputMode="decimal" value={customForm.fiber} onChange={(e) => setCustomForm({ ...customForm, fiber: e.target.value })} /></Field>
                </div>
                <div className="row wrap" style={{ gap: 8, marginTop: 12 }}>
                  <button className="btn ghost sm" onClick={() => saveCustom(false)}><Icon name="bookmark" size={13} /> Save to My Foods</button>
                  <button className="btn blue sm" onClick={() => saveCustom(true)}><Icon name="plus" size={13} /> Save & log</button>
                </div>
              </div>

              <div className="section-mini-head">
                <span className="tiny dim">My foods</span>
                <span className="badge">{state.customFoods.length}</span>
              </div>
              {state.customFoods.length === 0 ? (
                <div className="empty" style={{ padding: '18px 10px' }}>
                  <div className="eicon"><Icon name="bookmark" /></div>
                  <h4>No custom foods yet</h4>
                  <p>Add the meals you eat often so logging takes one tap.</p>
                </div>
              ) : (
                <div className="lib-list">
                  {state.customFoods.map((item) => {
                    const fav = favorites.includes(item.id)
                    const isSel = selected?.kind === 'custom' && selected.item.id === item.id
                    return (
                      <div className={`lib-row ${isSel ? 'on' : ''}`} key={item.id}>
                        <button className="lib-main" onClick={() => choose({ kind: 'custom', item })}>
                          <span className="lib-name">{item.name}</span>
                          <span className="lib-meta">{item.brand ? `${item.brand} · ` : ''}{item.serving} · {item.kcal} kcal · {item.protein} P</span>
                        </button>
                        <button className={`star-btn ${fav ? 'on' : ''}`} aria-label={fav ? `Remove ${item.name} from favourites` : `Favourite ${item.name}`} onClick={() => toggleFavorite(item.id)}>
                          <Icon name="star" size={15} />
                        </button>
                        <button className="icon-btn sm-icon" aria-label={`Delete ${item.name}`} onClick={() => deleteCustom(item.id)}><Icon name="trash" size={13} /></button>
                        <button className="btn sm ghost lib-add" aria-label={`Add ${item.name}`} onClick={() => addEntry(customFoodToEntry(item, { date, meal: addMealSlot, qty: 1 }))}>
                          <Icon name="plus" size={13} />
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {addTab === 'barcode' && (
            <div className="food-tab-body">
              <div className="barcode-card">
                <div className="eyebrow no-rule">Open Food Facts lookup</div>
                <h4 style={{ fontFamily: 'var(--display)', fontSize: 22, fontWeight: 700, marginTop: 4 }}>Scan or type a barcode</h4>
                <p className="small dim" style={{ marginTop: 5, marginBottom: 12 }}>
                  Looks up packaged foods by EAN/UPC. Requires a connection; nothing about you is sent.
                </p>
                <div className="barcode-row">
                  <input className="input mono" inputMode="numeric" value={barcodeCode} onChange={(e) => setBarcodeCode(e.target.value)}
                    placeholder="e.g. 3017620422003" aria-label="Barcode number" onKeyDown={(e) => { if (e.key === 'Enter') void runBarcodeLookup() }} />
                  <button className="btn blue" onClick={() => void runBarcodeLookup()} disabled={barcodeLoading}>
                    {barcodeLoading ? 'Looking up…' : 'Look up'}
                  </button>
                  {!scannerOpen && <button className="btn ghost" onClick={() => void startScan()}><Icon name="camera" size={15} /> Scan</button>}
                </div>
                {scannerOpen && (
                  <div className="scanner-box">
                    <video ref={videoRef} muted playsInline aria-label="Barcode camera preview" />
                    <div className="scanner-frame" aria-hidden="true" />
                    <div className="row between scanner-foot">
                      <span className="tiny">Point the camera at the barcode</span>
                      <button className="btn sm ghost" onClick={stopScan}>Stop</button>
                    </div>
                  </div>
                )}
                {scanError && <div className="callout warn" style={{ marginTop: 10 }}><Icon name="info" size={15} /><div>{scanError}</div></div>}
                {barcodeError && <div className="callout warn" style={{ marginTop: 10 }}><Icon name="info" size={15} /><div>{barcodeError}</div></div>}
                {barcodeResult && (
                  <div className="barcode-result">
                    <div className="row between" style={{ gap: 10, alignItems: 'flex-start' }}>
                      <div>
                        <div className="strong">{barcodeResult.name}</div>
                        <div className="tiny dim">{barcodeResult.brand ? `${barcodeResult.brand} · ` : ''}{barcodeResult.serving} · {barcodeResult.kcal} kcal · {barcodeResult.protein} P · {barcodeResult.carbs} C · {barcodeResult.fat} F</div>
                      </div>
                      <button className="btn sm ghost" onClick={() => saveBarcodeCustom(barcodeResult)}><Icon name="bookmark" size={13} /> Save</button>
                    </div>
                  </div>
                )}
                {!barcodeResult && !barcodeError && (
                  <p className="tiny dim" style={{ marginTop: 12, lineHeight: 1.55 }}>
                    Barcode scanning uses the browser’s built-in detector when available (Chrome/Android). On iPhone, Safari or desktop, type the number printed under the barcode — or create the food once in My Foods.
                  </p>
                )}
              </div>
            </div>
          )}

          {addTab === 'ideas' && (
            <div className="food-tab-body">
              <p className="small dim" style={{ marginBottom: 10 }}>Evidence-friendly meals built around a protein anchor. Tap one to adjust the portion before adding.</p>
              <div className="idea-grid">
                {allIdeas.map((idea) => (
                  <button key={idea.id} className={`idea-card ${selected?.kind === 'idea' && selected.item.id === idea.id ? 'on' : ''}`} onClick={() => choose({ kind: 'idea', item: idea })}>
                    <div className="row between" style={{ gap: 8 }}>
                      <span className="strong" style={{ fontSize: 14 }}>{idea.name}</span>
                      <span className="badge line" style={{ textTransform: 'capitalize' }}>{idea.slot}</span>
                    </div>
                    <p className="tiny dim" style={{ marginTop: 3 }}>{idea.description}</p>
                    <div className="macro-pills">
                      <span><b>{idea.kcal}</b> kcal</span><span><b>{idea.protein}</b> P</span><span><b>{idea.carbs}</b> C</span><span><b>{idea.fat}</b> F</span>{idea.fiber > 0 && <span><b>{idea.fiber}</b> fibre</span>}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {selected && selectedInfo && selectedMacros && (
            <div className="add-drawer">
              <div className="add-drawer-head">
                <div style={{ minWidth: 0 }}>
                  <div className="strong add-drawer-name">{selectedInfo.name}</div>
                  <div className="tiny dim">{selectedInfo.brand ? `${selectedInfo.brand} · ` : ''}{selectedInfo.serving}</div>
                  {libraryNote?.text && <div className="small food-note">{libraryNote.text}</div>}
                  {selectedInfo.note && selected.kind === 'idea' && <div className="tiny dim" style={{ marginTop: 2 }}>{selectedInfo.note}</div>}
                </div>
                <div className="add-drawer-kcal">
                  <b>{Math.round(selectedMacros.kcal)}</b>
                  <span>kcal</span>
                </div>
              </div>
              <div className="add-drawer-controls">
                <div className="qty-control">
                  <button type="button" className="icon-btn sm-icon" aria-label="Decrease portion" onClick={() => setQty((q) => Math.max(0.25, Math.round((q - 0.5) * 4) / 4))}><Icon name="minus" size={14} /></button>
                  <input className="input qty-input" type="number" min={0.25} step={0.25} value={qty} aria-label="Portion quantity"
                    onChange={(e) => setQty(Math.max(0.25, Number(e.target.value) || 0.25))} />
                  <span className="tiny dim">× serving</span>
                  <button type="button" className="icon-btn sm-icon" aria-label="Increase portion" onClick={() => setQty((q) => Math.min(20, Math.round((q + 0.5) * 4) / 4))}><Icon name="plus" size={14} /></button>
                </div>
                <div className="row wrap" style={{ gap: 6 }}>
                  {[0.5, 1, 1.5, 2].map((n) => (
                    <button key={n} className={`chip mini ${qty === n ? 'on' : ''}`} onClick={() => setQty(n)}>{n}×</button>
                  ))}
                </div>
              </div>
              <div className="add-drawer-macros">
                <span><b>{selectedMacros.protein.toFixed(1)} g</b> protein</span>
                <span><b>{selectedMacros.carbs.toFixed(1)} g</b> carbs</span>
                <span><b>{selectedMacros.fat.toFixed(1)} g</b> fat</span>
                <span><b>{selectedMacros.fiber.toFixed(1)} g</b> fibre</span>
              </div>
              <div className="add-drawer-foot">
                <select className="select add-meal-select" value={addMealSlot} onChange={(e) => setAddMealSlot(e.target.value as MealSlot)} aria-label="Meal">
                  {MEALS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                </select>
                {selectedId && (
                  <button className={`star-btn drawer-star ${isFavoriteSelected ? 'on' : ''}`} onClick={() => toggleFavorite(selectedId)} aria-label={isFavoriteSelected ? 'Remove from favourites' : 'Save to favourites'}>
                    <Icon name="star" size={16} />
                  </button>
                )}
                <button className="btn blue" onClick={confirmAdd}>Add to {MEAL_LABEL[addMealSlot]}</button>
              </div>
            </div>
          )}

          {!selected && addTab !== 'barcode' && (
            <p className="disclaimer" style={{ marginTop: 12 }}>Estimates are fine. Consistency in logging beats precision in any single meal.</p>
          )}
        </Modal>
      )}

      {templateOpen && (
        <Modal title="Meal templates" onClose={() => setTemplateOpen(false)} wide>
          <p className="small dim" style={{ marginBottom: 14 }}>
            Save meals you repeat, then add the whole template to {date === todayISO() ? 'today' : formatDate(date)} in one tap.
          </p>
          <div className="template-form">
            <Field label="Template name">
              <input className="input" value={templateName} onChange={(e) => setTemplateName(e.target.value)} placeholder="Workday lunch" />
            </Field>
            <Field label="Include">
              <select className="select" value={templateScope} onChange={(e) => setTemplateScope(e.target.value as 'day' | MealSlot)}>
                <option value="day">Everything logged ({dayFoods.length})</option>
                {MEALS.map((m) => (
                  <option key={m.id} value={m.id}>{m.label} ({dayFoods.filter((f) => (f.meal ?? 'lunch') === m.id).length})</option>
                ))}
              </select>
            </Field>
            <button className="btn blue" onClick={saveTemplate}><Icon name="bookmark" size={14} /> Save template</button>
          </div>
          <div className="divider" style={{ margin: '18px 0 12px' }} />
          <div className="row between" style={{ marginBottom: 8 }}>
            <span className="tiny dim">Saved templates</span>
            <span className="badge">{state.mealTemplates.length}</span>
          </div>
          {state.mealTemplates.length === 0 ? (
            <div className="empty" style={{ padding: '22px 10px' }}>
              <div className="eicon"><Icon name="bookmark" /></div>
              <h4>No templates yet</h4>
              <p>Log a typical day or meal, then save it here.</p>
            </div>
          ) : (
            <div className="stack-sm">
              {state.mealTemplates.map((tpl) => {
                const kcal = tpl.items.reduce((n, i) => n + i.kcal, 0)
                const protein = tpl.items.reduce((n, i) => n + i.protein, 0)
                return (
                  <div className="template-row" key={tpl.id}>
                    <div style={{ minWidth: 0 }}>
                      <div className="strong">{tpl.name}</div>
                      <div className="tiny dim">{tpl.items.length} item{tpl.items.length === 1 ? '' : 's'} · {Math.round(kcal)} kcal · {Math.round(protein)} g P{tpl.meal ? ` · ${MEAL_LABEL[tpl.meal]}` : ''}</div>
                    </div>
                    <button className="btn sm blue" onClick={() => applyTemplate(tpl)}><Icon name="plus" size={13} /> Add</button>
                    <button className="icon-btn sm-icon" aria-label={`Delete template ${tpl.name}`} onClick={() => deleteTemplate(tpl.id)}><Icon name="trash" size={13} /></button>
                  </div>
                )
              })}
            </div>
          )}
        </Modal>
      )}
      </>}
    </div>
  )
}
