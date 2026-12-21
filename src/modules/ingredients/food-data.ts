/**
 * Canonical food-composition catalogue: nutrients per 100 g, the allergens each
 * food contains or may contain, diet facts, and the weights needed to turn
 * kitchen measures into grams.
 *
 * Values are rounded from USDA FoodData Central (SR Legacy / Foundation) and,
 * for Indian staples, the Indian Food Composition Tables (IFCT 2017). They are
 * good enough for recipe-level nutrition; swap in a licensed dataset (USDA FDC
 * via USDA_API_KEY, or a licensed IFCT copy) for anything clinical.
 */
import type { NutritionFacts } from '@/types/nutrition';

export type AllergenId =
  | 'peanut' | 'tree_nut' | 'dairy' | 'egg' | 'gluten' | 'soy' | 'shellfish' | 'fish'
  | 'sesame' | 'mustard' | 'mushroom' | 'onion' | 'garlic' | 'corn' | 'sulfites'
  | 'sweeteners' | 'nightshade' | 'celery';

/** Facts used by the diet rules. */
export type DietTag = 'meat' | 'poultry' | 'fish' | 'shellfish' | 'egg' | 'dairy' | 'honey' | 'root' | 'gelatin' | 'alcohol';

export interface FoodRecord {
  name: string;
  per100g: NutritionFacts;
  /** Allergens this food definitely contains. */
  allergens: AllergenId[];
  /** Allergens it may contain (recipe variations, processing, cross-contact). Treated as "check the label". */
  mayContain: AllergenId[];
  diet: DietTag[];
  /** Weight of one piece (one egg, one clove, one medium onion). */
  pieceG?: number;
  /** Weight of one level cup of the food as it is usually measured (chopped, cooked, poured). */
  cupG?: number;
  /** Override for spoon measures where cupG/48 is wrong (e.g. dense spices). */
  tspG?: number;
  /** Bought ready-made: ingredients vary by brand, so the label must be checked. */
  packaged: boolean;
  source: 'USDA' | 'IFCT';
}

type Opts = Partial<Omit<FoodRecord, 'name' | 'per100g'>>;

const f = (
  name: string,
  [calories, protein, carbohydrates, fat, fiber, sugar, sodium]: [number, number, number, number, number, number, number],
  opts: Opts = {},
): FoodRecord => ({
  name,
  per100g: { calories, protein, carbohydrates, fat, fiber, sugar, sodium },
  allergens: opts.allergens ?? [],
  mayContain: opts.mayContain ?? [],
  diet: opts.diet ?? [],
  pieceG: opts.pieceG,
  cupG: opts.cupG,
  tspG: opts.tspG,
  packaged: opts.packaged ?? false,
  source: opts.source ?? 'USDA',
});

const OIL = (name: string, extra: Opts = {}) => f(name, [884, 0, 0, 100, 0, 0, 0], { cupG: 218, ...extra });
const SPICE = (name: string, v: [number, number, number, number, number, number, number], tspG: number, extra: Opts = {}) =>
  f(name, v, { tspG, ...extra });

