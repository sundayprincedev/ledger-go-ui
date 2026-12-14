import { useEffect, useState } from 'react'
import { useServer } from './server/client'
import { ControlView } from './ui/ControlView'
import { ErrorsView, JournalView } from './ui/FileViews'
import { TopBar } from './ui/Shell'
import { TestDataView } from './ui/TestDataView'
import { VIEWS, type View } from './ui/views'

function readHash(): View {
  const h = window.location.hash.replace('#', '')
  return VIEWS.some((v) => v.id === h) ? (h as View) : 'control'
}

export default function App() {
  const snap = useServer()
  const [view, setView] = useState<View>(readHash)

  useEffect(() => {
    const onHash = () => setView(readHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  return (
    <>
      <TopBar snap={snap} view={view} onView={setView} />
      <main id="main" className="mx-auto max-w-[1280px] px-5 py-6">
        {view === 'control' && <ControlView snap={snap} />}
        {view === 'data' && <TestDataView snap={snap} />}
        {view === 'journal' && <JournalView snap={snap} />}
        {view === 'errors' && <ErrorsView snap={snap} />}
      </main>
    </>
  )
}
