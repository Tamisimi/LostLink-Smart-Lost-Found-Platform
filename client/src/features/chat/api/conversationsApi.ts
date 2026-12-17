import { apiClient } from '@/lib/apiClient'
import type { ApiResponse, ChatMessage, Conversation } from '@/types/api'

export const conversationsApi = {
  async openByClaim(claimId: string): Promise<Conversation> {
    const res = await apiClient.post<ApiResponse<Conversation>>(`/claims/${claimId}/conversation`)
    return res.data.data
  },

  async listMyConversations(): Promise<Conversation[]> {
    const res = await apiClient.get<ApiResponse<Conversation[]>>('/conversations')
    return res.data.data
  },

  async getMessages(conversationId: string): Promise<ChatMessage[]> {
    const res = await apiClient.get<ApiResponse<ChatMessage[]>>(`/conversations/${conversationId}/messages`)
    return res.data.data
  },

  async sendMessage(conversationId: string, content: string): Promise<ChatMessage> {
    const res = await apiClient.post<ApiResponse<ChatMessage>>(`/conversations/${conversationId}/messages`, {
      content,
    })
    return res.data.data
  },

  async markAsRead(conversationId: string): Promise<void> {
    await apiClient.patch(`/conversations/${conversationId}/read`)
  },
}
