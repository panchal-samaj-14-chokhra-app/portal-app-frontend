import request from "@/config/request"

export type Document = {
  id: string
  docNumber: string
  title: string
  category: string
  description: string | null
  fileUrl: string | null
  relatedAssetId: string | null
  issuedBy: string | null
  issuedDate: string | null
  expiryDate: string | null
  renewalDate: string | null
  owner: string | null
  status: string
  note: string | null
  staffName: string | null
  createdAt: string
}

export type DocConfig = { categories: Record<string, string>; statuses: Record<string, string> }

export const getDocConfig = async (): Promise<DocConfig> => {
  const { data } = await request.get("/documents/config")
  return data.data
}

export const createDocument = async (payload: Record<string, unknown>): Promise<Document> => {
  const { data } = await request.post("/documents", payload)
  return data.data
}

export const listDocuments = async (filters?: { category?: string; status?: string; search?: string; page?: number; limit?: number }) => {
  const params = new URLSearchParams()
  if (filters?.category) params.set("category", filters.category)
  if (filters?.status) params.set("status", filters.status)
  if (filters?.search) params.set("search", filters.search)
  if (filters?.page) params.set("page", String(filters.page))
  if (filters?.limit) params.set("limit", String(filters.limit))
  const { data } = await request.get(`/documents/list?${params}`)
  return data.data as { docs: Document[]; total: number; page: number; limit: number }
}

export const updateDocument = async (id: string, payload: Record<string, unknown>): Promise<Document> => {
  const { data } = await request.patch(`/documents/${id}`, payload)
  return data.data
}

export const deleteDocument = async (id: string): Promise<void> => {
  await request.delete(`/documents/${id}`)
}

export const uploadDocumentFile = async (docId: string, file: File): Promise<Document> => {
  const form = new FormData()
  form.append("file", file)
  const { data } = await request.post(`/documents/${docId}/file`, form, {
    headers: { "Content-Type": "multipart/form-data" },
  })
  return data.data
}

export const getExpiringSoon = async (days?: number) => {
  const params = days ? `?days=${days}` : ""
  const { data } = await request.get(`/documents/expiring${params}`)
  return data.data as Document[]
}
