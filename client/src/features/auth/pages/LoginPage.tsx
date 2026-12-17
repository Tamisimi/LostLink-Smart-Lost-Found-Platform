import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { LogIn, ShieldCheck } from 'lucide-react'
import { authApi } from '@/features/auth/api/authApi'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { getApiErrorMessage } from '@/lib/apiClient'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()
  const { showSuccess } = useToast()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const redirectTo = (location.state as { from?: string } | null)?.from || '/search'

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      const auth = await authApi.login({ email: email.trim(), password })
      login(auth.accessToken, auth.user)
      showSuccess(`Welcome back, ${auth.user.fullName}!`)
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(getApiErrorMessage(err, 'Login failed. Please check your credentials.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="ll-container flex min-h-[calc(100vh-14rem)] items-center justify-center py-10">
      <div className="ll-card grid w-full max-w-4xl overflow-hidden md:grid-cols-12">
        {/* Left Visual Panel */}
        <div className="relative hidden flex-col justify-between bg-[#0b132b] p-8 text-white md:col-span-5 md:flex">
          <img
            src="/images/community-night.jpg"
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="relative z-10 flex items-center gap-2 font-bold">
            <ShieldCheck className="h-5 w-5 text-blue-400" />
            <span>LostLink</span>
          </div>
          <div className="relative z-10">
            <h2 className="text-2xl font-extrabold leading-snug">
              Every lost item deserves a way home.
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Sign in to track your reports, review ownership claims, and chat directly with finders.
            </p>
          </div>
        </div>

        {/* Right Form */}
        <div className="p-7 sm:p-10 md:col-span-7">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Welcome back
          </h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Enter your credentials to access your LostLink account.
          </p>

          {error && (
            <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="ll-label">
                Email address
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="ll-input"
              />
            </div>

            <div>
              <label htmlFor="password" className="ll-label">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="ll-input"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="ll-btn ll-btn-primary w-full py-2.5"
            >
              <LogIn className="h-4 w-4" />
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              className="font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
