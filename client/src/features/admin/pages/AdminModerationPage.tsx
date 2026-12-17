import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  FileSearch,
  Home,
  RotateCcw,
  ShieldAlert,
  X,
} from 'lucide-react'
import { Badge, getStatusTone } from '@/components/ui/Badge'
import { ConfirmModal } from '@/components/ui/ConfirmModal'
import { EmptyState } from '@/components/ui/EmptyState'
import { ListSkeleton } from '@/components/ui/LoadingSkeleton'
import { moderationApi } from '@/features/admin/api/moderationApi'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { getApiErrorMessage } from '@/lib/apiClient'
import type { ModerationReport, ModerationStatus, PageResponse } from '@/types/api'

const STATUS_OPTIONS: (ModerationStatus | '')[] = ['', 'PENDING', 'REVIEWED', 'RESOLVED', 'REJECTED']

interface PendingConfirm {
  id: string
  action: 'hide' | 'restore' | 'reject'
  title: string
  description: string
  confirmLabel: string
  tone: 'danger' | 'primary'
  successMessage: string
}

export function AdminModerationPage() {
  const { user } = useAuth()
  const { showSuccess, showError } = useToast()

  const [statusFilter, setStatusFilter] = useState<ModerationStatus | ''>('')
  const [page, setPage] = useState(0)
  const [data, setData] = useState<PageResponse<ModerationReport> | null>(null)
  const [selected, setSelected] = useState<ModerationReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmState, setConfirmState] = useState<PendingConfirm | null>(null)

  const isAdmin = user?.role === 'ADMIN'

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)
    moderationApi
      .listForAdmin(statusFilter, page, 15)
      .then((res) => {
        if (active) setData(res)
      })
      .catch((err) => {
        if (active) showError(getApiErrorMessage(err, 'Failed to load moderation reports.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [isAdmin, statusFilter, page, showError])

  if (!user || !isAdmin) {
    return (
      <div className="ll-container py-16">
        <div className="ll-card mx-auto max-w-md border-rose-200 bg-rose-50/70 p-8 text-center dark:border-rose-500/30 dark:bg-rose-950/30">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-600 dark:text-rose-400" />
          <h1 className="mt-3 text-xl font-bold text-rose-900 dark:text-rose-200">
            Access Denied (Admin Only)
          </h1>
          <p className="mt-2 text-sm text-rose-700 dark:text-rose-300">
            You do not have permission to access the moderation dashboard.
          </p>
          <Link to="/" className="ll-btn ll-btn-primary mt-6">
            Back to Home
          </Link>
        </div>
      </div>
    )
  }

  const updateItem = (updated: ModerationReport) => {
    setData((prev) =>
      prev
        ? { ...prev, items: prev.items.map((item) => (item.id === updated.id ? updated : item)) }
        : prev,
    )
    if (selected?.id === updated.id) {
      setSelected(updated)
    }
  }

  const runAction = async (
    id: string,
    action: 'review' | 'hide' | 'restore' | 'reject',
    successMessage: string,
  ) => {
    setBusyId(id)
    try {
      const updated =
        action === 'review'
          ? await moderationApi.markReviewed(id)
          : action === 'hide'
            ? await moderationApi.hideTargetReport(id)
            : action === 'restore'
              ? await moderationApi.restoreTargetReport(id)
              : await moderationApi.rejectReport(id)
      updateItem(updated)
      showSuccess(successMessage)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Moderation action failed.'))
    } finally {
      setBusyId(null)
      setConfirmState(null)
    }
  }

  const items = data?.items || []
  const pendingCount = items.filter((i) => i.status === 'PENDING').length
  const reviewedCount = items.filter((i) => i.status === 'REVIEWED').length
  const resolvedCount = items.filter((i) => i.status === 'RESOLVED' || i.status === 'REJECTED').length

  return (
    <div className="ll-container py-8">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Admin Sidebar */}
        <aside className="lg:col-span-3">
          <div className="ll-card p-4 space-y-1.5 sticky top-24">
            <div className="border-b border-slate-100 px-3 pb-3 mb-2 dark:border-slate-800">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Admin Panel
              </p>
              <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                {user.fullName}
              </p>
            </div>

            <div className="flex items-center gap-2.5 rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
              <ShieldAlert className="h-4 w-4" />
              Moderation Reports
            </div>
            <Link
              to="/search"
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <FileSearch className="h-4 w-4 text-slate-400" />
              Public Listings
            </Link>
            <Link
              to="/"
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Home className="h-4 w-4 text-slate-400" />
              Back to Home
            </Link>
          </div>
        </aside>

        {/* Main Dashboard Area */}
        <div className="space-y-6 lg:col-span-9">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Moderation Reports
            </h1>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Review flagged posts, hide policy violations, or restore valid listings.
            </p>
          </div>

          {/* Stats Summary */}
          <div className="grid gap-3.5 sm:grid-cols-3">
            <div className="ll-card flex items-center gap-3 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
                <Clock className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xl font-extrabold text-slate-900 dark:text-white">
                  {pendingCount}
                </p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Pending (current view)
                </p>
              </div>
            </div>

            <div className="ll-card flex items-center gap-3 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                <Eye className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xl font-extrabold text-slate-900 dark:text-white">
                  {reviewedCount}
                </p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Reviewed</p>
              </div>
            </div>

            <div className="ll-card flex items-center gap-3 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xl font-extrabold text-slate-900 dark:text-white">
                  {resolvedCount}
                </p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Resolved / Rejected
                </p>
              </div>
            </div>
          </div>

          {/* Status Filter Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
            {STATUS_OPTIONS.map((st) => {
              const active = statusFilter === st
              return (
                <button
                  key={st || 'ALL'}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st)
                    setPage(0)
                  }}
                  className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {st || 'ALL'}
                </button>
              )
            })}
          </div>

          <div className="grid gap-6 xl:grid-cols-12">
            {/* Table / Mobile Cards */}
            <div className="space-y-4 xl:col-span-8">
              {loading ? (
                <ListSkeleton count={4} />
              ) : !data || data.items.length === 0 ? (
                <EmptyState
                  icon={<ShieldAlert className="h-6 w-6" />}
                  title="No moderation reports"
                  description="There are no reports matching the selected status filter."
                />
              ) : (
                <>
                  <div className="ll-card hidden overflow-hidden md:block">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400">
                        <tr>
                          <th className="px-4 py-3">Target Post</th>
                          <th className="px-4 py-3">Reason</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {data.items.map((item) => (
                          <tr
                            key={item.id}
                            className={`transition ${
                              selected?.id === item.id
                                ? 'bg-blue-50/50 dark:bg-blue-500/10'
                                : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/50'
                            }`}
                          >
                            <td className="px-4 py-3">
                              <Link
                                to={`/reports/${item.targetReport.id}`}
                                className="line-clamp-1 font-semibold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
                              >
                                {item.targetReport.title}
                              </Link>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                by {item.reporter.fullName} · Post: {item.targetReport.status}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <Badge tone="danger">{item.reason}</Badge>
                            </td>
                            <td className="px-4 py-3">
                              <Badge tone={getStatusTone(item.status)}>{item.status}</Badge>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => setSelected(item)}
                                className="ll-btn ll-btn-secondary py-1 text-xs"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                Inspect
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="space-y-3 md:hidden">
                    {data.items.map((item) => (
                      <div key={item.id} className="ll-card p-4 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <Badge tone="danger">{item.reason}</Badge>
                          <Badge tone={getStatusTone(item.status)}>{item.status}</Badge>
                        </div>
                        <Link
                          to={`/reports/${item.targetReport.id}`}
                          className="block font-semibold text-slate-900 hover:text-blue-600"
                        >
                          {item.targetReport.title}
                        </Link>
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span>by {item.reporter.fullName}</span>
                          <button
                            type="button"
                            onClick={() => setSelected(item)}
                            className="font-semibold text-blue-600"
                          >
                            Inspect →
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {data.totalPages > 1 && (
                    <div className="flex items-center justify-between pt-2 text-sm text-slate-600">
                      <span>
                        Page {data.page + 1} of {data.totalPages}
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={data.page === 0}
                          onClick={() => setPage((p) => Math.max(0, p - 1))}
                          className="ll-btn ll-btn-secondary py-1.5 text-xs"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                          Previous
                        </button>
                        <button
                          type="button"
                          disabled={data.last}
                          onClick={() => setPage((p) => p + 1)}
                          className="ll-btn ll-btn-secondary py-1.5 text-xs"
                        >
                          Next
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Inspector Panel */}
            <div className="xl:col-span-4">
              <div className="ll-card p-5 sticky top-24">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Report Inspector
                </h2>
                {!selected ? (
                  <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                    Select any moderation report to inspect details and take action.
                  </p>
                ) : (
                  <div className="mt-4 space-y-4 text-sm">
                    <div className="flex flex-wrap gap-2">
                      <Badge tone="danger">{selected.reason}</Badge>
                      <Badge tone={getStatusTone(selected.status)}>{selected.status}</Badge>
                    </div>

                    <div>
                      <span className="text-xs font-semibold uppercase text-slate-400">Details</span>
                      <p className="mt-1 whitespace-pre-line text-slate-700 dark:text-slate-300">
                        {selected.details || 'No additional details provided.'}
                      </p>
                    </div>

                    <div>
                      <span className="text-xs font-semibold uppercase text-slate-400">Reporter</span>
                      <p className="mt-0.5 text-slate-800 dark:text-slate-200">
                        {selected.reporter.fullName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {selected.reporter.email}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                      <span className="text-xs font-semibold uppercase text-slate-400">
                        Target Post
                      </span>
                      <Link
                        to={`/reports/${selected.targetReport.id}`}
                        className="mt-1 block font-semibold text-blue-600 hover:underline dark:text-blue-400"
                      >
                        {selected.targetReport.title}
                      </Link>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Post status: <strong>{selected.targetReport.status}</strong> · Owner:{' '}
                        {selected.targetReport.ownerName}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                      {selected.status === 'PENDING' && (
                        <button
                          type="button"
                          disabled={busyId === selected.id}
                          onClick={() => runAction(selected.id, 'review', 'Marked as reviewed.')}
                          className="ll-btn ll-btn-secondary w-full"
                        >
                          <Check className="h-4 w-4" />
                          Mark as Reviewed
                        </button>
                      )}

                      {selected.targetReport.status !== 'HIDDEN' ? (
                        <button
                          type="button"
                          disabled={busyId === selected.id}
                          onClick={() =>
                            setConfirmState({
                              id: selected.id,
                              action: 'hide',
                              title: 'Hide this post?',
                              description:
                                'The post will be hidden from public search and marked as RESOLVED.',
                              confirmLabel: 'Hide Post',
                              tone: 'danger',
                              successMessage: 'Post hidden and report resolved.',
                            })
                          }
                          className="ll-btn w-full bg-rose-600 text-white hover:bg-rose-700"
                        >
                          <EyeOff className="h-4 w-4" />
                          Hide Post &amp; Resolve
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === selected.id}
                          onClick={() =>
                            setConfirmState({
                              id: selected.id,
                              action: 'restore',
                              title: 'Restore this post?',
                              description:
                                'The post will be restored to OPEN status in public listings.',
                              confirmLabel: 'Restore Post',
                              tone: 'primary',
                              successMessage: 'Post restored to OPEN.',
                            })
                          }
                          className="ll-btn w-full bg-emerald-600 text-white hover:bg-emerald-700"
                        >
                          <RotateCcw className="h-4 w-4" />
                          Restore Post
                        </button>
                      )}

                      {selected.status !== 'REJECTED' && selected.status !== 'RESOLVED' && (
                        <button
                          type="button"
                          disabled={busyId === selected.id}
                          onClick={() =>
                            setConfirmState({
                              id: selected.id,
                              action: 'reject',
                              title: 'Reject this report?',
                              description:
                                'The violation report will be marked as REJECTED and the post remains unchanged.',
                              confirmLabel: 'Reject Report',
                              tone: 'danger',
                              successMessage: 'Moderation report rejected.',
                            })
                          }
                          className="ll-btn ll-btn-danger w-full"
                        >
                          <X className="h-4 w-4" />
                          Reject Report
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel}
        tone={confirmState?.tone}
        loading={Boolean(busyId)}
        onConfirm={() => {
          if (confirmState) {
            runAction(confirmState.id, confirmState.action, confirmState.successMessage)
          }
        }}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  )
}
