import request from "@/config/request"

export type ItemCategory = "PRECIOUS" | "CONSUMABLE" | "FIXED_ASSET" | "DOCUMENT"
export type SourceType = "PURCHASED" | "DONATED" | "TRANSFERRED" | "OPENING_STOCK" | "RETURNED"

export type ItemMaster = {
  id: string
  name: string
  category: ItemCategory
  materialType: string | null
  unit: string
  hsnCode: string | null
  description: string | null
  minStock: number | null
  isDurable: boolean
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export type StorageLocation = {
  id: string
  name: string
  type: string | null
  description: string | null
  barcodeCode: string | null
  parentId: string | null
  parent?: { id: string; name: string } | null
  children?: { id: string; name: string }[]
  isActive: boolean
  createdAt: string
}

export type LocationStatus = "pending" | "updated" | "approved" | "rejected"

export type InventoryInward = {
  id: string
  inwardNumber: string
  itemId: string
  sourceType: SourceType
  sourceId: string | null
  quantity: number
  unitPrice: number | null
  totalValue: number | null
  weight: number | null
  weightUnit: string | null
  purity: string | null
  locationId: string | null
  custodian: string | null
  condition: string
  barcodeSerial: string | null
  photoUrl: string | null
  note: string | null
  receivedDate: string
  staffId: string | null
  staffName: string | null
  status: InwardStatus
  verifiedBy: string | null
  verifiedAt: string | null
  approvedBy: string | null
  approvedAt: string | null
  locationStatus: LocationStatus | null
  locationUpdatedBy: string | null
  locationUpdatedAt: string | null
  locationApprovedBy: string | null
  locationApprovedAt: string | null
  createdAt: string
  item: ItemMaster
  location: StorageLocation | null
  asset?: { assetId: string; assetCode: string } | null
}

export type LocationPendingCounts = {
  pending: number
  updated: number
  approved: number
}

export type InventoryOutward = {
  id: string
  outwardNumber: string
  itemId: string
  quantity: number
  purpose: string
  issuedTo: string | null
  note: string | null
  outwardDate: string
  approvalRequired: boolean
  outwardStatus: string
  approvedBy: string | null
  approvedAt: string | null
  staffId: string | null
  staffName: string | null
  createdAt: string
  item: ItemMaster
}

export type InventoryConfig = {
  itemCategories: Record<string, string>
  sourceTypes: Record<string, string>
  units: Record<string, string>
  conditions: Record<string, string>
  outwardPurposes: Record<string, string>
  materialTypes: Record<string, Record<string, string>>
  purityOptions: Record<string, string[]>
}

export type PaginatedResponse<T> = {
  items: T[]
  total: number
  page: number
  limit: number
}

// Config
export const getInventoryConfig = async (): Promise<InventoryConfig> => {
  const { data } = await request.get("/inventory/config")
  return data.data
}

// Storage Locations
export const listLocations = async (): Promise<StorageLocation[]> => {
  const { data } = await request.get("/inventory/locations")
  return data.data
}

export const createLocation = async (payload: { name: string; type?: string; description?: string; parentId?: string }): Promise<StorageLocation> => {
  const { data } = await request.post("/inventory/locations", payload)
  return data.data
}

export const updateLocation = async (id: string, payload: Partial<{ name: string; type: string; description: string }>): Promise<StorageLocation> => {
  const { data } = await request.patch(`/inventory/locations/${id}`, payload)
  return data.data
}

export const deleteLocation = async (id: string): Promise<void> => {
  await request.delete(`/inventory/locations/${id}`)
}

export type LocationWithSummary = StorageLocation & {
  index: number
  entryCount: number
  totalQty: number
  totalValue: number
}

export type LocationDetailItem = {
  itemId: string
  itemName: string
  category: string
  unit: string
  totalQty: number
  totalValue: number
  entries: {
    id: string
    inwardNumber: string
    quantity: number
    condition: string
    custodian: string | null
    receivedDate: string
    sourceType: string
    note: string | null
  }[]
}

export type LocationDetail = {
  location: StorageLocation
  items: LocationDetailItem[]
  totalItems: number
  totalEntries: number
  totalValue: number
}

export const listLocationsWithSummary = async (): Promise<LocationWithSummary[]> => {
  const { data } = await request.get("/inventory/locations/summary")
  return data.data
}

export const getLocationDetail = async (id: string): Promise<LocationDetail> => {
  const { data } = await request.get(`/inventory/locations/${id}/detail`)
  return data.data
}

// Item Master
export const listItems = async (filters?: { category?: string; search?: string; page?: number; limit?: number }): Promise<PaginatedResponse<ItemMaster>> => {
  const params = new URLSearchParams()
  if (filters?.category) params.set("category", filters.category)
  if (filters?.search) params.set("search", filters.search)
  if (filters?.page) params.set("page", String(filters.page))
  if (filters?.limit) params.set("limit", String(filters.limit))
  const { data } = await request.get(`/inventory/items?${params.toString()}`)
  return data.data
}

export const createItem = async (payload: {
  name: string
  category: ItemCategory
  unit?: string
  hsnCode?: string
  description?: string
  minStock?: number
  isDurable?: boolean
}): Promise<ItemMaster> => {
  const { data } = await request.post("/inventory/items", payload)
  return data.data
}

export const updateItem = async (id: string, payload: Partial<ItemMaster>): Promise<ItemMaster> => {
  const { data } = await request.patch(`/inventory/items/${id}`, payload)
  return data.data
}

export const deleteItem = async (id: string): Promise<void> => {
  await request.delete(`/inventory/items/${id}`)
}

// Inward
export const listInward = async (filters?: { itemId?: string; sourceType?: string; locationId?: string; locationStatus?: string; q?: string; page?: number; limit?: number }): Promise<PaginatedResponse<InventoryInward>> => {
  const params = new URLSearchParams()
  if (filters?.itemId) params.set("itemId", filters.itemId)
  if (filters?.sourceType) params.set("sourceType", filters.sourceType)
  if (filters?.locationId) params.set("locationId", filters.locationId)
  if (filters?.locationStatus) params.set("locationStatus", filters.locationStatus)
  if (filters?.q) params.set("q", filters.q)
  if (filters?.page) params.set("page", String(filters.page))
  if (filters?.limit) params.set("limit", String(filters.limit))
  const { data } = await request.get(`/inventory/inward?${params.toString()}`)
  return data.data
}

export const createInward = async (payload: {
  itemId: string
  sourceType: SourceType
  sourceId?: string
  quantity?: number
  unitPrice?: number
  totalValue?: number
  weight?: number
  weightUnit?: string
  purity?: string
  locationId?: string
  custodian?: string
  condition?: string
  barcodeSerial?: string
  photoUrl?: string
  note?: string
  receivedDate?: string
}): Promise<InventoryInward> => {
  const { data } = await request.post("/inventory/inward", payload)
  return data.data
}

export const updateInward = async (id: string, payload: Partial<InventoryInward>): Promise<InventoryInward> => {
  const { data } = await request.patch(`/inventory/inward/${id}`, payload)
  return data.data
}

export const deleteInward = async (id: string): Promise<void> => {
  await request.delete(`/inventory/inward/${id}`)
}

// Outward
export const listOutward = async (filters?: { itemId?: string; purpose?: string; q?: string; page?: number; limit?: number }): Promise<PaginatedResponse<InventoryOutward>> => {
  const params = new URLSearchParams()
  if (filters?.itemId) params.set("itemId", filters.itemId)
  if (filters?.purpose) params.set("purpose", filters.purpose)
  if (filters?.q) params.set("q", filters.q)
  if (filters?.page) params.set("page", String(filters.page))
  if (filters?.limit) params.set("limit", String(filters.limit))
  const { data } = await request.get(`/inventory/outward?${params.toString()}`)
  return data.data
}

export const createOutward = async (payload: {
  itemId: string
  quantity: number
  purpose: string
  issuedTo?: string
  note?: string
  outwardDate?: string
}): Promise<InventoryOutward> => {
  const { data } = await request.post("/inventory/outward", payload)
  return data.data
}

export const deleteOutward = async (id: string): Promise<void> => {
  await request.delete(`/inventory/outward/${id}`)
}

export const approveOutward = async (id: string): Promise<InventoryOutward> => {
  const { data } = await request.patch(`/inventory/outward/${id}/approve`)
  return data.data
}

export const rejectOutward = async (id: string): Promise<InventoryOutward> => {
  const { data } = await request.patch(`/inventory/outward/${id}/reject`)
  return data.data
}

// Upload photo for inward entry
export const uploadInwardPhoto = async (inwardId: string, photo: File): Promise<InventoryInward> => {
  const form = new FormData()
  form.append("photo", photo)
  const { data } = await request.post(`/inventory/inward/${inwardId}/photo`, form, {
    headers: { "Content-Type": "multipart/form-data" },
  })
  return data.data
}

// Location Tracking
export const getLocationPendingCounts = async (): Promise<LocationPendingCounts> => {
  const { data } = await request.get("/inventory/inward/location-counts")
  return data.data
}

export const updateInwardLocation = async (id: string, locationId: string): Promise<InventoryInward> => {
  const { data } = await request.patch(`/inventory/inward/${id}/location`, { locationId })
  return data.data
}

export const approveInwardLocation = async (id: string): Promise<InventoryInward> => {
  const { data } = await request.patch(`/inventory/inward/${id}/location/approve`)
  return data.data
}

export const rejectInwardLocation = async (id: string): Promise<InventoryInward> => {
  const { data } = await request.patch(`/inventory/inward/${id}/location/reject`)
  return data.data
}

export const convertToAsset = async (id: string, category?: string) => {
  const { data } = await request.post(`/inventory/inward/${id}/convert-to-asset`, { category })
  return data.data
}

// Dashboard
export const getStockSummary = async () => {
  const { data } = await request.get("/inventory/dashboard")
  return data.data
}

// ── Scan ────────────────────────────────────────────────────────
export type ScanResult = {
  type: "location" | "inventory" | "asset" | "blank_barcode"
  data: any
}

export const scanBarcode = async (barcode: string): Promise<ScanResult> => {
  const { data } = await request.get(`/inventory/scan/${encodeURIComponent(barcode)}`)
  return data.data
}

// ── Stock Balance ───────────────────────────────────────────────
export type StockBalanceItem = {
  itemId: string
  itemName: string
  category: string
  materialType: string | null
  unit: string
  minStock: number
  inQty: number
  outQty: number
  balance: number
  totalWeight: number
  totalValue: number
  isLow: boolean
}

export const getStockBalance = async (filters?: { locationId?: string; category?: string }): Promise<StockBalanceItem[]> => {
  const params = new URLSearchParams()
  if (filters?.locationId) params.set("locationId", filters.locationId)
  if (filters?.category) params.set("category", filters.category)
  const { data } = await request.get(`/inventory/stock-balance?${params.toString()}`)
  return data.data
}

// ── Low Stock Alerts ────────────────────────────────────────────
export type LowStockAlert = {
  itemId: string
  itemName: string
  category: string
  unit: string
  minStock: number
  reorderLevel: number
  maxStock: number | null
  currentStock: number
  deficit: number
  severity: "critical" | "low" | "reorder"
}

export const getLowStockAlerts = async (): Promise<LowStockAlert[]> => {
  const { data } = await request.get("/inventory/low-stock-alerts")
  return data.data
}

// ── Transfers ───────────────────────────────────────────────────
export type InventoryTransfer = {
  id: string
  transferNumber: string
  inwardId: string
  itemId: string
  itemName: string
  quantity: number
  fromLocationId: string
  fromLocationName: string
  toLocationId: string
  toLocationName: string
  reason: string | null
  staffName: string | null
  transferDate: string
  createdAt: string
}

export const createTransfer = async (payload: {
  inwardId: string
  toLocationId: string
  quantity?: number
  reason?: string
}): Promise<InventoryTransfer> => {
  const { data } = await request.post("/inventory/transfers", payload)
  return data.data
}

export const listTransfers = async (filters?: { itemId?: string; locationId?: string; page?: number; limit?: number }): Promise<PaginatedResponse<InventoryTransfer>> => {
  const params = new URLSearchParams()
  if (filters?.itemId) params.set("itemId", filters.itemId)
  if (filters?.locationId) params.set("locationId", filters.locationId)
  if (filters?.page) params.set("page", String(filters.page))
  if (filters?.limit) params.set("limit", String(filters.limit))
  const { data } = await request.get(`/inventory/transfers?${params.toString()}`)
  return data.data
}

// ── Stock Audit ─────────────────────────────────────────────────
export type StockAuditItem = {
  id: string
  inwardId: string
  itemId: string
  itemName: string
  expectedQty: number
  foundQty: number
  status: "pending" | "found" | "missing" | "extra" | "damaged" | "quantity_mismatch"
  condition: string | null
  remarks: string | null
  scannedAt: string | null
  note: string | null
}

export type StockAudit = {
  id: string
  auditNumber: string
  locationId: string
  locationName: string
  status: "in_progress" | "completed"
  totalExpected: number
  totalFound: number
  totalMissing: number
  totalExtra: number
  totalDamaged: number
  note: string | null
  staffName: string | null
  completedAt: string | null
  createdAt: string
  items: StockAuditItem[]
}

export const createAudit = async (payload: { locationId: string; note?: string }): Promise<StockAudit> => {
  const { data } = await request.post("/inventory/audits", payload)
  return data.data
}

export const listAudits = async (filters?: { locationId?: string; status?: string; page?: number; limit?: number }): Promise<PaginatedResponse<StockAudit>> => {
  const params = new URLSearchParams()
  if (filters?.locationId) params.set("locationId", filters.locationId)
  if (filters?.status) params.set("status", filters.status)
  if (filters?.page) params.set("page", String(filters.page))
  if (filters?.limit) params.set("limit", String(filters.limit))
  const { data } = await request.get(`/inventory/audits?${params.toString()}`)
  return data.data
}

export const getAudit = async (id: string): Promise<StockAudit> => {
  const { data } = await request.get(`/inventory/audits/${id}`)
  return data.data
}

export const scanAuditItem = async (auditId: string, payload: { inwardId: string; foundQty?: number; note?: string; condition?: string; remarks?: string; status?: string }): Promise<StockAuditItem> => {
  const { data } = await request.post(`/inventory/audits/${auditId}/scan`, payload)
  return data.data
}

export const completeAudit = async (id: string): Promise<StockAudit> => {
  const { data } = await request.post(`/inventory/audits/${id}/complete`)
  return data.data
}

// ── Inward Approval Workflow ───────────────────────────────────
export type InwardStatus = "DRAFT" | "SUBMITTED" | "VERIFIED" | "APPROVED" | "STOCK_POSTED"

export const submitInward = async (id: string): Promise<InventoryInward> => {
  const { data } = await request.patch(`/inventory/inward/${id}/submit`)
  return data.data
}

export const verifyInward = async (id: string): Promise<InventoryInward> => {
  const { data } = await request.patch(`/inventory/inward/${id}/verify`)
  return data.data
}

export const approveInward = async (id: string): Promise<InventoryInward> => {
  const { data } = await request.patch(`/inventory/inward/${id}/approve`)
  return data.data
}

export const postInwardStock = async (id: string): Promise<InventoryInward> => {
  const { data } = await request.patch(`/inventory/inward/${id}/post-stock`)
  return data.data
}

// ── Inventory Ledger ───────────────────────────────────────────
export type InventoryLedger = {
  id: string
  itemId: string
  transactionType: string
  quantity: number
  balanceAfter: number
  locationId: string | null
  referenceId: string | null
  referenceNumber: string | null
  note: string | null
  staffId: string | null
  staffName: string | null
  createdAt: string
}

export const getItemLedger = async (itemId: string, filters?: { page?: number; limit?: number }): Promise<PaginatedResponse<InventoryLedger>> => {
  const params = new URLSearchParams()
  if (filters?.page) params.set("page", String(filters.page))
  if (filters?.limit) params.set("limit", String(filters.limit))
  const { data } = await request.get(`/inventory/ledger/${itemId}?${params.toString()}`)
  return data.data
}

// ── Document Register ──────────────────────────────────────────
export type DocumentRegister = {
  id: string
  docNumber: string
  title: string
  category: string
  description: string | null
  fileUrl: string | null
  documentNumber: string | null
  issuingAuthority: string | null
  locationId: string | null
  issueDate: string | null
  expiryDate: string | null
  reminderDays: number | null
  status: string
  note: string | null
  createdAt: string
  updatedAt: string
}

export const createDocument = async (payload: {
  title: string
  category: string
  description?: string
  fileUrl?: string
  documentNumber?: string
  issuingAuthority?: string
  locationId?: string
  issueDate?: string
  expiryDate?: string
  reminderDays?: number
  note?: string
}): Promise<DocumentRegister> => {
  const { data } = await request.post("/inventory/documents", payload)
  return data.data
}

export const listDocuments = async (filters?: { category?: string; status?: string; search?: string; page?: number; limit?: number }): Promise<PaginatedResponse<DocumentRegister>> => {
  const params = new URLSearchParams()
  if (filters?.category) params.set("category", filters.category)
  if (filters?.status) params.set("status", filters.status)
  if (filters?.search) params.set("search", filters.search)
  if (filters?.page) params.set("page", String(filters.page))
  if (filters?.limit) params.set("limit", String(filters.limit))
  const { data } = await request.get(`/inventory/documents?${params.toString()}`)
  return data.data
}

export const getDocument = async (id: string): Promise<DocumentRegister> => {
  const { data } = await request.get(`/inventory/documents/${id}`)
  return data.data
}

export const updateDocument = async (id: string, payload: Partial<DocumentRegister>): Promise<DocumentRegister> => {
  const { data } = await request.patch(`/inventory/documents/${id}`, payload)
  return data.data
}

export const deleteDocument = async (id: string): Promise<void> => {
  await request.delete(`/inventory/documents/${id}`)
}

export const getExpiringDocuments = async (days?: number): Promise<DocumentRegister[]> => {
  const params = days ? `?days=${days}` : ""
  const { data } = await request.get(`/inventory/documents/expiring${params}`)
  return data.data
}

export const getDocCategories = async (): Promise<Record<string, string>> => {
  const { data } = await request.get("/inventory/documents/categories")
  return data.data
}

// ── RBAC ───────────────────────────────────────────────────────
export type InventoryRole = "viewer" | "operator" | "verifier" | "approver" | "admin"

export type InventoryUser = {
  id: string
  fullName: string
  email: string
  inventoryRole: InventoryRole | null
  globalRole: string
}

export const getInventoryUsers = async (): Promise<InventoryUser[]> => {
  const { data } = await request.get("/inventory/rbac/users")
  return data.data
}

export const getInventoryRoles = async (): Promise<Record<string, string>> => {
  const { data } = await request.get("/inventory/rbac/roles")
  return data.data
}

export const setInventoryRole = async (userId: string, role: string | null): Promise<InventoryUser> => {
  const { data } = await request.patch(`/inventory/rbac/users/${userId}/role`, { role })
  return data.data
}
