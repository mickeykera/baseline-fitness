import type { CustomFood, FoodEntry, MealSlot } from './lib'

export type FoodCategory =
  | 'Protein'
  | 'Carbs'
  | 'Fruit & veg'
  | 'Fats'
  | 'Drinks'
  | 'Snacks & treats'

export interface FoodItem {
  id: string
  name: string
  category: FoodCategory
  serving: string
  kcal: number
  protein: number
  carbs: number
  fat: number
  fiber: number
  tags?: string[]
}

export const FOOD_CATEGORIES: FoodCategory[] = [
  'Protein', 'Carbs', 'Fruit & veg', 'Fats', 'Drinks', 'Snacks & treats',
]

function f(
  id: string,
  name: string,
  category: FoodCategory,
  serving: string,
  kcal: number,
  protein: number,
  carbs: number,
  fat: number,
  fiber: number,
  tags: string[] = [],
): FoodItem {
  return { id, name, category, serving, kcal, protein, carbs, fat, fiber, tags }
}

/** Per-serving values from common food composition tables. Estimates, not lab data. */
export const FOOD_LIBRARY: FoodItem[] = [
  // Protein — meat, fish, eggs, dairy
  f('chicken-breast', 'Chicken breast, cooked', 'Protein', '100 g', 165, 31, 0, 3.6, 0, ['lean']),
  f('chicken-thigh', 'Chicken thigh, cooked', 'Protein', '100 g', 209, 26, 0, 11, 0),
  f('turkey-breast', 'Turkey breast, cooked', 'Protein', '100 g', 135, 30, 0, 1, 0, ['lean']),
  f('lean-beef', 'Lean beef steak, cooked', 'Protein', '100 g', 217, 26, 0, 12, 0),
  f('ground-beef', 'Ground beef 90%, cooked', 'Protein', '100 g', 176, 20, 0, 10, 0),
  f('pork-tenderloin', 'Pork tenderloin, cooked', 'Protein', '100 g', 143, 26, 0, 3.5, 0, ['lean']),
  f('salmon', 'Salmon, cooked', 'Protein', '100 g', 208, 20, 0, 13, 0, ['omega-3']),
  f('tuna-canned', 'Tuna, canned in water', 'Protein', '100 g', 116, 26, 0, 1, 0, ['lean']),
  f('tuna-pouch', 'Tuna pouch', 'Protein', '1 pouch (74 g)', 90, 20, 0, 1, 0),
  f('cod', 'Cod, cooked', 'Protein', '100 g', 105, 23, 0, 1, 0, ['lean']),
  f('shrimp', 'Shrimp, cooked', 'Protein', '100 g', 99, 24, 0, 0.3, 0, ['lean']),
  f('sardines', 'Sardines, canned', 'Protein', '100 g', 208, 25, 0, 11, 0, ['omega-3']),
  f('mackerel', 'Mackerel, cooked', 'Protein', '100 g', 205, 19, 0, 14, 0, ['omega-3']),
  f('egg', 'Whole egg', 'Protein', '1 large', 72, 6.3, 0.4, 4.8, 0),
  f('egg-white', 'Egg white', 'Protein', '1 large', 17, 3.6, 0.2, 0.1, 0, ['lean']),
  f('greek-yogurt-0', 'Greek yogurt, 0%', 'Protein', '170 g cup', 100, 17, 6, 0, 0, ['lean']),
  f('greek-yogurt-2', 'Greek yogurt, 2%', 'Protein', '170 g cup', 140, 15, 7, 4, 0),
  f('cottage-cheese', 'Cottage cheese, 2%', 'Protein', '113 g', 90, 12, 5, 2.5, 0, ['lean']),
  f('skyr', 'Skyr, plain', 'Protein', '150 g', 95, 16, 6, 0.3, 0, ['lean']),
  f('cheddar', 'Cheddar cheese', 'Protein', '30 g', 120, 7, 0.4, 10, 0),
  f('mozzarella', 'Mozzarella', 'Protein', '30 g', 85, 6.3, 0.6, 6.3, 0),
  f('feta', 'Feta cheese', 'Protein', '30 g', 75, 4, 1, 6, 0),
  f('halloumi', 'Halloumi', 'Protein', '50 g', 165, 11, 1, 13, 0),
  f('ricotta', 'Ricotta', 'Protein', '100 g', 174, 11, 3, 13, 0),
  f('milk-2', 'Milk, 2%', 'Protein', '240 ml', 122, 8, 12, 4.8, 0),
  f('milk-skim', 'Skim milk', 'Protein', '240 ml', 83, 8, 12, 0.2, 0, ['lean']),
  f('soy-milk', 'Soy milk, unsweetened', 'Protein', '240 ml', 80, 7, 4, 4, 1, ['vegan']),
  f('whey', 'Whey protein', 'Protein', '1 scoop (30 g)', 120, 24, 3, 1.5, 0, ['supplement']),
  f('casein', 'Casein protein', 'Protein', '1 scoop (30 g)', 110, 24, 2, 1, 0, ['supplement']),
  f('pea-protein', 'Pea protein', 'Protein', '1 scoop (30 g)', 120, 24, 2, 2, 1, ['vegan', 'supplement']),
  f('protein-bar', 'Protein bar', 'Protein', '1 bar (60 g)', 200, 20, 20, 7, 3),
  f('protein-shake', 'Ready-to-drink protein shake', 'Protein', '1 bottle (330 ml)', 150, 30, 8, 2, 0),
  f('turkey-slices', 'Deli turkey slices', 'Protein', '60 g', 60, 11, 1, 1, 0, ['lean']),
  f('lean-ham', 'Lean ham', 'Protein', '60 g', 70, 11, 1, 3, 0),
  f('beef-jerky', 'Beef jerky', 'Protein', '30 g', 80, 12, 3, 2, 0),
  f('tofu-firm', 'Tofu, firm', 'Protein', '100 g', 144, 17, 3, 9, 2, ['vegan']),
  f('tempeh', 'Tempeh', 'Protein', '100 g', 192, 20, 8, 11, 5, ['vegan']),
  f('edamame', 'Edamame, shelled', 'Protein', '100 g', 121, 12, 9, 5, 5, ['vegan']),
  f('seitan', 'Seitan', 'Protein', '100 g', 120, 21, 4, 2, 1, ['vegan']),
  f('lentils', 'Lentils, cooked', 'Protein', '100 g', 116, 9, 20, 0.4, 8, ['vegan']),
  f('chickpeas', 'Chickpeas, cooked', 'Protein', '100 g', 164, 9, 27, 2.6, 8, ['vegan']),
  f('black-beans', 'Black beans, cooked', 'Protein', '100 g', 132, 9, 24, 0.5, 8.7, ['vegan']),
  f('kidney-beans', 'Kidney beans, cooked', 'Protein', '100 g', 127, 8.7, 23, 0.5, 6.4, ['vegan']),

  // Carbs — grains, bread, potatoes
  f('white-rice', 'White rice, cooked', 'Carbs', '200 g', 260, 5, 56, 0.6, 0.8),
  f('brown-rice', 'Brown rice, cooked', 'Carbs', '200 g', 246, 5.5, 51, 2, 3.2),
  f('quinoa', 'Quinoa, cooked', 'Carbs', '185 g', 222, 8, 39, 3.6, 5),
  f('oats', 'Rolled oats, dry', 'Carbs', '80 g', 300, 10, 54, 6, 8),
  f('oatmeal', 'Oatmeal, cooked', 'Carbs', '1 cup', 154, 6, 27, 3, 4),
  f('whole-wheat-bread', 'Whole-wheat bread', 'Carbs', '1 slice', 80, 4, 14, 1, 2),
  f('white-bread', 'White bread', 'Carbs', '1 slice', 75, 2.5, 14, 1, 0.6),
  f('sourdough', 'Sourdough bread', 'Carbs', '1 slice', 100, 3.5, 20, 0.5, 1),
  f('bagel', 'Plain bagel', 'Carbs', '1 medium', 245, 10, 48, 1.5, 2),
  f('tortilla-wheat', 'Whole-wheat tortilla', 'Carbs', '1 medium', 140, 5, 24, 4, 4),
  f('tortilla-corn', 'Corn tortilla', 'Carbs', '1 small', 55, 1.4, 11.5, 0.7, 1.5),
  f('pasta', 'Pasta, cooked', 'Carbs', '200 g', 310, 11, 62, 1.8, 3.2),
  f('pasta-whole', 'Whole-wheat pasta, cooked', 'Carbs', '200 g', 300, 12, 60, 2, 5),
  f('couscous', 'Couscous, cooked', 'Carbs', '200 g', 224, 7.5, 46, 0.3, 3),
  f('potato', 'Potato, boiled', 'Carbs', '200 g', 174, 4, 40, 0.2, 3.6),
  f('sweet-potato', 'Sweet potato, baked', 'Carbs', '200 g', 180, 4, 41, 0.2, 6.6),
  f('mash', 'Mashed potato', 'Carbs', '200 g', 226, 4, 35, 8, 3),
  f('rice-cakes', 'Rice cakes', 'Carbs', '2 cakes', 70, 1.4, 14, 0.5, 0.7),
  f('cream-of-rice', 'Cream of rice, dry', 'Carbs', '40 g', 150, 3, 33, 0.4, 0.5),
  f('buckwheat', 'Buckwheat, cooked', 'Carbs', '200 g', 184, 6.8, 40, 1.2, 5.4),
  f('barley', 'Barley, cooked', 'Carbs', '200 g', 246, 4.5, 56, 0.9, 7.4),
  f('high-protein-cereal', 'High-protein cereal', 'Carbs', '50 g', 190, 12, 25, 4, 4),
  f('granola', 'Granola', 'Carbs', '50 g', 220, 5, 30, 9, 4),

  // Fruit & vegetables
  f('banana', 'Banana', 'Fruit & veg', '1 medium', 105, 1.3, 27, 0.4, 3.1),
  f('apple', 'Apple', 'Fruit & veg', '1 medium', 95, 0.5, 25, 0.3, 4.4),
  f('orange', 'Orange', 'Fruit & veg', '1 medium', 62, 1.2, 15, 0.2, 3.1),
  f('strawberries', 'Strawberries', 'Fruit & veg', '150 g', 48, 1, 12, 0.5, 3),
  f('blueberries', 'Blueberries', 'Fruit & veg', '100 g', 57, 0.7, 14, 0.3, 2.4),
  f('raspberries', 'Raspberries', 'Fruit & veg', '100 g', 52, 1.2, 12, 0.7, 6.5),
  f('grapes', 'Grapes', 'Fruit & veg', '150 g', 104, 1, 27, 0.2, 1.4),
  f('mango', 'Mango', 'Fruit & veg', '150 g', 90, 1.2, 23, 0.6, 2.4),
  f('pineapple', 'Pineapple', 'Fruit & veg', '150 g', 75, 0.8, 20, 0.2, 2.1),
  f('kiwi', 'Kiwi', 'Fruit & veg', '2 small', 84, 1.6, 20, 0.8, 3.6),
  f('mixed-berries', 'Mixed berries', 'Fruit & veg', '150 g', 72, 1.1, 17, 0.5, 3.8),
  f('avocado', 'Avocado', 'Fruit & veg', '1/2 medium', 160, 2, 8.5, 14.7, 6.7),
  f('broccoli', 'Broccoli, cooked', 'Fruit & veg', '150 g', 55, 3.7, 11, 0.6, 3.9),
  f('spinach', 'Spinach, raw', 'Fruit & veg', '100 g', 23, 2.9, 3.6, 0.4, 2.2),
  f('kale', 'Kale, raw', 'Fruit & veg', '100 g', 35, 2.9, 4.4, 1.5, 4.1),
  f('bell-pepper', 'Bell pepper', 'Fruit & veg', '1 medium', 31, 1, 6, 0.3, 2.1),
  f('carrot', 'Carrot', 'Fruit & veg', '1 medium', 25, 0.6, 6, 0.1, 1.7),
  f('tomato', 'Tomato', 'Fruit & veg', '1 medium', 22, 1.1, 4.8, 0.2, 1.5),
  f('cucumber', 'Cucumber', 'Fruit & veg', '100 g', 15, 0.7, 3.6, 0.1, 0.5),
  f('green-beans', 'Green beans, cooked', 'Fruit & veg', '150 g', 46, 2.7, 10, 0.2, 4),
  f('asparagus', 'Asparagus, cooked', 'Fruit & veg', '150 g', 30, 3.3, 5.8, 0.2, 3),
  f('zucchini', 'Zucchini, cooked', 'Fruit & veg', '150 g', 26, 1.8, 4.7, 0.5, 1.5),
  f('salad-greens', 'Mixed salad greens', 'Fruit & veg', '100 g', 20, 1.5, 3, 0.3, 1.8),
  f('mushrooms', 'Mushrooms, cooked', 'Fruit & veg', '100 g', 22, 3.1, 3.3, 0.3, 1),
  f('onion', 'Onion', 'Fruit & veg', '100 g', 40, 1.1, 9, 0.1, 1.7),
  f('cauliflower-rice', 'Cauliflower rice', 'Fruit & veg', '150 g', 38, 2.3, 7.5, 0.4, 3),
  f('roast-veg', 'Roast vegetables', 'Fruit & veg', '200 g', 120, 3, 15, 6, 5),

  // Fats, oils, nuts, condiments
  f('olive-oil', 'Olive oil', 'Fats', '1 tbsp', 119, 0, 0, 13.5, 0),
  f('avocado-oil', 'Avocado oil', 'Fats', '1 tbsp', 124, 0, 0, 14, 0),
  f('butter', 'Butter', 'Fats', '10 g', 72, 0.1, 0, 8, 0),
  f('peanut-butter', 'Peanut butter', 'Fats', '2 tbsp (32 g)', 190, 8, 7, 16, 2),
  f('almond-butter', 'Almond butter', 'Fats', '2 tbsp (32 g)', 196, 7, 6, 18, 3),
  f('almonds', 'Almonds', 'Fats', '30 g', 174, 6, 6, 15, 3.8),
  f('walnuts', 'Walnuts', 'Fats', '30 g', 196, 4.6, 4, 19.6, 2),
  f('cashews', 'Cashews', 'Fats', '30 g', 165, 5.5, 9, 13, 1),
  f('mixed-nuts', 'Mixed nuts', 'Fats', '30 g', 173, 5, 6, 15, 2.5),
  f('chia', 'Chia seeds', 'Fats', '2 tbsp (24 g)', 138, 4.7, 12, 8.7, 10),
  f('flax', 'Ground flaxseed', 'Fats', '2 tbsp (14 g)', 74, 2.6, 4, 6, 3.8),
  f('pumpkin-seeds', 'Pumpkin seeds', 'Fats', '30 g', 170, 9, 5, 14, 2),
  f('hummus', 'Hummus', 'Fats', '2 tbsp (30 g)', 70, 2, 4, 5, 1.2),
  f('guacamole', 'Guacamole', 'Fats', '2 tbsp (30 g)', 50, 0.7, 3, 4.5, 2),
  f('mayo', 'Mayonnaise', 'Fats', '1 tbsp', 94, 0.1, 0.1, 10.3, 0),
  f('ranch', 'Ranch dressing', 'Fats', '2 tbsp', 129, 0.4, 2, 13.5, 0),
  f('tahini', 'Tahini', 'Fats', '2 tbsp (30 g)', 178, 5, 6, 16, 3),
  f('coconut-milk', 'Coconut milk, light', 'Fats', '100 ml', 73, 0.8, 1.8, 7, 0),
  f('honey', 'Honey', 'Fats', '1 tbsp', 64, 0.1, 17, 0, 0),
  f('jam', 'Jam', 'Fats', '1 tbsp', 50, 0.1, 13, 0, 0.4),
  f('soy-sauce', 'Soy sauce', 'Fats', '1 tbsp', 9, 1.3, 0.8, 0, 0),
  f('marinara', 'Marinara sauce', 'Fats', '125 g', 70, 2.5, 10, 2, 2.5),
  f('salsa', 'Salsa', 'Fats', '2 tbsp', 10, 0.5, 2, 0, 0.5),

  // Drinks
  f('coffee', 'Black coffee', 'Drinks', '1 cup', 2, 0.3, 0, 0, 0),
  f('latte', 'Latte, 2% milk', 'Drinks', '350 ml', 150, 12, 14, 6, 0),
  f('orange-juice', 'Orange juice', 'Drinks', '250 ml', 112, 1.7, 26, 0.5, 0.5),
  f('cola', 'Cola', 'Drinks', '330 ml can', 139, 0, 35, 0, 0),
  f('diet-soda', 'Diet soda', 'Drinks', '330 ml can', 0, 0, 0, 0, 0),
  f('beer', 'Beer', 'Drinks', '330 ml', 140, 1.6, 11, 0, 0),
  f('wine', 'Wine', 'Drinks', '150 ml', 125, 0.1, 4, 0, 0),
  f('electrolyte', 'Electrolyte drink', 'Drinks', '500 ml', 20, 0, 5, 0, 0),

  // Snacks & treats
  f('dark-chocolate', 'Dark chocolate 70%', 'Snacks & treats', '20 g', 120, 1.5, 10, 8, 2.5),
  f('milk-chocolate', 'Milk chocolate', 'Snacks & treats', '20 g', 107, 1.5, 12, 6, 0.7),
  f('popcorn', 'Popcorn', 'Snacks & treats', '30 g', 120, 2, 24, 1.5, 4),
  f('pretzels', 'Pretzels', 'Snacks & treats', '30 g', 108, 3, 23, 1, 1),
  f('potato-chips', 'Potato chips', 'Snacks & treats', '30 g', 160, 2, 15, 10, 1),
  f('ice-cream', 'Vanilla ice cream', 'Snacks & treats', '100 g', 207, 3.5, 24, 11, 0.7),
  f('protein-cookie', 'Protein cookie', 'Snacks & treats', '1 cookie (60 g)', 220, 15, 22, 9, 3),
  f('rice-pudding', 'Rice pudding', 'Snacks & treats', '150 g', 160, 5, 27, 4, 0.3),
  f('fruit-nuts', 'Fruit & nut mix', 'Snacks & treats', '30 g', 130, 3, 15, 7, 2),
]

