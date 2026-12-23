import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

export const inject = ['workspaceRegistry', 'sessionPersistence', 'connection']

const PREFIX = 'dsh-remove-chat'
const DAY_MS = 86_400_000
const AUTO_INTERVAL_MS = 15 * 60 * 1000
const MAX_AUTO_DAYS = 3650
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$/

let autoRunning = false

function dshHome() {
  const configured = process.env.DSH_HOME?.trim()
  return configured ? path.resolve(configured) : path.join(os.homedir(), '.dsh')
}

function stateFile() {
  return path.join(dshHome(), PREFIX, 'state.json')
}

function backupsDir() {
  return path.join(dshHome(), PREFIX, 'backups')
}

function projectionFile(id) {
  return path.join(dshHome(), 'storages', 'session_projcache', 'sessions', `${id}.json`)
}

function normalizeLedger(raw) {
  const value = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  const seen = {}
  if (value.seen && typeof value.seen === 'object' && !Array.isArray(value.seen)) {
    for (const [id, at] of Object.entries(value.seen)) {
      if (ID_RE.test(id) && Number.isFinite(at)) seen[id] = Number(at)
    }
  }
  return {
    version: 1,
    autoDays: Number.isInteger(value.autoDays) && value.autoDays >= 0 && value.autoDays <= MAX_AUTO_DAYS
      ? value.autoDays
      : 0,
    seen,
    lastAutoAt: Number.isFinite(value.lastAutoAt) ? Number(value.lastAutoAt) : null,
    lastAutoRemoved: Number.isInteger(value.lastAutoRemoved) ? value.lastAutoRemoved : 0,
  }
}

function readLedger() {
  try {
    return normalizeLedger(JSON.parse(fs.readFileSync(stateFile(), 'utf8')))
  } catch {
    return normalizeLedger(undefined)
  }
}

