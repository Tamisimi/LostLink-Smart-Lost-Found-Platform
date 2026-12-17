import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Calendar,
  Check,
  Edit3,
  Flag,
  ImageOff,
  MapPin,
  MessageSquare,
  MessageSquarePlus,
  Palette,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Badge, getStatusTone } from '@/components/ui/Badge'
import { ConfirmModal } from '@/components/ui/ConfirmModal'
import { moderationApi } from '@/features/admin/api/moderationApi'
import { conversationsApi } from '@/features/chat/api/conversationsApi'
import { claimsApi } from '@/features/claims/api/claimsApi'
import { reportsApi } from '@/features/reports/api/reportsApi'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { getApiErrorMessage } from '@/lib/apiClient'
import type { Claim, MatchSuggestion, ModerationReason, Report } from '@/types/api'

export function ReportDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const { showSuccess, showError } = useToast()

  const [report, setReport] = useState<Report | null>(null)
  const [selectedImageIdx, setSelectedImageIdx] = useState(0)
  const [claims, setClaims] = useState<Claim[]>([])
  const [matches, setMatches] = useState<MatchSuggestion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Claim submission state
  const [claimMessage, setClaimMessage] = useState('')
  const [submittingClaim, setSubmittingClaim] = useState(false)
  const [submittedClaim, setSubmittedClaim] = useState<Claim | null>(null)
  const [reviewingClaimId, setReviewingClaimId] = useState<string | null>(null)
  const [openingChatId, setOpeningChatId] = useState<string | null>(null)

  // Moderation report state
  const [showReportModal, setShowReportModal] = useState(false)
  const [modReason, setModReason] = useState<ModerationReason>('SPAM')
  const [modDetails, setModDetails] = useState('')
  const [submittingMod, setSubmittingMod] = useState(false)

  useEffect(() => {
    if (!id) return
    let active = true
    setLoading(true)
    setError(null)
    setSelectedImageIdx(0)

    reportsApi
      .getReportById(id)
      .then((res) => {
        if (!active) return
        setReport(res)
        reportsApi
          .getMatches(res.id)
          .then((list) => {
            if (active) setMatches(list)
          })
          .catch(() => {
            // Ignore match fetch errors
          })
        if (user && user.id === res.author.id) {
          claimsApi
            .getClaimsForReport(res.id)
            .then((list) => {
              if (active) setClaims(list)
            })
            .catch(() => {
              // Ignore if claim list fails
            })
        }
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Report not found.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id, user])

  const isOwner = Boolean(user && report && user.id === report.author.id)

  const handleConfirmDelete = async () => {
    if (!report) return
    setDeleting(true)
    try {
      await reportsApi.deleteReport(report.id)
      showSuccess('Report deleted successfully.')
      navigate('/search', { replace: true })
    } catch (err) {
      showError(getApiErrorMessage(err, 'Failed to delete report.'))
      setDeleting(false)
      setShowDeleteModal(false)
    }
  }

  const handleClaimSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!report) return
    setSubmittingClaim(true)
    try {
      const created = await claimsApi.createClaim(report.id, claimMessage.trim())
      setSubmittedClaim(created)
      setClaimMessage('')
      showSuccess('Claim submitted! You can now message the owner or track its status in your Profile.')
    } catch (err) {
      showError(getApiErrorMessage(err, 'Failed to submit claim.'))
    } finally {
      setSubmittingClaim(false)
    }
  }

  const handleReviewClaim = async (claimId: string, action: 'approve' | 'reject') => {
    setReviewingClaimId(claimId)
    try {
      const updated =
        action === 'approve'
          ? await claimsApi.approveClaim(claimId)
          : await claimsApi.rejectClaim(claimId)
      setClaims((prev) => prev.map((c) => (c.id === claimId ? updated : c)))
      showSuccess(action === 'approve' ? 'Claim approved.' : 'Claim rejected.')
    } catch (err) {
      showError(getApiErrorMessage(err, 'Failed to update claim status.'))
    } finally {
      setReviewingClaimId(null)
    }
  }

  const handleOpenChat = async (claimId: string) => {
    setOpeningChatId(claimId)
    try {
      const conv = await conversationsApi.openByClaim(claimId)
      navigate(`/messages/${conv.id}`)
    } catch (err) {
      showError(getApiErrorMessage(err, 'Failed to open conversation.'))
    } finally {
      setOpeningChatId(null)
    }
  }

  const handleSubmitModeration = async (e: FormEvent) => {
    e.preventDefault()
    if (!report) return
    setSubmittingMod(true)
    try {
      await moderationApi.reportPost(report.id, {
        reason: modReason,
        details: modDetails.trim() || undefined,
      })
      setShowReportModal(false)
      setModDetails('')
      showSuccess('Thank you. Your violation report has been submitted for review.')
    } catch (err) {
      showError(getApiErrorMessage(err, 'Failed to submit violation report.'))
    } finally {
      setSubmittingMod(false)
    }
  }

  if (loading) {
    return (
      <div className="ll-container py-8">
        <div className="ll-card h-96 animate-pulse bg-white" />
      </div>
    )
  }

  if (error || !report) {
    return (
      <div className="ll-container py-10">
        <Link
          to="/search"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to search
        </Link>
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
          {error || 'Report not found.'}
        </div>
      </div>
    )
  }

  const activeImage = report.images[selectedImageIdx] || report.images[0]
  const locationText = report.location
    ? [report.location.addressLabel, report.location.district, report.location.province]
        .filter(Boolean)
        .join(', ')
    : 'Unknown location'

  return (
    <div className="ll-container py-8 space-y-6">
      <Link
        to="/search"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to search
      </Link>

      {/* Main 2-Column Hero Card */}
      <article className="ll-card overflow-hidden p-5 sm:p-7">
        <div className="grid gap-7 lg:grid-cols-12">
          {/* Left: Gallery */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
              {activeImage ? (
                <a href={activeImage.imageUrl} target="_blank" rel="noreferrer">
                  <img
                    src={activeImage.imageUrl}
                    alt={report.title}
                    className="h-72 w-full object-cover sm:h-88"
                  />
                </a>
              ) : (
                <div className="flex h-72 w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-blue-50 via-indigo-50 to-slate-100 text-slate-400 dark:from-slate-900 dark:via-indigo-950/60 dark:to-slate-950 sm:h-88">
                  <ImageOff className="h-9 w-9 text-blue-500/70" />
                  <span className="text-sm font-medium text-slate-500 dark:text-slate-300">
                    No photo attached
                  </span>
                </div>
              )}
            </div>

            {report.images.length > 1 && (
              <div className="mt-3 grid grid-cols-5 gap-2">
                {report.images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`overflow-hidden rounded-lg border-2 transition ${
                      idx === selectedImageIdx
                        ? 'border-indigo-600 ring-2 ring-indigo-200'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={img.imageUrl} alt="" className="h-14 w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Summary & Actions */}
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge tone={report.reportType === 'LOST' ? 'danger' : 'success'} solid>
                    {report.reportType}
                  </Badge>
                  <Badge tone={getStatusTone(report.status)}>{report.status}</Badge>
                </div>

                {isOwner ? (
                  <div className="flex items-center gap-2">
                    <Link to={`/reports/${report.id}/edit`} className="ll-btn ll-btn-secondary py-1.5 text-xs">
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => setShowDeleteModal(true)}
                      className="ll-btn ll-btn-danger py-1.5 text-xs"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                ) : (
                  user && (
                    <button
                      type="button"
                      onClick={() => setShowReportModal((prev) => !prev)}
                      className="ll-btn ll-btn-secondary py-1.5 text-xs text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      Report Post
                    </button>
                  )
                )}
              </div>

              <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                {report.title}
              </h1>

              <div className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
                  <span>
                    {report.reportType === 'LOST' ? 'Lost on' : 'Found on'}{' '}
                    <strong className="font-medium text-slate-800 dark:text-slate-100">
                      {new Date(report.eventTime).toLocaleString()}
                    </strong>
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                  <div>
                    <span className="font-medium text-slate-800 dark:text-slate-100">
                      {locationText}
                    </span>
                    {report.location?.latitude != null && report.location?.longitude != null && (
                      <p className="text-xs text-slate-400">
                        Coordinates: {report.location.latitude}, {report.location.longitude}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-5 border-t border-slate-100 pt-5 dark:border-slate-800">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Description
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {report.description}
                </p>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
                <div className="flex items-center gap-2.5">
                  <Tag className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase text-slate-400">Category</p>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      {report.category.name}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <Palette className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase text-slate-400">Color</p>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      {report.color || 'Not specified'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Author Card */}
            <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <Avatar name={report.author.fullName} />
                <div>
                  <p className="text-xs text-slate-400">Posted by</p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {report.author.fullName}
                  </p>
                </div>
              </div>
              <span className="text-xs text-slate-400">
                {new Date(report.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>

        {/* Inline Report Violation Form */}
        {showReportModal && !isOwner && user && (
          <form
            onSubmit={handleSubmitModeration}
            className="mt-6 space-y-3 rounded-xl border border-rose-200 bg-rose-50/70 p-4 dark:border-rose-500/30 dark:bg-rose-500/10"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-rose-900 dark:text-rose-300">Report Violation</h3>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="text-xs font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400"
              >
                Cancel
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="modReason" className="ll-label">
                  Reason *
                </label>
                <select
                  id="modReason"
                  value={modReason}
                  onChange={(e) => setModReason(e.target.value as ModerationReason)}
                  className="ll-input"
                >
                  <option value="SPAM">SPAM</option>
                  <option value="FRAUD">FRAUD</option>
                  <option value="WRONG_INFORMATION">WRONG_INFORMATION</option>
                  <option value="INAPPROPRIATE_CONTENT">INAPPROPRIATE_CONTENT</option>
                  <option value="OTHER">OTHER</option>
                </select>
              </div>
              <div>
                <label htmlFor="modDetails" className="ll-label">
                  Additional Details (optional)
                </label>
                <input
                  id="modDetails"
                  type="text"
                  maxLength={2000}
                  value={modDetails}
                  onChange={(e) => setModDetails(e.target.value)}
                  placeholder="Briefly explain the issue..."
                  className="ll-input"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={submittingMod}
              className="ll-btn bg-rose-600 text-white hover:bg-rose-700"
            >
              {submittingMod ? 'Submitting...' : 'Submit Report'}
            </button>
          </form>
        )}
      </article>

      {/* Claim Section */}
      {isOwner ? (
        <section className="ll-card p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Claims Received ({claims.length})
              </h2>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                Review ownership verification messages from claimants.
              </p>
            </div>
          </div>

          {claims.length === 0 ? (
            <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
              No claims have been submitted for this post yet.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {claims.map((claim) => (
                <div
                  key={claim.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={claim.claimant.fullName} size="sm" />
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {claim.claimant.fullName}
                      </span>
                    </div>
                    <Badge tone={getStatusTone(claim.status)}>{claim.status}</Badge>
                  </div>
                  <p className="mt-2.5 text-sm text-slate-700 dark:text-slate-300">
                    {claim.verificationAnswer}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-3 dark:border-slate-700">
                    <span className="text-xs text-slate-400">
                      Submitted {new Date(claim.createdAt).toLocaleString()}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={openingChatId === claim.id}
                        onClick={() => handleOpenChat(claim.id)}
                        className="ll-btn ll-btn-secondary py-1.5 text-xs text-indigo-700"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Chat
                      </button>
                      {claim.status === 'PENDING' && (
                        <>
                          <button
                            type="button"
                            disabled={reviewingClaimId === claim.id}
                            onClick={() => handleReviewClaim(claim.id, 'approve')}
                            className="ll-btn bg-emerald-600 py-1.5 text-xs text-white hover:bg-emerald-700"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={reviewingClaimId === claim.id}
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
          )}
        </section>
      ) : (
        <section className="ll-card p-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
              <MessageSquarePlus className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Claim This Item</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Provide specific details (serial number, contents, unique marks) to verify ownership.
              </p>
            </div>
          </div>

          {!user ? (
            <div className="mt-4">
              <Link
                to="/login"
                state={{ from: location.pathname }}
                className="ll-btn ll-btn-primary"
              >
                Sign In to Submit a Claim
              </Link>
            </div>
          ) : submittedClaim ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200">
              <span>
                Your claim has been submitted! Track it anytime in your{' '}
                <Link to="/profile" className="font-semibold underline">
                  Profile
                </Link>
                .
              </span>
              <button
                type="button"
                disabled={openingChatId === submittedClaim.id}
                onClick={() => handleOpenChat(submittedClaim.id)}
                className="ll-btn ll-btn-primary py-1.5 text-xs"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                Message Owner
              </button>
            </div>
          ) : (
            <form onSubmit={handleClaimSubmit} className="mt-4 space-y-3">
              <textarea
                required
                minLength={5}
                maxLength={2000}
                rows={3}
                value={claimMessage}
                onChange={(e) => setClaimMessage(e.target.value)}
                placeholder="Describe details only the true owner would know..."
                className="ll-input"
              />
              <button type="submit" disabled={submittingClaim} className="ll-btn ll-btn-primary">
                {submittingClaim ? 'Submitting...' : 'Submit Claim'}
              </button>
            </form>
          )}
        </section>
      )}

      {/* Suggested Matches */}
      {matches.length > 0 && (
        <section className="ll-card p-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Suggested Matches ({matches.length})
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Opposite-type reports with matching category, location, or title keywords.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {matches.map((m) => (
              <Link
                key={m.report.id}
                to={`/reports/${m.report.id}`}
                className="ll-card ll-card-hover flex items-center justify-between gap-3 p-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge tone={m.report.reportType === 'LOST' ? 'danger' : 'success'} solid>
                      {m.report.reportType}
                    </Badge>
                    <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {m.report.title}
                    </span>
                  </div>
                  <p className="mt-1.5 truncate text-xs text-slate-500 dark:text-slate-400">
                    {m.reasons.join(' · ')}
                    {m.report.location?.province ? ` · ${m.report.location.province}` : ''}
                  </p>
                </div>
                <Badge tone="primary" className="shrink-0">
                  {m.score}% match
                </Badge>
              </Link>
            ))}
          </div>
        </section>
      )}

      <ConfirmModal
        open={showDeleteModal}
        title="Delete this report?"
        description="This report will be removed from public listings. This action cannot be undone."
        confirmLabel="Delete Report"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setShowDeleteModal(false)}
      />
    </div>
  )
}