export const FOOD_BY_ID = new Map(FOOD_LIBRARY.map((x) => [x.id, x]))

export interface MealIdea {
  id: string
  name: string
  description: string
  slot: MealSlot
  kcal: number
  protein: number
  carbs: number
  fat: number
  fiber: number
  tags: string[]
}

const mixes: [string, [string, number][]][] = []
function mix(id: string, name: string, slot: MealSlot, description: string, parts: [string, number][], tags: string[]): MealIdea {
  mixes.push([id, parts])
  const sum = (k: 'kcal' | 'protein' | 'carbs' | 'fat' | 'fiber') =>
    Math.round(parts.reduce((n, [food, qty]) => n + FOOD_BY_ID.get(food)![k] * qty, 0))
  return { id, name, slot, description, tags, kcal: sum('kcal'), protein: sum('protein'), carbs: sum('carbs'), fat: sum('fat'), fiber: sum('fiber') }
}

export const MEAL_IDEAS: MealIdea[] = [
  {
    id: 'protein-oats', name: 'Protein oats & banana', slot: 'breakfast',
    description: '60 g oats cooked in water, 1 scoop whey stirred in, 1 banana and a pinch of salt.',
    kcal: 494, protein: 37, carbs: 70, fat: 8, fiber: 8, tags: ['high protein', 'quick'],
  },
  {
    id: 'yogurt-bowl', name: 'Greek yogurt bowl', slot: 'breakfast',
    description: '200 g 0% Greek yogurt, 150 g mixed berries, 30 g granola and 1 tsp honey.',
    kcal: 356, protein: 25, carbs: 42, fat: 8, fiber: 5, tags: ['high protein', 'no cook'],
  },
  {
    id: 'egg-toast', name: 'Eggs on toast', slot: 'breakfast',
    description: '3 eggs scrambled, 2 slices whole-wheat toast, tomatoes and hot sauce.',
    kcal: 405, protein: 27, carbs: 32, fat: 20, fiber: 5, tags: ['quick'],
  },
  {
    id: 'chicken-rice-bowl', name: 'Chicken rice bowl', slot: 'lunch',
    description: '150 g chicken breast, 200 g cooked rice, broccoli, soy sauce and 1 tsp olive oil.',
    kcal: 588, protein: 49, carbs: 63, fat: 15, fiber: 6, tags: ['high protein', 'meal prep'],
  },
  {
    id: 'salmon-potato', name: 'Salmon & sweet potato', slot: 'dinner',
    description: '150 g salmon, 200 g sweet potato, roasted greens with 1 tsp olive oil.',
    kcal: 620, protein: 39, carbs: 58, fat: 28, fiber: 8, tags: ['omega-3'],
  },
  {
    id: 'tofu-stirfry', name: 'Tofu stir-fry', slot: 'dinner',
    description: '200 g firm tofu, 150 g rice, mixed vegetables, soy sauce and 1 tsp sesame oil.',
    kcal: 560, protein: 34, carbs: 64, fat: 20, fiber: 8, tags: ['vegan', 'high protein'],
  },
  {
    id: 'beef-burrito-bowl', name: 'Beef burrito bowl', slot: 'lunch',
    description: '120 g lean beef, 150 g rice, 100 g black beans, salsa, salad and 1/2 avocado.',
    kcal: 677, protein: 42, carbs: 65, fat: 26, fiber: 12, tags: ['high protein', 'meal prep'],
  },
  {
    id: 'cottage-cheese-plate', name: 'Cottage cheese & fruit', slot: 'snack',
    description: '200 g cottage cheese, 1 apple, 20 g almonds and cinnamon.',
    kcal: 361, protein: 27, carbs: 31, fat: 15, fiber: 6, tags: ['high protein', 'no cook'],
  },
  {
    id: 'protein-shake-meal', name: 'Banana protein shake', slot: 'snack',
    description: '1 scoop whey, 250 ml milk, 1 banana, blended with ice.',
    kcal: 375, protein: 32, carbs: 42, fat: 6, fiber: 4, tags: ['quick', 'high protein'],
  },
  {
    id: 'chickpea-curry', name: 'Chickpea curry & rice', slot: 'dinner',
    description: '200 g chickpeas, 100 ml light coconut milk, 150 g rice, spinach and curry spices.',
    kcal: 562, protein: 20, carbs: 86, fat: 15, fiber: 14, tags: ['vegan', 'fibre'],
  },
  {
    id: 'turkey-wrap', name: 'Turkey wrap', slot: 'lunch',
    description: '1 whole-wheat tortilla, 100 g turkey, 20 g cheddar, salad and mustard.',
    kcal: 360, protein: 36, carbs: 26, fat: 13, fiber: 4, tags: ['quick', 'high protein'],
  },
  {
    id: 'lentil-bolognese', name: 'Lentil bolognese', slot: 'dinner',
    description: '150 g cooked lentils, marinara, 150 g whole-wheat pasta and a little parmesan.',
    kcal: 545, protein: 30, carbs: 75, fat: 14, fiber: 15, tags: ['fibre'],
  },
  // These are added up from the food library, so the numbers always agree with it.
  mix('soy-porridge', 'Peanut butter soy porridge', 'breakfast',
    '60 g oats cooked in 240 ml soy milk, 1 scoop pea protein, 1 tbsp peanut butter and 75 g berries.',
    [['oats', 0.75], ['soy-milk', 1], ['pea-protein', 1], ['peanut-butter', 0.5], ['mixed-berries', 0.5]], ['high protein']),
  mix('tofu-scramble', 'Tofu scramble tacos', 'breakfast',
    '200 g firm tofu scrambled with 1 bell pepper and 50 g spinach, in 2 corn tortillas.',
    [['tofu-firm', 2], ['bell-pepper', 1], ['spinach', 0.5], ['tortilla-corn', 2]], ['high protein']),
  mix('berry-pea-smoothie', 'Berry protein smoothie', 'breakfast',
    '1 scoop pea protein, 1 banana, 150 g frozen berries and 1 tbsp chia seeds, blended with water.',
    [['pea-protein', 1], ['banana', 1], ['mixed-berries', 1], ['chia', 0.5]], ['quick', 'fibre']),
  mix('lentil-quinoa-salad', 'Lentil and quinoa salad', 'lunch',
    '200 g cooked lentils, 185 g cooked quinoa, tomato, cucumber and 2 tsp olive oil with lemon.',
    [['lentils', 2], ['quinoa', 1], ['tomato', 1], ['cucumber', 1], ['olive-oil', 0.67]], ['fibre', 'meal prep']),
  mix('salmon-potato-salad', 'Salmon and potato salad', 'lunch',
    '120 g cooked salmon, 250 g boiled potatoes, 150 g green beans and 1 tsp olive oil.',
    [['salmon', 1.2], ['potato', 1.25], ['green-beans', 1], ['olive-oil', 0.33]], ['omega-3']),
  mix('black-bean-chilli', 'Black bean chilli and rice', 'dinner',
    '200 g cooked black beans in 125 g tomato sauce with 1 bell pepper, 150 g cooked rice and salsa.',
    [['black-beans', 2], ['marinara', 1], ['bell-pepper', 1], ['white-rice', 0.75], ['salsa', 1]], ['fibre', 'meal prep']),
  mix('chicken-traybake', 'Chicken and vegetable traybake', 'dinner',
    '150 g cooked chicken breast, 200 g potatoes and 200 g roast vegetables.',
    [['chicken-breast', 1.5], ['potato', 1], ['roast-veg', 1]], ['high protein']),
  mix('pea-shake', 'Banana pea-protein shake', 'snack',
    '1 scoop pea protein and 1 banana, blended with water and ice.',
    [['pea-protein', 1], ['banana', 1]], ['quick', 'high protein']),
  mix('eggs-apple', 'Boiled eggs and an apple', 'snack',
    '2 boiled eggs and 1 apple.', [['egg', 2], ['apple', 1]], ['no cook']),
  mix('edamame-orange', 'Edamame and an orange', 'snack',
    '150 g shelled edamame with a pinch of salt, and 1 orange.', [['edamame', 1.5], ['orange', 1]], ['high protein', 'fibre']),
  mix('chickpea-snack', 'Spiced chickpeas and grapes', 'snack',
    '100 g cooked chickpeas roasted with paprika, and 150 g grapes.', [['chickpeas', 1], ['grapes', 1]], ['fibre']),
]

