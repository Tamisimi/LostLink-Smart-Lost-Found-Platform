import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Check,
  Edit3,
  FileText,
  Inbox,
  MessageSquare,
  PlusCircle,
  Send,
  Trash2,
  User,
  X,
} from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Badge, getStatusTone } from '@/components/ui/Badge'
import { ConfirmModal } from '@/components/ui/ConfirmModal'
import { EmptyState } from '@/components/ui/EmptyState'
import { ListSkeleton } from '@/components/ui/LoadingSkeleton'
import { userApi } from '@/features/auth/api/userApi'
import { conversationsApi } from '@/features/chat/api/conversationsApi'
import { claimsApi } from '@/features/claims/api/claimsApi'
import { reportsApi } from '@/features/reports/api/reportsApi'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { getApiErrorMessage } from '@/lib/apiClient'
import type { Claim, Report, UserProfile } from '@/types/api'

type TabKey = 'account' | 'reports' | 'sent-claims' | 'received-claims'

export function ProfilePage() {
  const { user, updateUser } = useAuth()
  const { showSuccess, showError } = useToast()
  const location = useLocation()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState<TabKey>('account')
  const [loading, setLoading] = useState(true)

  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)

  const [myReports, setMyReports] = useState<Report[]>([])
  const [sentClaims, setSentClaims] = useState<Claim[]>([])
  const [receivedClaims, setReceivedClaims] = useState<Claim[]>([])
  const [busyId, setBusyId] = useState<string | null>(null)
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null)

  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)

    Promise.all([
      userApi.getMe(),
      reportsApi.getMyReports(0, 50),
      claimsApi.getMyClaims(0, 50),
      claimsApi.getReceivedClaims(0, 50),
    ])
      .then(([me, reportsRes, sentRes, receivedRes]) => {
        if (!active) return
        setProfile(me)
        setFullName(me.fullName)
        setPhone(me.phone ?? '')
        setMyReports(reportsRes.items)
        setSentClaims(sentRes.items)
        setReceivedClaims(receivedRes.items)
      })
      .catch((err) => {
        if (active) showError(getApiErrorMessage(err, 'Failed to load profile data.'))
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
            Please sign in to view your profile, reports, and claims.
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

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault()
    setSavingProfile(true)
    try {
      const updated = await userApi.updateMe({
        fullName: fullName.trim(),
        phone: phone.trim() || null,
      })
      setProfile(updated)
      updateUser({
        id: updated.id,
        email: updated.email,
        fullName: updated.fullName,
        role: (updated.role as 'USER' | 'ADMIN') || 'USER',
      })
      showSuccess('Profile updated successfully!')
    } catch (err) {
      showError(getApiErrorMessage(err, 'Failed to update profile.'))
    } finally {
      setSavingProfile(false)
    }
  }

  const handleConfirmDeleteReport = async () => {
    if (!deleteTargetId) return
    setBusyId(deleteTargetId)
    try {
      await reportsApi.deleteReport(deleteTargetId)
      setMyReports((prev) => prev.filter((r) => r.id !== deleteTargetId))
      showSuccess('Report deleted.')
    } catch (err) {
      showError(getApiErrorMessage(err, 'Failed to delete report.'))
    } finally {
      setBusyId(null)
      setDeleteTargetId(null)
    }
  }

  const handleReviewClaim = async (claimId: string, action: 'approve' | 'reject') => {
    setBusyId(claimId)
    try {
      const updated =
        action === 'approve'
          ? await claimsApi.approveClaim(claimId)
          : await claimsApi.rejectClaim(claimId)
      setReceivedClaims((prev) => prev.map((c) => (c.id === claimId ? updated : c)))
      showSuccess(action === 'approve' ? 'Claim approved.' : 'Claim rejected.')
    } catch (err) {
      showError(getApiErrorMessage(err, 'Failed to update claim.'))
    } finally {
      setBusyId(null)
    }
  }

  const handleOpenChat = async (claimId: string) => {
    setBusyId(claimId)
    try {
      const conv = await conversationsApi.openByClaim(claimId)
      navigate(`/messages/${conv.id}`)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Failed to open conversation.'))
    } finally {
      setBusyId(null)
    }
  }

  const tabs: { key: TabKey; label: string; count?: number; icon: typeof User }[] = [
    { key: 'account', label: 'Account Info', icon: User },
    { key: 'reports', label: 'My Reports', count: myReports.length, icon: FileText },
    { key: 'sent-claims', label: 'Sent Claims', count: sentClaims.length, icon: Send },
    { key: 'received-claims', label: 'Received Claims', count: receivedClaims.length, icon: Inbox },
  ]

  return (
    <div className="ll-container py-8 space-y-6">
      {/* Profile Header Banner */}
      <section className="ll-card flex flex-col justify-between gap-5 p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <Avatar name={profile?.fullName || user.fullName} size="lg" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
                {profile?.fullName || user.fullName}
              </h1>
              <Badge tone={user.role === 'ADMIN' ? 'warning' : 'primary'}>{user.role}</Badge>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">{profile?.email || user.email}</p>
            {profile?.createdAt && (
              <p className="mt-0.5 text-xs text-slate-400">
                Member since {new Date(profile.createdAt).toLocaleDateString()}
              </p>
            )}
          </div>
        </div>

        <Link to="/reports/new" className="ll-btn ll-btn-primary shrink-0">
          <PlusCircle className="h-4 w-4" />
          Post New Report
        </Link>
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const active = activeTab === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`ll-btn ${active ? 'll-btn-primary' : 'll-btn-secondary'}`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {loading ? (
        <ListSkeleton count={3} />
      ) : (
        <div>
          {/* Account Info */}
          {activeTab === 'account' && (
            <div className="ll-card max-w-xl p-6">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Account Details</h2>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                Update your display name and contact phone number.
              </p>
              <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
                <div>
                  <label className="ll-label">Email address</label>
                  <input
                    type="email"
                    disabled
                    value={profile?.email || user.email}
                    className="ll-input"
                  />
                </div>
                <div>
                  <label htmlFor="profileFullName" className="ll-label">
                    Full Name *
                  </label>
                  <input
                    id="profileFullName"
                    type="text"
                    required
                    minLength={2}
                    maxLength={150}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="ll-input"
                  />
                </div>
                <div>
                  <label htmlFor="profilePhone" className="ll-label">
                    Phone Number (optional)
                  </label>
                  <input
                    id="profilePhone"
                    type="text"
                    maxLength={30}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g., 0901234567"
                    className="ll-input"
                  />
                </div>
                <button type="submit" disabled={savingProfile} className="ll-btn ll-btn-primary">
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            </div>
          )}

          {/* My Reports */}
          {activeTab === 'reports' &&
            (myReports.length === 0 ? (
              <EmptyState
                title="No reports posted yet"
                description="Create a LOST or FOUND report to start connecting with the community."
                action={
                  <Link to="/reports/new" className="ll-btn ll-btn-primary">
                    Post a Report
                  </Link>
                }
              />
            ) : (
              <div className="space-y-3">
                {myReports.map((report) => (
                  <div
                    key={report.id}
                    className="ll-card flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={report.reportType === 'LOST' ? 'danger' : 'success'} solid>
                          {report.reportType}
                        </Badge>
                        <Badge tone={getStatusTone(report.status)}>{report.status}</Badge>
                        <span className="text-xs text-slate-500">{report.category.name}</span>
                      </div>
                      <Link
                        to={`/reports/${report.id}`}
                        className="mt-2 block truncate text-base font-semibold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
                      >
                        {report.title}
                      </Link>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {report.location?.province || 'Unknown location'} ·{' '}
                        {new Date(report.eventTime).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Link
                        to={`/reports/${report.id}/edit`}
                        className="ll-btn ll-btn-secondary py-1.5 text-xs"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </Link>
                      <button
                        type="button"
                        disabled={busyId === report.id}
                        onClick={() => setDeleteTargetId(report.id)}
                        className="ll-btn ll-btn-danger py-1.5 text-xs"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ))}

          {/* Sent Claims */}
          {activeTab === 'sent-claims' &&
            (sentClaims.length === 0 ? (
              <EmptyState
                title="No claims submitted yet"
                description="Browse found or lost items and submit a claim if you recognize your belonging."
                action={
                  <Link to="/search" className="ll-btn ll-btn-secondary">
                    Browse Reports
                  </Link>
                }
              />
            ) : (
              <div className="space-y-3">
                {sentClaims.map((claim) => (
                  <div key={claim.id} className="ll-card p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link
                        to={`/reports/${claim.report.id}`}
                        className="font-semibold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
                      >
                        {claim.report.title}
                      </Link>
                      <Badge tone={getStatusTone(claim.status)}>{claim.status}</Badge>
                    </div>
                    <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                      {claim.verificationAnswer}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        Owner: {claim.report.ownerName} · Submitted{' '}
                        {new Date(claim.createdAt).toLocaleString()}
                      </span>
                      <button
                        type="button"
                        disabled={busyId === claim.id}
                        onClick={() => handleOpenChat(claim.id)}
                        className="ll-btn ll-btn-secondary py-1.5 text-xs text-blue-600 dark:text-blue-400"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Chat
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ))}

          {/* Received Claims */}
          {activeTab === 'received-claims' &&
            (receivedClaims.length === 0 ? (
              <EmptyState
                title="No claims received yet"
                description="When someone claims one of your posted items, their verification message will appear here."
              />
            ) : (
              <div className="space-y-3">
                {receivedClaims.map((claim) => (
                  <div key={claim.id} className="ll-card p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <Link
                          to={`/reports/${claim.report.id}`}
                          className="font-semibold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
                        >
                          {claim.report.title}
                        </Link>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Claimant:{' '}
                          <span className="font-medium text-slate-700 dark:text-slate-200">
                            {claim.claimant.fullName}
                          </span>
                        </p>
                      </div>
                      <Badge tone={getStatusTone(claim.status)}>{claim.status}</Badge>
                    </div>
                    <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                      {claim.verificationAnswer}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        Submitted {new Date(claim.createdAt).toLocaleString()}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={busyId === claim.id}
                          onClick={() => handleOpenChat(claim.id)}
                          className="ll-btn ll-btn-secondary py-1.5 text-xs text-blue-600 dark:text-blue-400"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          Chat
                        </button>
                        {claim.status === 'PENDING' && (
                          <>
                            <button
                              type="button"
                              disabled={busyId === claim.id}
                              onClick={() => handleReviewClaim(claim.id, 'approve')}
                              className="ll-btn bg-emerald-600 py-1.5 text-xs text-white hover:bg-emerald-700"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={busyId === claim.id}
                              onClick={() => handleReviewClaim(claim.id, 'reject')}
                              className="ll-btn ll-btn-danger py-1.5 text-xs"
                            >
                              <X className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTargetId)}
        title="Delete this report?"
        description="This report will be removed from public listings. This action cannot be undone."
        confirmLabel="Delete Report"
        loading={Boolean(busyId)}
        onConfirm={handleConfirmDeleteReport}
        onCancel={() => setDeleteTargetId(null)}
      />
    </div>
  )
}
