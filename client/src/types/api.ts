export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
  errorCode?: string
  timestamp: string
}

export interface Category {
  id: string
  name: string
  slug: string
  description?: string
  parentId?: string
}
