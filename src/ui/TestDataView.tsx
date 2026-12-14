import { useEffect, useState, type ReactNode } from 'react'
import { server, type Snapshot } from '../server/client'
import type { AccountView, Rules, SeedAccount, SeedData, SeedOperation } from '../server/types'
import { kindLabel } from './format'
import { Badge, Button, Panel, Segmented } from './kit'
import { DECIMALS, formatMinor, SYMBOL } from './money'

type Section = 'accounts' | 'transfers' | 'rules'

const KINDS = ['customer_current', 'customer_savings', 'merchant', 'house', 'suspense', 'fx_position']
const CURRENCIES = Object.keys(DECIMALS)
const field = 'h-8 w-full rounded-md border border-line bg-bg px-2 text-[13px] text-fg outline-none transition-colors hover:border-line-strong focus:border-fg-3'
const isSystem = (kind: string) => kind === 'house' || kind === 'suspense' || kind === 'fx_position'
const isTransfer = (op: SeedOperation) => op.type === 'transfer' || op.type === 'bulk_transfer'

function MoneyInput({ value, currency, onChange, label }: { value: number; currency: string; onChange: (v: number) => void; label: string }) {
  const [text, setText] = useState<string | null>(null)
  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-[12px] text-fg-3">{SYMBOL[currency] ?? ''}</span>
      <input
        aria-label={label}
        inputMode="decimal"
        className={`${field} num pl-7 text-right`}
        value={text ?? formatMinor(value, currency)}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => {
          if (text === null) return
          const n = Number(text.replace(/,/g, ''))
          if (Number.isFinite(n) && n >= 0) onChange(Math.round(n * 10 ** (DECIMALS[currency] ?? 2)))
          setText(null)
        }}
      />
    </div>
  )
}

function NumberInput({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <input
      aria-label={label}
      type="number"
      min={0}
      className={`${field} num text-right`}
      value={value}
      onChange={(e) => {
        const n = Number(e.target.value)
        if (Number.isFinite(n) && n >= 0) onChange(n)
      }}
    />
  )
}

