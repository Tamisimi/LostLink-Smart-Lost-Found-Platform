import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { MainLayout } from '@/components/layout/MainLayout'
import { HomePage } from '@/features/reports/pages/HomePage'

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route
            path="*"
            element={
              <div className="mx-auto max-w-3xl px-4 py-16 text-center">
                <h1 className="text-2xl font-bold text-slate-900">Coming Soon</h1>
                <p className="mt-2 text-slate-600">This feature module is scaffolded and ready for implementation.</p>
              </div>
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
