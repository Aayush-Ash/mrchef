/**
 * Allergen and diet rules. Each allergen has the plain words for it, the
 * hidden names it goes by in ingredient lists (derivatives), foods that often
 * carry it (label checks), and "false friends" that look like a match but
 * aren't (coconut milk is not dairy, nutmeg is not a nut).
 *
 * These rules decide safety. The model's own allergen list is only advisory.
 */
import type { AllergenId, DietTag } from '@/modules/ingredients/food-data';

export interface AllergenRule {
  id: AllergenId;
  label: string;
  /** Names the user might pick or type for this allergy. */
  names: string[];
  /** Words that mean the ingredient contains the allergen. Whole-word match, plurals allowed. */
  terms: string[];
  /** Ingredients that usually or often contain it. Shown as "check the label". */
  labelCheck: { term: string; reason: string }[];
  /** Phrases that contain a term but are not the allergen. */
  falseFriends: string[];
  /** "Free-from" versions: not a conflict, but brands vary, so the label must be checked. */
  freeFrom: string[];
}

export const ALLERGEN_RULES: AllergenRule[] = [
  {
    id: 'peanut', label: 'Peanut', names: ['peanut', 'peanuts', 'groundnut'],
    terms: ['peanut', 'groundnut', 'arachis', 'monkey nut', 'satay', 'goober'],
    labelCheck: [
      { term: 'chocolate', reason: 'chocolate is often made on lines shared with peanuts' },
      { term: 'granola', reason: 'granola often contains or is made alongside peanuts' },
      { term: 'praline', reason: 'pralines can contain peanuts' },
      { term: 'mixed nuts', reason: 'mixed nuts often include peanuts' },
      { term: 'chikki', reason: 'chikki is usually made with peanuts' },
      { term: 'kung pao', reason: 'kung pao sauces often contain peanuts' },
      { term: 'pad thai', reason: 'pad thai sauces are often served with peanuts' },
      { term: 'curry paste', reason: 'some curry pastes contain peanuts' },
    ],
    falseFriends: [], freeFrom: ['peanut-free', 'peanut free'],
  },
  {
    id: 'tree_nut', label: 'Tree nut', names: ['tree nut', 'tree nuts', 'nuts', 'nut'],
    terms: [
      'almond', 'cashew', 'walnut', 'pecan', 'pistachio', 'hazelnut', 'filbert', 'macadamia', 'brazil nut', 'pine nut',
      'chestnut', 'marzipan', 'frangipane', 'praline', 'gianduja', 'nougat', 'nut butter', 'nut milk', 'kaju', 'badam', 'akhrot', 'pista',
      'chironji', 'nut',
    ],
    labelCheck: [
      { term: 'pesto', reason: 'pesto is usually made with pine nuts or cashews' },
      { term: 'chocolate', reason: 'chocolate is often made on lines shared with tree nuts' },
      { term: 'granola', reason: 'granola often contains nuts' },
      { term: 'coconut', reason: 'coconut is not a true nut, but some people with tree-nut allergy react to it' },
      { term: 'muesli', reason: 'muesli often contains nuts' },
      { term: 'korma', reason: 'korma sauces are often thickened with cashews or almonds' },
      { term: 'biryani masala', reason: 'some spice blends contain nut powders' },
    ],
    falseFriends: ['nutmeg', 'butternut', 'water chestnut', 'doughnut', 'donut', 'coconut', 'nutritional yeast', 'nutrition', 'peanut', 'groundnut', 'nut-free', 'nut free', 'nut oil free', 'tiger nut'],
    freeFrom: ['nut-free', 'nut free'],
  },
  {
    id: 'dairy', label: 'Dairy', names: ['dairy', 'milk', 'lactose', 'casein'],
    terms: [
      'milk', 'butter', 'cheese', 'cream', 'yogurt', 'yoghurt', 'curd', 'ghee', 'paneer', 'whey', 'casein', 'caseinate', 'lactose',
      'buttermilk', 'kefir', 'quark', 'ricotta', 'mascarpone', 'mozzarella', 'parmesan', 'cheddar', 'feta', 'halloumi', 'khoa', 'khoya',
      'mawa', 'malai', 'chenna', 'chhena', 'raita', 'lassi', 'dahi', 'chaas', 'milk powder', 'custard', 'creme fraiche', 'labneh', 'skyr',
    ],
    labelCheck: [
      { term: 'chocolate', reason: 'chocolate often contains milk' },
      { term: 'pesto', reason: 'pesto usually contains parmesan' },
      { term: 'protein powder', reason: 'many protein powders are whey-based' },
      { term: 'margarine', reason: 'some margarines contain whey or buttermilk' },
      { term: 'bread', reason: 'some breads contain milk' },
      { term: 'naan', reason: 'naan is often made with yogurt or milk' },
    ],
    falseFriends: [
      'coconut milk', 'almond milk', 'oat milk', 'soy milk', 'soya milk', 'rice milk', 'cashew milk', 'hemp milk', 'nut milk', 'coconut cream',
      'coconut yogurt', 'coconut yoghurt', 'cocoa butter', 'peanut butter', 'almond butter', 'nut butter', 'cashew butter', 'apple butter',
      'shea butter', 'seed butter', 'sunflower butter', 'butternut', 'butter bean', 'butter beans', 'cream of tartar', 'ice cream maker',
      'milk thistle', 'coconut milk powder', 'cream crackers',
    ],
    freeFrom: ['dairy-free', 'dairy free', 'vegan butter', 'vegan cheese', 'plant-based butter', 'plant butter', 'lactose-free', 'lactose free', 'vegan yogurt', 'vegan cream'],
  },
  {
    id: 'egg', label: 'Egg', names: ['egg', 'eggs'],
    terms: ['egg', 'albumin', 'albumen', 'mayonnaise', 'mayo', 'meringue', 'aioli', 'hollandaise', 'custard', 'eggnog', 'ovalbumin', 'lysozyme'],
    labelCheck: [
      { term: 'fresh pasta', reason: 'fresh pasta is often made with egg' },
      { term: 'egg noodles', reason: 'egg noodles contain egg' },
      { term: 'noodles', reason: 'some noodles contain egg' },
      { term: 'brioche', reason: 'brioche contains egg' },
      { term: 'caesar', reason: 'Caesar dressing usually contains egg' },
      { term: 'tartar sauce', reason: 'tartar sauce is mayonnaise-based' },
      { term: 'pasta', reason: 'some pasta is made with egg' },
    ],
    falseFriends: ['eggplant', 'egg plant', 'egg-free', 'egg free', 'eggless', 'egg replacer', 'flax egg', 'chia egg'],
    freeFrom: ['egg-free', 'egg free', 'eggless', 'vegan mayo', 'vegan mayonnaise'],
  },
  {
    id: 'gluten', label: 'Gluten', names: ['gluten', 'wheat', 'celiac', 'coeliac'],
    terms: [
      'wheat', 'barley', 'rye', 'spelt', 'farro', 'kamut', 'triticale', 'bulgur', 'bulgar', 'couscous', 'semolina', 'durum', 'seitan',
      'malt', 'maida', 'atta', 'sooji', 'suji', 'rava', 'dalia', 'freekeh', 'einkorn', 'emmer', 'bread', 'breadcrumbs', 'bread crumbs',
      'panko', 'croutons', 'pasta', 'spaghetti', 'penne', 'fusilli', 'macaroni', 'lasagna', 'lasagne', 'noodles', 'udon', 'ramen',
      'flour', 'roti', 'chapati', 'paratha', 'naan', 'pita', 'tortilla', 'wrap', 'bun', 'cracker', 'biscuit', 'cake', 'pastry', 'filo', 'phyllo',
      'soy sauce', 'shoyu', "brewer's yeast", 'beer', 'vital wheat gluten', 'graham',
    ],
    labelCheck: [
      { term: 'oats', reason: 'oats are often contaminated with wheat unless certified gluten-free' },
      { term: 'oat', reason: 'oats are often contaminated with wheat unless certified gluten-free' },
      { term: 'asafoetida', reason: 'asafoetida (hing) is usually blended with wheat flour' },
      { term: 'hing', reason: 'hing is usually blended with wheat flour' },
      { term: 'tamari', reason: 'some tamari contains wheat' },
      { term: 'miso', reason: 'some miso is made with barley' },
      { term: 'stock', reason: 'stock cubes and some stocks contain wheat' },
      { term: 'broth', reason: 'some broths contain wheat' },
      { term: 'bouillon', reason: 'bouillon often contains wheat' },
      { term: 'curry powder', reason: 'some curry powders contain wheat flour' },
      { term: 'oyster sauce', reason: 'oyster sauce often contains wheat' },
      { term: 'hoisin', reason: 'hoisin sauce often contains wheat' },
      { term: 'worcestershire', reason: 'some Worcestershire sauces contain malt vinegar' },
      { term: 'seasoning', reason: 'seasoning blends can contain wheat' },
      { term: 'baking powder', reason: 'some baking powders use wheat starch' },
      { term: 'buckwheat', reason: 'buckwheat is gluten-free, but buckwheat flour and noodles are often mixed with wheat' },
    ],
    falseFriends: ['buckwheat', 'rice flour', 'chickpea flour', 'gram flour', 'almond flour', 'coconut flour', 'corn flour', 'cornflour', 'tapioca flour', 'potato flour', 'oat flour', 'millet flour', 'sorghum flour', 'ragi flour', 'jowar flour', 'bajra flour', 'quinoa flour', 'rice noodles', 'rice noodle', 'glass noodles', 'zucchini noodles', 'zoodles', 'chickpea pasta', 'lentil pasta', 'rice paper', 'corn tortilla', 'lettuce wrap', 'cauliflower', 'water chestnut flour', 'gluten-free', 'gluten free', 'besan'],
    freeFrom: ['gluten-free', 'gluten free', 'certified gluten-free', 'rice noodles', 'chickpea pasta', 'lentil pasta', 'corn tortilla'],
  },
  {
    id: 'soy', label: 'Soy', names: ['soy', 'soya', 'soybean'],
    terms: ['soy', 'soya', 'soybean', 'tofu', 'tempeh', 'edamame', 'miso', 'tamari', 'shoyu', 'natto', 'yuba', 'okara', 'textured vegetable protein', 'tvp', 'soy lecithin', 'nutrela'],
    labelCheck: [
      { term: 'vegetable oil', reason: 'vegetable oil may be soybean oil' },
      { term: 'cooking spray', reason: 'cooking sprays often contain soy lecithin' },
      { term: 'chocolate', reason: 'chocolate often contains soy lecithin' },
      { term: 'stock', reason: 'some stocks contain soy' },
      { term: 'teriyaki', reason: 'teriyaki sauce contains soy sauce' },
      { term: 'hoisin', reason: 'hoisin sauce contains soy' },
      { term: 'protein powder', reason: 'some protein powders contain soy' },
      { term: 'bread', reason: 'some breads contain soy flour' },
      { term: 'mock meat', reason: 'plant-based meats are often soy-based' },
      { term: 'plant-based', reason: 'plant-based products are often soy-based' },
    ],
    falseFriends: ['soy-free', 'soy free'], freeFrom: ['soy-free', 'soy free', 'coconut aminos'],
  },
  {
    id: 'shellfish', label: 'Shellfish', names: ['shellfish', 'crustacean', 'crustaceans', 'mollusc', 'molluscs', 'shrimp', 'prawn'],
    terms: ['shrimp', 'prawn', 'crab', 'lobster', 'crayfish', 'crawfish', 'langoustine', 'scampi', 'krill', 'clam', 'mussel', 'oyster', 'scallop', 'squid', 'calamari', 'octopus', 'cuttlefish', 'abalone', 'cockle', 'whelk', 'shellfish', 'jhinga', 'shrimp paste', 'belacan', 'oyster sauce'],
    labelCheck: [
      { term: 'curry paste', reason: 'Thai curry pastes often contain shrimp paste' },
      { term: 'fish sauce', reason: 'some fish sauces contain shellfish' },
      { term: 'seafood', reason: 'seafood mixes usually include shellfish' },
      { term: 'xo sauce', reason: 'XO sauce contains dried shrimp and scallops' },
      { term: 'kimchi', reason: 'kimchi is often made with shrimp or fish sauce' },
    ],
    falseFriends: ['oyster mushroom', 'oyster mushrooms', 'crab apple', 'shrimp-free'], freeFrom: [],
  },
  {
    id: 'fish', label: 'Fish', names: ['fish'],
    terms: ['fish', 'salmon', 'tuna', 'cod', 'sardine', 'anchovy', 'anchovies', 'mackerel', 'tilapia', 'basa', 'trout', 'haddock', 'halibut', 'pollock', 'bass', 'snapper', 'pomfret', 'rohu', 'hilsa', 'surmai', 'bombil', 'catfish', 'herring', 'swordfish', 'mahi', 'fish sauce', 'bonito', 'dashi', 'katsuobushi', 'caviar', 'roe'],
    labelCheck: [
      { term: 'worcestershire', reason: 'Worcestershire sauce contains anchovies' },
      { term: 'caesar', reason: 'Caesar dressing usually contains anchovies' },
      { term: 'curry paste', reason: 'Thai curry pastes often contain fish sauce' },
      { term: 'kimchi', reason: 'kimchi is often made with fish sauce' },
      { term: 'omega-3', reason: 'omega-3 supplements are often fish oil' },
    ],
    falseFriends: ['fishless', 'fish-free', 'shellfish', 'starfish', 'fish spatula'], freeFrom: ['vegan fish sauce'],
  },
  {
    id: 'sesame', label: 'Sesame', names: ['sesame'],
    terms: ['sesame', 'tahini', 'tahina', 'til', 'gingelly', 'benne', 'halva', 'halwa tahini', 'gomasio', 'furikake', "za'atar", 'zaatar', 'hummus'],
    labelCheck: [
      { term: 'bread', reason: 'breads and buns often contain sesame' },
      { term: 'bun', reason: 'buns are often topped with sesame' },
      { term: 'dukkah', reason: 'dukkah usually contains sesame' },
      { term: 'vegetable oil', reason: 'some blended oils contain sesame' },
    ],
    falseFriends: ['tilapia', 'tilt', 'until', 'tiles', 'lentil', 'lentils'], freeFrom: ['sesame-free', 'sesame free'],
  },
  {
    id: 'mustard', label: 'Mustard', names: ['mustard'],
    terms: ['mustard', 'dijon', 'rai', 'sarson', 'kasundi'],
    labelCheck: [
      { term: 'curry powder', reason: 'curry powder often contains mustard' },
      { term: 'mayonnaise', reason: 'mayonnaise often contains mustard' },
      { term: 'pickle', reason: 'Indian pickles usually contain mustard' },
      { term: 'achar', reason: 'achar usually contains mustard' },
      { term: 'salad dressing', reason: 'dressings often contain mustard' },
      { term: 'vinaigrette', reason: 'vinaigrettes often contain mustard' },
      { term: 'panch phoron', reason: 'panch phoron contains mustard seeds' },
    ],
    falseFriends: [], freeFrom: [],
  },
  {
    id: 'mushroom', label: 'Mushroom', names: ['mushroom', 'mushrooms', 'fungi'],
    terms: ['mushroom', 'shiitake', 'portobello', 'cremini', 'chanterelle', 'porcini', 'enoki', 'morel', 'truffle', 'maitake', 'mycoprotein', 'quorn', 'guchhi'],
    labelCheck: [{ term: 'stock', reason: 'some stocks contain mushroom' }, { term: 'umami seasoning', reason: 'umami seasonings can contain mushroom powder' }],
    falseFriends: [], freeFrom: [],
  },
  {
    id: 'onion', label: 'Onion', names: ['onion', 'onions', 'allium'],
    terms: ['onion', 'shallot', 'leek', 'scallion', 'spring onion', 'green onion', 'chive', 'pyaz', 'pyaaz', 'onion powder'],
    labelCheck: [
      { term: 'stock', reason: 'stock usually contains onion' }, { term: 'broth', reason: 'broth usually contains onion' },
      { term: 'salsa', reason: 'salsa usually contains onion' }, { term: 'seasoning', reason: 'seasoning blends often contain onion powder' },
      { term: 'curry paste', reason: 'curry pastes usually contain shallots' }, { term: 'ketchup', reason: 'ketchup often contains onion powder' },
      { term: 'garam masala', reason: 'some masala blends contain onion powder' },
    ],
    falseFriends: [], freeFrom: [],
  },
  {
    id: 'garlic', label: 'Garlic', names: ['garlic'],
    terms: ['garlic', 'lahsun', 'lehsun', 'aioli', 'garlic powder'],
    labelCheck: [
      { term: 'stock', reason: 'stock often contains garlic' }, { term: 'seasoning', reason: 'seasoning blends often contain garlic' },
      { term: 'hummus', reason: 'hummus usually contains garlic' }, { term: 'pesto', reason: 'pesto usually contains garlic' },
      { term: 'curry paste', reason: 'curry pastes usually contain garlic' }, { term: 'salsa', reason: 'salsa often contains garlic' },
      { term: 'ginger paste', reason: 'ginger paste is often sold mixed with garlic' },
    ],
    falseFriends: [], freeFrom: [],
  },
  {
    id: 'corn', label: 'Corn', names: ['corn', 'maize'],
    terms: ['corn', 'maize', 'cornstarch', 'cornflour', 'corn flour', 'polenta', 'grits', 'masa', 'popcorn', 'makki', 'bhutta', 'hominy', 'corn syrup', 'dextrose', 'maltodextrin'],
    labelCheck: [
      { term: 'baking powder', reason: 'baking powder usually contains cornstarch' },
      { term: 'icing sugar', reason: 'icing sugar often contains cornstarch' },
      { term: 'powdered sugar', reason: 'powdered sugar often contains cornstarch' },
      { term: 'vegetable oil', reason: 'vegetable oil may be corn oil' },
      { term: 'mixed vegetables', reason: 'mixed vegetables often include corn' },
      { term: 'xanthan', reason: 'xanthan gum is often made from corn sugar' },
    ],
    falseFriends: ['peppercorn', 'peppercorns', 'corned', 'acorn squash', 'cornish', 'corn-free'], freeFrom: [],
  },
  {
    id: 'sulfites', label: 'Sulfites', names: ['sulfites', 'sulphites', 'sulfite', 'sulphite'],
    terms: ['sulfite', 'sulphite', 'sulfur dioxide', 'sulphur dioxide', 'metabisulfite', 'metabisulphite', 'wine', 'balsamic', 'sherry'],
    labelCheck: [
      { term: 'dried apricot', reason: 'dried apricots are usually treated with sulfites' },
      { term: 'raisin', reason: 'golden raisins are treated with sulfites' },
      { term: 'dried fruit', reason: 'dried fruit is often treated with sulfites' },
      { term: 'vinegar', reason: 'wine vinegars contain sulfites' },
      { term: 'pickle', reason: 'pickles can contain sulfites' },
      { term: 'molasses', reason: 'some molasses contains sulfites' },
      { term: 'dijon', reason: 'Dijon mustard is usually made with white wine' },
      { term: 'lemon juice', reason: 'bottled lemon juice often contains sulfites (fresh is fine)' },
    ],
    falseFriends: [], freeFrom: [],
  },
  {
    id: 'sweeteners', label: 'Artificial sweeteners', names: ['artificial sweeteners', 'artificial sweetener', 'sweeteners', 'aspartame', 'sucralose'],
    terms: ['aspartame', 'sucralose', 'saccharin', 'acesulfame', 'neotame', 'advantame', 'cyclamate', 'splenda', 'sugar-free syrup', 'diet soda'],
    labelCheck: [
      { term: 'stevia', reason: 'many stevia products are blended with other sweeteners' },
      { term: 'erythritol', reason: 'erythritol products are often blended with other sweeteners' },
      { term: 'monk fruit', reason: 'monk fruit sweeteners are often blended' },
      { term: 'sugar-free', reason: 'sugar-free products usually contain sweeteners' },
      { term: 'protein powder', reason: 'protein powders are often sweetened with sucralose' },
      { term: 'flavoured yogurt', reason: 'flavoured yogurts can contain sweeteners' },
    ],
    falseFriends: [], freeFrom: [],
  },
  {
    id: 'nightshade', label: 'Nightshades', names: ['nightshades', 'nightshade'],
    terms: ['tomato', 'potato', 'eggplant', 'aubergine', 'brinjal', 'baingan', 'capsicum', 'bell pepper', 'chili', 'chilli', 'chile', 'jalapeno', 'jalapeño', 'paprika', 'cayenne', 'pimento', 'pimiento', 'tomatillo', 'goji', 'aloo', 'red pepper', 'green pepper', 'chipotle', 'habanero', 'serrano', 'poblano', 'ketchup', 'salsa', 'sriracha', 'harissa', 'gochujang'],
    labelCheck: [
      { term: 'curry powder', reason: 'curry powder usually contains chili' },
      { term: 'garam masala', reason: 'some garam masala blends contain chili' },
      { term: 'seasoning', reason: 'seasoning blends often contain paprika' },
      { term: 'curry paste', reason: 'curry pastes contain chili' },
    ],
    falseFriends: ['sweet potato', 'black pepper', 'white pepper', 'peppercorn', 'peppercorns', 'pink peppercorn', 'sichuan pepper'],
    freeFrom: [],
  },
  {
    id: 'celery', label: 'Celery', names: ['celery', 'celeriac'],
    terms: ['celery', 'celeriac', 'celery salt', 'celery seed'],
    labelCheck: [{ term: 'stock', reason: 'stock usually contains celery' }, { term: 'broth', reason: 'broth usually contains celery' }, { term: 'seasoning', reason: 'seasoning blends can contain celery' }],
    falseFriends: [], freeFrom: [],
  },
];