const LIST: FoodRecord[] = [
  // ---- Poultry, meat, fish
  f('chicken breast', [120, 22.5, 0, 2.6, 0, 0, 45], { diet: ['meat', 'poultry'], pieceG: 200, cupG: 140 }),
  f('chicken thigh', [121, 19.7, 0, 4.1, 0, 0, 84], { diet: ['meat', 'poultry'], pieceG: 110, cupG: 140 }),
  f('ground chicken', [143, 17.4, 0, 8.1, 0, 0, 60], { diet: ['meat', 'poultry'], cupG: 225 }),
  f('turkey breast', [114, 23.7, 0.1, 1.5, 0, 0, 113], { diet: ['meat', 'poultry'], cupG: 140 }),
  f('lean ground beef', [176, 20, 0, 10, 0, 0, 66], { diet: ['meat'], cupG: 225 }),
  f('lean lamb', [134, 20.3, 0, 5.3, 0, 0, 66], { diet: ['meat'], cupG: 140 }),
  f('goat meat', [109, 20.6, 0, 2.3, 0, 0, 82], { diet: ['meat'], cupG: 140 }),
  f('white fish fillet', [82, 18, 0, 0.7, 0, 0, 54], { allergens: ['fish'], diet: ['fish'], pieceG: 150 }),
  f('salmon', [208, 20, 0, 13.4, 0, 0, 59], { allergens: ['fish'], diet: ['fish'], pieceG: 150 }),
  f('tuna canned in water', [116, 25.5, 0, 0.8, 0, 0, 247], { allergens: ['fish'], diet: ['fish'], packaged: true, pieceG: 140 }),
  f('shrimp', [85, 20.1, 0, 0.5, 0, 0, 119], { allergens: ['shellfish'], diet: ['shellfish'], pieceG: 12, cupG: 145 }),

  // ---- Eggs and dairy
  f('egg', [143, 12.6, 0.7, 9.5, 0, 0.4, 142], { allergens: ['egg'], diet: ['egg'], pieceG: 50, cupG: 243 }),
  f('egg white', [52, 10.9, 0.7, 0.2, 0, 0.7, 166], { allergens: ['egg'], diet: ['egg'], pieceG: 33, cupG: 243 }),
  f('paneer', [265, 18.3, 1.2, 20.8, 0, 1.2, 18], { allergens: ['dairy'], diet: ['dairy'], cupG: 150, source: 'IFCT' }),
  f('low-fat paneer', [204, 21, 4, 12, 0, 3, 30], { allergens: ['dairy'], diet: ['dairy'], cupG: 150, source: 'IFCT' }),
  f('greek yogurt low-fat', [73, 10, 3.9, 1.9, 0, 3.6, 34], { allergens: ['dairy'], diet: ['dairy'], cupG: 245 }),
  f('plain yogurt', [61, 3.5, 4.7, 3.3, 0, 4.7, 46], { allergens: ['dairy'], diet: ['dairy'], cupG: 245 }),
  f('cottage cheese low-fat', [72, 12.4, 2.7, 1, 0, 2.7, 406], { allergens: ['dairy'], diet: ['dairy'], cupG: 226, packaged: true }),
  f('whole milk', [61, 3.2, 4.8, 3.3, 0, 5, 43], { allergens: ['dairy'], diet: ['dairy'], cupG: 244 }),
  f('low-fat milk', [42, 3.4, 5, 1, 0, 5, 44], { allergens: ['dairy'], diet: ['dairy'], cupG: 244 }),
  f('skim milk', [34, 3.4, 5, 0.1, 0, 5, 42], { allergens: ['dairy'], diet: ['dairy'], cupG: 245 }),
  f('buttermilk', [40, 3.3, 4.8, 0.9, 0, 4.8, 105], { allergens: ['dairy'], diet: ['dairy'], cupG: 245 }),
  f('heavy cream', [340, 2.8, 2.7, 36, 0, 2.9, 27], { allergens: ['dairy'], diet: ['dairy'], cupG: 238 }),
  f('butter', [717, 0.9, 0.1, 81, 0, 0.1, 11], { allergens: ['dairy'], diet: ['dairy'], cupG: 227 }),
  f('ghee', [900, 0, 0, 100, 0, 0, 0], { allergens: ['dairy'], diet: ['dairy'], cupG: 205 }),
  f('cheddar cheese', [404, 22.9, 3.1, 33.3, 0, 0.5, 653], { allergens: ['dairy'], diet: ['dairy'], cupG: 113, packaged: true }),
  f('part-skim mozzarella', [254, 24.3, 2.8, 15.9, 0, 1.1, 619], { allergens: ['dairy'], diet: ['dairy'], cupG: 112, packaged: true }),
  f('parmesan', [392, 35.8, 3.2, 25.8, 0, 0.8, 1376], { allergens: ['dairy'], diet: ['dairy'], cupG: 100, packaged: true }),
  f('feta cheese', [264, 14.2, 4.1, 21.3, 0, 4.1, 1116], { allergens: ['dairy'], diet: ['dairy'], cupG: 150, packaged: true }),
  f('ricotta part-skim', [138, 11.4, 5.1, 7.9, 0, 0.3, 125], { allergens: ['dairy'], diet: ['dairy'], cupG: 246, packaged: true }),
  f('whey protein powder', [400, 80, 8, 6, 0, 4, 200], { allergens: ['dairy'], mayContain: ['soy', 'sweeteners'], diet: ['dairy'], packaged: true, cupG: 120 }),

  // ---- Plant proteins and legumes
  f('firm tofu', [144, 17.3, 2.8, 8.7, 2.3, 0.6, 14], { allergens: ['soy'], cupG: 252 }),
  f('tempeh', [192, 20.3, 7.6, 10.8, 0, 0, 9], { allergens: ['soy'], cupG: 166 }),
  f('edamame', [121, 11.9, 8.9, 5.2, 5.2, 2.2, 6], { allergens: ['soy'], cupG: 155 }),
  f('unsweetened soy milk', [33, 2.9, 1.7, 1.6, 0.4, 0.4, 37], { allergens: ['soy'], packaged: true, cupG: 243 }),
  f('cooked chickpeas', [164, 8.9, 27.4, 2.6, 7.6, 4.8, 7], { cupG: 164 }),
  f('dried chickpeas', [378, 20.5, 63, 6, 12.2, 10.7, 24], { cupG: 200 }),
  f('roasted chickpeas', [369, 22.5, 58, 5.2, 16.8, 10, 25], { cupG: 140, source: 'IFCT' }),
  f('cooked kidney beans', [127, 8.7, 22.8, 0.5, 6.4, 0.3, 2], { cupG: 177 }),
  f('dried kidney beans', [337, 22.5, 61.3, 1.1, 15.2, 2.2, 12], { cupG: 184 }),
  f('cooked black beans', [132, 8.9, 23.7, 0.5, 8.7, 0.3, 1], { cupG: 172 }),
  f('cooked lentils', [116, 9, 20.1, 0.4, 7.9, 1.8, 2], { cupG: 198 }),
  f('yellow moong dal', [348, 24.5, 59.9, 1.2, 16.3, 6.6, 15], { cupG: 207, source: 'IFCT' }),
  f('red lentils', [358, 24.6, 63.1, 2.2, 10.8, 1.5, 7], { cupG: 192 }),
  f('hummus', [166, 7.9, 14.3, 9.6, 6, 0.3, 379], { allergens: ['sesame'], mayContain: ['garlic'], packaged: true, cupG: 246 }),

  // ---- Grains, flours, breads
  f('basmati rice', [360, 7.1, 79, 0.6, 1.3, 0.1, 1], { cupG: 185 }),
  f('brown rice', [367, 7.5, 76.2, 2.7, 3.4, 0.7, 4], { cupG: 190 }),
  f('cooked white rice', [130, 2.7, 28.2, 0.3, 0.4, 0.1, 1], { cupG: 158 }),
  f('cooked brown rice', [123, 2.7, 25.6, 1, 1.6, 0.2, 4], { cupG: 195 }),
  f('quinoa', [368, 14.1, 64.2, 6.1, 7, 0, 5], { cupG: 170 }),
  f('cooked quinoa', [120, 4.4, 21.3, 1.9, 2.8, 0.9, 7], { cupG: 185 }),
  f('amaranth', [371, 13.6, 65.3, 7, 6.7, 1.7, 4], { cupG: 193 }),
  f('foxtail millet', [351, 12.3, 60.1, 4.3, 6.7, 1, 5], { cupG: 200, source: 'IFCT' }),
  f('rolled oats', [379, 13.2, 67.7, 6.5, 10.1, 1, 6], { mayContain: ['gluten'], cupG: 81 }),
  f('buckwheat', [343, 13.3, 71.5, 3.4, 10, 0, 1], { cupG: 170 }),
  f('thick poha', [346, 6.6, 77.3, 1.2, 2, 0, 5], { cupG: 90, source: 'IFCT' }),
  f('whole wheat flour', [340, 13.2, 72, 2.5, 10.7, 0.4, 2], { allergens: ['gluten'], cupG: 120 }),
  f('all-purpose flour', [364, 10.3, 76.3, 1, 2.7, 0.3, 2], { allergens: ['gluten'], cupG: 125 }),
  f('semolina', [360, 12.7, 72.8, 1.1, 3.9, 0, 1], { allergens: ['gluten'], cupG: 167 }),
  f('chickpea flour', [387, 22.4, 57.8, 6.7, 10.8, 10.9, 64], { cupG: 92 }),
  f('rice flour', [366, 6, 80.1, 1.4, 2.4, 0.1, 0], { cupG: 158 }),
  f('almond flour', [571, 21.4, 21.4, 50, 10.7, 3.6, 0], { allergens: ['tree_nut'], cupG: 96 }),
  f('cornstarch', [381, 0.3, 91.3, 0.1, 0.9, 0, 9], { allergens: ['corn'], cupG: 128 }),
  f('whole wheat pasta', [348, 14.6, 71.3, 2.5, 8.3, 3, 8], { allergens: ['gluten'], packaged: true, cupG: 105 }),
  f('dry pasta', [371, 13, 74.7, 1.5, 3.2, 2.7, 6], { allergens: ['gluten'], mayContain: ['egg'], packaged: true, cupG: 105 }),
  f('cooked pasta', [158, 5.8, 30.9, 0.9, 1.8, 0.6, 1], { allergens: ['gluten'], mayContain: ['egg'], packaged: true, cupG: 140 }),
  f('chickpea pasta', [357, 21.4, 57.1, 6.3, 8.9, 3.6, 36], { packaged: true, cupG: 90 }),
  f('rice noodles', [364, 6, 80.2, 0.6, 1.6, 0.1, 182], { packaged: true, cupG: 90 }),
  f('whole wheat bread', [252, 12.4, 42.7, 3.5, 6, 4.4, 450], { allergens: ['gluten'], mayContain: ['soy', 'sesame', 'dairy'], packaged: true, pieceG: 32 }),
  f('gluten-free bread', [246, 5, 45, 5, 5, 4, 480], { mayContain: ['egg', 'soy', 'dairy'], packaged: true, pieceG: 32 }),
  f('whole wheat tortilla', [297, 9.7, 48.7, 7.4, 6.3, 2.8, 520], { allergens: ['gluten'], packaged: true, pieceG: 45 }),
  f('corn tortilla', [218, 5.7, 44.6, 2.9, 6.3, 0.9, 45], { allergens: ['corn'], packaged: true, pieceG: 26 }),
  f('bread crumbs', [395, 13.4, 72, 5.3, 4.5, 6.2, 732], { allergens: ['gluten'], mayContain: ['soy', 'dairy', 'egg', 'sesame'], packaged: true, cupG: 108 }),

  // ---- Starchy vegetables
  f('potato', [77, 2.1, 17.5, 0.1, 2.1, 0.8, 6], { allergens: ['nightshade'], diet: ['root'], pieceG: 170, cupG: 150 }),
  f('sweet potato', [86, 1.6, 20.1, 0.1, 3, 4.2, 55], { diet: ['root'], pieceG: 130, cupG: 133 }),
  f('sweet corn', [86, 3.3, 18.7, 1.4, 2, 6.3, 15], { allergens: ['corn'], cupG: 145 }),
  f('green peas', [81, 5.4, 14.5, 0.4, 5.7, 5.7, 5], { cupG: 145 }),
  f('pumpkin', [26, 1, 6.5, 0.1, 0.5, 2.8, 1], { cupG: 116 }),
  f('butternut squash', [45, 1, 11.7, 0.1, 2, 2.2, 4], { cupG: 140 }),

  // ---- Vegetables
  f('tomato', [18, 0.9, 3.9, 0.2, 1.2, 2.6, 5], { allergens: ['nightshade'], pieceG: 123, cupG: 180 }),
  f('cherry tomatoes', [18, 0.9, 3.9, 0.2, 1.2, 2.6, 5], { allergens: ['nightshade'], pieceG: 17, cupG: 149 }),
  f('canned chopped tomatoes', [21, 0.8, 4, 0.3, 1.9, 2.7, 115], { allergens: ['nightshade'], packaged: true, cupG: 240, pieceG: 400 }),
  f('tomato puree', [38, 1.7, 9, 0.2, 1.9, 4.8, 28], { allergens: ['nightshade'], packaged: true, cupG: 250 }),
  f('tomato paste', [82, 4.3, 18.9, 0.5, 4.1, 12.2, 59], { allergens: ['nightshade'], packaged: true, cupG: 262 }),
  f('onion', [40, 1.1, 9.3, 0.1, 1.7, 4.2, 4], { allergens: ['onion'], diet: ['root'], pieceG: 110, cupG: 160 }),
  f('shallot', [72, 2.5, 16.8, 0.1, 3.2, 7.9, 12], { allergens: ['onion'], diet: ['root'], pieceG: 25, cupG: 160 }),
  f('spring onion', [32, 1.8, 7.3, 0.2, 2.6, 2.3, 16], { allergens: ['onion'], pieceG: 15, cupG: 100 }),
  f('leek', [61, 1.5, 14.2, 0.3, 1.8, 3.9, 20], { allergens: ['onion'], pieceG: 90, cupG: 89 }),
  f('garlic', [149, 6.4, 33.1, 0.5, 2.1, 1, 17], { allergens: ['garlic'], diet: ['root'], pieceG: 3, cupG: 136 }),
  f('ginger', [80, 1.8, 17.8, 0.8, 2, 1.7, 13], { diet: ['root'], pieceG: 6, cupG: 96 }),
  f('ginger garlic paste', [110, 3.5, 24, 0.6, 2, 1.3, 15], { allergens: ['garlic'], diet: ['root'], packaged: true, tspG: 5, cupG: 240 }),
  f('green chili', [40, 2, 9.5, 0.2, 1.5, 5.1, 7], { allergens: ['nightshade'], pieceG: 4, cupG: 75 }),
  f('jalapeno', [29, 0.9, 6.5, 0.4, 2.8, 4.1, 3], { allergens: ['nightshade'], pieceG: 14, cupG: 90 }),
  f('bell pepper', [31, 1, 6, 0.3, 2.1, 4.2, 4], { allergens: ['nightshade'], pieceG: 120, cupG: 149 }),
  f('eggplant', [25, 1, 5.9, 0.2, 3, 3.5, 2], { allergens: ['nightshade'], pieceG: 450, cupG: 82 }),
  f('spinach', [23, 2.9, 3.6, 0.4, 2.2, 0.4, 79], { cupG: 30 }),
  f('kale', [35, 2.9, 4.4, 1.5, 4.1, 1, 53], { cupG: 21 }),
  f('broccoli', [34, 2.8, 6.6, 0.4, 2.6, 1.7, 33], { cupG: 91, pieceG: 300 }),
  f('cauliflower', [25, 1.9, 5, 0.3, 2, 1.9, 30], { cupG: 107, pieceG: 575 }),
  f('cauliflower rice', [25, 1.9, 5, 0.3, 2, 1.9, 30], { cupG: 107 }),
  f('carrot', [41, 0.9, 9.6, 0.2, 2.8, 4.7, 69], { diet: ['root'], pieceG: 61, cupG: 128 }),
  f('beetroot', [43, 1.6, 9.6, 0.2, 2.8, 6.8, 78], { diet: ['root'], pieceG: 82, cupG: 136 }),
  f('radish', [16, 0.7, 3.4, 0.1, 1.6, 1.9, 39], { diet: ['root'], pieceG: 5, cupG: 116 }),
  f('cucumber', [15, 0.7, 3.6, 0.1, 0.5, 1.7, 2], { pieceG: 300, cupG: 119 }),
  f('zucchini', [17, 1.2, 3.1, 0.3, 1, 2.5, 8], { pieceG: 196, cupG: 124 }),
  f('zucchini noodles', [17, 1.2, 3.1, 0.3, 1, 2.5, 8], { cupG: 124 }),
  f('mushrooms', [22, 3.1, 3.3, 0.3, 1, 2, 5], { allergens: ['mushroom'], pieceG: 18, cupG: 70 }),
  f('cabbage', [25, 1.3, 5.8, 0.1, 2.5, 3.2, 18], { cupG: 89, pieceG: 900 }),
  f('red cabbage', [31, 1.4, 7.4, 0.2, 2.1, 3.8, 27], { cupG: 89 }),
  f('lettuce', [15, 1.4, 2.9, 0.2, 1.3, 0.8, 28], { pieceG: 15, cupG: 36 }),
  f('mixed salad greens', [17, 1.5, 3, 0.2, 1.5, 1, 30], { cupG: 30 }),
  f('green beans', [31, 1.8, 7, 0.2, 2.7, 3.3, 6], { cupG: 110 }),
  f('okra', [33, 1.9, 7.5, 0.2, 3.2, 1.5, 7], { pieceG: 12, cupG: 100 }),
  f('asparagus', [20, 2.2, 3.9, 0.1, 2.1, 1.9, 2], { pieceG: 16, cupG: 134 }),
  f('celery', [14, 0.7, 3, 0.2, 1.6, 1.3, 80], { allergens: ['celery'], pieceG: 40, cupG: 101 }),
  f('mixed frozen vegetables', [65, 2.9, 13.3, 0.5, 4, 3.1, 47], { mayContain: ['corn'], packaged: true, cupG: 135 }),

  // ---- Fruit
  f('avocado', [160, 2, 8.5, 14.7, 6.7, 0.7, 7], { pieceG: 150, cupG: 150 }),
  f('banana', [89, 1.1, 22.8, 0.3, 2.6, 12.2, 1], { pieceG: 118, cupG: 150 }),
  f('apple', [52, 0.3, 13.8, 0.2, 2.4, 10.4, 1], { pieceG: 182, cupG: 125 }),
  f('orange', [47, 0.9, 11.8, 0.1, 2.4, 9.4, 0], { pieceG: 131, cupG: 180 }),
  f('mango', [60, 0.8, 15, 0.4, 1.6, 13.7, 1], { pieceG: 200, cupG: 165 }),
  f('mixed berries', [50, 0.7, 12, 0.3, 2.4, 7, 1], { cupG: 145 }),
  f('strawberries', [32, 0.7, 7.7, 0.3, 2, 4.9, 1], { pieceG: 12, cupG: 152 }),
  f('blueberries', [57, 0.7, 14.5, 0.3, 2.4, 10, 1], { cupG: 148 }),
  f('pomegranate seeds', [83, 1.7, 18.7, 1.2, 4, 13.7, 3], { cupG: 174 }),
  f('pineapple', [50, 0.5, 13.1, 0.1, 1.4, 9.9, 1], { cupG: 165 }),
  f('lemon juice', [22, 0.4, 6.9, 0.2, 0.3, 2.5, 1], { pieceG: 30, cupG: 244 }),
  f('lime juice', [25, 0.4, 8.4, 0.1, 0.4, 1.7, 2], { pieceG: 20, cupG: 242 }),
  f('lemon zest', [47, 1.5, 16, 0.3, 10.6, 4.2, 6], { tspG: 2 }),
  f('raisins', [299, 3.1, 79.2, 0.5, 3.7, 59.2, 11], { mayContain: ['sulfites'], cupG: 145 }),
  f('dried apricots', [241, 3.4, 62.6, 0.5, 7.3, 53.4, 10], { mayContain: ['sulfites'], packaged: true, pieceG: 7, cupG: 130 }),
  f('medjool dates', [277, 1.8, 75, 0.2, 6.7, 66.5, 1], { pieceG: 24, cupG: 147 }),

  // ---- Herbs
  f('fresh coriander', [23, 2.1, 3.7, 0.5, 2.8, 0.9, 46], { cupG: 16, pieceG: 1 }),
  f('fresh basil', [23, 3.2, 2.7, 0.6, 1.6, 0.3, 4], { cupG: 21, pieceG: 0.5 }),
  f('fresh mint', [44, 3.3, 8.4, 0.7, 6.8, 0, 31], { cupG: 23, pieceG: 0.5 }),
  f('fresh parsley', [36, 3, 6.3, 0.8, 3.3, 0.9, 56], { cupG: 60, pieceG: 1 }),
  f('fresh herbs', [40, 3, 7, 0.7, 4, 0.5, 30], { cupG: 25, pieceG: 1 }),
  f('curry leaves', [108, 6.1, 18.7, 1, 6.4, 0, 0], { pieceG: 0.3, cupG: 10, source: 'IFCT' }),

  // ---- Fats, nuts, seeds
  OIL('olive oil'),
  OIL('vegetable oil'),
  OIL('mustard oil', { allergens: ['mustard'] }),
  OIL('sesame oil', { allergens: ['sesame'] }),
  OIL('peanut oil', { allergens: ['peanut'] }),
  OIL('coconut oil', { mayContain: ['tree_nut'] }),
  f('cooking spray', [792, 0, 20, 79, 0, 0, 0], { mayContain: ['soy'], packaged: true, tspG: 0.3 }),
  f('light coconut milk', [74, 0.7, 3, 7, 0, 1, 15], { mayContain: ['tree_nut'], packaged: true, cupG: 240 }),
  f('coconut milk', [197, 2, 2.8, 21.3, 0, 0, 13], { mayContain: ['tree_nut'], packaged: true, cupG: 226 }),
  f('desiccated coconut', [660, 6.9, 23.7, 64.5, 16.3, 7.4, 37], { mayContain: ['tree_nut'], cupG: 80 }),
  f('unsweetened almond milk', [15, 0.6, 0.3, 1.2, 0.2, 0, 72], { allergens: ['tree_nut'], packaged: true, cupG: 240 }),
  f('unsweetened oat milk', [45, 1, 6.7, 1.5, 0.8, 3, 40], { mayContain: ['gluten'], packaged: true, cupG: 240 }),
  f('almonds', [579, 21.2, 21.6, 49.9, 12.5, 4.4, 1], { allergens: ['tree_nut'], pieceG: 1.2, cupG: 143 }),
  f('cashews', [553, 18.2, 30.2, 43.9, 3.3, 5.9, 12], { allergens: ['tree_nut'], pieceG: 1.5, cupG: 137 }),
  f('walnuts', [654, 15.2, 13.7, 65.2, 6.7, 2.6, 2], { allergens: ['tree_nut'], cupG: 117 }),
  f('pistachios', [560, 20.2, 27.2, 45.3, 10.6, 7.7, 1], { allergens: ['tree_nut'], cupG: 123 }),
  f('hazelnuts', [628, 15, 16.7, 60.8, 9.7, 4.3, 0], { allergens: ['tree_nut'], cupG: 135 }),
  f('pecans', [691, 9.2, 13.9, 72, 9.6, 4, 0], { allergens: ['tree_nut'], cupG: 99 }),
  f('pine nuts', [673, 13.7, 13.1, 68.4, 3.7, 3.6, 2], { allergens: ['tree_nut'], cupG: 135 }),
  f('peanuts', [567, 25.8, 16.1, 49.2, 8.5, 4, 18], { allergens: ['peanut'], cupG: 146 }),
  f('peanut butter', [588, 25, 20, 50, 6, 9, 17], { allergens: ['peanut'], packaged: true, cupG: 258 }),
  f('almond butter', [614, 21, 18.8, 55.5, 10.3, 4.4, 7], { allergens: ['tree_nut'], packaged: true, cupG: 250 }),
  f('tahini', [595, 17, 21.2, 53.8, 9.3, 0.5, 115], { allergens: ['sesame'], cupG: 240 }),
  f('chia seeds', [486, 16.5, 42.1, 30.7, 34.4, 0, 16], { cupG: 160 }),
  f('ground flax seeds', [534, 18.3, 28.9, 42.2, 27.3, 1.6, 30], { cupG: 112 }),
  f('pumpkin seeds', [559, 30.2, 10.7, 49, 6, 1.4, 7], { cupG: 129 }),
  f('hemp seeds', [553, 31.6, 8.7, 48.8, 4, 1.5, 5], { cupG: 160 }),
  f('sunflower seeds', [584, 20.8, 20, 51.5, 8.6, 2.6, 9], { cupG: 140 }),
  f('sesame seeds', [573, 17.7, 23.5, 49.7, 11.8, 0.3, 11], { allergens: ['sesame'], cupG: 144 }),

  // ---- Sweet
  f('sugar', [387, 0, 100, 0, 0, 99.8, 1], { cupG: 200 }),
  f('brown sugar', [380, 0.1, 98.1, 0, 0, 97, 28], { cupG: 220 }),
  f('jaggery', [383, 0.4, 98, 0.1, 0, 85, 30], { cupG: 200, source: 'IFCT' }),
  f('honey', [304, 0.3, 82.4, 0, 0.2, 82.1, 4], { diet: ['honey'], cupG: 339 }),
  f('maple syrup', [260, 0, 67, 0.1, 0, 60.5, 12], { cupG: 315 }),
  f('stevia', [0, 0, 0, 0, 0, 0, 0], { mayContain: ['sweeteners'], packaged: true, tspG: 0.5 }),
  f('unsweetened cocoa powder', [228, 19.6, 57.9, 13.7, 37, 1.8, 21], { cupG: 86 }),
  f('dark chocolate', [598, 7.8, 45.9, 42.6, 10.9, 24, 20], { mayContain: ['dairy', 'tree_nut', 'peanut', 'soy'], packaged: true, cupG: 170 }),
  f('vanilla extract', [288, 0.1, 12.7, 0.1, 0, 12.7, 9], { diet: ['alcohol'], tspG: 4.2 }),
  f('baking powder', [53, 0, 27.7, 0, 0.2, 0, 10600], { mayContain: ['corn'], packaged: true, tspG: 4.6 }),
  f('baking soda', [0, 0, 0, 0, 0, 0, 27360], { tspG: 4.6 }),
  f('dry yeast', [325, 40.4, 41.2, 7.6, 26.9, 0, 51], { tspG: 3 }),

  // ---- Seasoning, sauces, liquids
  f('salt', [0, 0, 0, 0, 0, 0, 38758], { tspG: 6 }),
  f('black salt', [0, 0, 0, 0, 0, 0, 38000], { tspG: 5 }),
  SPICE('black pepper', [251, 10.4, 64, 3.3, 25.3, 0.6, 20], 2.3),
  SPICE('cumin seeds', [375, 17.8, 44.2, 22.3, 10.5, 2.3, 168], 2.1),
  SPICE('ground cumin', [375, 17.8, 44.2, 22.3, 10.5, 2.3, 168], 2.1),
  SPICE('ground coriander', [298, 12.4, 55, 17.8, 41.9, 0, 35], 1.8),
  SPICE('turmeric', [312, 9.7, 67.1, 3.3, 22.7, 3.2, 27], 3),
  SPICE('garam masala', [379, 15, 45, 15, 25, 3, 96], 2, { packaged: true }),
  SPICE('curry powder', [325, 14.3, 55.8, 14, 53.2, 2.8, 52], 2, { mayContain: ['mustard', 'gluten', 'celery'], packaged: true }),
  SPICE('chaat masala', [250, 10, 45, 5, 20, 2, 9000], 2, { packaged: true }),
  SPICE('red chili powder', [282, 13.5, 49.7, 14.3, 34.8, 10.3, 30], 2.7, { allergens: ['nightshade'] }),
  SPICE('chili flakes', [282, 13.5, 49.7, 14.3, 34.8, 10.3, 30], 1.8, { allergens: ['nightshade'] }),
  SPICE('paprika', [282, 14.1, 54, 12.9, 34.9, 10.3, 68], 2.3, { allergens: ['nightshade'] }),
  SPICE('cayenne pepper', [318, 12, 56.6, 17.3, 27.2, 10.3, 30], 1.8, { allergens: ['nightshade'] }),
  SPICE('kasuri methi', [323, 23, 58.4, 6.4, 24.6, 0, 67], 0.7, { source: 'IFCT' }),
  SPICE('mustard seeds', [508, 26.1, 28.1, 36.2, 12.2, 6.8, 13], 3.3, { allergens: ['mustard'] }),
  SPICE('fennel seeds', [345, 15.8, 52.3, 14.9, 39.8, 0, 88], 2),
  SPICE('fenugreek seeds', [323, 23, 58.4, 6.4, 24.6, 0, 67], 3.7),
  SPICE('asafoetida', [297, 4, 67.8, 1.1, 4.1, 0, 0], 1, { mayContain: ['gluten'], packaged: true }),
  SPICE('moringa powder', [205, 27.1, 38.2, 2.3, 19.2, 0, 9], 2),
  SPICE('cinnamon', [247, 4, 80.6, 1.2, 53.1, 2.2, 10], 2.6),
  SPICE('ground spice', [300, 12, 50, 10, 25, 2, 50], 2),
  SPICE('dried herbs', [265, 9, 68.9, 4.3, 42.5, 4.1, 25], 1),
  SPICE('garlic powder', [331, 16.6, 72.7, 0.7, 9, 2.4, 60], 3.1, { allergens: ['garlic'] }),
  SPICE('onion powder', [341, 10.4, 79.1, 1, 15.2, 6.6, 73], 2.4, { allergens: ['onion'] }),
  f('soy sauce', [53, 8.1, 4.9, 0.6, 0.8, 0.4, 5493], { allergens: ['soy', 'gluten'], packaged: true, cupG: 255 }),
  f('low-sodium soy sauce', [53, 8.1, 4.9, 0.6, 0.8, 0.4, 3333], { allergens: ['soy', 'gluten'], packaged: true, cupG: 255 }),
  f('tamari', [60, 10.5, 5.6, 0.1, 0.8, 1.7, 5586], { allergens: ['soy'], mayContain: ['gluten'], packaged: true, cupG: 255 }),
  f('coconut aminos', [60, 0, 13, 0, 0, 10, 1130], { mayContain: ['tree_nut'], packaged: true, cupG: 240 }),
  f('fish sauce', [35, 5.1, 3.6, 0, 0, 3.6, 7851], { allergens: ['fish'], diet: ['fish'], packaged: true, cupG: 288 }),
  f('oyster sauce', [51, 1.4, 10.9, 0.3, 0.3, 0, 2733], { allergens: ['shellfish'], mayContain: ['gluten', 'soy'], diet: ['shellfish'], packaged: true, cupG: 288 }),
  f('miso', [198, 12.8, 25.4, 6, 5.4, 6.2, 3728], { allergens: ['soy'], mayContain: ['gluten'], packaged: true, cupG: 275 }),
  f('dijon mustard', [66, 4.4, 5.8, 3.3, 3.3, 1.9, 1135], { allergens: ['mustard'], mayContain: ['sulfites'], packaged: true, cupG: 250 }),
  f('mayonnaise', [680, 1, 0.6, 75, 0, 0.6, 635], { allergens: ['egg'], mayContain: ['mustard'], diet: ['egg'], packaged: true, cupG: 220 }),
  f('apple cider vinegar', [21, 0, 0.9, 0, 0, 0.4, 5], { mayContain: ['sulfites'], cupG: 239 }),
  f('vinegar', [18, 0, 0, 0, 0, 0, 2], { cupG: 239 }),
  f('balsamic vinegar', [88, 0.5, 17, 0, 0, 15, 23], { allergens: ['sulfites'], packaged: true, cupG: 255 }),
  f('white wine', [82, 0.1, 2.6, 0, 0, 1, 5], { allergens: ['sulfites'], diet: ['alcohol'], cupG: 236 }),
  f('vegetable stock', [6, 0.5, 1, 0, 0, 0.5, 300], { mayContain: ['celery', 'onion', 'garlic', 'gluten', 'soy'], packaged: true, cupG: 240 }),
  f('low-sodium vegetable stock', [6, 0.5, 1, 0, 0, 0.5, 140], { mayContain: ['celery', 'onion', 'garlic', 'gluten', 'soy'], packaged: true, cupG: 240 }),
  f('chicken stock', [6, 0.6, 0.5, 0.2, 0, 0.3, 343], { mayContain: ['celery', 'onion', 'garlic', 'gluten'], diet: ['meat', 'poultry'], packaged: true, cupG: 240 }),
  f('tomato salsa', [36, 1.5, 7, 0.2, 1.9, 4, 300], { allergens: ['nightshade', 'onion'], mayContain: ['garlic'], packaged: true, cupG: 260 }),
  f('nutritional yeast', [325, 50, 36, 4, 20, 0, 30], { packaged: true, cupG: 60 }),
  f('water chestnuts', [97, 1.4, 23.9, 0.1, 3, 4.8, 14], { cupG: 124 }),
  f('coconut water', [19, 0.7, 3.7, 0.2, 1.1, 2.6, 105], { cupG: 240 }),
  f('water', [0, 0, 0, 0, 0, 0, 0], { cupG: 237 }),
];

