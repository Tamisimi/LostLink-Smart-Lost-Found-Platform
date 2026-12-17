import axios from 'axios'
import type { ApiResponse } from '@/types/api'

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1'

export const apiClient = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
})

// Automatically attach the JWT access token from localStorage to each request
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('lostlink_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError<ApiResponse<unknown>>(error)) {
    const serverMessage = error.response?.data?.message
    if (serverMessage) {
      return serverMessage
    }
    if (error.response?.status === 401) {
      return 'Please sign in to continue.'
    }
    if (error.response?.status === 403) {
      return 'You do not have permission to perform this action.'
    }
    if (!error.response) {
      return 'Cannot connect to the server. Please make sure the backend is running.'
    }
  }
  return fallback
}