export const RULES_BY_ID: Record<string, AllergenRule> = Object.fromEntries(ALLERGEN_RULES.map((r) => [r.id, r]));

/** Ingredient words that mean a packaged or compound product whose recipe varies by brand. */
export const COMPOUND_WORDS = [
  'sauce', 'paste', 'stock', 'broth', 'bouillon', 'cube', 'seasoning', 'spice mix', 'spice blend', 'masala', 'curry powder', 'ketchup',
  'dressing', 'marinade', 'mix', 'store-bought', 'store bought', 'ready-made', 'readymade', 'instant', 'packaged', 'processed', 'sausage', 'nuggets', 'protein powder', 'chocolate', 'chips', 'crackers', 'cereal', 'granola', 'spread',
  'pickle', 'achar', 'chutney', 'bread', 'tortilla', 'wrap', 'noodles', 'pasta', 'vegan', 'plant-based', 'gluten-free', 'dairy-free',
];

// ---- Diets ---------------------------------------------------------------

export interface DietRule {
  id: string;
  label: string;
  names: string[];
  /** Catalogue diet tags that break the diet. */
  forbiddenTags: DietTag[];
  /** Words that break the diet. */
  forbiddenTerms: string[];
  /** Allergen rules that also apply (e.g. dairy-free uses the dairy rule). */
  allergens: AllergenId[];
  falseFriends: string[];
}

