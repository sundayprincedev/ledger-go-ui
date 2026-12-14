export const shortId = (id: string) => id.slice(0, 8)

export function clock(t: number | string) {
  const d = new Date(t)
  return d.toLocaleTimeString('en-GB', { hour12: false }) + '.' + String(d.getMilliseconds()).padStart(3, '0')
}

export function kindLabel(kind: string) {
  return (
    {
      customer_current: 'Current',
      customer_savings: 'Savings',
      merchant: 'Merchant',
      house: 'House',
      suspense: 'Suspense',
      fx_position: 'FX position',
    } as Record<string, string>
  )[kind] ?? kind
}

export const CURRENCY_NAME: Record<string, string> = {
  NGN: 'Naira',
  USD: 'US dollar',
  GBP: 'Pound sterling',
  EUR: 'Euro',
  JPY: 'Yen',
  CAD: 'Canadian dollar',
  AUD: 'Australian dollar',
}

