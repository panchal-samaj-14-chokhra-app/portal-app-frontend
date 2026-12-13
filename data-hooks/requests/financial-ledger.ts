import request from "@/config/request"

export type TransactionType = "INCOME" | "EXPENSE"

export type TransactionCategory =
  | "CASH_DONATION"
  | "DONATION_BOX"
  | "ONLINE_DONATION"
  | "SEVA_BOOKING"
  | "SHRINGAR_BOOKING"
  | "ESTORE_SALE"
  | "EXPENSE"
  | "BANK_DEPOSIT"
  | "BANK_WITHDRAWAL"

export type FinancialTransaction = {
  id: string
  transactionDate: string
  type: TransactionType
  category: string
  subcategory: string | null
  amount: number
  description: string | null
  referenceId: string | null
  referenceType: string | null
  receiptNumber: string | null
  voucherNumber: string | null
  paymentMode: string | null
  donorName: string | null
  vendorName: string | null
  staffId: string | null
  staffName: string | null
  note: string | null
  createdAt: string
}

export type LedgerListResponse = {
  transactions: FinancialTransaction[]
  total: number
  page: number
  totalPages: number
}

export type LedgerFilters = {
  page?: number
  limit?: number
  type?: string
  category?: string
  paymentMode?: string
  from?: string
  to?: string
  search?: string
}

export type CategoryBreakdown = {
  category: string
  label: string
  count: number
  total: number
}

export type PaymentBreakdown = {
  paymentMode: string
  type: string
  total: number
}

export type LedgerSummary = {
  totalIncome: number
  totalExpense: number
  netBalance: number
  incomeByCategory: CategoryBreakdown[]
  expenseByCategory: CategoryBreakdown[]
  byPaymentMode: PaymentBreakdown[]
}

export type DailySummaryItem = {
  date: string
  income: number
  expense: number
  incomeCount: number
  expenseCount: number
}

export const listTransactions = async (filters: LedgerFilters): Promise<LedgerListResponse> => {
  const params = new URLSearchParams()
  if (filters.page) params.set("page", String(filters.page))
  if (filters.limit) params.set("limit", String(filters.limit))
  if (filters.type) params.set("type", filters.type)
  if (filters.category) params.set("category", filters.category)
  if (filters.paymentMode) params.set("paymentMode", filters.paymentMode)
  if (filters.from) params.set("from", filters.from)
  if (filters.to) params.set("to", filters.to)
  if (filters.search) params.set("search", filters.search)
  const { data } = await request.get(`/financial-ledger/list?${params.toString()}`)
  return data.data
}

export const getLedgerSummary = async (filters?: { from?: string; to?: string }): Promise<LedgerSummary> => {
  const params = new URLSearchParams()
  if (filters?.from) params.set("from", filters.from)
  if (filters?.to) params.set("to", filters.to)
  const { data } = await request.get(`/financial-ledger/summary?${params.toString()}`)
  return data.data
}

export const getDailySummary = async (filters?: { from?: string; to?: string }): Promise<DailySummaryItem[]> => {
  const params = new URLSearchParams()
  if (filters?.from) params.set("from", filters.from)
  if (filters?.to) params.set("to", filters.to)
  const { data } = await request.get(`/financial-ledger/daily-summary?${params.toString()}`)
  return data.data
}

export const getCategories = async (): Promise<Record<string, string>> => {
  const { data } = await request.get("/financial-ledger/categories")
  return data.data
}

export type CashBookDay = {
  date: string
  openingBalance: number
  closingBalance: number
  openingCash: number
  closingCash: number
  openingBank: number
  closingBank: number
  income: number
  expense: number
  cashIncome: number
  cashExpense: number
  bankIncome: number
  bankExpense: number
  transactions: FinancialTransaction[]
}

export type CashBookResponse = {
  openingBalance: number
  closingBalance: number
  openingCash: number
  closingCash: number
  openingBank: number
  closingBank: number
  cash: { income: number; expense: number; net: number }
  bank: { income: number; expense: number; net: number }
  totalIncome: number
  totalExpense: number
  days: CashBookDay[]
}

export const getCashBook = async (filters?: { from?: string; to?: string }): Promise<CashBookResponse> => {
  const params = new URLSearchParams()
  if (filters?.from) params.set("from", filters.from)
  if (filters?.to) params.set("to", filters.to)
  const { data } = await request.get(`/financial-ledger/cash-book?${params.toString()}`)
  return data.data
}

export const setOpeningBalance = async (payload: { amount: number; date?: string }): Promise<{ success: boolean }> => {
  const { data } = await request.post("/financial-ledger/opening-balance", payload)
  return data.data
}

export const runBackfill = async (): Promise<{ inserted: number }> => {
  const { data } = await request.post("/financial-ledger/backfill")
  return data.data
}