const MEAT = ['chicken', 'beef', 'pork', 'mutton', 'lamb', 'goat', 'bacon', 'ham', 'sausage', 'turkey', 'duck', 'veal', 'venison', 'salami', 'pepperoni', 'prosciutto', 'chorizo', 'keema', 'mince', 'gelatin', 'gelatine', 'lard', 'suet', 'bone broth', 'chicken stock', 'beef stock', 'chicken broth', 'beef broth'];
const SEAFOOD = ['fish', 'salmon', 'tuna', 'cod', 'sardine', 'anchovy', 'anchovies', 'mackerel', 'tilapia', 'basa', 'trout', 'pomfret', 'prawn', 'shrimp', 'crab', 'lobster', 'squid', 'calamari', 'octopus', 'clam', 'mussel', 'oyster', 'scallop', 'fish sauce', 'oyster sauce', 'shrimp paste', 'dashi', 'bonito'];
const DAIRY = RULE_TERMS('dairy');
const EGG = ['egg', 'mayonnaise', 'mayo', 'meringue', 'aioli', 'albumin'];
const PORK = ['pork', 'bacon', 'ham', 'lard', 'prosciutto', 'pancetta', 'chorizo', 'salami', 'pepperoni', 'gelatin', 'gelatine'];
const ALCOHOL = ['wine', 'beer', 'rum', 'vodka', 'brandy', 'whisky', 'whiskey', 'sake', 'mirin', 'sherry', 'liqueur', 'cognac', 'bourbon'];
const JAIN_ROOTS = ['onion', 'garlic', 'potato', 'carrot', 'beetroot', 'beet', 'radish', 'ginger', 'turmeric root', 'sweet potato', 'yam', 'shallot', 'leek', 'spring onion', 'scallion', 'mushroom', 'aloo', 'arbi', 'jimikand', 'mooli'];

