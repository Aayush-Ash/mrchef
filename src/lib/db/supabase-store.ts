/**
 * Supabase Postgres implementation of the Store. Tables and RLS policies are in
 * supabase/migrations/0001_init.sql. Not exercised by the local test suite.
 */
import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { unavailable } from '@/lib/errors';
import type { ListOptions, Row, Store, Table, Where } from './types';

const fail = (table: string, op: string, message: string): never => {
  console.error(`[supabase] ${op} on ${table} failed: ${message}`);
  if (/does not exist|could not find the table|schema cache/i.test(message)) {
    throw unavailable(`Database table "${table}" is missing in Supabase. Run supabase/migrations/0001_init.sql in the Supabase SQL Editor.`);
  }
  if (/invalid api key|jwt|permission denied|unauthorized/i.test(message)) {
    throw unavailable('Supabase authentication failed. Check SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel and redeploy.');
  }
  throw new Error(`Supabase ${op} on ${table} failed: ${message}`);
};

export class SupabaseStore implements Store {
  readonly kind = 'supabase' as const;
  constructor(private readonly db: SupabaseClient) {}

  async insert<T extends Row>(table: Table, row: T): Promise<T> {
    const { data, error } = await this.db.from(table).insert(row as Record<string, unknown>).select().single();
    if (error) fail(table, 'insert', error.message);
    return data as T;
  }

  async insertMany<T extends Row>(table: Table, rows: T[]): Promise<void> {
    if (!rows.length) return;
    const { error } = await this.db.from(table).insert(rows as Record<string, unknown>[]);
    if (error) fail(table, 'insert', error.message);
  }

  async getOwned<T extends Row>(table: Table, id: string, userId: string): Promise<T | null> {
    const { data, error } = await this.db.from(table).select('*').eq('id', id).eq('user_id', userId).maybeSingle();
    if (error) fail(table, 'select', error.message);
    return (data as T) ?? null;
  }

  async findOne<T extends Row>(table: Table, where: Where & { user_id: string }): Promise<T | null> {
    const { data, error } = await this.db.from(table).select('*').match(where).limit(1).maybeSingle();
    if (error) fail(table, 'select', error.message);
    return (data as T) ?? null;
  }

  async list<T extends Row>(table: Table, where: Where & { user_id: string }, opts: ListOptions = {}): Promise<T[]> {
    let q = this.db.from(table).select('*').match(where);
    if (opts.orderBy) q = q.order(opts.orderBy, { ascending: !opts.desc });
    if (opts.limit) q = q.limit(opts.limit);
    const { data, error } = await q;
    if (error) fail(table, 'select', error.message);
    return (data as T[]) ?? [];
  }

  async listByIds<T extends Row>(table: Table, ids: string[], userId: string): Promise<T[]> {
    if (!ids.length) return [];
    const { data, error } = await this.db.from(table).select('*').in('id', ids).eq('user_id', userId);
    if (error) fail(table, 'select', error.message);
    return (data as T[]) ?? [];
  }

  async update<T extends Row>(table: Table, id: string, userId: string, patch: Partial<T>): Promise<T | null> {
    const { id: _id, user_id: _uid, ...rest } = patch as Row;
    void _id;
    void _uid;
    const { data, error } = await this.db.from(table).update(rest).eq('id', id).eq('user_id', userId).select().maybeSingle();
    if (error) fail(table, 'update', error.message);
    return (data as T) ?? null;
  }

  async remove(table: Table, where: Where & { user_id: string }): Promise<number> {
    const { error, count } = await this.db.from(table).delete({ count: 'exact' }).match(where);
    if (error) fail(table, 'delete', error.message);
    return count ?? 0;
  }
}
