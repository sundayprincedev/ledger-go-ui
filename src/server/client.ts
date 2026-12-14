import { useSyncExternalStore } from 'react'
import type { FaultName, JournalRecord, Rules, SeedData, ServerState, TermLine } from './types'

const MAX_LINES = 1500

export interface Snapshot {
  connected: boolean
  lines: TermLine[]
  state: ServerState | null
  journal: JournalRecord[]
  errors: string[]
}

class ServerClient {
  private snap: Snapshot = { connected: false, lines: [], state: null, journal: [], errors: [] }
  private listeners = new Set<() => void>()
  private source: EventSource | null = null
  private stamp = ''
  private frame = 0
  private localSeq = 0

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  getSnapshot = () => this.snap

  connect() {
    if (this.source) return
    const source = new EventSource('/api/events')
    this.source = source

    source.onopen = () => this.update({ connected: true })
    source.onerror = () => this.update({ connected: false })

    source.addEventListener('backlog', (e) => {
      this.update({ lines: JSON.parse((e as MessageEvent).data) ?? [], connected: true })
    })
    source.addEventListener('line', (e) => {
      const line: TermLine = JSON.parse((e as MessageEvent).data)
      this.snap = { ...this.snap, lines: trim([...this.snap.lines, line]) }
      this.schedule()
    })
    source.addEventListener('state', (e) => {
      const state: ServerState = JSON.parse((e as MessageEvent).data)
      this.update({ state })
      if (state.files !== this.stamp) {
        this.stamp = state.files
        void this.refreshFiles()
      }
    })
  }

  async refreshFiles() {
    try {
      const [journal, errors] = await Promise.all([
        fetch('/api/journal').then((r) => r.json() as Promise<JournalRecord[]>),
        fetch('/api/errors').then((r) => r.text()),
      ])
      this.update({ journal, errors: errors.split('\n').filter((l) => l.length > 0) })
    } catch {
      return
    }
  }

  run = () => this.post('/api/run')
  crash = () => this.post('/api/crash')
  stop = () => this.post('/api/stop')
  start = () => this.post('/api/start')
  rebuild = () => this.post('/api/rebuild')
  damage = () => this.post('/api/damage')
  restore = () => this.post('/api/restore')
  wipe = () => this.post('/api/wipe')
  toggleFault = (name: FaultName) => this.post(`/api/faults/${name}`)
  wrongBalance = (accountId: string) => this.post(`/api/wrong-balance/${encodeURIComponent(accountId)}`)

  async getSeed(): Promise<SeedData> {
    const r = await fetch('/api/seed')
    return r.json()
  }

  async getRules(): Promise<Rules> {
    const r = await fetch('/api/rules')
    return r.json()
  }

  saveSeed = (seed: SeedData) => this.send('PUT', '/api/seed', seed)

  private post(path: string) {
    return this.send('POST', path)
  }

  private async send(method: string, path: string, body?: unknown) {
    try {
      const r = await fetch(path, {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      })
      if (r.ok) return true
      const msg = await r.json().then((j: { error?: string }) => j.error ?? r.statusText).catch(() => r.statusText)
      this.note(msg)
    } catch {
      this.note('the server could not be reached')
    }
    return false
  }

  private note(text: string) {
    this.localSeq -= 1
    this.snap = { ...this.snap, lines: trim([...this.snap.lines, { seq: this.localSeq, text: `refused  ${text}`, local: true }]) }
    this.schedule()
  }

  private update(patch: Partial<Snapshot>) {
    this.snap = { ...this.snap, ...patch }
    this.schedule()
  }

  private schedule() {
    if (this.frame) return
    this.frame = requestAnimationFrame(() => {
      this.frame = 0
      this.listeners.forEach((l) => l())
    })
  }
}

function trim(lines: TermLine[]) {
  return lines.length > MAX_LINES ? lines.slice(lines.length - MAX_LINES) : lines
}

export const server = new ServerClient()

export function useServer() {
  return useSyncExternalStore(server.subscribe, server.getSnapshot)
}