function RULE_TERMS(id: AllergenId): string[] {
  return ALLERGEN_RULES.find((r) => r.id === id)?.terms ?? [];
}

const PLANT_MILKS = ['coconut milk', 'almond milk', 'oat milk', 'soy milk', 'soya milk', 'rice milk', 'cashew milk', 'coconut cream', 'coconut yogurt', 'cocoa butter', 'peanut butter', 'almond butter', 'nut butter', 'butternut', 'butter beans', 'cream of tartar', 'vegan butter', 'vegan cheese', 'dairy-free'];

export const DIET_RULES: DietRule[] = [
  { id: 'vegetarian', label: 'Vegetarian', names: ['vegetarian', 'veg', 'veggie'], forbiddenTags: ['meat', 'poultry', 'fish', 'shellfish', 'gelatin'], forbiddenTerms: [...MEAT, ...SEAFOOD], allergens: [], falseFriends: ['vegetable stock', 'veg stock', 'plant-based', 'vegan', 'mock', 'chickpea', 'eggplant', 'mushroom', 'jackfruit'] },
  { id: 'eggetarian', label: 'Eggetarian', names: ['eggetarian', 'ovo-vegetarian', 'ovo vegetarian'], forbiddenTags: ['meat', 'poultry', 'fish', 'shellfish', 'gelatin'], forbiddenTerms: [...MEAT, ...SEAFOOD], allergens: [], falseFriends: ['vegetable stock', 'plant-based', 'chickpea'] },
  { id: 'vegan', label: 'Vegan', names: ['vegan', 'plant based', 'plant-based'], forbiddenTags: ['meat', 'poultry', 'fish', 'shellfish', 'egg', 'dairy', 'honey', 'gelatin'], forbiddenTerms: [...MEAT, ...SEAFOOD, ...DAIRY, ...EGG, 'honey', 'beeswax'], allergens: [], falseFriends: [...PLANT_MILKS, 'eggplant', 'vegetable stock', 'plant-based', 'vegan', 'chickpea', 'flax egg', 'chia egg', 'egg replacer', 'eggless'] },
  { id: 'pescatarian', label: 'Pescatarian', names: ['pescatarian', 'pescetarian'], forbiddenTags: ['meat', 'poultry', 'gelatin'], forbiddenTerms: MEAT, allergens: [], falseFriends: ['vegetable stock', 'chickpea'] },
  { id: 'jain', label: 'Jain', names: ['jain'], forbiddenTags: ['meat', 'poultry', 'fish', 'shellfish', 'egg', 'honey', 'root', 'gelatin', 'alcohol'], forbiddenTerms: [...MEAT, ...SEAFOOD, ...EGG, ...JAIN_ROOTS, 'honey', ...ALCOHOL], allergens: [], falseFriends: ['eggplant', 'ginger powder', 'dry ginger', 'sonth', 'chickpea', 'onion-free', 'garlic-free', 'no onion', 'no garlic'] },
  { id: 'halal', label: 'Halal', names: ['halal'], forbiddenTags: [], forbiddenTerms: [...PORK, ...ALCOHOL], allergens: [], falseFriends: ['halal gelatin', 'agar'] },
  { id: 'kosher', label: 'Kosher', names: ['kosher'], forbiddenTags: ['shellfish'], forbiddenTerms: [...PORK, 'shrimp', 'prawn', 'crab', 'lobster', 'clam', 'mussel', 'oyster', 'scallop', 'squid', 'octopus'], allergens: [], falseFriends: ['kosher gelatin', 'agar'] },
  { id: 'gluten_free', label: 'Gluten free', names: ['gluten free', 'gluten-free'], forbiddenTags: [], forbiddenTerms: [], allergens: ['gluten'], falseFriends: [] },
  { id: 'dairy_free', label: 'Dairy free', names: ['dairy free', 'dairy-free', 'lactose free'], forbiddenTags: [], forbiddenTerms: [], allergens: ['dairy'], falseFriends: [] },
  { id: 'egg_free', label: 'Egg free', names: ['egg free', 'egg-free'], forbiddenTags: [], forbiddenTerms: [], allergens: ['egg'], falseFriends: [] },
];

export const findDietRule = (diet: string | null | undefined): DietRule | null => {
  const d = String(diet ?? '').toLowerCase().trim();
  if (!d || d === 'no preference' || d === 'non-vegetarian' || d === 'none') return null;
  return DIET_RULES.find((r) => r.names.includes(d) || r.id === d.replace(/[\s-]/g, '_')) ?? null;
};

/** Maps what the user picked or typed ("Tree Nut", "milk", "kiwi") to a rule, or null for a custom allergy. */
export const findAllergenRule = (allergy: string): AllergenRule | null => {
  const a = String(allergy ?? '').toLowerCase().trim();
  return ALLERGEN_RULES.find((r) => r.names.includes(a) || r.id === a.replace(/[\s-]/g, '_') || r.label.toLowerCase() === a) ?? null;
};
