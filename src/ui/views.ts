export type View = 'control' | 'data' | 'journal' | 'errors'

export const VIEWS: { id: View; label: string }[] = [
  { id: 'control', label: 'Control' },
  { id: 'data', label: 'Test data' },
  { id: 'journal', label: 'Journal' },
  { id: 'errors', label: 'Errors' },
]
