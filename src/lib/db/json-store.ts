/**
 * Local storage in one JSON file (DATA_DIR/db.json). Writes are serialised and
 * saved atomically (write to a temp file, then rename). Good for running on one
 * machine; use Supabase for anything shared.
 */
import 'server-only';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ListOptions, Row, Store, Table, Where } from './types';

type Data = Partial<Record<Table, Row[]>>;

interface State {
  data: Data | null;
  loading: Promise<Data> | null;
  queue: Promise<unknown>;
}

const matches = (row: Row, where: Where) => Object.entries(where).every(([k, v]) => row[k] === v);

export class JsonStore implements Store {
  readonly kind = 'json' as const;
  private readonly file: string;
  private readonly state: State;

  constructor(dir: string) {
    this.file = path.resolve(dir, 'db.json');
    // One state per file per process, even when Next loads this module more than once.
    const g = globalThis as unknown as { __leanmenuJson?: Record<string, State> };
    g.__leanmenuJson ??= {};
    this.state = g.__leanmenuJson[this.file] ??= { data: null, loading: null, queue: Promise.resolve() };
  }

  private async load(): Promise<Data> {
    if (this.state.data) return this.state.data;
    this.state.loading ??= (async () => {
      try {
        const raw = await readFile(this.file, 'utf8');
        this.state.data = JSON.parse(raw) as Data;
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
        this.state.data = {};
      }
      return this.state.data!;
    })();
    return this.state.loading;
  }

  private async persist(data: Data) {
    await mkdir(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(data), 'utf8');
    await rename(tmp, this.file);
  }

  /** Runs a mutation after earlier ones finish, then saves. */
  private mutate<T>(fn: (data: Data) => T): Promise<T> {
    const run = this.state.queue.then(async () => {
      const data = await this.load();
      const result = fn(data);
      await this.persist(data);
      return result;
    });
    this.state.queue = run.catch(() => undefined);
    return run;
  }

  private rows(data: Data, table: Table): Row[] {
    return (data[table] ??= []);
  }

  insert<T extends Row>(table: Table, row: T): Promise<T> {
    return this.mutate((d) => {
      this.rows(d, table).push(structuredClone(row));
      return row;
    });
  }

  insertMany<T extends Row>(table: Table, rows: T[]): Promise<void> {
    if (!rows.length) return Promise.resolve();
    return this.mutate((d) => {
      this.rows(d, table).push(...rows.map((r) => structuredClone(r)));
    });
  }

  async getOwned<T extends Row>(table: Table, id: string, userId: string): Promise<T | null> {
    const d = await this.load();
    const row = this.rows(d, table).find((r) => r.id === id && r.user_id === userId);
    return row ? (structuredClone(row) as T) : null;
  }

  async findOne<T extends Row>(table: Table, where: Where & { user_id: string }): Promise<T | null> {
    const d = await this.load();
    const row = this.rows(d, table).find((r) => matches(r, where));
    return row ? (structuredClone(row) as T) : null;
  }

  async list<T extends Row>(table: Table, where: Where & { user_id: string }, opts: ListOptions = {}): Promise<T[]> {
    const d = await this.load();
    let out = this.rows(d, table).filter((r) => matches(r, where));
    if (opts.orderBy) {
      const k = opts.orderBy;
      out = [...out].sort((a, b) => String(a[k] ?? '').localeCompare(String(b[k] ?? '')) * (opts.desc ? -1 : 1));
    }
    if (opts.limit) out = out.slice(0, opts.limit);
    return structuredClone(out) as T[];
  }

  async listByIds<T extends Row>(table: Table, ids: string[], userId: string): Promise<T[]> {
    const d = await this.load();
    const set = new Set(ids);
    return structuredClone(this.rows(d, table).filter((r) => set.has(r.id) && r.user_id === userId)) as T[];
  }

  update<T extends Row>(table: Table, id: string, userId: string, patch: Partial<T>): Promise<T | null> {
    return this.mutate((d) => {
      const row = this.rows(d, table).find((r) => r.id === id && r.user_id === userId);
      if (!row) return null;
      const { id: _id, user_id: _uid, ...rest } = patch as Row;
      void _id;
      void _uid;
      Object.assign(row, structuredClone(rest));
      return structuredClone(row) as T;
    });
  }

  remove(table: Table, where: Where & { user_id: string }): Promise<number> {
    return this.mutate((d) => {
      const before = this.rows(d, table).length;
      d[table] = this.rows(d, table).filter((r) => !matches(r, where));
      return before - d[table]!.length;
    });
  }
}
