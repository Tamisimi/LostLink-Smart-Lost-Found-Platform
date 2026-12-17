import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  PlusCircle,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
import { EmptyState } from '@/components/ui/EmptyState'
import { CardGridSkeleton } from '@/components/ui/LoadingSkeleton'
import { ReportCard } from '@/components/ui/ReportCard'
import { reportsApi } from '@/features/reports/api/reportsApi'
import { getApiErrorMessage } from '@/lib/apiClient'
import type { Category, PageResponse, Report, ReportType } from '@/types/api'

const PAGE_SIZE = 9

export function ReportListPage() {
  const [searchParams] = useSearchParams()
  const initialCategory = searchParams.get('categoryId') || ''
  const initialTypeParam = searchParams.get('type')
  const initialType: ReportType | '' =
    initialTypeParam === 'LOST' || initialTypeParam === 'FOUND' ? initialTypeParam : ''

  const [typeFilter, setTypeFilter] = useState<ReportType | ''>(initialType)
  const [categoryFilter, setCategoryFilter] = useState(initialCategory)
  const [locationInput, setLocationInput] = useState('')
  const [locationFilter, setLocationFilter] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(0)

  const [categories, setCategories] = useState<Category[]>([])
  const [data, setData] = useState<PageResponse<Report> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    reportsApi
      .getCategories()
      .then(setCategories)
      .catch(() => {
        // Categories are optional for list rendering
      })
  }, [])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    reportsApi
      .listReports({
        type: typeFilter,
        categoryId: categoryFilter || undefined,
        location: locationFilter || undefined,
        keyword,
        page,
        size: PAGE_SIZE,
      })
      .then((res) => {
        if (active) setData(res)
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Failed to load reports.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [typeFilter, categoryFilter, locationFilter, keyword, page])

  const handleSearch = (e: FormEvent) => {
    e.preventDefault()
    setPage(0)
    setLocationFilter(locationInput)
    setKeyword(searchInput)
  }

  const handleResetFilters = () => {
    setTypeFilter('')
    setCategoryFilter('')
    setLocationInput('')
    setLocationFilter('')
    setSearchInput('')
    setKeyword('')
    setPage(0)
  }

  const hasActiveFilters = Boolean(typeFilter || categoryFilter || locationFilter || keyword)

  return (
    <div>
      {/* Header Banner */}
      <section className="border-b border-slate-200 bg-gradient-to-r from-blue-50/90 via-indigo-50/50 to-sky-50/70 dark:border-slate-800 dark:from-[#0b132b] dark:via-[#111b3b] dark:to-[#0f172a]">
        <div className="ll-container flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Browse Lost &amp; Found Items
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Search by keyword, filter by report type, category, or city.
            </p>
          </div>
          <Link to="/reports/new" className="ll-btn ll-btn-primary shrink-0">
            <PlusCircle className="h-4 w-4" />
            Post a Report
          </Link>
        </div>
      </section>

      <div className="ll-container py-8">
        {/* Search Bar */}
        <form
          onSubmit={handleSearch}
          className="ll-card flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by item name or description..."
              className="ll-input pl-9"
            />
          </div>
          <div className="relative flex-1 sm:max-w-xs">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={locationInput}
              onChange={(e) => setLocationInput(e.target.value)}
              placeholder="Province or district..."
              className="ll-input pl-9"
            />
          </div>
          <button type="submit" className="ll-btn ll-btn-primary shrink-0 px-5">
            Search
          </button>
        </form>

        {/* Main 2-Column Layout */}
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Left Filter Sidebar */}
          <aside className="lg:col-span-3">
            <div className="ll-card p-5 sticky top-24">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                  <SlidersHorizontal className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  Filters
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                )}
              </div>

              {/* Type */}
              <div className="mt-4">
                <p className="ll-label">Report Type</p>
                <div className="grid grid-cols-3 gap-1.5 lg:grid-cols-1">
                  {(['', 'LOST', 'FOUND'] as const).map((type) => {
                    const active = typeFilter === type
                    const label = type === '' ? 'All Items' : type === 'LOST' ? 'Lost' : 'Found'
                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() => {
                          setTypeFilter(type)
                          setPage(0)
                        }}
                        className={`rounded-lg px-3 py-2 text-left text-sm font-medium transition ${
                          active
                            ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/30'
                            : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Category */}
              <div className="mt-5">
                <label htmlFor="categoryFilter" className="ll-label">
                  Category
                </label>
                <select
                  id="categoryFilter"
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value)
                    setPage(0)
                  }}
                  className="ll-input"
                >
                  <option value="">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </aside>

          {/* Right Results */}
          <div className="lg:col-span-9">
            {error && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                {error}
              </div>
            )}

            {!loading && data && (
              <div className="mb-4 flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>
                  Showing {data.items.length} of {data.totalElements} results (newest first)
                </span>
                {data.totalPages > 1 && (
                  <span>
                    Page {data.page + 1} / {data.totalPages}
                  </span>
                )}
              </div>
            )}

            {loading ? (
              <CardGridSkeleton count={6} />
            ) : !data || data.items.length === 0 ? (
              <EmptyState
                title="No matching reports found"
                description="Try clearing some filters or searching with a different keyword."
                action={
                  hasActiveFilters ? (
                    <button type="button" onClick={handleResetFilters} className="ll-btn ll-btn-secondary">
                      Clear All Filters
                    </button>
                  ) : (
                    <Link to="/reports/new" className="ll-btn ll-btn-primary">
                      Post a Report
                    </Link>
                  )
                }
              />
            ) : (
              <>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {data.items.map((report) => (
                    <ReportCard key={report.id} report={report} />
                  ))}
                </div>

                {data.totalPages > 1 && (
                  <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-5 dark:border-slate-800">
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                      Page <strong className="text-slate-900 dark:text-white">{data.page + 1}</strong>{' '}
                      of <strong className="text-slate-900 dark:text-white">{data.totalPages}</strong>
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={data.page === 0}
                        onClick={() => setPage((p) => Math.max(0, p - 1))}
                        className="ll-btn ll-btn-secondary"
                      >
                        <ChevronLeft className="h-4 w-4" />
                        Previous
                      </button>
                      <button
                        type="button"
                        disabled={data.last}
                        onClick={() => setPage((p) => p + 1)}
                        className="ll-btn ll-btn-secondary"
                      >
                        Next
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
