import { apiClient } from '@/lib/apiClient'
import type {
  ApiResponse,
  ModerationReason,
  ModerationReport,
  ModerationStatus,
  PageResponse,
} from '@/types/api'

export const moderationApi = {
  async reportPost(
    reportId: string,
    payload: { reason: ModerationReason; details?: string },
  ): Promise<ModerationReport> {
    const res = await apiClient.post<ApiResponse<ModerationReport>>(
      `/reports/${reportId}/moderation`,
      payload,
    )
    return res.data.data
  },

  async listForAdmin(
    status?: ModerationStatus | '',
    page = 0,
    size = 20,
  ): Promise<PageResponse<ModerationReport>> {
    const res = await apiClient.get<ApiResponse<PageResponse<ModerationReport>>>(
      '/admin/moderation',
      {
        params: {
          status: status || undefined,
          page,
          size,
        },
      },
    )
    return res.data.data
  },

  async getByIdForAdmin(id: string): Promise<ModerationReport> {
    const res = await apiClient.get<ApiResponse<ModerationReport>>(`/admin/moderation/${id}`)
    return res.data.data
  },

  async markReviewed(id: string): Promise<ModerationReport> {
    const res = await apiClient.patch<ApiResponse<ModerationReport>>(`/admin/moderation/${id}/review`)
    return res.data.data
  },

  async hideTargetReport(id: string): Promise<ModerationReport> {
    const res = await apiClient.patch<ApiResponse<ModerationReport>>(
      `/admin/moderation/${id}/hide-report`,
    )
    return res.data.data
  },

  async restoreTargetReport(id: string): Promise<ModerationReport> {
    const res = await apiClient.patch<ApiResponse<ModerationReport>>(
      `/admin/moderation/${id}/restore-report`,
    )
    return res.data.data
  },

  async rejectReport(id: string): Promise<ModerationReport> {
    const res = await apiClient.patch<ApiResponse<ModerationReport>>(`/admin/moderation/${id}/reject`)
    return res.data.data
  },
}
