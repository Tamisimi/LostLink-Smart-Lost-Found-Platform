import { apiClient } from '@/lib/apiClient'
import type { ApiResponse, UpdateProfileRequest, UserProfile } from '@/types/api'

export const userApi = {
  async getMe(): Promise<UserProfile> {
    const res = await apiClient.get<ApiResponse<UserProfile>>('/users/me')
    return res.data.data
  },

  async updateMe(payload: UpdateProfileRequest): Promise<UserProfile> {
    const res = await apiClient.put<ApiResponse<UserProfile>>('/users/me', payload)
    return res.data.data
  },
}
