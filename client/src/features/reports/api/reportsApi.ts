import { apiClient } from '@/lib/apiClient'
import type { ApiResponse, Category, MatchSuggestion, PageResponse, Report, ReportType, SaveReportRequest } from '@/types/api'

export interface ListReportsParams {
  type?: ReportType | ''
  categoryId?: string
  location?: string
  keyword?: string
  page?: number
  size?: number
}

export const reportsApi = {
  async getCategories(): Promise<Category[]> {
    const res = await apiClient.get<ApiResponse<Category[]>>('/categories')
    return res.data.data
  },

  async listReports(params: ListReportsParams = {}): Promise<PageResponse<Report>> {
    const res = await apiClient.get<ApiResponse<PageResponse<Report>>>('/reports', {
      params: {
        type: params.type || undefined,
        categoryId: params.categoryId || undefined,
        location: params.location?.trim() || undefined,
        keyword: params.keyword?.trim() || undefined,
        page: params.page ?? 0,
        size: params.size ?? 9,
      },
    })
    return res.data.data
  },

  async getMyReports(page = 0, size = 10): Promise<PageResponse<Report>> {
    const res = await apiClient.get<ApiResponse<PageResponse<Report>>>('/reports/my', {
      params: { page, size },
    })
    return res.data.data
  },

  async getReportById(id: string): Promise<Report> {
    const res = await apiClient.get<ApiResponse<Report>>(`/reports/${id}`)
    return res.data.data
  },

  async createReport(payload: SaveReportRequest): Promise<Report> {
    const res = await apiClient.post<ApiResponse<Report>>('/reports', payload)
    return res.data.data
  },

  async updateReport(id: string, payload: SaveReportRequest): Promise<Report> {
    const res = await apiClient.put<ApiResponse<Report>>(`/reports/${id}`, payload)
    return res.data.data
  },

  async deleteReport(id: string): Promise<void> {
    await apiClient.delete(`/reports/${id}`)
  },

  async getMatches(id: string): Promise<MatchSuggestion[]> {
    const res = await apiClient.get<ApiResponse<MatchSuggestion[]>>(`/reports/${id}/matches`)
    return res.data.data
  },
}
