import { Outlet, Link } from 'react-router-dom'
import { Search, PlusCircle, ShieldCheck } from 'lucide-react'

export function MainLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2 font-bold text-xl text-indigo-600">
            <ShieldCheck className="h-6 w-6" />
            <span>LostLink</span>
          </Link>

          <nav className="flex items-center gap-4 text-sm font-medium text-slate-600">
            <Link to="/search" className="flex items-center gap-1.5 hover:text-indigo-600">
              <Search className="h-4 w-4" />
              <span>Browse Items</span>
            </Link>
            <Link
              to="/reports/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-white hover:bg-indigo-700 transition"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Report Item</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-sm text-slate-500">
        LostLink — Smart Lost &amp; Found Platform
      </footer>
    </div>
  )
}