export const FOODS: Record<string, FoodRecord> = Object.fromEntries(LIST.map((r) => [r.name, r]));

/**
 * Other names for catalogue foods. Keys are matched as whole words inside the
 * cleaned ingredient name, longest key first, so "brown rice" beats "rice".
 */
export const ALIASES: Record<string, string> = {
  // poultry / meat / fish
  chicken: 'chicken breast', 'chicken breasts': 'chicken breast', 'chicken tenders': 'chicken breast',
  'chicken thighs': 'chicken thigh', 'boneless chicken': 'chicken thigh', 'chicken mince': 'ground chicken', 'minced chicken': 'ground chicken',
  turkey: 'turkey breast', 'ground beef': 'lean ground beef', 'beef mince': 'lean ground beef', beef: 'lean ground beef',
  lamb: 'lean lamb', mutton: 'goat meat', goat: 'goat meat',
  fish: 'white fish fillet', cod: 'white fish fillet', tilapia: 'white fish fillet', basa: 'white fish fillet', 'sea bass': 'white fish fillet', haddock: 'white fish fillet', pomfret: 'white fish fillet',
  salmon: 'salmon', tuna: 'tuna canned in water', prawn: 'shrimp', prawns: 'shrimp', shrimps: 'shrimp',
  // eggs / dairy
  eggs: 'egg', 'whole egg': 'egg', 'egg whites': 'egg white',
  'cottage cheese': 'cottage cheese low-fat', chenna: 'paneer',
  'greek yogurt': 'greek yogurt low-fat', 'hung curd': 'greek yogurt low-fat', yogurt: 'plain yogurt', yoghurt: 'plain yogurt', curd: 'plain yogurt', dahi: 'plain yogurt',
  milk: 'low-fat milk', 'full-fat milk': 'whole milk', 'toned milk': 'low-fat milk', 'skimmed milk': 'skim milk', chaas: 'buttermilk',
  cream: 'heavy cream', 'fresh cream': 'heavy cream', 'double cream': 'heavy cream', 'whipping cream': 'heavy cream',
  cheese: 'cheddar cheese', cheddar: 'cheddar cheese', mozzarella: 'part-skim mozzarella', 'parmesan cheese': 'parmesan', 'parmigiano reggiano': 'parmesan',
  feta: 'feta cheese', ricotta: 'ricotta part-skim', 'protein powder': 'whey protein powder', whey: 'whey protein powder',
  // plant proteins
  tofu: 'firm tofu', 'extra-firm tofu': 'firm tofu', 'soy milk': 'unsweetened soy milk', 'soya milk': 'unsweetened soy milk',
  chickpeas: 'cooked chickpeas', 'roasted chickpea': 'roasted chickpeas', 'roasted chana': 'roasted chickpeas', 'roasted gram': 'roasted chickpeas', 'bhuna chana': 'roasted chickpeas', 'crunchy chickpeas': 'roasted chickpeas', 'canned chickpeas': 'cooked chickpeas', 'boiled chickpeas': 'cooked chickpeas', chole: 'cooked chickpeas', 'kabuli chana': 'cooked chickpeas', garbanzo: 'cooked chickpeas',
  rajma: 'cooked kidney beans', 'kidney beans': 'cooked kidney beans', 'black beans': 'cooked black beans',
  lentils: 'cooked lentils', 'brown lentils': 'cooked lentils', 'green lentils': 'cooked lentils',
  'moong dal': 'yellow moong dal', 'mung dal': 'yellow moong dal', 'masoor dal': 'red lentils', 'red lentil': 'red lentils',
  // grains
  rice: 'basmati rice', 'white rice': 'basmati rice', 'jasmine rice': 'basmati rice', 'basmati': 'basmati rice',
  'cooked rice': 'cooked white rice', 'steamed rice': 'cooked white rice', 'brown basmati rice': 'brown rice',
  oats: 'rolled oats', 'oat': 'rolled oats', 'quick oats': 'rolled oats', 'steel-cut oats': 'rolled oats',
  millet: 'foxtail millet', millets: 'foxtail millet', moringa: 'moringa powder', 'kuttu': 'buckwheat', poha: 'thick poha', 'flattened rice': 'thick poha',
  atta: 'whole wheat flour', 'wheat flour': 'whole wheat flour', maida: 'all-purpose flour', 'plain flour': 'all-purpose flour', flour: 'all-purpose flour',
  sooji: 'semolina', suji: 'semolina', rava: 'semolina', besan: 'chickpea flour', 'gram flour': 'chickpea flour',
  'corn starch': 'cornstarch', cornflour: 'cornstarch', 'corn flour': 'cornstarch',
  pasta: 'whole wheat pasta', spaghetti: 'dry pasta', penne: 'dry pasta', fusilli: 'dry pasta', macaroni: 'dry pasta', noodles: 'dry pasta',
  'rice noodle': 'rice noodles', bread: 'whole wheat bread', 'whole-grain bread': 'whole wheat bread', 'brown bread': 'whole wheat bread',
  roti: 'whole wheat tortilla', chapati: 'whole wheat tortilla', tortilla: 'whole wheat tortilla', wrap: 'whole wheat tortilla', tortillas: 'whole wheat tortilla',
  breadcrumbs: 'bread crumbs', panko: 'bread crumbs',
  // vegetables
  potatoes: 'potato', aloo: 'potato', 'sweet potatoes': 'sweet potato', corn: 'sweet corn', 'corn kernels': 'sweet corn', peas: 'green peas', matar: 'green peas',
  tomatoes: 'tomato', 'cherry tomato': 'cherry tomatoes', 'canned tomatoes': 'canned chopped tomatoes', 'diced tomatoes': 'canned chopped tomatoes', 'crushed tomatoes': 'canned chopped tomatoes',
  'tomato sauce': 'tomato puree', passata: 'tomato puree',
  onions: 'onion', 'red onion': 'onion', 'white onion': 'onion', 'yellow onion': 'onion', shallots: 'shallot',
  'spring onions': 'spring onion', 'green onion': 'spring onion', 'green onions': 'spring onion', scallion: 'spring onion', scallions: 'spring onion', leeks: 'leek',
  'garlic cloves': 'garlic', 'garlic clove': 'garlic', 'ginger-garlic paste': 'ginger garlic paste',
  'green chilli': 'green chili', 'green chilies': 'green chili', 'green chillies': 'green chili', chili: 'green chili', chilli: 'green chili', 'jalapeño': 'jalapeno',
  capsicum: 'bell pepper', 'red bell pepper': 'bell pepper', 'bell peppers': 'bell pepper',
  'red pepper': 'bell pepper', 'green pepper': 'bell pepper', 'yellow pepper': 'bell pepper', 'sweet pepper': 'bell pepper', 'water chestnut': 'water chestnuts',
  brinjal: 'eggplant', aubergine: 'eggplant', baingan: 'eggplant', palak: 'spinach', 'baby spinach': 'spinach',
  'broccoli florets': 'broccoli', gobi: 'cauliflower', 'cauliflower florets': 'cauliflower', carrots: 'carrot', beet: 'beetroot', beets: 'beetroot', mooli: 'radish',
  courgette: 'zucchini', zoodles: 'zucchini noodles', mushroom: 'mushrooms', 'button mushrooms': 'mushrooms', 'cremini mushrooms': 'mushrooms',
  'lettuce leaves': 'lettuce', 'romaine lettuce': 'lettuce', 'salad greens': 'mixed salad greens', arugula: 'mixed salad greens', rocket: 'mixed salad greens',
  'french beans': 'green beans', bhindi: 'okra', 'lady finger': 'okra', 'celery stalk': 'celery', 'mixed vegetables': 'mixed frozen vegetables',
  // fruit
  bananas: 'banana', apples: 'apple', berries: 'mixed berries', strawberry: 'strawberries', blueberry: 'blueberries', pomegranate: 'pomegranate seeds',
  lemon: 'lemon juice', lime: 'lime juice', 'lemon juice': 'lemon juice', 'lime juice': 'lime juice', dates: 'medjool dates',
  // herbs
  coriander: 'fresh coriander', 'coriander leaves': 'fresh coriander', cilantro: 'fresh coriander', dhania: 'fresh coriander',
  basil: 'fresh basil', mint: 'fresh mint', pudina: 'fresh mint', parsley: 'fresh parsley', dill: 'fresh herbs', chives: 'fresh herbs',
  'curry leaf': 'curry leaves', thyme: 'dried herbs', rosemary: 'dried herbs', oregano: 'dried herbs', 'italian seasoning': 'dried herbs', 'mixed herbs': 'dried herbs', 'bay leaf': 'dried herbs', 'bay leaves': 'dried herbs',
  // fats / nuts / seeds
  'extra virgin olive oil': 'olive oil', 'extra-virgin olive oil': 'olive oil', oil: 'vegetable oil', 'sunflower oil': 'vegetable oil', 'canola oil': 'vegetable oil', 'rice bran oil': 'vegetable oil', 'avocado oil': 'vegetable oil', 'groundnut oil': 'peanut oil',
  'oil spray': 'cooking spray', 'almond milk': 'unsweetened almond milk', 'oat milk': 'unsweetened oat milk',
  'coconut cream': 'coconut milk', 'grated coconut': 'desiccated coconut', coconut: 'desiccated coconut',
  almond: 'almonds', cashew: 'cashews', walnut: 'walnuts', pistachio: 'pistachios', peanut: 'peanuts', groundnuts: 'peanuts',
  chia: 'chia seeds', flaxseed: 'ground flax seeds', flaxseeds: 'ground flax seeds', 'flax seeds': 'ground flax seeds', linseed: 'ground flax seeds',
  'sesame seed': 'sesame seeds', til: 'sesame seeds',
  // sweet
  'white sugar': 'sugar', 'caster sugar': 'sugar', 'granulated sugar': 'sugar', gur: 'jaggery', cocoa: 'unsweetened cocoa powder', 'cocoa powder': 'unsweetened cocoa powder',
  chocolate: 'dark chocolate', vanilla: 'vanilla extract',
  // seasoning
  'sea salt': 'salt', 'kosher salt': 'salt', 'pink salt': 'salt', 'rock salt': 'salt', 'table salt': 'salt', 'kala namak': 'black salt',
  pepper: 'black pepper', 'ground black pepper': 'black pepper', 'black peppercorns': 'black pepper', peppercorns: 'black pepper', 'white pepper': 'black pepper',
  cumin: 'ground cumin', jeera: 'cumin seeds', 'cumin powder': 'ground cumin', 'coriander powder': 'ground coriander', 'turmeric powder': 'turmeric', haldi: 'turmeric',
  'chili powder': 'red chili powder', 'chilli powder': 'red chili powder', 'kashmiri chili powder': 'red chili powder', 'kashmiri red chili powder': 'red chili powder', 'red chilli powder': 'red chili powder',
  'red pepper flakes': 'chili flakes', 'chilli flakes': 'chili flakes', 'dried red chili': 'chili flakes', 'smoked paprika': 'paprika', cayenne: 'cayenne pepper',
  methi: 'kasuri methi', 'dried fenugreek leaves': 'kasuri methi', 'fennel': 'fennel seeds', saunf: 'fennel seeds',
  hing: 'asafoetida', 'cinnamon stick': 'cinnamon', 'ground cinnamon': 'cinnamon',
  cardamom: 'ground spice', cloves: 'ground spice', 'star anise': 'ground spice', nutmeg: 'ground spice', 'amchur': 'ground spice', 'sambar powder': 'ground spice',
  'mustard seed': 'mustard seeds', rai: 'mustard seeds', mustard: 'dijon mustard',
  'soya sauce': 'soy sauce', 'light soy sauce': 'soy sauce', 'reduced-sodium soy sauce': 'low-sodium soy sauce',
  'white vinegar': 'vinegar', 'rice vinegar': 'vinegar', 'stock': 'vegetable stock', broth: 'vegetable stock', 'vegetable broth': 'vegetable stock', 'chicken broth': 'chicken stock',
  salsa: 'tomato salsa', yeast: 'dry yeast', ice: 'water', 'warm water': 'water', 'hot water': 'water',
};

