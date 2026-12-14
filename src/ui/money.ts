export const DECIMALS: Record<string, number> = {
  NGN: 2,
  USD: 2,
  GBP: 2,
  EUR: 2,
  JPY: 0,
  CAD: 2,
  AUD: 2,
}

export const SYMBOL: Record<string, string> = {
  NGN: '₦',
  USD: '$',
  GBP: '£',
  EUR: '€',
  JPY: '¥',
  CAD: 'C$',
  AUD: 'A$',
}

export function formatMinor(amount: number, currency: string, withSymbol = false): string {
  const dp = DECIMALS[currency] ?? 2
  const neg = amount < 0
  const abs = Math.abs(amount)
  const major = Math.floor(abs / 10 ** dp)
  const minor = abs % 10 ** dp
  const body =
    major.toLocaleString('en-US') + (dp > 0 ? '.' + String(minor).padStart(dp, '0') : '')
  const sym = withSymbol ? (SYMBOL[currency] ?? '') : ''
  return (neg ? '−' : '') + sym + body
}

export function convertMinor(
  amount: number,
  from: string,
  to: string,
  fxPerUsd: Record<string, number>,
): number {
  if (from === to) return amount
  const scale = 1_000_000n
  const rateFrom = BigInt(Math.round(fxPerUsd[from] * Number(scale)))
  const rateTo = BigInt(Math.round(fxPerUsd[to] * Number(scale)))
  const num = BigInt(amount) * rateTo * 10n ** BigInt(DECIMALS[to] ?? 2)
  const den = rateFrom * 10n ** BigInt(DECIMALS[from] ?? 2)
  const q = num / den
  const r = num % den
  return Number(r * 2n >= den ? q + 1n : q)
}

export function allocate(amount: number, weights: number[]): number[] {
  const full = weights.reduce((a, b) => a + b, 0)
  const shares = weights.map((w) => Math.floor((w * amount) / full))
  const rem = weights.map((w, i) => ({ i, r: (w * amount) % full }))
  let left = amount - shares.reduce((a, b) => a + b, 0)
  rem.sort((a, b) => b.r - a.r || a.i - b.i)
  for (const { i } of rem) {
    if (left <= 0) break
    shares[i]++
    left--
  }
  return shares
}