function writeLedger(ledger) {
  const file = stateFile()
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 })
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`
  fs.writeFileSync(temp, `${JSON.stringify(normalizeLedger(ledger), null, 2)}\n`, { mode: 0o600 })
  fs.renameSync(temp, file)
}

function archivedIds(ctx) {
  try {
    return Array.from(ctx.workspaceRegistry.archivedSessionIds ?? [], (id) => String(id))
  } catch {
    return []
  }
}

function reconcile(ctx) {
  const ledger = readLedger()
  const current = archivedIds(ctx).filter((id) => ID_RE.test(id))
  const present = new Set(current)
  const now = Date.now()
  let changed = false

  for (const id of current) {
    if (!Number.isFinite(ledger.seen[id])) {
      ledger.seen[id] = now
      changed = true
    }
  }
  for (const id of Object.keys(ledger.seen)) {
    if (!present.has(id)) {
      delete ledger.seen[id]
      changed = true
    }
  }
  if (changed) writeLedger(ledger)
  return ledger
}

function findSessionDirs(ids) {
  const result = new Map()
  const wanted = new Set(ids)
  if (!wanted.size) return result
  let groupEntries = []
  try {
    groupEntries = fs.readdirSync(path.join(dshHome(), 'sessions'), { withFileTypes: true })
  } catch {
    return result
  }
  for (const group of groupEntries) {
    if (!group.isDirectory() || group.isSymbolicLink()) continue
    const groupPath = path.join(dshHome(), 'sessions', group.name)
    let entries = []
    try {
      entries = fs.readdirSync(groupPath, { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of entries) {
      if (!wanted.has(entry.name) || !entry.isDirectory() || entry.isSymbolicLink()) continue
      if (!result.has(entry.name)) result.set(entry.name, path.join(groupPath, entry.name))
    }
  }
  return result
}

function dirSize(root) {
  let total = 0
  try {
    for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
      const file = path.join(root, entry.name)
      if (entry.isSymbolicLink()) continue
      if (entry.isDirectory()) total += dirSize(file)
      else if (entry.isFile()) total += fs.statSync(file).size
    }
  } catch {
    // A disappearing cache file or an unreadable entry contributes zero.
  }
  return total
}

function readTitle(id) {
  try {
    const parsed = JSON.parse(fs.readFileSync(projectionFile(id), 'utf8'))
    const value = parsed?.record?.rows?.title?.val
    if (typeof value === 'string') return value
    if (value && typeof value === 'object' && typeof value.text === 'string') return value.text
  } catch {
    // Missing projection cache: the UI falls back to the short session id.
  }
  return ''
}

export async function listSessions(ctx) {
  const ledger = reconcile(ctx)
  const ids = archivedIds(ctx).filter((id) => ID_RE.test(id))
  const dirs = findSessionDirs(ids)
  let snapshots = []
  try {
    snapshots = await ctx.sessionPersistence.list()
  } catch {
    // The registry archive set still gives a usable list if persistence is unavailable.
  }
  const byId = new Map()
  for (const snapshot of snapshots) {
    const id = String(snapshot?.header?.id ?? '')
    if (id) byId.set(id, snapshot)
  }
  const workspaceBySession = new Map()
  let workspaces = []
  try {
    workspaces = ctx.workspaceRegistry.list()
  } catch {
    workspaces = []
  }
  for (const workspace of workspaces) {
    for (const id of workspace.sessionIds ?? []) {
      if (!workspaceBySession.has(String(id))) workspaceBySession.set(String(id), workspace)
    }
  }

  const sessions = ids.map((id) => {
    const dir = dirs.get(id)
    const snapshot = byId.get(id)
    const workspace = workspaceBySession.get(id)
    const size = dir ? dirSize(dir) : Number(snapshot?.sizeBytes) || 0
    return {
      id,
      title: readTitle(id) || id,
      workspace: workspace?.title ?? '',
      sizeBytes: size,
      archivedAt: ledger.seen[id] ?? null,
      missingLogs: !dir,
    }
  })
  return {
    sessions,
    autoDays: ledger.autoDays,
    lastAutoAt: ledger.lastAutoAt,
    lastAutoRemoved: ledger.lastAutoRemoved,
    backupDir: backupsDir(),
  }
}

export function setAutoDays(ctx, days) {
  if (!Number.isInteger(days) || days < 0 || days > MAX_AUTO_DAYS) {
    throw new Error(`autoDays must be an integer from 0 to ${MAX_AUTO_DAYS}`)
  }
  const ledger = reconcile(ctx)
  ledger.autoDays = days
  writeLedger(ledger)
  return { autoDays: days }
}

function timestamp() {
  return new Date().toISOString().replace(/[:.]/g, '-')
}

function createBackup(ids) {
  const home = dshHome()
  const dir = backupsDir()
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
  let file = path.join(dir, `${PREFIX}-${timestamp()}.tar.gz`)
  let suffix = 1
  while (fs.existsSync(file)) file = path.join(dir, `${PREFIX}-${timestamp()}-${suffix++}.tar.gz`)

  const dirs = findSessionDirs(ids)
  const relative = []
  for (const id of ids) {
    if (dirs.has(id)) relative.push(path.relative(home, dirs.get(id)))
    if (fs.existsSync(projectionFile(id))) relative.push(path.relative(home, projectionFile(id)))
  }
  relative.push(path.join('storages', 'workspace.json'))
  if (fs.existsSync(stateFile())) relative.push(path.relative(home, stateFile()))

  const result = spawnSync('tar', ['-czf', file, '-C', home, ...relative], { encoding: 'utf8' })
  if (result.error || result.status !== 0) {
    try { fs.rmSync(file, { force: true }) } catch {}
    const detail = result.error?.message || result.stderr?.trim() || `exit ${result.status}`
    throw new Error(`Could not create backup: ${detail}`)
  }
  const size = fs.statSync(file).size
  if (!size) {
    fs.rmSync(file, { force: true })
    throw new Error('Backup file is empty')
  }
  return { path: file, sizeBytes: size }
}

export async function removeSessions(ctx, requested) {
  const ids = Array.isArray(requested)
    ? Array.from(new Set(requested.filter((id) => typeof id === 'string')))
    : []
  const archived = new Set(archivedIds(ctx))
  const valid = ids.filter((id) => ID_RE.test(id) && archived.has(id))
  const ignored = ids.filter((id) => !valid.includes(id))
  if (!valid.length) return { removed: [], failed: [], ignored, backup: null, freedBytes: 0 }

  let backup
  try {
    backup = createBackup(valid)
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : String(error))
  }

  const ledger = readLedger()
  const dirs = findSessionDirs(valid)
  const removed = []
  const failed = []
  let freedBytes = 0

  for (const id of valid) {
    let workspace
    try {
      workspace = ctx.workspaceRegistry.list().find((item) => (item.sessionIds ?? []).includes(id))
      if (workspace) await workspace.detachSession(id)

      const dir = dirs.get(id)
      if (dir) {
        freedBytes += dirSize(dir)
        fs.rmSync(dir, { recursive: true, force: true })
      }
      const cache = projectionFile(id)
      if (fs.existsSync(cache)) fs.rmSync(cache, { force: true })

      await ctx.workspaceRegistry.unarchiveSession(id)
      delete ledger.seen[id]
      removed.push(id)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      failed.push({ id, error: message })
      try {
        if (workspace && !workspace.sessionIds.includes(id)) await workspace.attachSession(id)
      } catch {
        // The original failure is reported to the UI.
      }
    }
  }

  writeLedger(ledger)
  return { removed, failed, ignored, backup, freedBytes }
}

export async function autoTick(ctx) {
  if (autoRunning) return
  autoRunning = true
  try {
    const ledger = reconcile(ctx)
    if (!ledger.autoDays) return
    const cutoff = Date.now() - ledger.autoDays * DAY_MS
    const archived = new Set(archivedIds(ctx))
    const due = Object.entries(ledger.seen)
      .filter(([id, at]) => archived.has(id) && at <= cutoff)
      .map(([id]) => id)
    if (!due.length) return
    const result = await removeSessions(ctx, due)
    const latest = readLedger()
    latest.lastAutoAt = Date.now()
    latest.lastAutoRemoved = result.removed.length
    writeLedger(latest)
  } catch {
    // An automatic run must not break the host. The next timer tick retries.
  } finally {
    autoRunning = false
  }
}

function rpcResponse(rpcId, result) {
  return Response.json({ type: 'server-response', rpcId, result })
}

function makeRoute(ctx, endpoint, methodName, handler) {
  return {
    path: `/api/${endpoint}`,
    methods: ['POST'],
    requestBody: 'buffered',
    async fetch(request) {
      const contentType = request.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase()
      if (contentType !== 'application/json') return Response.json({ error: 'unsupported_media_type' }, { status: 415 })
      let raw
      try {
        raw = await request.json()
      } catch {
        return Response.json({ error: 'invalid_json' }, { status: 400 })
      }
      if (!raw || typeof raw !== 'object' || raw.type !== 'client-request' || typeof raw.rpcId !== 'string' || raw.method !== methodName) {
        return Response.json({ error: 'invalid_rpc_envelope' }, { status: 400 })
      }
      try {
        request.signal?.throwIfAborted?.()
        const value = await handler(raw.payload)
        return rpcResponse(raw.rpcId, { ok: true, value })
      } catch (error) {
        return rpcResponse(raw.rpcId, {
          ok: false,
          error: { code: 'remove-chat-error', message: error instanceof Error ? error.message : String(error), details: {} },
        })
      }
    },
  }
}

export function apply(ctx) {
  const connection = typeof ctx.get === 'function' ? ctx.get('connection') : ctx.connection
  const register = connection?.fetch?.register
  if (typeof register === 'function') {
    const routes = [
      makeRoute(ctx, `${PREFIX}/list`, `${PREFIX}/list`, async (payload) => {
        if (payload !== undefined && (typeof payload !== 'object' || payload === null || Array.isArray(payload) || Object.keys(payload).length)) {
          throw new Error('list payload must be empty')
        }
        return listSessions(ctx)
      }),
      makeRoute(ctx, `${PREFIX}/delete`, `${PREFIX}/delete`, async (payload) => {
        if (!payload || !Array.isArray(payload.ids) || !payload.ids.length || payload.ids.length > 1000) {
          throw new Error('expected a non-empty ids array')
        }
        return removeSessions(ctx, payload.ids)
      }),
      makeRoute(ctx, `${PREFIX}/settings`, `${PREFIX}/settings`, async (payload) => {
        if (!payload || !Number.isInteger(payload.autoDays)) throw new Error('expected integer autoDays')
        return setAutoDays(ctx, payload.autoDays)
      }),
    ]
    for (const route of routes) {
      ctx.effect(() => {
        const dispose = register.call(connection.fetch, route)
        return () => {
          try {
            const pending = dispose?.()
            pending?.catch?.(() => {})
          } catch {
            // The route is being torn down together with the host.
          }
        }
      }, `dsh-remove-chat: ${route.path}`)
    }
  }

  ctx.effect(() => {
    const timer = setInterval(() => { void autoTick(ctx) }, AUTO_INTERVAL_MS)
    timer.unref?.()
    const initial = setTimeout(() => { void autoTick(ctx) }, 2000)
    initial.unref?.()
    return () => {
      clearInterval(timer)
      clearTimeout(initial)
    }
  }, 'dsh-remove-chat: auto cleanup timer')
}
