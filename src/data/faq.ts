export const FAQ_ITEMS = [
  {
    q: 'How does LeanMenu check recipes for my allergies?',
    a: 'Every recipe request is checked on the server against the allergies saved in your profile plus any extra ones you add for that dish. If an ingredient matches a restricted allergen rule, the recipe is rejected and regenerated — and ambiguous items that require a label check are flagged clearly.',
  },
  {
    q: 'Are allergy checks a guarantee against cross-contamination?',
    a: 'No. Our checks inspect ingredient names and known derivatives, not factory lines or shared kitchen equipment. If you have a severe allergy or risk of anaphylaxis, always read the label on every packaged ingredient and follow your doctor’s advice.',
  },
  {
    q: 'How accurate are the calories and macros?',
    a: 'Whenever LeanMenu can match ingredients and weights to our nutrition table (and USDA FoodData Central when configured), nutrition is calculated directly from real ingredient weights per serving. If an ingredient or photo portion cannot be measured exactly, the result is marked as an estimate.',
  },
  {
    q: 'Do I need an account to start?',
    a: 'No. You can start immediately as a guest — LeanMenu keeps your saved recipes, profile preferences, meal planner, shopping list, and nutrition log tied to your browser using a secure HTTP-only session cookie.',
  },
  {
    q: 'How much does LeanMenu cost?',
    a: 'LeanMenu is currently free while in early access. If we introduce paid plans later, we will clearly explain pricing before charging anything.',
  },
  {
    q: 'Can I scan a photo of a meal I am already eating?',
    a: 'Yes. Open Scan a meal from the sidebar or home page, upload or snap a photo, and LeanMenu identifies the dish, estimates its nutrition, lets you log it to today’s totals, and offers to rebuild a healthier recipe version.',
  },
  {
    q: 'What happens to my photos and preferences?',
    a: 'Your preferences stay in your profile to guide every recipe and scan. Meal photos are sent only to the configured AI provider to analyze the dish and are never posted publicly. See our Privacy Policy for details.',
  },
  {
    q: 'Does LeanMenu work well on mobile?',
    a: 'Yes. On phones and tablets you get a thumb-friendly bottom navigation bar for Home, Create, Scan, Saved, and More, plus a full slide-out menu drawer and responsive cards and forms.',
  },
];
