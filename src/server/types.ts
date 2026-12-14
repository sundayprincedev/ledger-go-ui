export type Status = 'starting' | 'running' | 'stopping' | 'stopped' | 'crashed' | 'halted'

export type FaultName = 'slow_disk' | 'fail_next_write' | 'fail_next_sync' | 'torn_next_write'

export interface AccountView {
  id: string
  kind: string
  currency: string
  name?: string
  tier?: number
  opening: number
  balance: number | null
}

export interface ServerState {
  status: Status
  busy: boolean
  boots: number
  faults: Record<FaultName, boolean>
  damaged: number | null
  accounts: AccountView[]
  files: string
}

export interface TermLine {
  seq: number
  text: string
  local?: boolean
}

export interface JournalRecord {
  index: number
  offset: number
  size: number
  payload: string
  torn?: boolean
  corrupt?: boolean
}

export interface SeedAccount {
  account_id: string
  kind: string
  currency: string
  balance: number
  customer_id?: string
  customer_name?: string
  merchant_id?: string
  merchant_name?: string
  overdraft_limit?: number
  interest_rate?: number
  tier?: number
}

export interface SeedRecipient {
  account_id: string
  weight: number
}

export interface SeedOperation {
  type: string
  account_id?: string
  from_account_id?: string
  to_account_id?: string
  currency: string
  amount: number
  recipients?: SeedRecipient[]
  note?: string
}

export interface SeedData {
  accounts: SeedAccount[]
  operations: SeedOperation[]
}

export interface Rules {
  tiers: { tier: number; send: number; receive: number }[]
  fx_per_usd: Record<string, number>
  minimums: Record<string, { single: number; bulk: number }>
  house_fee_per_mille: number
  house_fee_threshold: number
}
