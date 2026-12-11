import request from "@/config/request"

export type CashDonationPurpose = "general" | "construction" | "maintenance" | "mata_charan" | "puja" | "navratri" | "bhog" | "anna_kshetra" | "gau_seva" | "other"

export type Denominations = {
  notes: Record<string, number>
  coins: Record<string, number>
}

export type PaymentMethod = "CASH" | "UPI" | "POS" | "CHEQUE" | "DD"

export type CashDonation = {
  id: string
  receiptNumber: string
  donorName: string
  donorPhone: string | null
  donorAddress: string | null
  donationDate: string
  purpose: CashDonationPurpose
  customPurpose: string | null
  denominations: Denominations
  totalNotes: number
  totalCoins: number
  totalAmount: number
  paymentMethod: PaymentMethod
  transactionRef: string | null
  countedBy: string | null
  verifiedBy: string | null
  staffId: string | null
  staffName: string | null
  note: string | null
  createdAt: string
  updatedAt: string
}

export type CashDonationConfig = {
  purposes: Record<string, string>
  paymentMethods: Record<string, string>
  noteDenominations: number[]
  coinDenominations: number[]
}

export type CashDonationListResponse = {
  donations: CashDonation[]
  total: number
  page: number
  totalPages: number
}

export type CashDonationFilters = {
  page?: number
  limit?: number
  search?: string
  purpose?: string
  from?: string
  to?: string
  staffId?: string
}

export type Collector = {
  staffId: string
  staffName: string
}

export type CashDashboardStats = {
  totalAmount: number
  totalDonations: number
  byPurpose: { purpose: string; total: number; count: number }[]
  byPaymentMethod: { paymentMethod: string; total: number; count: number }[]
}

export const getCashConfig = async (): Promise<CashDonationConfig> => {
  const { data } = await request.get("/cash-donation/config")
  return data
}

export const createCashDonation = async (payload: {
  donorName: string
  donorPhone?: string
  donorAddress?: string
  donationDate?: string
  purpose: string
  customPurpose?: string
  denominations?: Denominations
  amount?: number
  paymentMethod?: PaymentMethod
  transactionRef?: string
  countedBy?: string
  verifiedBy?: string
  note?: string
}): Promise<CashDonation> => {
  const { data } = await request.post("/cash-donation", payload)
  return data.data
}

export const getCashDonationById = async (id: string): Promise<CashDonation> => {
  const { data } = await request.get(`/cash-donation/${id}`)
  return data.data
}

export const getCashDonationByReceipt = async (receiptNumber: string): Promise<CashDonation> => {
  const { data } = await request.get(`/cash-donation/receipt/${receiptNumber}`)
  return data.data
}

export const listCashDonations = async (filters: CashDonationFilters): Promise<CashDonationListResponse> => {
  const params = new URLSearchParams()
  if (filters.page) params.set("page", String(filters.page))
  if (filters.limit) params.set("limit", String(filters.limit))
  if (filters.search) params.set("search", filters.search)
  if (filters.purpose) params.set("purpose", filters.purpose)
  if (filters.from) params.set("from", filters.from)
  if (filters.to) params.set("to", filters.to)
  if (filters.staffId) params.set("staffId", filters.staffId)
  const { data } = await request.get(`/cash-donation/list?${params.toString()}`)
  return data
}

export const getCollectors = async (): Promise<Collector[]> => {
  const { data } = await request.get("/cash-donation/collectors")
  return data.data
}

export const getCashDashboard = async (filters?: { from?: string; to?: string }): Promise<CashDashboardStats> => {
  const params = new URLSearchParams()
  if (filters?.from) params.set("from", filters.from)
  if (filters?.to) params.set("to", filters.to)
  const { data } = await request.get(`/cash-donation/dashboard?${params.toString()}`)
  return data.data
}
