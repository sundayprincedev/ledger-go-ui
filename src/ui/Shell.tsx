import { useEffect, useRef, type ReactNode } from 'react'
import type { Snapshot } from '../server/client'
import type { TermLine } from '../server/types'
import { VIEWS, type View } from './views'

export function TopBar({ snap, view, onView }: { snap: Snapshot; view: View; onView: (v: View) => void }) {
  const failures = snap.errors.filter((l) => l.includes('"source":"write"') || l.includes('"source":"crash"')).length
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg">
      <div className="mx-auto flex h-14 max-w-[1280px] items-center gap-6 px-5">
        <span className="text-[15px] font-semibold">Ledger</span>
        <nav aria-label="Views" className="scroll flex gap-1 overflow-x-auto">
          {VIEWS.map((v) => (
            <a
              key={v.id}
              href={`#${v.id}`}
              onClick={() => onView(v.id)}
              aria-current={view === v.id ? 'page' : undefined}
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-3 text-[13.5px] transition-colors ${
                view === v.id ? 'bg-surface-2 text-fg' : 'text-fg-3 hover:text-fg'
              }`}
            >
              {v.label}
              {v.id === 'errors' && failures > 0 && <span className="text-[12px] text-red">{failures}</span>}
            </a>
          ))}
        </nav>
      </div>
    </header>
  )
}

const GREEN = 'text-ok'
const RED = 'text-red'
const AMBER = 'text-amber'
const BLUE = 'text-[oklch(76%_0.08_245)]'
const DIM = 'text-fg-3'

const TAG_TONE: Record<string, string> = {
  ok: GREEN,
  done: GREEN,
  failed: RED,
  error: RED,
  killed: RED,
  pending: AMBER,
  warning: AMBER,
  fault: AMBER,
  disk: AMBER,
  memory: AMBER,
  refused: AMBER,
  server: BLUE,
  signal: BLUE,
  rebuild: BLUE,
  wipe: BLUE,
  seed: BLUE,
  balance: DIM,
}

const STEP = /^(step\s+)([0-9a-f]{8}\s)(\S+\s+)(ok|fail)(\s*)(.*)$/

function Line({ line }: { line: TermLine }) {
  const text = line.text
  const step = STEP.exec(text)
  if (step) {
    const fail = step[4] === 'fail'
    return (
      <div>
        <span className={DIM}>{step[1]}</span>
        <span className={DIM}>{step[2]}</span>
        <span className={fail ? RED : 'text-fg-2'}>{step[3]}</span>
        <span className={fail ? RED : GREEN}>{step[4]}</span>
        {step[5]}
        <span className={fail ? RED : DIM}>{step[6]}</span>
      </div>
    )
  }

  const tag = text.split(' ', 1)[0]
  if (tag === 'job') {
    return <div className="mt-2 font-semibold text-fg">{text}</div>
  }
  if (tag === 'sent') {
    return <div className="mb-2 font-semibold text-fg">{text}</div>
  }
  const tone = TAG_TONE[tag]
  if (!tone) {
    return <div className={text.includes('failed') ? RED : 'text-fg-2'}>{text}</div>
  }
  const rest = text.slice(tag.length)
  const whole = tone === RED || tone === AMBER || tone === BLUE
  return (
    <div>
      <span className={tone}>{tag}</span>
      <span className={whole ? tone : 'text-fg-2'}>{rest}</span>
    </div>
  )
}

export function Terminal({ snap, toolbar }: { snap: Snapshot; toolbar?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const pinned = useRef(true)
  const last = snap.lines[snap.lines.length - 1]?.seq

  useEffect(() => {
    const el = ref.current
    if (el && pinned.current) el.scrollTop = el.scrollHeight
  }, [last, snap.connected])

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-lg border border-line bg-[oklch(12.5%_0.006_255)]">
      {toolbar}
      <div
        ref={ref}
        role="log"
        aria-label="Server terminal"
        onScroll={(e) => {
          const el = e.currentTarget
          pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24
        }}
        className="scroll min-h-0 flex-1 overflow-y-auto px-4 py-3 font-mono text-[12.5px] leading-[20px] break-words whitespace-pre-wrap"
      >
        {snap.lines.map((l) => (
          <Line key={l.seq} line={l} />
        ))}
        {!snap.connected && <div className={AMBER}>connection to the server lost, reconnecting…</div>}
      </div>
    </div>
  )
}
