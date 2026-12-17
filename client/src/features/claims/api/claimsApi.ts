import { apiClient } from '@/lib/apiClient'
import type { ApiResponse, Claim, PageResponse } from '@/types/api'

export const claimsApi = {
  async createClaim(reportId: string, verificationAnswer: string): Promise<Claim> {
    const res = await apiClient.post<ApiResponse<Claim>>(`/reports/${reportId}/claims`, {
      verificationAnswer,
    })
    return res.data.data
  },

  async getClaimsForReport(reportId: string): Promise<Claim[]> {
    const res = await apiClient.get<ApiResponse<Claim[]>>(`/reports/${reportId}/claims`)
    return res.data.data
  },

  async getMyClaims(page = 0, size = 10): Promise<PageResponse<Claim>> {
    const res = await apiClient.get<ApiResponse<PageResponse<Claim>>>('/claims/my', {
      params: { page, size },
    })
    return res.data.data
  },

  async getReceivedClaims(page = 0, size = 10): Promise<PageResponse<Claim>> {
    const res = await apiClient.get<ApiResponse<PageResponse<Claim>>>('/claims/received', {
      params: { page, size },
    })
    return res.data.data
  },

  async approveClaim(claimId: string): Promise<Claim> {
    const res = await apiClient.patch<ApiResponse<Claim>>(`/claims/${claimId}/approve`)
    return res.data.data
  },

  async rejectClaim(claimId: string): Promise<Claim> {
    const res = await apiClient.patch<ApiResponse<Claim>>(`/claims/${claimId}/reject`)
    return res.data.data
  },
}
