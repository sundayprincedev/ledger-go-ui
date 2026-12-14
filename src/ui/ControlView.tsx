import { useEffect, useRef, useState } from 'react'
import { server, type Snapshot } from '../server/client'
import type { FaultName } from '../server/types'
import { Button } from './kit'
import { Terminal } from './Shell'

const FAULTS: { key: FaultName; name: string }[] = [
  { key: 'slow_disk', name: 'Slow disk (2.6s per write)' },
  { key: 'fail_next_write', name: 'Fail next write' },
  { key: 'fail_next_sync', name: 'Fail next fsync' },
  { key: 'torn_next_write', name: 'Cut power mid-write' },
]

function ArmWindow({ snap, open, onClose }: { snap: Snapshot; open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby="arm-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto w-[calc(100%-32px)] max-w-[380px] rounded-lg border border-line bg-surface p-0 text-fg backdrop:bg-black/50"
    >
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 id="arm-title" className="text-[14px] font-semibold">
          Arm faults
        </h2>
        <Button size="sm" variant="ghost" onClick={onClose}>
          Close
        </Button>
      </div>
      <ul className="px-4 py-2">
        {FAULTS.map((f) => {
          const armed = snap.state?.faults[f.key] ?? false
          return (
            <li key={f.key} className="flex items-center justify-between gap-4 border-b border-line py-2.5 last:border-b-0">
              <span className="text-[13.5px]">{f.name}</span>
              <Button size="sm" variant={armed ? 'danger' : 'default'} aria-pressed={armed} onClick={() => void server.toggleFault(f.key)}>
                {armed ? 'Armed' : 'Arm'}
              </Button>
            </li>
          )
        })}
      </ul>
    </dialog>
  )
}

export function ControlView({ snap }: { snap: Snapshot }) {
  const [arm, setArm] = useState(false)
  const state = snap.state
  const customers = (state?.accounts ?? []).filter((a) => a.name)
  const [picked, setPicked] = useState('')
  const target = picked || customers[0]?.id || ''

  const st = state?.status
  const running = st === 'running'
  const alive = running || st === 'stopping'
  const down = st === 'stopped' || st === 'halted' || st === 'crashed'
  const armed = state ? Object.values(state.faults).filter(Boolean).length : 0

  return (
    <div className="flex h-[calc(100dvh-56px-48px)] flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary" onClick={() => void server.run()} disabled={!running}>
          Run test data
        </Button>
        <Button onClick={() => setArm(true)} disabled={!state}>
          Arm faults{armed > 0 && <span className="rounded bg-red px-1.5 text-[11px] text-fg">{armed}</span>}
        </Button>

        <span className="mx-2 h-6 w-px bg-line" aria-hidden="true" />

        <Button variant="danger" onClick={() => void server.crash()} disabled={!alive}>
          Crash
        </Button>
        <Button onClick={() => void server.stop()} disabled={!running}>
          Stop
        </Button>
        <Button onClick={() => void server.start()} disabled={!state || st === 'starting' || st === 'stopping'}>
          {down ? 'Start' : 'Restart'}
        </Button>

        <span className="mx-2 h-6 w-px bg-line" aria-hidden="true" />

        <div className="flex">
          <select
            aria-label="Account"
            value={target}
            onChange={(e) => setPicked(e.target.value)}
            className="h-9 rounded-l-md border border-r-0 border-line bg-bg px-2 text-[13px] text-fg"
          >
            {customers.map((a) => (
              <option key={a.id} value={a.id}>
                {a.id}
              </option>
            ))}
          </select>
          <Button className="rounded-l-none" onClick={() => void server.wrongBalance(target)} disabled={!running || !target}>
            Wrong balance
          </Button>
        </div>
        <Button onClick={() => void server.rebuild()} disabled={!running || state?.busy}>
          Rebuild from journal
        </Button>
        {state?.damaged == null ? (
          <Button onClick={() => void server.damage()} disabled={!state || snap.journal.filter((r) => !r.torn).length < 2}>
            Damage a record
          </Button>
        ) : (
          <Button variant="danger" onClick={() => void server.restore()}>
            Restore record {state.damaged}
          </Button>
        )}
      </div>

      <div className="min-h-[320px] flex-1">
        <Terminal snap={snap} />
      </div>

      <ArmWindow snap={snap} open={arm} onClose={() => setArm(false)} />
    </div>
  )
}
