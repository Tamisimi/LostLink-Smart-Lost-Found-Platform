import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ShieldCheck, UserPlus } from 'lucide-react'
import { authApi } from '@/features/auth/api/authApi'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { getApiErrorMessage } from '@/lib/apiClient'

export function RegisterPage() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const { showSuccess } = useToast()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      const auth = await authApi.register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      })
      login(auth.accessToken, auth.user)
      showSuccess('Account created successfully!')
      navigate('/search', { replace: true })
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registration failed. Please check your input.'))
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
            src="/images/hero-lostlink.jpg"
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="relative z-10 flex items-center gap-2 font-bold">
            <ShieldCheck className="h-5 w-5 text-blue-400" />
            <span>LostLink</span>
          </div>
          <div className="relative z-10">
            <h2 className="text-2xl font-extrabold leading-snug">
              Join a community that looks out for one another.
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-200">
              Create your free account to post lost or found items and help return belongings safely.
            </p>
          </div>
        </div>

        {/* Right Form */}
        <div className="p-7 sm:p-10 md:col-span-7">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Create your account
          </h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Get started in less than a minute.
          </p>

          {error && (
            <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="fullName" className="ll-label">
                Full Name
              </label>
              <input
                id="fullName"
                type="text"
                required
                minLength={2}
                maxLength={150}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nguyen Van A"
                className="ll-input"
              />
            </div>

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
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="ll-input"
              />
              <p className="mt-1 text-xs text-slate-400">Minimum 8 characters.</p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="ll-btn ll-btn-primary w-full py-2.5"
            >
              <UserPlus className="h-4 w-4" />
              <span>{submitting ? 'Creating account...' : 'Create Account'}</span>
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
