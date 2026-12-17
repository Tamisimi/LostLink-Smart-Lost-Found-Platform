import { apiClient } from '@/lib/apiClient'
import type { ApiResponse, ReportImageInput, StorageStatus, UploadSignatureResponse } from '@/types/api'

export const storageApi = {
  async getStatus(): Promise<StorageStatus> {
    const res = await apiClient.get<ApiResponse<StorageStatus>>('/storage/status')
    return res.data.data
  },

  async uploadImage(file: File): Promise<ReportImageInput> {
    const sigRes = await apiClient.post<ApiResponse<UploadSignatureResponse>>('/storage/upload-signature', {
      mimeType: file.type,
      fileSizeBytes: file.size,
    })
    const sig = sigRes.data.data

    const formData = new FormData()
    formData.append('file', file)
    formData.append('api_key', sig.apiKey)
    formData.append('timestamp', String(sig.timestamp))
    formData.append('signature', sig.signature)
    formData.append('folder', sig.folder)

    const uploadRes = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`, {
      method: 'POST',
      body: formData,
    })

    if (!uploadRes.ok) {
      throw new Error('Failed to upload image to Cloudinary')
    }

    const uploaded = (await uploadRes.json()) as { secure_url: string; public_id: string }
    return {
      imageUrl: uploaded.secure_url,
      publicId: uploaded.public_id,
    }
  },
}
