import { randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import { blank, validFields, type Task } from '../src/tasks.ts'

export function taskStore(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      owner TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      due TEXT,
      status TEXT NOT NULL CHECK(status IN ('К выполнению', 'В работе', 'Готово'))
    ) STRICT;
    CREATE INDEX IF NOT EXISTS tasks_by_owner ON tasks(owner);
  `)
  const fields = 'id, title, description, due, status'
  const list = db.prepare(`SELECT ${fields} FROM tasks WHERE owner = ? ORDER BY rowid DESC`)
  const find = db.prepare(`SELECT ${fields} FROM tasks WHERE id = ? AND owner = ?`)
  const insert = db.prepare(`INSERT INTO tasks (id, owner, title, description, due, status)
    VALUES (?, ?, ?, ?, ?, ?) RETURNING ${fields}`)
  const save = db.prepare(`UPDATE tasks SET title = ?, description = ?, due = ?, status = ?
    WHERE id = ? AND owner = ? RETURNING ${fields}`)
  const remove = db.prepare('DELETE FROM tasks WHERE id = ? AND owner = ? RETURNING id')

  return (owner: string, method: string, id: string | undefined, body: Record<string, unknown>) => {
    if (!id && method === 'GET') return { code: 200, data: list.all(owner) }
    if (id && method === 'DELETE') {
      const data = remove.get(id, owner)
      return { code: data ? 200 : 404, data }
    }
    const current = id ? find.get(id, owner) as Task | undefined : blank
    if (!current) return { code: 404 }
    if (id && method === 'GET') return { code: 200, data: current }
    if (method !== (id ? 'PATCH' : 'POST')) return { code: 405 }
    if (Object.keys(body).some(key => !Object.hasOwn(blank, key))) return { code: 400 }

    const next = { ...current, ...body }
    if (!validFields(next)) return { code: 400 }
    const values = [next.title.trim(), next.description, next.due, next.status]
    if (id) return { code: 200, data: save.get(...values, id, owner) }
    return { code: 201, data: insert.get(randomUUID(), owner, ...values) }
  }
}
