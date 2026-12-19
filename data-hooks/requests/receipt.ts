import request from "@/config/request"

export interface Receipt {
  id: string
  type: "CASH_DONATION" | "PHYSICAL_DONATION" | "SEVA_BOOKING" | "SHRINGAR"
  typeLabel: string
  receiptNumber: string
  date: string
  name: string
  phone: string
  amount: number
  paymentMethod: string
  staffName: string
  note: string
  createdAt: string
}

export interface ReceiptListResponse {
  receipts: Receipt[]
  total: number
  page: number
  limit: number
}

export const fetchReceipts = async (params: {
  type?: string
  search?: string
  from?: string
  to?: string
  page?: number
  limit?: number
}): Promise<ReceiptListResponse> => {
  const query = new URLSearchParams()
  if (params.type) query.set("type", params.type)
  if (params.search) query.set("search", params.search)
  if (params.from) query.set("from", params.from)
  if (params.to) query.set("to", params.to)
  if (params.page) query.set("page", String(params.page))
  if (params.limit) query.set("limit", String(params.limit))
  const { data } = await request.get(`/receipts?${query.toString()}`)
  return data
}
