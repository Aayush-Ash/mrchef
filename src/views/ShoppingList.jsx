'use client';

import { useEffect, useState } from 'react';
import { getShoppingList, addShoppingListItem, toggleShoppingListItem, removeShoppingListItem } from '@/services/userFeaturesApi';
import { Plus, Trash2, CheckCircle2, Circle } from 'lucide-react';

export default function ShoppingList() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState('');

  const fetchItems = () => {
    setLoading(true);
    getShoppingList()
      .then(res => {
        if (res.success) {
          setItems(res.data);
          setError('');
        } else {
          setError(res.error || 'Could not load your shopping list.');
        }
      })
      .catch(() => setError('Could not reach the server. Please try again.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial load
    fetchItems();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    const name = newItemName.trim();
    if (!name) {
      setError('Enter an ingredient name before adding.');
      return;
    }
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await addShoppingListItem(name, newItemQty.trim());
      if (!res.success) {
        setError(res.error || 'Could not add that item.');
      } else {
        setNewItemName('');
        setNewItemQty('');
        fetchItems();
      }
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (id, currentStatus) => {
    // Optimistic update with rollback on error
    setItems(prev => prev.map(item => item.id === id ? { ...item, is_checked: !currentStatus } : item));
    try {
      const res = await toggleShoppingListItem(id, !currentStatus);
      if (!res.success) throw new Error(res.error);
    } catch {
      setItems(prev => prev.map(item => item.id === id ? { ...item, is_checked: currentStatus } : item));
      setError('Could not update that item. Please try again.');
    }
  };

  const handleRemove = async (id) => {
    const previous = items;
    setItems(prev => prev.filter(item => item.id !== id));
    try {
      const res = await removeShoppingListItem(id);
      if (!res.success) throw new Error(res.error);
    } catch {
      setItems(previous);
      setError('Could not remove that item. Please try again.');
    }
  };

  return (
    <div className="mx-auto max-w-3xl p-5 sm:p-8">
      <h1 className="mb-1 text-3xl font-bold text-olive-dark">Shopping List</h1>
      <p className="mb-6 text-sm text-ink-soft">Keep track of every ingredient you need for the week.</p>

      <form onSubmit={handleAdd} className="mb-4 flex flex-col gap-3 sm:flex-row sm:gap-4">
        <label htmlFor="shopping-item-name" className="sr-only">Ingredient name</label>
        <input
          id="shopping-item-name"
          type="text"
          maxLength={120}
          placeholder="Ingredient name (e.g. Tomatoes)"
          value={newItemName}
          onChange={e => {
            setNewItemName(e.target.value);
            if (error) setError('');
          }}
          className="min-w-0 flex-1 rounded-xl border border-cream-300 bg-white p-3 text-ink focus:outline-none focus:ring-2 focus:ring-olive-soft"
        />
        <div className="flex gap-3">
          <label htmlFor="shopping-item-qty" className="sr-only">Quantity</label>
          <input
            id="shopping-item-qty"
            type="text"
            maxLength={40}
            placeholder="Qty (e.g. 2 lbs)"
            value={newItemQty}
            onChange={e => setNewItemQty(e.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-cream-300 bg-white p-3 text-ink focus:outline-none focus:ring-2 focus:ring-olive-soft sm:w-36 sm:flex-none"
          />
          <button
            type="submit"
            disabled={submitting}
            aria-label="Add item to shopping list"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-olive px-4 py-3 font-semibold text-white transition-colors hover:bg-olive-dark disabled:opacity-60"
          >
            <Plus aria-hidden="true" className="h-5 w-5" />
            <span className="sm:hidden">Add</span>
          </button>
        </div>
      </form>

      {error && (
        <p role="alert" className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-ink-muted">Loading list...</p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-cream-300 bg-cream-100 px-6 py-10 text-center">
          <p className="text-sm text-ink-soft">Your shopping list is empty.</p>
          <p className="mt-1 text-xs text-ink-muted">Add your first ingredient above to get started.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map(item => (
            <li
              key={item.id}
              className={`flex items-center justify-between gap-2 rounded-xl border p-4 transition-colors ${
                item.is_checked ? 'border-cream-200 bg-cream-100' : 'border-cream-200 bg-white shadow-sm'
              }`}
            >
              <button
                type="button"
                aria-pressed={Boolean(item.is_checked)}
                onClick={() => handleToggle(item.id, item.is_checked)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left sm:gap-4"
              >
                {item.is_checked ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-olive" aria-hidden="true" />
                ) : (
                  <Circle className="h-5 w-5 shrink-0 text-ink-muted/60" aria-hidden="true" />
                )}
                <span className={`truncate text-base sm:text-lg ${item.is_checked ? 'text-ink-muted line-through' : 'text-ink'}`}>
                  {item.ingredient_name}
                </span>
                {item.quantity && (
                  <span className={`ml-auto shrink-0 pr-2 text-sm ${item.is_checked ? 'text-ink-muted' : 'text-ink-soft'}`}>
                    {item.quantity}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => handleRemove(item.id)}
                aria-label={`Remove ${item.ingredient_name}`}
                className="shrink-0 rounded-lg p-2 text-red-500 transition-colors hover:bg-red-50 hover:text-red-700"
              >
                <Trash2 size={18} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
