import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ImagePlus, Trash2 } from 'lucide-react'
import { reportsApi } from '@/features/reports/api/reportsApi'
import { storageApi } from '@/features/reports/api/storageApi'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { getApiErrorMessage } from '@/lib/apiClient'
import type { Category, ReportImageInput, ReportType } from '@/types/api'

function toDateTimeLocalValue(iso?: string): string {
  const date = iso ? new Date(iso) : new Date()
  const offsetMs = date.getTimezoneOffset() * 60_000
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16)
}

export function ReportFormPage() {
  const { id } = useParams<{ id: string }>()
  const [searchParams] = useSearchParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const { showSuccess, showError } = useToast()

  const initialType: ReportType =
    searchParams.get('type') === 'FOUND' ? 'FOUND' : 'LOST'

  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [forbidden, setForbidden] = useState(false)

  // Cloudinary state
  const [storageConfigured, setStorageConfigured] = useState<boolean | null>(null)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [images, setImages] = useState<ReportImageInput[]>([])

  // Form fields
  const [reportType, setReportType] = useState<ReportType>(initialType)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [color, setColor] = useState('')
  const [eventTime, setEventTime] = useState(() => toDateTimeLocalValue())
  const [province, setProvince] = useState('')
  const [district, setDistrict] = useState('')
  const [addressLabel, setAddressLabel] = useState('')
  const [latitude, setLatitude] = useState('')
  const [longitude, setLongitude] = useState('')

  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)
    setError(null)

    const loadData = async () => {
      try {
        const [cats, storageStatus] = await Promise.all([
          reportsApi.getCategories(),
          storageApi.getStatus().catch(() => ({ configured: false })),
        ])
        if (!active) return
        setCategories(cats)
        setStorageConfigured(storageStatus.configured)

        if (id) {
          const existing = await reportsApi.getReportById(id)
          if (!active) return
          if (existing.author.id !== user.id) {
            setForbidden(true)
            setError('You can only edit your own reports.')
            return
          }
          setReportType(existing.reportType)
          setTitle(existing.title)
          setDescription(existing.description)
          setCategoryId(existing.category.id)
          setColor(existing.color ?? '')
          setEventTime(toDateTimeLocalValue(existing.eventTime))
          setProvince(existing.location?.province ?? '')
          setDistrict(existing.location?.district ?? '')
          setAddressLabel(existing.location?.addressLabel ?? '')
          setLatitude(existing.location?.latitude != null ? String(existing.location.latitude) : '')
          setLongitude(existing.location?.longitude != null ? String(existing.location.longitude) : '')
          setImages(
            existing.images.map((img) => ({
              imageUrl: img.imageUrl,
              publicId: img.publicId ?? null,
            })),
          )
        } else if (cats.length > 0) {
          setCategoryId((prev) => prev || cats[0].id)
        }
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Failed to load form data.'))
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadData()
    return () => {
      active = false
    }
  }, [id, user])

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    if (images.length >= 5) {
      showError('You can attach at most 5 images per report.')
      return
    }

    setUploadingImage(true)
    try {
      const uploaded = await storageApi.uploadImage(file)
      setImages((prev) => [...prev, uploaded])
      showSuccess('Image uploaded.')
    } catch (err) {
      showError(getApiErrorMessage(err, 'Failed to upload image.'))
    } finally {
      setUploadingImage(false)
    }
  }

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index))
  }

  if (!user) {
    return (
      <div className="ll-container py-16">
        <div className="ll-card mx-auto max-w-md p-8 text-center">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Sign in required</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Please sign in to create or edit a lost/found report.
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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    const parsedLat = latitude.trim() === '' ? null : Number(latitude)
    const parsedLng = longitude.trim() === '' ? null : Number(longitude)

    if (parsedLat !== null && Number.isNaN(parsedLat)) {
      setError('Latitude must be a valid number.')
      setSubmitting(false)
      return
    }
    if (parsedLng !== null && Number.isNaN(parsedLng)) {
      setError('Longitude must be a valid number.')
      setSubmitting(false)
      return
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      reportType,
      categoryId,
      color: color.trim() || null,
      eventTime: new Date(eventTime).toISOString(),
      location: {
        province: province.trim(),
        district: district.trim() || null,
        addressLabel: addressLabel.trim() || null,
        latitude: parsedLat,
        longitude: parsedLng,
      },
      images,
    }

    try {
      const saved =
        isEdit && id
          ? await reportsApi.updateReport(id, payload)
          : await reportsApi.createReport(payload)
      showSuccess(isEdit ? 'Report updated successfully!' : 'Report published successfully!')
      navigate(`/reports/${saved.id}`, { replace: true })
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Failed to save report.')
      setError(msg)
      showError(msg)
      setSubmitting(false)
    }
  }

  return (
    <div className="ll-container py-8">
      <div className="mx-auto max-w-2xl">
        <Link
          to={isEdit && id ? `/reports/${id}` : '/search'}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>

        <div className="ll-card mt-4 p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {isEdit ? 'Edit Report' : 'Report Lost or Found Item'}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Provide clear details so others can identify and return or claim the item.
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
              {error}
            </div>
          )}

          {loading ? (
            <div className="mt-6 h-72 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
          ) : forbidden ? null : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-6">
              {/* Report Type */}
              <div>
                <span className="ll-label">Report Type *</span>
                <div className="grid grid-cols-2 gap-3">
                  {(['LOST', 'FOUND'] as const).map((type) => {
                    const selected = reportType === type
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setReportType(type)}
                        className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                          selected
                            ? type === 'LOST'
                              ? 'border-rose-500 bg-rose-50 text-rose-700 ring-1 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30'
                              : 'border-emerald-500 bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        {type === 'LOST' ? 'Lost Item (LOST)' : 'Found Item (FOUND)'}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Title */}
              <div>
                <label htmlFor="title" className="ll-label">
                  Item Title *
                </label>
                <input
                  id="title"
                  type="text"
                  required
                  minLength={3}
                  maxLength={200}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Black iPhone 15 lost near Ben Thanh Market"
                  className="ll-input"
                />
              </div>

              {/* Category & Color */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="categoryId" className="ll-label">
                    Category *
                  </label>
                  <select
                    id="categoryId"
                    required
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="ll-input"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="color" className="ll-label">
                    Color (optional)
                  </label>
                  <input
                    id="color"
                    type="text"
                    maxLength={50}
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    placeholder="e.g., Black, Silver"
                    className="ll-input"
                  />
                </div>
              </div>

              {/* Event Time */}
              <div>
                <label htmlFor="eventTime" className="ll-label">
                  Date &amp; Time Lost/Found *
                </label>
                <input
                  id="eventTime"
                  type="datetime-local"
                  required
                  value={eventTime}
                  onChange={(e) => setEventTime(e.target.value)}
                  className="ll-input"
                />
              </div>

              {/* Description */}
              <div>
                <label htmlFor="description" className="ll-label">
                  Description *
                </label>
                <textarea
                  id="description"
                  required
                  minLength={5}
                  maxLength={5000}
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe distinguishing features, condition, or circumstances..."
                  className="ll-input"
                />
              </div>

              {/* Photos */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    Photos (optional, max 5)
                  </h2>
                  {storageConfigured && (
                    <label className="ll-btn ll-btn-secondary cursor-pointer py-1.5 text-xs">
                      <ImagePlus className="h-4 w-4 text-indigo-600" />
                      <span>{uploadingImage ? 'Uploading...' : 'Add Image'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={uploadingImage || images.length >= 5}
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {storageConfigured === false && (
                  <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200">
                    Cloudinary image upload is not configured on the server yet (CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET are empty). You can still publish this report without images.
                  </p>
                )}

                {images.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {images.map((img, idx) => (
                      <div
                        key={`${img.imageUrl}-${idx}`}
                        className="relative overflow-hidden rounded-lg border border-slate-200 bg-white"
                      >
                        <img
                          src={img.imageUrl}
                          alt={`Report upload ${idx + 1}`}
                          className="h-28 w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeImage(idx)}
                          aria-label="Remove image"
                          className="absolute right-1.5 top-1.5 rounded-full bg-white/95 p-1 text-rose-600 shadow hover:bg-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Location */}
              <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
                <h2 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  Location Details
                </h2>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="province" className="ll-label">
                      Province / City *
                    </label>
                    <input
                      id="province"
                      type="text"
                      required
                      maxLength={100}
                      value={province}
                      onChange={(e) => setProvince(e.target.value)}
                      placeholder="e.g., Ho Chi Minh"
                      className="ll-input"
                    />
                  </div>

                  <div>
                    <label htmlFor="district" className="ll-label">
                      District (optional)
                    </label>
                    <input
                      id="district"
                      type="text"
                      maxLength={100}
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      placeholder="e.g., District 1"
                      className="ll-input"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="addressLabel" className="ll-label">
                    Address / Landmark (optional)
                  </label>
                  <input
                    id="addressLabel"
                    type="text"
                    maxLength={255}
                    value={addressLabel}
                    onChange={(e) => setAddressLabel(e.target.value)}
                    placeholder="e.g., Near Ben Thanh Market gate"
                    className="ll-input"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="latitude" className="ll-label">
                      Latitude (optional)
                    </label>
                    <input
                      id="latitude"
                      type="number"
                      step="any"
                      min={-90}
                      max={90}
                      value={latitude}
                      onChange={(e) => setLatitude(e.target.value)}
                      placeholder="e.g., 10.7725"
                      className="ll-input"
                    />
                  </div>

                  <div>
                    <label htmlFor="longitude" className="ll-label">
                      Longitude (optional)
                    </label>
                    <input
                      id="longitude"
                      type="number"
                      step="any"
                      min={-180}
                      max={180}
                      value={longitude}
                      onChange={(e) => setLongitude(e.target.value)}
                      placeholder="e.g., 106.6980"
                      className="ll-input"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
                <Link
                  to={isEdit && id ? `/reports/${id}` : '/search'}
                  className="ll-btn ll-btn-secondary"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={submitting || uploadingImage}
                  className="ll-btn ll-btn-primary px-6"
                >
                  {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Publish Report'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