function Select({ value, options, onChange, label }: { value: string; options: { value: string; label: string }[]; onChange: (v: string) => void; label: string }) {
  return (
    <select aria-label={label} className={field} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}

function Th({ children, right }: { children?: ReactNode; right?: boolean }) {
  return <th className={`px-2 py-2 text-[12px] font-normal text-fg-3 ${right ? 'text-right' : 'text-left'}`}>{children}</th>
}

function After({ live }: { live?: AccountView }) {
  if (!live || live.balance === null) return <span className="px-2 text-[13px] text-fg-3">—</span>
  const cls = live.balance > live.opening ? 'text-ok' : live.balance < live.opening ? 'text-amber' : 'text-fg-2'
  return (
    <span key={live.balance} className={`num flash px-2 text-[13px] ${cls}`}>
      {formatMinor(live.balance, live.currency)}
    </span>
  )
}

function holderOf(a: SeedAccount) {
  return a.kind === 'merchant' ? (a.merchant_name ?? '') : (a.customer_name ?? '')
}

function AccountsEditor({ seed, set, snap }: { seed: SeedData; set: (s: SeedData) => void; snap: Snapshot }) {
  const live = new Map((snap.state?.accounts ?? []).map((a) => [a.id, a]))
  const update = (i: number, patch: Partial<SeedAccount>) => set({ ...seed, accounts: seed.accounts.map((a, j) => (j === i ? { ...a, ...patch } : a)) })
  const remove = (i: number) => set({ ...seed, accounts: seed.accounts.filter((_, j) => j !== i) })
  const add = () => {
    const n = seed.accounts.filter((a) => a.account_id.startsWith('CUR-')).length + 1
    const id = `CUR-${String(n).padStart(3, '0')}`
    set({ ...seed, accounts: [...seed.accounts, { account_id: id, kind: 'customer_current', currency: 'NGN', balance: 0, customer_id: `CUST-${id.slice(4)}`, customer_name: 'New customer', tier: 1 }] })
  }
  const setHolder = (i: number, a: SeedAccount, name: string) => update(i, a.kind === 'merchant' ? { merchant_name: name } : { customer_name: name })

  return (
    <Panel className="overflow-x-auto">
      <table className="w-full min-w-[960px]">
        <thead className="border-b border-line">
          <tr>
            <Th>Account ID</Th>
            <Th>Holder</Th>
            <Th>Type</Th>
            <Th>Currency</Th>
            <Th>KYC tier</Th>
            <Th right>Before</Th>
            <Th right>After</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {seed.accounts.map((a, i) => (
            <tr key={i} className="border-b border-line last:border-b-0">
              <td className="w-[130px] px-2 py-1.5">
                <input aria-label="Account ID" className={`${field} font-mono`} value={a.account_id} onChange={(e) => update(i, { account_id: e.target.value.toUpperCase() })} />
              </td>
              <td className="px-2 py-1.5">
                {isSystem(a.kind) ? (
                  <span className="px-2 text-[13px] text-fg-3">System account</span>
                ) : (
                  <input aria-label="Holder" className={field} value={holderOf(a)} onChange={(e) => setHolder(i, a, e.target.value)} />
                )}
              </td>
              <td className="w-[150px] px-2 py-1.5">
                <Select label="Type" value={a.kind} options={KINDS.map((k) => ({ value: k, label: kindLabel(k) }))} onChange={(kind) => update(i, { kind })} />
              </td>
              <td className="w-[96px] px-2 py-1.5">
                <Select label="Currency" value={a.currency} options={CURRENCIES.map((c) => ({ value: c, label: c }))} onChange={(currency) => update(i, { currency })} />
              </td>
              <td className="w-[90px] px-2 py-1.5">
                {isSystem(a.kind) ? (
                  <span className="px-2 text-[13px] text-fg-3">–</span>
                ) : (
                  <Select label="KYC tier" value={String(a.tier ?? 1)} options={['1', '2', '3'].map((t) => ({ value: t, label: `Tier ${t}` }))} onChange={(t) => update(i, { tier: Number(t) })} />
                )}
              </td>
              <td className="w-[170px] px-2 py-1.5">
                <MoneyInput label="Before" value={a.balance} currency={a.currency} onChange={(balance) => update(i, { balance })} />
              </td>
              <td className="w-[150px] px-2 py-1.5 text-right">
                <After live={live.get(a.account_id)} />
              </td>
              <td className="w-[44px] px-2 py-1.5 text-right">
                <button type="button" aria-label={`Remove ${a.account_id}`} onClick={() => remove(i)} className="size-8 rounded-md text-fg-3 hover:bg-surface-2 hover:text-red">
                  ×
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="border-t border-line p-2">
        <Button size="sm" variant="ghost" onClick={add}>
          + Add account
        </Button>
      </div>
    </Panel>
  )
}

function TransfersEditor({ seed, set }: { seed: SeedData; set: (s: SeedData) => void }) {
  const payers = seed.accounts.filter((a) => !isSystem(a.kind))
  const opts = payers.map((a) => ({ value: a.account_id, label: `${a.account_id} · ${a.currency}${holderOf(a) ? ' · ' + holderOf(a) : ''}` }))
  const currencyOf = (id: string) => seed.accounts.find((a) => a.account_id === id)?.currency ?? 'NGN'
  const update = (i: number, patch: Partial<SeedOperation>) => set({ ...seed, operations: seed.operations.map((o, j) => (j === i ? { ...o, ...patch } : o)) })
  const remove = (i: number) => set({ ...seed, operations: seed.operations.filter((_, j) => j !== i) })

  const add = (type: 'transfer' | 'bulk_transfer') => {
    const from = payers[0]?.account_id ?? ''
    const base: SeedOperation = { type, from_account_id: from, currency: currencyOf(from), amount: type === 'bulk_transfer' ? 100_000 : 10_000 }
    const op =
      type === 'bulk_transfer'
        ? { ...base, recipients: payers.slice(1, 3).map((a) => ({ account_id: a.account_id, weight: 500 })) }
        : { ...base, to_account_id: payers[1]?.account_id ?? from }
    set({ ...seed, operations: [...seed.operations, op] })
  }

  const shown = seed.operations.map((o, i) => ({ o, i })).filter(({ o }) => isTransfer(o))

  return (
    <div className="space-y-3">
      {shown.map(({ o, i }, n) => {
        const recipients = o.recipients ?? []
        const sum = recipients.reduce((s, r) => s + r.weight, 0)
        return (
          <Panel key={i} className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[13px] text-fg-2">
                <span className="num mr-2 text-fg-3">{n + 1}</span>
                {o.type === 'bulk_transfer' ? 'Bulk transfer' : 'Transfer'}
                {o.note && <span className="ml-2 text-fg-3">{o.note}</span>}
              </span>
              <button type="button" onClick={() => remove(i)} className="text-[13px] text-fg-3 hover:text-red">
                Remove
              </button>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_180px]">
              <label className="space-y-1">
                <span className="block text-[12px] text-fg-3">From</span>
                <Select label="From" value={o.from_account_id ?? ''} options={opts} onChange={(from) => update(i, { from_account_id: from, currency: currencyOf(from) })} />
              </label>
              {o.type === 'transfer' ? (
                <label className="space-y-1">
                  <span className="block text-[12px] text-fg-3">To</span>
                  <Select label="To" value={o.to_account_id ?? ''} options={opts} onChange={(to) => update(i, { to_account_id: to })} />
                </label>
              ) : (
                <div />
              )}
              <label className="space-y-1">
                <span className="block text-[12px] text-fg-3">Amount ({o.currency})</span>
                <MoneyInput label="Amount" value={o.amount} currency={o.currency} onChange={(amount) => update(i, { amount })} />
              </label>
            </div>

            {o.type === 'bulk_transfer' && (
              <div className="mt-4">
                <div className="mb-2 flex items-center gap-3 text-[12px] text-fg-3">
                  <span>Receivers · weight out of 1000</span>
                  <Badge tone={sum === 1000 ? 'ok' : 'amber'}>{sum} / 1000</Badge>
                </div>
                <ul className="space-y-2">
                  {recipients.map((r, k) => (
                    <li key={k} className="grid grid-cols-[1fr_110px_32px] gap-2">
                      <Select
                        label="Receiver"
                        value={r.account_id}
                        options={opts}
                        onChange={(account_id) => update(i, { recipients: recipients.map((x, m) => (m === k ? { ...x, account_id } : x)) })}
                      />
                      <NumberInput label="Weight" value={r.weight} onChange={(weight) => update(i, { recipients: recipients.map((x, m) => (m === k ? { ...x, weight } : x)) })} />
                      <button
                        type="button"
                        aria-label="Remove receiver"
                        onClick={() => update(i, { recipients: recipients.filter((_, m) => m !== k) })}
                        className="size-8 rounded-md text-fg-3 hover:bg-surface-2 hover:text-red"
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
                <Button size="sm" variant="ghost" className="mt-2" onClick={() => update(i, { recipients: [...recipients, { account_id: payers[0]?.account_id ?? '', weight: 0 }] })}>
                  + Add receiver
                </Button>
              </div>
            )}
          </Panel>
        )
      })}
      <div className="flex gap-2">
        <Button size="sm" variant="ghost" onClick={() => add('transfer')}>
          + Add transfer
        </Button>
        <Button size="sm" variant="ghost" onClick={() => add('bulk_transfer')}>
          + Add bulk transfer
        </Button>
      </div>
    </div>
  )
}

function RulesView() {
  const [rules, setRules] = useState<Rules | null>(null)
  useEffect(() => {
    void server.getRules().then(setRules)
  }, [])
  if (!rules) return null
  const cell = 'num px-2 py-2 text-right text-[13px] text-fg-2'

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel className="p-5">
        <h2 className="text-[15px] font-semibold">KYC limits</h2>
        <table className="mt-3 w-full">
          <thead className="border-b border-line">
            <tr>
              <Th>Tier</Th>
              <Th right>Send up to</Th>
              <Th right>Receive up to</Th>
            </tr>
          </thead>
          <tbody>
            {rules.tiers.map((t) => (
              <tr key={t.tier} className="border-b border-line last:border-b-0">
                <td className="px-2 py-2 text-[13px]">Tier {t.tier}</td>
                <td className={cell}>{t.send.toLocaleString('en-US')}</td>
                <td className={cell}>{t.receive.toLocaleString('en-US')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel className="p-5">
        <h2 className="text-[15px] font-semibold">House cut</h2>
        <dl className="mt-3 grid grid-cols-[1fr_auto] gap-y-2 text-[13px]">
          <dt className="text-fg-3">Per thousand</dt>
          <dd className="num text-fg-2">{rules.house_fee_per_mille}</dd>
          <dt className="text-fg-3">Only above</dt>
          <dd className="num text-fg-2">{rules.house_fee_threshold.toLocaleString('en-US')}</dd>
        </dl>
      </Panel>

      <Panel className="p-5 lg:col-span-2">
        <h2 className="text-[15px] font-semibold">Currencies</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px]">
            <thead className="border-b border-line">
              <tr>
                <Th>Currency</Th>
                <Th right>Per 1 USD</Th>
                <Th right>Smallest transfer</Th>
                <Th right>Smallest bulk transfer</Th>
              </tr>
            </thead>
            <tbody>
              {Object.keys(rules.fx_per_usd)
                .sort()
                .map((c) => (
                  <tr key={c} className="border-b border-line last:border-b-0">
                    <td className="px-2 py-2 text-[13px]">{c}</td>
                    <td className={cell}>{rules.fx_per_usd[c]}</td>
                    <td className={cell}>{rules.minimums[c]?.single.toLocaleString('en-US')}</td>
                    <td className={cell}>{rules.minimums[c]?.bulk.toLocaleString('en-US')}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <p className="text-[12.5px] text-fg-3 lg:col-span-2">Set in the Go code (internal/constants), in each currency's smallest unit.</p>
    </div>
  )
}

export function TestDataView({ snap }: { snap: Snapshot }) {
  const [section, setSection] = useState<Section>('accounts')
  const [confirmWipe, setConfirmWipe] = useState(false)
  const [seed, setSeed] = useState<SeedData | null>(null)
  const [dirty, setDirty] = useState(false)
  const boots = snap.state?.boots

  useEffect(() => {
    if (dirty) return
    let live = true
    void server.getSeed().then((s) => live && setSeed(s))
    return () => {
      live = false
    }
  }, [boots, dirty])

  const edit = (s: SeedData) => {
    setSeed(s)
    setDirty(true)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Section"
          value={section}
          onChange={setSection}
          options={[
            { value: 'accounts', label: 'Accounts' },
            { value: 'transfers', label: 'Transfers' },
            { value: 'rules', label: 'Limits and rates' },
          ]}
        />
        <div className="flex items-center gap-2">
          {confirmWipe ? (
            <>
              <span className="text-[13px] text-fg-2">Wipe journal and errors?</span>
              <Button size="sm" variant="ghost" onClick={() => setConfirmWipe(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  setConfirmWipe(false)
                  void server.wipe()
                }}
              >
                Yes, wipe
              </Button>
            </>
          ) : (
            <Button size="sm" variant="ghost" onClick={() => setConfirmWipe(true)}>
              Wipe journal
            </Button>
          )}
        </div>
      </div>

      {dirty && seed && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber/40 bg-amber-bg px-4 py-3">
          <p className="text-[13.5px] text-amber">Unsaved changes</p>
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={() => setDirty(false)}>
              Discard
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                void server.saveSeed(seed).then((ok) => ok && setDirty(false))
              }}
            >
              Restart with changes
            </Button>
          </div>
        </div>
      )}

      {seed && section === 'accounts' && <AccountsEditor seed={seed} snap={snap} set={edit} />}
      {seed && section === 'transfers' && <TransfersEditor seed={seed} set={edit} />}
      {section === 'rules' && <RulesView />}
    </div>
  )
}