export type MixPart = [foodId: string, servings: number]
/** Library foods behind each meal, where the meal is built from the library. */
export const MEAL_PARTS = new Map(mixes)

export function emptyMacros() {
  return { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
}

export function scaleMacros(
  base: { kcal: number; protein: number; carbs: number; fat: number; fiber?: number },
  qty: number,
) {
  return {
    kcal: Math.round(base.kcal * qty * 10) / 10,
    protein: Math.round(base.protein * qty * 10) / 10,
    carbs: Math.round(base.carbs * qty * 10) / 10,
    fat: Math.round(base.fat * qty * 10) / 10,
    fiber: Math.round((base.fiber ?? 0) * qty * 10) / 10,
  }
}

export function uid(prefix = ''): string {
  return `${prefix}${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

export function suggestedMealSlot(now = new Date()): MealSlot {
  const h = now.getHours()
  if (h < 10.5) return 'breakfast'
  if (h < 15) return 'lunch'
  if (h < 21) return 'dinner'
  return 'snack'
}

export function foodItemToEntry(
  item: FoodItem,
  opts: { date: string; meal: MealSlot; qty: number; source?: FoodEntry['source'] },
): FoodEntry {
  const m = scaleMacros(item, opts.qty)
  return {
    id: uid('f-'),
    date: opts.date,
    name: item.name,
    ...m,
    meal: opts.meal,
    serving: opts.qty === 1 ? item.serving : `${opts.qty} × ${item.serving}`,
    qty: opts.qty,
    source: opts.source ?? 'library',
    externalId: item.id,
  }
}

export function customFoodToEntry(
  item: CustomFood,
  opts: { date: string; meal: MealSlot; qty: number },
): FoodEntry {
  const m = scaleMacros(item, opts.qty)
  return {
    id: uid('f-'),
    date: opts.date,
    name: item.name,
    ...m,
    meal: opts.meal,
    serving: opts.qty === 1 ? item.serving : `${opts.qty} × ${item.serving}`,
    qty: opts.qty,
    source: 'custom',
    externalId: item.id,
  }
}

export function mealIdeaToEntry(idea: MealIdea, opts: { date: string; meal?: MealSlot; qty?: number }): FoodEntry {
  const qty = opts.qty ?? 1
  const m = scaleMacros(idea, qty)
  return {
    id: uid('f-'),
    date: opts.date,
    name: idea.name,
    ...m,
    meal: opts.meal ?? idea.slot,
    serving: idea.description,
    qty,
    source: 'meal',
    externalId: idea.id,
  }
}

export function searchFoods(items: FoodItem[], query: string, category?: FoodCategory | 'All'): FoodItem[] {
  const q = query.trim().toLowerCase()
  return items.filter((x) => {
    if (category && category !== 'All' && x.category !== category) return false
    if (!q) return true
    return (
      x.name.toLowerCase().includes(q) ||
      x.category.toLowerCase().includes(q) ||
      (x.tags ?? []).some((t) => t.includes(q))
    )
  })
}

export interface BarcodeFood {
  barcode: string
  name: string
  brand: string
  serving: string
  kcal: number
  protein: number
  carbs: number
  fat: number
  fiber: number
}

function num(v: unknown): number {
  const n = typeof v === 'string' ? parseFloat(v) : typeof v === 'number' ? v : NaN
  return Number.isFinite(n) ? n : 0
}

/** Looks up a product in Open Food Facts. No API key; falls back to a clear error offline. */
export async function lookupBarcode(rawCode: string): Promise<BarcodeFood> {
  const code = rawCode.replace(/\s+/g, '')
  if (!/^\d{8,14}$/.test(code)) throw new Error('Enter an 8–14 digit barcode.')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 12_000)
  try {
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,brands,serving_size,serving_quantity,quantity,nutriments`,
      { signal: controller.signal, headers: { Accept: 'application/json' } },
    )
    if (!res.ok) throw new Error(`Product lookup failed (${res.status}). Check the barcode or try again.`)
    const data = await res.json() as {
      status?: number
      product?: {
        product_name?: string
        brands?: string
        serving_size?: string
        serving_quantity?: number | string
        quantity?: string
        nutriments?: Record<string, unknown>
      }
    }
    const p = data.product
    if (!p || data.status === 0 || !p.product_name) {
      throw new Error('That barcode is not in Open Food Facts yet. Add it as a custom food instead.')
    }
    const n = p.nutriments ?? {}
    const servingQty = num(p.serving_quantity)
    const hasServing = servingQty > 0
    const factor = hasServing ? servingQty / 100 : 1
    const pick = (base: string) => {
      const perServing = n[`${base}_serving`]
      const per100 = n[`${base}_100g`]
      if (perServing != null) return num(perServing)
      if (per100 != null) return num(per100) * factor
      return num(n[base])
    }
    const kcalRaw = pick('energy-kcal')
    const kcal = kcalRaw > 0
      ? kcalRaw
      : pick('energy') > 0
        ? pick('energy') / 4.184
        : 0
    return {
      barcode: code,
      name: p.product_name.trim(),
      brand: (p.brands ?? '').split(',')[0]?.trim() ?? '',
      serving: p.serving_size?.trim() || (hasServing ? `${servingQty} g` : p.quantity?.trim() || '100 g'),
      kcal: Math.round(kcal),
      protein: Math.round(pick('proteins') * 10) / 10,
      carbs: Math.round(pick('carbohydrates') * 10) / 10,
      fat: Math.round(pick('fat') * 10) / 10,
      fiber: Math.round(pick('fiber') * 10) / 10,
    }
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') {
      throw new Error('The barcode lookup timed out. Check your connection and try again.')
    }
    if (e instanceof Error && (e.message.includes('Failed to fetch') || e.message.includes('NetworkError'))) {
      throw new Error('Could not reach Open Food Facts. Offline? Add a custom food or use the food library instead.')
    }
    throw e
  } finally {
    clearTimeout(timer)
  }
}
