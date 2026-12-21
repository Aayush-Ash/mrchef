/**
 * Sidebar and top-bar links.
 */
import {
  Home,
  History,
  Bookmark,
  CalendarDays,
  ShoppingBag,
  BarChart3,
  Camera,
  BookOpen,
  Plus,
} from 'lucide-react'

/** Primary sidebar navigation items. */
export const sidebarLinks = [
  { label: 'Home', icon: Home, to: '/', badge: null },
  { label: 'Create recipe', icon: Plus, to: '/create', badge: null },
  { label: 'Scan a meal', icon: Camera, to: '/scan', badge: null },
  { label: 'Saved recipes', icon: Bookmark, to: '/saved', badge: null },
  { label: 'History', icon: History, to: '/history', badge: null },
]

/** Secondary group, "Plan & track". */
export const planLinks = [
  { label: 'Meal planner', icon: CalendarDays, to: '/meal-planner', badge: null },
  { label: 'Shopping list', icon: ShoppingBag, to: '/shopping-list', badge: null },
  { label: 'Nutrition', icon: BarChart3, to: '/nutrition', badge: null },
  { label: 'Blog', icon: BookOpen, to: '/blog', badge: null },
]

/** Top navbar links. */
export const navLinks = [
  { label: 'Explore', to: '/' },
  { label: 'Blog', to: '/blog' },
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'Pricing', to: '/pricing' },
]
