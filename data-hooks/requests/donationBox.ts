import request from "@/config/request"

export type DonationBox = {
  id: string
  name: string
  location: string | null
  lastOpening: BoxOpening | null
}

export type BoxOpening = {
  id: string
  openingNumber: string
  boxId: string
  openingDate: string
  denominations: Record<string, number>
  coinDenominations: Record<string, number>
  totalNotes: number
  totalCoins: number
  totalAmount: number
  countedBy: string | null
  verifiedBy: string | null
  committeeNote: string | null
  foreignCurrency: string | null
  otherItems: string | null
  signedDocUrl: string | null
  staffId: string | null
  staffName: string | null
  createdAt: string
  box?: { name: string; location: string | null }
}

export type BoxDashboard = {
  totalBoxes: number
  totalOpenings: number
  totalCollected: number
}

export const getDashboard = async (): Promise<BoxDashboard> => {
  const { data } = await request.get("/donation-box/dashboard")
  return data.data
}

export const createBox = async (payload: { name: string; location?: string }) => {
  const { data } = await request.post("/donation-box/boxes", payload)
  return data.data
}

export const listBoxes = async (): Promise<DonationBox[]> => {
  const { data } = await request.get("/donation-box/boxes")
  return data.data
}

export const deleteBox = async (id: string) => {
  await request.delete(`/donation-box/boxes/${id}`)
}

export const createOpening = async (payload: {
  boxId: string
  openingDate?: string
  denominations: Record<string, number>
  coinDenominations?: Record<string, number>
  totalNotes: number
  totalCoins: number
  totalAmount: number
  countedBy?: string
  verifiedBy?: string
  committeeNote?: string
  foreignCurrency?: string
  otherItems?: string
}): Promise<BoxOpening> => {
  const { data } = await request.post("/donation-box/openings", payload)
  return data.data
}

export const listOpenings = async (filters?: { boxId?: string; page?: number; limit?: number }) => {
  const params = new URLSearchParams()
  if (filters?.boxId) params.set("boxId", filters.boxId)
  if (filters?.page) params.set("page", String(filters.page))
  if (filters?.limit) params.set("limit", String(filters.limit))
  const { data } = await request.get(`/donation-box/openings?${params}`)
  return data.data as { items: BoxOpening[]; total: number; page: number; limit: number }
}

export const getOpening = async (id: string): Promise<BoxOpening> => {
  const { data } = await request.get(`/donation-box/openings/${id}`)
  return data.data
}

export const uploadSignedDoc = async (id: string, file: File) => {
  const fd = new FormData()
  fd.append("file", file)
  const { data } = await request.post(`/donation-box/openings/${id}/signed-doc`, fd, {
    headers: { "Content-Type": "multipart/form-data" },
  })
  return data.data
}
