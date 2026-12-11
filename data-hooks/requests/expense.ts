import request from "@/config/request"

export type ExpenseCategory =
  | "puja_samagri"
  | "flower_decoration"
  | "food_annakshetra"
  | "cleaning_maintenance"
  | "electricity_water"
  | "festival_expenses"
  | "office_expenses"
  | "transportation"
  | "construction_repair"
  | "salary_wages"
  | "miscellaneous"

export type PaymentMode = "CASH" | "UPI" | "BANK_TRANSFER" | "CHEQUE" | "DD" | "POS_CARD"

export type ExpenseStatus = "PENDING" | "APPROVED" | "REJECTED" | "PAID"

export type Expense = {
  id: string
  voucherNumber: string
  expenseDate: string
  category: string
  subcategory: string | null
  description: string | null
  amount: number
  vendorName: string | null
  vendorMobile: string | null
  paymentMode: string
  billNumber: string | null
  billPhotoUrl: string | null
  note: string | null
  status: string
  approvedBy: string | null
  approvedAt: string | null
  staffId: string | null
  purchaseType: string | null
  staffName: string | null
  createdAt: string
  updatedAt: string
}

export type ExpenseConfig = {
  categories: Record<string, string>
  paymentModes: Record<string, string>
  statuses: Record<string, string>
}

export type ExpenseListResponse = {
  expenses: Expense[]
  total: number
  page: number
  totalPages: number
  totalAmount: number
}

export type ExpenseFilters = {
  page?: number
  limit?: number
  category?: string
  status?: string
  paymentMode?: string
  from?: string
  to?: string
  search?: string
  createdBy?: string
  amountMin?: number
  amountMax?: number
}

export type ExpenseDashboardStats = {
  total: { count: number; amount: number }
  today: { count: number; amount: number }
  thisMonth: { count: number; amount: number }
  pending: { count: number; amount: number }
  approved: { count: number; amount: number }
  byCategory: { category: string; count: number; amount: number }[]
  byPaymentMode: { paymentMode: string; count: number; amount: number }[]
  recentExpenses: Expense[]
}

export const getExpenseConfig = async (): Promise<ExpenseConfig> => {
  const { data } = await request.get("/expenses/config")
  return data.data
}

export const createExpense = async (payload: {
  expenseDate?: string
  category: string
  subcategory?: string
  description?: string
  amount: number
  vendorName?: string
  vendorMobile?: string
  paymentMode?: string
  billNumber?: string
  billPhotoUrl?: string
  note?: string
  purchaseType?: string
  inventoryItemId?: string
  inventoryQty?: number
  maintenanceAssetId?: string
}): Promise<Expense> => {
  const { data } = await request.post("/expenses", payload)
  return data.data
}

export const uploadExpenseBillPhoto = async (expenseId: string, photo: File): Promise<Expense> => {
  const form = new FormData()
  form.append("photo", photo)
  const { data } = await request.post(`/expenses/${expenseId}/bill-photo`, form, {
    headers: { "Content-Type": "multipart/form-data" },
  })
  return data.data
}

export const getExpenseById = async (id: string): Promise<Expense> => {
  const { data } = await request.get(`/expenses/${id}`)
  return data.data
}

export const getExpenseByVoucher = async (voucherNumber: string): Promise<Expense> => {
  const { data } = await request.get(`/expenses/voucher/${encodeURIComponent(voucherNumber)}`)
  return data.data
}

export const listExpenses = async (filters: ExpenseFilters): Promise<ExpenseListResponse> => {
  const params = new URLSearchParams()
  if (filters.page) params.set("page", String(filters.page))
  if (filters.limit) params.set("limit", String(filters.limit))
  if (filters.category) params.set("category", filters.category)
  if (filters.status) params.set("status", filters.status)
  if (filters.paymentMode) params.set("paymentMode", filters.paymentMode)
  if (filters.from) params.set("from", filters.from)
  if (filters.to) params.set("to", filters.to)
  if (filters.search) params.set("search", filters.search)
  if (filters.createdBy) params.set("createdBy", filters.createdBy)
  if (filters.amountMin) params.set("amountMin", String(filters.amountMin))
  if (filters.amountMax) params.set("amountMax", String(filters.amountMax))
  const { data } = await request.get(`/expenses/list?${params.toString()}`)
  return data.data
}

export const updateExpenseStatus = async (
  id: string,
  status: ExpenseStatus
): Promise<Expense> => {
  const { data } = await request.patch(`/expenses/${id}/status`, { status })
  return data.data
}

export const updateExpense = async (
  id: string,
  payload: Partial<{
    category: string
    subcategory: string
    description: string
    amount: number
    vendorName: string
    vendorMobile: string
    paymentMode: string
    billNumber: string
    billPhotoUrl: string
    note: string
    expenseDate: string
  }>
): Promise<Expense> => {
  const { data } = await request.patch(`/expenses/${id}`, payload)
  return data.data
}

export const deleteExpense = async (id: string): Promise<void> => {
  await request.delete(`/expenses/${id}`)
}

export const getExpenseDashboard = async (
  filters?: { from?: string; to?: string }
): Promise<ExpenseDashboardStats> => {
  const params = new URLSearchParams()
  if (filters?.from) params.set("from", filters.from)
  if (filters?.to) params.set("to", filters.to)
  const { data } = await request.get(`/expenses/dashboard?${params.toString()}`)
  return data.data
}
