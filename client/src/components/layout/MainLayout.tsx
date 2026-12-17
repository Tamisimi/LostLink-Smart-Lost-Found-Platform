import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  PlusCircle,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sun,
  User,
  X,
} from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'
import { useToast } from '@/context/ToastContext'
import { authApi } from '@/features/auth/api/authApi'
import { notificationsApi } from '@/features/notifications/api/notificationsApi'

export function MainLayout() {
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const { showSuccess } = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const [mobileOpen, setMobileOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const dropdownRef = useRef<HTMLDivElement | null>(null)

  const refreshUnreadCount = useCallback(() => {
    if (!user) {
      setUnreadCount(0)
      return
    }
    notificationsApi
      .getUnreadCount()
      .then(setUnreadCount)
      .catch(() => {
        // Ignore silent badge refresh errors
      })
  }, [user])

  useEffect(() => {
    refreshUnreadCount()
    setMobileOpen(false)
    setMenuOpen(false)
  }, [refreshUnreadCount, location.pathname])

  useEffect(() => {
    const handler = () => refreshUnreadCount()
    window.addEventListener('lostlink:notifications-updated', handler)
    return () => window.removeEventListener('lostlink:notifications-updated', handler)
  }, [refreshUnreadCount])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = async () => {
    try {
      await authApi.logout()
    } catch {
      // Clear local session even if backend logout fails
    } finally {
      logout()
      setMobileOpen(false)
      setMenuOpen(false)
      showSuccess('Signed out successfully.')
      navigate('/')
    }
  }

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
      isActive
        ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white'
    }`

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/90 dark:bg-[#080d1a]/85">
        <div className="ll-container flex h-16 items-center justify-between gap-4">
          {/* Brand */}
          <Link
            to="/"
            className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-slate-900 dark:text-white"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <span>LostLink</span>
          </Link>

          {/* Desktop Center Nav */}
          <nav className="hidden items-center gap-1 md:flex">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/search" className={navLinkClass}>
              Browse
            </NavLink>
            <NavLink to="/reports/new" className={navLinkClass}>
              Report Item
            </NavLink>
            {user?.role === 'ADMIN' && (
              <NavLink to="/admin/moderation" className={navLinkClass}>
                Moderation
              </NavLink>
            )}
          </nav>

          {/* Desktop Right Actions */}
          <div className="hidden items-center gap-1.5 md:flex">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-amber-300 transition"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              to="/search"
              aria-label="Search reports"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition"
            >
              <Search className="h-4 w-4" />
            </Link>

            {user ? (
              <>
                <Link
                  to="/messages"
                  aria-label="Messages"
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-blue-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-400 transition"
                >
                  <MessageSquare className="h-4 w-4" />
                </Link>

                <Link
                  to="/notifications"
                  aria-label="Notifications"
                  className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-blue-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-blue-400 transition"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute right-1 top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </Link>

                {/* Profile Dropdown */}
                <div ref={dropdownRef} className="relative ml-1.5">
                  <button
                    type="button"
                    onClick={() => setMenuOpen((prev) => !prev)}
                    className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-2.5 text-sm font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600 transition"
                  >
                    <Avatar name={user.fullName} size="sm" />
                    <span className="max-w-[120px] truncate">{user.fullName}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                  </button>

                  {menuOpen && (
                    <div className="ll-card absolute right-0 mt-2 w-56 p-1.5 shadow-xl">
                      <div className="border-b border-slate-100 px-3 py-2 dark:border-slate-800">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {user.fullName}
                        </p>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {user.email}
                        </p>
                      </div>
                      <Link
                        to="/profile"
                        className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <User className="h-4 w-4 text-slate-400" />
                        My Profile
                      </Link>
                      <Link
                        to="/reports/new"
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <PlusCircle className="h-4 w-4 text-slate-400" />
                        Post a Report
                      </Link>
                      {user.role === 'ADMIN' && (
                        <Link
                          to="/admin/moderation"
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-amber-700 hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-500/10"
                        >
                          <ShieldAlert className="h-4 w-4 text-amber-500" />
                          Admin Moderation
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-slate-100 px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50 dark:border-slate-800 dark:text-rose-400 dark:hover:bg-rose-500/10"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2 pl-2">
                <Link to="/login" className="ll-btn ll-btn-secondary">
                  Login
                </Link>
                <Link to="/register" className="ll-btn ll-btn-primary">
                  Sign Up
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <div className="flex items-center gap-1 md:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            {user && (
              <Link
                to="/notifications"
                aria-label="Notifications"
                className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 dark:border-slate-800 dark:bg-[#080d1a] md:hidden">
            <div className="flex flex-col gap-1.5 text-sm font-medium">
              <Link
                to="/"
                className="rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Home
              </Link>
              <Link
                to="/search"
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Search className="h-4 w-4 text-slate-400" />
                Browse Items
              </Link>
              <Link to="/reports/new" className="ll-btn ll-btn-primary justify-start px-3 py-2">
                <PlusCircle className="h-4 w-4" />
                Report Item
              </Link>

              {user ? (
                <>
                  <div className="my-2 border-t border-slate-100 dark:border-slate-800" />
                  <Link
                    to="/messages"
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <MessageSquare className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    Messages
                  </Link>
                  <Link
                    to="/profile"
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <User className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    Profile ({user.fullName})
                  </Link>
                  {user.role === 'ADMIN' && (
                    <Link
                      to="/admin/moderation"
                      className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                    >
                      <ShieldAlert className="h-4 w-4" />
                      Admin Moderation
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-left text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <Link to="/login" className="ll-btn ll-btn-secondary">
                    Login
                  </Link>
                  <Link to="/register" className="ll-btn ll-btn-primary">
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-20 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0b1121]">
        <div className="ll-container py-12">
          <div className="grid gap-8 sm:grid-cols-2 md:grid-cols-4">
            <div className="sm:col-span-2">
              <Link
                to="/"
                className="flex items-center gap-2 font-extrabold text-slate-900 dark:text-white"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <span>LostLink</span>
              </Link>
              <p className="mt-3 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                Always connected, always found. A community-driven lost &amp; found platform helping reunite people with their belongings safely.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Platform
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                <li>
                  <Link to="/search" className="hover:text-blue-600 dark:hover:text-blue-400">
                    Browse Reports
                  </Link>
                </li>
                <li>
                  <Link to="/reports/new" className="hover:text-blue-600 dark:hover:text-blue-400">
                    Report Lost / Found
                  </Link>
                </li>
                <li>
                  <Link to="/profile" className="hover:text-blue-600 dark:hover:text-blue-400">
                    My Profile
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Account
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                <li>
                  <Link to="/notifications" className="hover:text-blue-600 dark:hover:text-blue-400">
                    Notifications
                  </Link>
                </li>
                <li>
                  <Link to="/messages" className="hover:text-blue-600 dark:hover:text-blue-400">
                    Messages
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="hover:text-blue-600 dark:hover:text-blue-400">
                    Sign In
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-slate-100 pt-6 text-xs text-slate-400 dark:border-slate-800 sm:flex-row">
            <span>© {new Date().getFullYear()} LostLink — Smart Lost &amp; Found Platform.</span>
            <span>Built with React, Spring Boot &amp; Supabase PostgreSQL</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
