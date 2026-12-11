import request from "@/config/request"

export type POStatus = "DRAFT" | "PENDING_APPROVAL" | "APPROVED" | "ORDERED" | "RECEIVED" | "PARTIALLY_RECEIVED" | "CANCELLED"

export type PurchaseOrderItem = {
  id: string
  itemId: string
  quantity: number
  unitPrice: number
  totalPrice: number
  receivedQty: number
  note: string | null
  item: { id: string; name: string; unit: string }
}

export type GoodsReceiptItem = {
  id: string
  itemId: string
  quantity: number
  condition: string
  locationId: string | null
  item: { id: string; name: string }
}

export type GoodsReceipt = {
  id: string
  grnNumber: string
  poId: string
  receivedDate: string
  receivedBy: string | null
  invoiceNumber: string | null
  invoiceAmount: number | null
  items: GoodsReceiptItem[]
  createdAt: string
}

export type PurchaseOrder = {
  id: string
  poNumber: string
  orderDate: string
  vendorName: string
  vendorPhone: string | null
  vendorAddress: string | null
  expectedDate: string | null
  status: POStatus
  totalAmount: number
  note: string | null
  approvedBy: string | null
  staffName: string | null
  createdAt: string
  items: PurchaseOrderItem[]
  receipts: GoodsReceipt[]
}

export type POConfig = { statuses: Record<string, string> }

export const getPOConfig = async (): Promise<POConfig> => {
  const { data } = await request.get("/purchase-orders/config")
  return data.data
}

export const createPO = async (payload: {
  vendorName: string
  vendorPhone?: string
  vendorAddress?: string
  expectedDate?: string
  note?: string
  items: { itemId: string; quantity: number; unitPrice: number; note?: string }[]
}): Promise<PurchaseOrder> => {
  const { data } = await request.post("/purchase-orders", payload)
  return data.data
}

export const listPOs = async (filters?: { status?: string; search?: string; page?: number; limit?: number }) => {
  const params = new URLSearchParams()
  if (filters?.status) params.set("status", filters.status)
  if (filters?.search) params.set("search", filters.search)
  if (filters?.page) params.set("page", String(filters.page))
  if (filters?.limit) params.set("limit", String(filters.limit))
  const { data } = await request.get(`/purchase-orders/list?${params}`)
  return data.data as { orders: PurchaseOrder[]; total: number; page: number; limit: number }
}

export const getPO = async (id: string): Promise<PurchaseOrder> => {
  const { data } = await request.get(`/purchase-orders/${id}`)
  return data.data
}

export const updatePOStatus = async (id: string, status: POStatus): Promise<PurchaseOrder> => {
  const { data } = await request.patch(`/purchase-orders/${id}/status`, { status })
  return data.data
}

export const deletePO = async (id: string): Promise<void> => {
  await request.delete(`/purchase-orders/${id}`)
}

export const createGoodsReceipt = async (payload: {
  poId: string
  receivedBy?: string
  note?: string
  invoiceNumber?: string
  invoiceAmount?: number
  items: { itemId: string; quantity: number; condition?: string; locationId?: string }[]
}): Promise<GoodsReceipt> => {
  const { data } = await request.post("/purchase-orders/receipt", payload)
  return data.data
}
