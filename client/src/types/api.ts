export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
  errorCode?: string
  timestamp: string
}

export interface PageResponse<T> {
  items: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  last: boolean
}

export interface Category {
  id: string
  name: string
  slug: string
  description?: string
  parentId?: string
}

export interface UserSummary {
  id: string
  email: string
  fullName: string
  role: 'USER' | 'ADMIN'
}

export interface UserProfile {
  id: string
  email: string
  fullName: string
  phone?: string | null
  avatarUrl?: string | null
  role: string
  status: string
  createdAt: string
  updatedAt: string
}

export interface UpdateProfileRequest {
  fullName: string
  phone?: string | null
}

export interface AuthResponse {
  accessToken: string
  user: UserSummary
}

export type ReportType = 'LOST' | 'FOUND'

export type ReportStatus =
  | 'DRAFT'
  | 'OPEN'
  | 'HIDDEN'
  | 'RESOLVED'
  | 'CLOSED'
  | 'EXPIRED'
  | 'DELETED'

export interface ReportLocation {
  id?: string
  province: string
  district?: string | null
  addressLabel?: string | null
  latitude?: number | null
  longitude?: number | null
}

export interface ReportImage {
  id: string
  imageUrl: string
  publicId?: string | null
  displayOrder: number
}

export interface ReportImageInput {
  imageUrl: string
  publicId?: string | null
}

export interface Report {
  id: string
  title: string
  description: string
  reportType: ReportType
  status: ReportStatus
  color?: string | null
  eventTime: string
  createdAt: string
  updatedAt: string
  category: {
    id: string
    name: string
    slug: string
  }
  location: ReportLocation | null
  author: {
    id: string
    fullName: string
  }
  images: ReportImage[]
}

export interface SaveReportRequest {
  title: string
  description: string
  reportType: ReportType
  categoryId: string
  color?: string | null
  eventTime: string
  location: {
    province: string
    district?: string | null
    addressLabel?: string | null
    latitude?: number | null
    longitude?: number | null
  }
  images?: ReportImageInput[]
}

export type ClaimStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED'

export interface Claim {
  id: string
  status: ClaimStatus
  verificationAnswer: string
  createdAt: string
  updatedAt: string
  report: {
    id: string
    title: string
    reportType: ReportType
    ownerId: string
    ownerName: string
  }
  claimant: {
    id: string
    fullName: string
  }
}

export interface StorageStatus {
  configured: boolean
}

export interface UploadSignatureResponse {
  cloudName: string
  apiKey: string
  folder: string
  timestamp: number
  signature: string
}

export interface NotificationItem {
  id: string
  type: 'CLAIM_CREATED' | 'CLAIM_APPROVED' | 'CLAIM_REJECTED' | string
  data: {
    claimId?: string
    reportId?: string
    reportTitle?: string
    claimantName?: string
    ownerName?: string
    [key: string]: unknown
  }
  read: boolean
  readAt?: string | null
  createdAt: string
}

export interface UnreadCountResponse {
  unreadCount: number
}

export interface MatchSuggestion {
  report: Report
  score: number
  reasons: string[]
}

export interface ChatMessage {
  id: string
  conversationId: string
  senderId: string
  senderName: string
  content: string
  read: boolean
  readAt?: string | null
  createdAt: string
}

export interface Conversation {
  id: string
  claimId: string
  claimStatus: ClaimStatus
  reportId: string
  reportTitle: string
  reportType: ReportType
  otherUser: {
    id: string
    fullName: string
  }
  lastMessage: {
    id: string
    senderId: string
    content: string
    createdAt: string
  } | null
  unreadCount: number
  createdAt: string
}

export type ModerationReason =
  | 'SPAM'
  | 'FRAUD'
  | 'WRONG_INFORMATION'
  | 'INAPPROPRIATE_CONTENT'
  | 'OTHER'

export type ModerationStatus = 'PENDING' | 'REVIEWED' | 'RESOLVED' | 'REJECTED'

export interface ModerationReport {
  id: string
  reason: ModerationReason
  details?: string | null
  status: ModerationStatus
  createdAt: string
  resolvedAt?: string | null
  reporter: {
    id: string
    fullName: string
    email: string
  }
  targetReport: {
    id: string
    title: string
    reportType: ReportType
    status: ReportStatus
    ownerId: string
    ownerName: string
  }
}
