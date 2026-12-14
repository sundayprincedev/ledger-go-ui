import type { Snapshot } from '../server/client'

type FileLine = { n: number; text: string; bad?: string; red?: boolean }

function FileListing({ name, meta, lines }: { name: string; meta: string; lines: FileLine[] }) {
  return (
    <div className="flex h-[calc(100dvh-56px-48px)] flex-col overflow-hidden rounded-lg border border-line bg-[oklch(12.5%_0.006_255)]">
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5 font-mono text-[12px]">
        <span className="text-fg-2">{name}</span>
        <span className="text-fg-3">{meta}</span>
      </div>
      <div className="scroll flex-1 overflow-y-auto font-mono text-[12px] leading-[21px]">
        {lines.length === 0 && <p className="px-4 py-2 text-fg-3">empty</p>}
        {lines.map((l) => (
          <div key={l.n} className={`flex gap-4 border-b border-line/40 px-4 py-1 last:border-b-0 ${l.bad ? 'bg-red-bg' : ''}`}>
            <span className="num w-6 shrink-0 text-right text-fg-3/60 select-none">{l.n}</span>
            <span className={`min-w-0 break-all ${l.bad || l.red ? 'text-red' : 'text-fg-2'}`}>
              {l.bad && <span className="mr-3 font-semibold select-none">[{l.bad}]</span>}
              {l.text}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function JournalView({ snap }: { snap: Snapshot }) {
  const bytes = snap.journal.reduce((n, r) => n + r.size, 0)
  return (
    <FileListing
      name="ledger.log"
      meta={`${snap.journal.length} records · ${bytes.toLocaleString('en-US')} bytes`}
      lines={snap.journal.map((r) => ({
        n: r.index + 1,
        text: r.payload,
        bad: r.torn ? 'torn write' : r.corrupt ? 'checksum fails' : undefined,
      }))}
    />
  )
}

export function ErrorsView({ snap }: { snap: Snapshot }) {
  return (
    <FileListing
      name="errors.jsonl"
      meta={`${snap.errors.length} records`}
      lines={snap.errors.map((text, i) => ({
        n: i + 1,
        text,
        red: text.includes('"source":"write"') || text.includes('"source":"crash"'),
      }))}
    />
  )
}
