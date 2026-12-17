import { apiClient } from '@/lib/apiClient'
import type { ApiResponse, NotificationItem, PageResponse, UnreadCountResponse } from '@/types/api'

export const notificationsApi = {
  async list(page = 0, size = 20): Promise<PageResponse<NotificationItem>> {
    const res = await apiClient.get<ApiResponse<PageResponse<NotificationItem>>>('/notifications', {
      params: { page, size },
    })
    return res.data.data
  },

  async getUnreadCount(): Promise<number> {
    const res = await apiClient.get<ApiResponse<UnreadCountResponse>>('/notifications/unread-count')
    return res.data.data.unreadCount
  },

  async markAsRead(id: string): Promise<NotificationItem> {
    const res = await apiClient.patch<ApiResponse<NotificationItem>>(`/notifications/${id}/read`)
    return res.data.data
  },

  async markAllAsRead(): Promise<void> {
    await apiClient.patch('/notifications/read-all')
  },
}
