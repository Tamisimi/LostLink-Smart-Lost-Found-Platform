import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  MapPin,
  MessageSquare,
  PlusCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
} from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { CardGridSkeleton } from '@/components/ui/LoadingSkeleton'
import { ReportCard } from '@/components/ui/ReportCard'
import { reportsApi } from '@/features/reports/api/reportsApi'
import type { Category, Report } from '@/types/api'

export function HomePage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [latestReports, setLatestReports] = useState<Report[]>([])
  const [totalReports, setTotalReports] = useState<number>(0)
  const [status, setStatus] = useState<'loading' | 'connected' | 'offline'>('loading')

  useEffect(() => {
    let active = true

    Promise.all([reportsApi.getCategories(), reportsApi.listReports({ page: 0, size: 6 })])
      .then(([cats, reportsPage]) => {
        if (active) {
          setCategories(cats)
          setLatestReports(reportsPage.items)
          setTotalReports(reportsPage.totalElements)
          setStatus('connected')
        }
      })
      .catch(() => {
        if (active) {
          setStatus('offline')
        }
      })

    return () => {
      active = false
    }
  }, [])

  const firstReport = latestReports[0]
  const secondReport = latestReports[1]

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-blue-50 via-indigo-50/70 to-sky-100/50 dark:border-slate-800/80 dark:from-[#0a1228] dark:via-[#0e1836] dark:to-[#111530]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-blue-500/15 blur-3xl dark:bg-blue-500/20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-12 h-80 w-80 rounded-full bg-violet-500/15 blur-3xl dark:bg-indigo-500/20"
        />

        <div className="ll-container relative grid items-center gap-10 py-12 lg:grid-cols-12 lg:py-20">
          {/* Left Copy */}
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-white/90 px-3.5 py-1 text-xs font-semibold text-blue-700 shadow-xs dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300">
              <Sparkles className="h-3.5 w-3.5 text-orange-500" />
              Smart Lost &amp; Found Platform
            </span>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
              Reconnect With{' '}
              <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-blue-400 dark:via-indigo-400 dark:to-violet-400">
                What Matters Most.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
              Report lost or found belongings in seconds, discover smart matches by category and city, verify ownership safely, and chat directly to coordinate returns.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link to="/search?type=LOST" className="ll-btn ll-btn-primary px-6 py-3 text-sm">
                <Search className="h-4 w-4" />
                Find Lost Items
              </Link>
              <Link to="/reports/new?type=FOUND" className="ll-btn ll-btn-accent px-6 py-3 text-sm">
                <PlusCircle className="h-4 w-4" />
                Report Found Items
              </Link>
            </div>
          </div>

          {/* Right Visual Showcase with Custom Illustration + Floating Cards */}
          <div className="relative lg:col-span-6">
            <div className="relative overflow-hidden rounded-3xl border border-white/60 bg-white/40 p-2 shadow-2xl backdrop-blur-sm dark:border-slate-700/60 dark:bg-slate-900/40">
              <img
                src="/images/hero-lostlink.jpg"
                alt="LostLink 3D illustration of lost and found belongings over a modern city skyline"
                className="h-72 w-full rounded-2xl object-cover sm:h-96"
              />

              {/* Floating Card 1 (Bottom Left) */}
              <div className="ll-glass ll-float-slow absolute bottom-5 left-5 max-w-[235px] p-3.5 shadow-xl">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="danger" solid>
                    LOST
                  </Badge>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-300">
                    {firstReport ? firstReport.category.name : 'Bags & Wallets'}
                  </span>
                </div>
                <p className="mt-2 line-clamp-1 text-xs font-bold text-slate-900 dark:text-white">
                  {firstReport ? firstReport.title : 'Mất ví da màu đen tại Cầu Giấy'}
                </p>
                <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300">
                  <MapPin className="h-3 w-3 text-blue-600 dark:text-blue-400" />
                  {firstReport?.location?.province || 'Hà Nội'}
                </p>
              </div>

              {/* Floating Card 2 (Top Right) */}
              <div className="ll-glass ll-float-delayed hidden max-w-[235px] p-3.5 shadow-xl sm:block sm:absolute sm:right-5 sm:top-5">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="success" solid>
                    FOUND
                  </Badge>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" />
                    Match Ready
                  </span>
                </div>
                <p className="mt-2 line-clamp-1 text-xs font-bold text-slate-900 dark:text-white">
                  {secondReport ? secondReport.title : 'Nhặt được điện thoại iPhone 15'}
                </p>
                <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300">
                  <MapPin className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                  {secondReport?.location?.province || 'TP. Hồ Chí Minh'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bento Stats Strip */}
      <section className="ll-container -mt-7 relative z-10">
        <div className="ll-card grid divide-y divide-slate-100 p-5 shadow-md dark:divide-slate-800 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="flex items-center gap-4 py-2 sm:px-5 sm:py-0">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
              <Compass className="h-6 w-6" />
            </span>
            <div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {status === 'connected' ? totalReports : '—'}
              </p>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Active Open Reports
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 py-2 sm:px-6 sm:py-0">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <Tag className="h-6 w-6" />
            </span>
            <div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {status === 'connected' ? categories.length : '7'}
              </p>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Item Categories
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 py-2 sm:px-6 sm:py-0">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400">
              <ShieldCheck className="h-6 w-6" />
            </span>
            <div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white">100%</p>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Owner-Verified Claims &amp; Chat
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Latest Reports */}
      <section className="ll-container mt-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Live Feed
            </span>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Latest Lost &amp; Found Reports
            </h2>
          </div>
          <Link
            to="/search"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
          >
            Explore all reports
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6">
          {status === 'loading' ? (
            <CardGridSkeleton count={6} />
          ) : latestReports.length === 0 ? (
            <EmptyState
              title="No reports yet"
              description={
                status === 'offline'
                  ? 'Start the backend server to load live reports from Supabase.'
                  : 'Be the first to report a lost or found item.'
              }
              action={
                <Link to="/reports/new" className="ll-btn ll-btn-primary">
                  Post a Report
                </Link>
              }
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {latestReports.map((report) => (
                <ReportCard key={report.id} report={report} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section className="ll-container mt-16">
        <div className="text-center max-w-2xl mx-auto">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            How It Works
          </span>
          <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Three simple steps to recover belongings
          </h2>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-3">
          <div className="ll-card p-6">
            <div className="flex items-center justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                <Search className="h-5 w-5" />
              </span>
              <span className="text-2xl font-extrabold text-slate-200 dark:text-slate-800">01</span>
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
              Post or Search
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Publish a detailed LOST or FOUND report, or filter existing items by category and location.
            </p>
          </div>

          <div className="ll-card p-6">
            <div className="flex items-center justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <span className="text-2xl font-extrabold text-slate-200 dark:text-slate-800">02</span>
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
              Verify Ownership
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Submit a claim describing unique identifying details so the finder can verify safely.
            </p>
          </div>

          <div className="ll-card p-6">
            <div className="flex items-center justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400">
                <MessageSquare className="h-5 w-5" />
              </span>
              <span className="text-2xl font-extrabold text-slate-200 dark:text-slate-800">03</span>
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
              Chat &amp; Return
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Coordinate a safe public meetup directly through LostLink&apos;s private chat.
            </p>
          </div>
        </div>
      </section>

      {/* Popular Categories */}
      <section className="ll-container mt-16">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Popular Categories
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Jump directly to the category you need.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3.5 sm:grid-cols-2 md:grid-cols-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/search?categoryId=${cat.id}`}
              className="ll-card ll-card-hover flex items-start gap-3 p-4"
            >
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                <Tag className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="font-bold text-slate-900 dark:text-white">{cat.name}</div>
                {cat.description && (
                  <div className="mt-0.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                    {cat.description}
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Community Trust Banner */}
      <section className="ll-container mt-16">
        <div className="relative overflow-hidden rounded-3xl border border-slate-800 bg-[#0b132b] text-white shadow-2xl">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="p-8 sm:p-12 lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/20 px-3 py-1 text-xs font-semibold text-blue-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                Trusted Community Network
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Always connected, always found.
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-300 sm:text-base">
                Every report is protected by owner-only claim verification, real-time notifications, and community moderation. Join LostLink to help make your city more connected.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/register" className="ll-btn ll-btn-primary px-6 py-3">
                  Get Started Free
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/search"
                  className="inline-flex items-center justify-center rounded-lg border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/15 transition"
                >
                  Browse Listings
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <img
                src="/images/community-night.jpg"
                alt="LostLink community network night skyline illustration"
                className="h-64 w-full object-cover lg:h-full"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
