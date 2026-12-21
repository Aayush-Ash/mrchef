/**
 * Storage contract. Two implementations: a JSON file (local default, one
 * server) and Supabase Postgres with row-level security. Repositories always
 * filter by user_id as well, so ownership holds even with the service key.
 */
export type Table =
  | 'user_profiles'
  | 'user_allergies'
  | 'recipes'
  | 'recipe_ingredients'
  | 'saved_recipes'
  | 'meal_plans'
  | 'shopping_items'
  | 'nutrition_logs'
  | 'generation_usage';

export interface Row {
  id: string;
  user_id: string;
  created_at: string;
  [key: string]: unknown;
}

export type Where = Record<string, string | number | boolean | null>;

export interface ListOptions {
  orderBy?: string;
  desc?: boolean;
  limit?: number;
}

export interface Store {
  readonly kind: 'json' | 'supabase';
  insert<T extends Row>(table: Table, row: T): Promise<T>;
  insertMany<T extends Row>(table: Table, rows: T[]): Promise<void>;
  /** Fetch by id within the owner's rows. Returns null if missing or owned by someone else. */
  getOwned<T extends Row>(table: Table, id: string, userId: string): Promise<T | null>;
  findOne<T extends Row>(table: Table, where: Where & { user_id: string }): Promise<T | null>;
  list<T extends Row>(table: Table, where: Where & { user_id: string }, opts?: ListOptions): Promise<T[]>;
  /** Fetch rows by a set of ids within the owner's rows. */
  listByIds<T extends Row>(table: Table, ids: string[], userId: string): Promise<T[]>;
  update<T extends Row>(table: Table, id: string, userId: string, patch: Partial<T>): Promise<T | null>;
  /** Deletes the owner's rows matching `where`. Returns how many were removed. */
  remove(table: Table, where: Where & { user_id: string }): Promise<number>;
}

export const newId = () => crypto.randomUUID();
export const nowIso = () => new Date().toISOString();
