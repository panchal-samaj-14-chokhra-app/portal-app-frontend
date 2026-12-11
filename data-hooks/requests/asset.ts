import request from "@/config/request"

export type AssetStatus = "ACTIVE" | "UNDER_MAINTENANCE" | "DAMAGED" | "DISPOSED" | "TRANSFERRED"

export type AssetMaintenance = {
  id: string
  maintenanceDate: string
  type: string
  description: string | null
  cost: number | null
  vendorName: string | null
  nextDueDate: string | null
  staffName: string | null
  createdAt: string
}

export type Asset = {
  id: string
  assetCode: string
  name: string
  category: string
  description: string | null
  purchaseDate: string | null
  purchaseValue: number | null
  currentValue: number | null
  depreciationRate: number | null
  vendorName: string | null
  invoiceNumber: string | null
  warrantyExpiry: string | null
  locationId: string | null
  custodian: string | null
  status: AssetStatus
  condition: string
  barcodeSerial: string | null
  photoUrl: string | null
  note: string | null
  lastVerifiedAt: string | null
  lastVerifiedBy: string | null
  staffName: string | null
  createdAt: string
  maintenanceLogs: AssetMaintenance[]
}

export type AssetConfig = {
  categories: Record<string, string>
  statuses: Record<string, string>
  maintenanceTypes: Record<string, string>
}

export const getAssetConfig = async (): Promise<AssetConfig> => {
  const { data } = await request.get("/assets/config")
  return data.data
}

export const getAssetDashboard = async () => {
  const { data } = await request.get("/assets/dashboard")
  return data.data
}

export const createAsset = async (payload: Record<string, unknown>): Promise<Asset> => {
  const { data } = await request.post("/assets", payload)
  return data.data
}

export const listAssets = async (filters?: { category?: string; status?: string; search?: string; page?: number; limit?: number }) => {
  const params = new URLSearchParams()
  if (filters?.category) params.set("category", filters.category)
  if (filters?.status) params.set("status", filters.status)
  if (filters?.search) params.set("search", filters.search)
  if (filters?.page) params.set("page", String(filters.page))
  if (filters?.limit) params.set("limit", String(filters.limit))
  const { data } = await request.get(`/assets/list?${params}`)
  return data.data as { assets: Asset[]; total: number; page: number; limit: number }
}

export const getAsset = async (id: string): Promise<Asset> => {
  const { data } = await request.get(`/assets/${id}`)
  return data.data
}

export const updateAsset = async (id: string, payload: Record<string, unknown>): Promise<Asset> => {
  const { data } = await request.patch(`/assets/${id}`, payload)
  return data.data
}

export const deleteAsset = async (id: string): Promise<void> => {
  await request.delete(`/assets/${id}`)
}

export const addMaintenance = async (assetId: string, payload: { type: string; description?: string; cost?: number; vendorName?: string; nextDueDate?: string }): Promise<AssetMaintenance> => {
  const { data } = await request.post(`/assets/${assetId}/maintenance`, payload)
  return data.data
}

export const verifyAsset = async (id: string): Promise<Asset> => {
  const { data } = await request.post(`/assets/${id}/verify`)
  return data.data
}
