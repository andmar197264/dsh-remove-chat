import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'

import { listSessions, removeSessions, setAutoDays } from '../index.js'

function fixture() {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-remove-chat-test-'))
  const ids = ['session-test-a', 'session-test-b']
  const workspace = { title: 'Test workspace', sessionIds: [...ids] }
  workspace.detachSession = async (id) => {
    workspace.sessionIds = workspace.sessionIds.filter((x) => x !== id)
  }
  const registry = {
    archivedSessionIds: [...ids],
    list: () => [workspace],
    unarchiveSession: async (id) => {
      registry.archivedSessionIds = registry.archivedSessionIds.filter((x) => x !== id)
    },
  }
  const ctx = { workspaceRegistry: registry, sessionPersistence: { list: async () => [] } }
  const group = path.join(home, 'sessions', '--test--')
  const cache = path.join(home, 'storages', 'session_projcache', 'sessions')
  fs.mkdirSync(cache, { recursive: true })
  fs.mkdirSync(path.join(home, 'storages'), { recursive: true })
  fs.writeFileSync(path.join(home, 'storages', 'workspace.json'), '{"archived":true}')
  for (const [index, id] of ids.entries()) {
    fs.mkdirSync(path.join(group, id), { recursive: true })
    fs.writeFileSync(path.join(group, id, 'session.v4.jsonl.zstd'), `log-${id}`)
    fs.writeFileSync(path.join(cache, `${id}.json`), JSON.stringify({
      record: { rows: { title: { val: `Chat ${index}` } } },
    }))
  }
  return { home, ids, ctx, workspace, registry, cache }
}

test('lists archived sessions and deletes them with a backup', async () => {
  const oldHome = process.env.DSH_HOME
  const f = fixture()
  process.env.DSH_HOME = f.home
  try {
    const listed = await listSessions(f.ctx)
    assert.equal(listed.sessions.length, 2)
    assert.equal(listed.sessions[0].title, 'Chat 0')
    assert.equal(listed.autoDays, 0)

    const result = await removeSessions(f.ctx, f.ids)
    assert.equal(result.removed.length, 2)
    assert.equal(result.failed.length, 0)
    assert.ok(fs.existsSync(result.backup.path))
    assert.equal(f.registry.archivedSessionIds.length, 0)
    assert.equal(f.workspace.sessionIds.length, 0)
    assert.equal(fs.existsSync(path.join(f.cache, `${f.ids[0]}.json`)), false)
    assert.equal((await listSessions(f.ctx)).sessions.length, 0)
  } finally {
    if (oldHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = oldHome
    fs.rmSync(f.home, { recursive: true, force: true })
  }
})

test('validates and saves the automatic-deletion interval', async () => {
  const oldHome = process.env.DSH_HOME
  const f = fixture()
  process.env.DSH_HOME = f.home
  try {
    assert.deepEqual(setAutoDays(f.ctx, 30), { autoDays: 30 })
    assert.equal((await listSessions(f.ctx)).autoDays, 30)
    assert.throws(() => setAutoDays(f.ctx, -1), /autoDays/)
    assert.throws(() => setAutoDays(f.ctx, 1.5), /autoDays/)
  } finally {
    if (oldHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = oldHome
    fs.rmSync(f.home, { recursive: true, force: true })
  }
})
