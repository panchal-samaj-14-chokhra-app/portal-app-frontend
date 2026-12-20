import request from "@/config/request"

export type DonationCategory = "metal" | "clothing" | "food"

export type DonationItem = {
  id?: string
  serialNumber?: string
  category: DonationCategory
  itemType: string
  description?: string
  weight?: number | null
  weightUnit?: string
  quantity?: number
  color?: string
  note?: string
  purity?: string
  photos?: string[]
}

export type BarcodeItem = DonationItem & {
  donationId: string
  receiptNumber: string
  donorName: string
  donorPhone: string | null
  donationDate: string
}

export type BarcodeListResponse = {
  items: BarcodeItem[]
  total: number
  page: number
  totalPages: number
}

export type DonationPhoto = {
  id: string
  donationId: string
  itemId?: string | null
  storageId?: string | null
  url: string
  createdAt: string
}

export type PhysicalDonation = {
  id: string
  receiptNumber: string
  donorName: string
  donorPhone: string | null
  donorAddress: string | null
  note: string | null
  latitude: number | null
  longitude: number | null
  locationCapturedAt: string | null
  staffId: string | null
  staffName: string | null
  createdAt: string
  updatedAt: string
  items: DonationItem[]
  photos: DonationPhoto[]
  inventoryStatus?: "none" | "pending" | "done"
  pendingCount?: number
  pendingInwards?: { id: string; itemName: string }[]
}

export type DonationCollector = {
  staffId: string
  staffName: string
}

export type DonationConfig = {
  categories: Record<string, string>
  itemTypes: Record<string, string[]>
  weightUnits: string[]
}

export type DonationListResponse = {
  donations: PhysicalDonation[]
  total: number
  page: number
  totalPages: number
}

export type DonationFilters = {
  page?: number
  limit?: number
  search?: string
  category?: string
  from?: string
  to?: string
  staffId?: string
}

export const getConfig = async (): Promise<DonationConfig> => {
  const { data } = await request.get("/physical-donation/config")
  return data
}

export const createDonation = async (payload: {
  donorName: string
  donorPhone?: string
  donorAddress?: string
  note?: string
  latitude?: number | null
  longitude?: number | null
  locationCapturedAt?: string
  items: DonationItem[]
}): Promise<PhysicalDonation> => {
  const { data } = await request.post("/physical-donation", payload)
  return data.data
}

export const uploadDonationPhotos = async (
  donationId: string,
  photos: File[],
  itemId?: string
): Promise<PhysicalDonation> => {
  const form = new FormData()
  photos.forEach((f) => form.append("photos", f))
  if (itemId) form.append("itemId", itemId)
  const { data } = await request.post(`/physical-donation/${donationId}/photos`, form, {
    headers: { "Content-Type": "multipart/form-data" },
  })
  return data.data
}

export const getDonationById = async (id: string): Promise<PhysicalDonation> => {
  const { data } = await request.get(`/physical-donation/${id}`)
  return data.data
}

export const getDonationByReceipt = async (receiptNumber: string): Promise<PhysicalDonation> => {
  const { data } = await request.get(`/physical-donation/receipt/${receiptNumber}`)
  return data.data
}

export const listDonations = async (filters: DonationFilters): Promise<DonationListResponse> => {
  const params = new URLSearchParams()
  if (filters.page) params.set("page", String(filters.page))
  if (filters.limit) params.set("limit", String(filters.limit))
  if (filters.search) params.set("search", filters.search)
  if (filters.category) params.set("category", filters.category)
  if (filters.from) params.set("from", filters.from)
  if (filters.to) params.set("to", filters.to)
  if (filters.staffId) params.set("staffId", filters.staffId)
  const { data } = await request.get(`/physical-donation/list?${params.toString()}`)
  return data
}

export const getDonationCollectors = async (): Promise<DonationCollector[]> => {
  const { data } = await request.get("/physical-donation/collectors")
  return data.data
}

export const listBarcodes = async (filters: DonationFilters): Promise<BarcodeListResponse> => {
  const params = new URLSearchParams()
  if (filters.page) params.set("page", String(filters.page))
  if (filters.limit) params.set("limit", String(filters.limit))
  if (filters.search) params.set("search", filters.search)
  if (filters.category) params.set("category", filters.category)
  if (filters.from) params.set("from", filters.from)
  if (filters.to) params.set("to", filters.to)
  const { data } = await request.get(`/physical-donation/barcodes?${params.toString()}`)
  return data
}

export const getBarcodeBySerial = async (serialNumber: string) => {
  const { data } = await request.get(`/physical-donation/barcode/${serialNumber}`)
  return data.data
}

export const removeDonationItem = async (itemId: string) => {
  const { data } = await request.delete(`/physical-donation/item/${itemId}`)
  return data
}

// ── Blank Barcodes ──

export type BlankBarcode = {
  id: string
  serialNumber: string
  batchId: string
  status: "available" | "assigned"
  assignedToDonationId?: string | null
  assignedToItemId?: string | null
  createdAt: string
  assignedAt?: string | null
}

export type BlankBarcodeListResponse = {
  barcodes: BlankBarcode[]
  total: number
  page: number
  totalPages: number
}

export type BlankBarcodeFilters = {
  page?: number
  limit?: number
  status?: string
  batchId?: string
  search?: string
}

export const generateBlankBarcodes = async (count: number) => {
  const { data } = await request.post("/physical-donation/blank-barcodes/generate", { count })
  return data.data
}

export const listBlankBarcodes = async (filters: BlankBarcodeFilters): Promise<BlankBarcodeListResponse> => {
  const params = new URLSearchParams()
  if (filters.page) params.set("page", String(filters.page))
  if (filters.limit) params.set("limit", String(filters.limit))
  if (filters.status) params.set("status", filters.status)
  if (filters.batchId) params.set("batchId", filters.batchId)
  if (filters.search) params.set("search", filters.search)
  const { data } = await request.get(`/physical-donation/blank-barcodes?${params.toString()}`)
  return data
}

export const getBlankBarcode = async (serialNumber: string): Promise<BlankBarcode | null> => {
  const { data } = await request.get(`/physical-donation/blank-barcodes/${serialNumber}`)
  return data.data
}

export const assignBarcode = async (payload: { serialNumber: string; donationId: string; itemId: string }) => {
  const { data } = await request.post("/physical-donation/blank-barcodes/assign", payload)
  return data.data
}

export type PhysicalDonationDashboard = {
  totalDonations: number
  uniqueDonors: number
  totalItems: number
  byCategory: { category: string; itemCount: number; donationCount: number }[]
}

export const getPhysicalDashboard = async (filters?: { from?: string; to?: string }): Promise<PhysicalDonationDashboard> => {
  const params = new URLSearchParams()
  if (filters?.from) params.set("from", filters.from)
  if (filters?.to) params.set("to", filters.to)
  const { data } = await request.get(`/physical-donation/dashboard?${params.toString()}`)
  return data.data
}