/** Words removed before matching: preparation, size and marketing words that don't change the food. */
export const NOISE_WORDS = [
  'fresh', 'freshly', 'chopped', 'finely', 'roughly', 'coarsely', 'diced', 'minced', 'sliced', 'thinly', 'grated', 'shredded',
  'crushed', 'ground', 'large', 'medium', 'small', 'big', 'boneless', 'skinless', 'organic', 'raw', 'ripe', 'peeled', 'deseeded',
  'seeded', 'halved', 'quartered', 'cubed', 'trimmed', 'rinsed', 'drained', 'washed', 'soaked', 'to', 'taste', 'optional',
  'for', 'garnish', 'serving', 'and', 'or', 'of', 'a', 'the', 'about', 'plus', 'extra', 'more', 'some', 'pinch', 'handful',
  'cup', 'cups', 'tbsp', 'tsp', 'tablespoon', 'tablespoons', 'teaspoon', 'teaspoons', 'g', 'grams', 'kg', 'ml', 'l',
  'piece', 'pieces', 'cut', 'into', 'inch', 'cm', 'bite-sized', 'bite', 'sized', 'thin', 'thick', 'strips', 'wedges', 'florets',
  'whole', 'lightly', 'beaten', 'whisked', 'room', 'temperature', 'cold', 'frozen', 'thawed', 'cooked', 'boiled', 'steamed',
  'roasted', 'toasted', 'dry', 'dried', 'unsalted', 'salted', 'plain', 'natural', 'pure', 'virgin', 'leaves', 'leaf', 'sprigs', 'sprig',
];
