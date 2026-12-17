import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Bell, CheckCheck, CheckCircle2, ChevronRight, ShieldAlert, Sparkles, XCircle } from 'lucide-react'
import { EmptyState } from '@/components/ui/EmptyState'
import { ListSkeleton } from '@/components/ui/LoadingSkeleton'
import { notificationsApi } from '@/features/notifications/api/notificationsApi'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { getApiErrorMessage } from '@/lib/apiClient'
import type { NotificationItem } from '@/types/api'

type FilterTab = 'all' | 'unread' | 'read'

function formatNotificationText(item: NotificationItem): string {
  const title = item.data.reportTitle || 'a report'
  switch (item.type) {
    case 'CLAIM_CREATED':
      return `${item.data.claimantName || 'Someone'} submitted a claim on "${title}".`
    case 'CLAIM_APPROVED':
      return `${item.data.ownerName || 'The owner'} approved your claim on "${title}".`
    case 'CLAIM_REJECTED':
      return `${item.data.ownerName || 'The owner'} rejected your claim on "${title}".`
    default:
      return `Notification regarding "${title}".`
  }
}

function NotificationIcon({ type }: { type: string }) {
  switch (type) {
    case 'CLAIM_APPROVED':
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
        </span>
      )
    case 'CLAIM_REJECTED':
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
          <XCircle className="h-4 w-4" />
        </span>
      )
    case 'CLAIM_CREATED':
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">
          <Sparkles className="h-4 w-4" />
        </span>
      )
    default:
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          <ShieldAlert className="h-4 w-4" />
        </span>
      )
  }
}

export function NotificationsPage() {
  const { user } = useAuth()
  const { showSuccess, showError } = useToast()
  const location = useLocation()

  const [filter, setFilter] = useState<FilterTab>('all')
  const [items, setItems] = useState<NotificationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [markingAll, setMarkingAll] = useState(false)

  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }
    let active = true
    setLoading(true)
    notificationsApi
      .list(0, 30)
      .then((res) => {
        if (active) setItems(res.items)
      })
      .catch((err) => {
        if (active) showError(getApiErrorMessage(err, 'Failed to load notifications.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [user, showError])

  if (!user) {
    return (
      <div className="ll-container py-16">
        <div className="ll-card mx-auto max-w-md p-8 text-center">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Sign in required</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Please sign in to view your notifications.
          </p>
          <Link
            to="/login"
            state={{ from: location.pathname }}
            className="ll-btn ll-btn-primary mt-6"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    )
  }

  const unreadCount = items.filter((n) => !n.read).length
  const readCount = items.length - unreadCount
  const filteredItems = items.filter((item) => {
    if (filter === 'unread') return !item.read
    if (filter === 'read') return item.read
    return true
  })

  const handleMarkRead = async (id: string) => {
    setBusyId(id)
    try {
      const updated = await notificationsApi.markAsRead(id)
      setItems((prev) => prev.map((n) => (n.id === id ? updated : n)))
      window.dispatchEvent(new Event('lostlink:notifications-updated'))
    } catch (err) {
      showError(getApiErrorMessage(err, 'Failed to mark notification as read.'))
    } finally {
      setBusyId(null)
    }
  }

  const handleMarkAllRead = async () => {
    setMarkingAll(true)
    try {
      await notificationsApi.markAllAsRead()
      const now = new Date().toISOString()
      setItems((prev) => prev.map((n) => (n.read ? n : { ...n, read: true, readAt: now })))
      window.dispatchEvent(new Event('lostlink:notifications-updated'))
      showSuccess('All notifications marked as read.')
    } catch (err) {
      showError(getApiErrorMessage(err, 'Failed to mark all notifications as read.'))
    } finally {
      setMarkingAll(false)
    }
  }

  return (
    <div className="ll-container py-8">
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Notifications
            </h1>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Stay updated on claims and report activity.
            </p>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              disabled={markingAll}
              onClick={handleMarkAllRead}
              className="ll-btn ll-btn-secondary shrink-0"
            >
              <CheckCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <span>{markingAll ? 'Updating...' : 'Mark all as read'}</span>
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
          {([
            { key: 'all', label: `All (${items.length})` },
            { key: 'unread', label: `Unread (${unreadCount})` },
            { key: 'read', label: `Read (${readCount})` },
          ] as const).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
                filter === tab.key
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mt-5">
          {loading ? (
            <ListSkeleton count={4} />
          ) : filteredItems.length === 0 ? (
            <EmptyState
              icon={<Bell className="h-6 w-6" />}
              title="No notifications"
              description={
                filter === 'unread'
                  ? 'You have read all of your notifications.'
                  : 'You will be notified here when someone claims your report or reviews your claim.'
              }
            />
          ) : (
            <div className="ll-card divide-y divide-slate-100 overflow-hidden dark:divide-slate-800">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between gap-3 p-4 transition sm:flex-row sm:items-center ${
                    item.read
                      ? 'bg-white dark:bg-transparent'
                      : 'bg-blue-50/50 dark:bg-blue-500/10'
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <NotificationIcon type={item.type} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {!item.read && (
                          <span
                            aria-label="Unread"
                            className="h-2 w-2 shrink-0 rounded-full bg-blue-600 dark:bg-blue-400"
                          />
                        )}
                        <p
                          className={`text-sm ${
                            item.read
                              ? 'text-slate-700 dark:text-slate-300'
                              : 'font-semibold text-slate-900 dark:text-white'
                          }`}
                        >
                          {formatNotificationText(item)}
                        </p>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        {new Date(item.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 pl-12 sm:pl-0">
                    {!item.read && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => handleMarkRead(item.id)}
                        className="ll-btn ll-btn-secondary py-1 text-xs text-blue-600 dark:text-blue-400"
                      >
                        Mark read
                      </button>
                    )}
                    {item.data.reportId && (
                      <Link
                        to={`/reports/${item.data.reportId}`}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/10"
                      >
                        View
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
