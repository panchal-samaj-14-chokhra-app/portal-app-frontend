import request from "@/config/request"

export interface BankAccount {
  id: string
  accountName: string
  bankName: string
  accountNumber: string | null
  ifscCode: string | null
  branchName: string | null
  accountType: string
  openingBalance: number
  currentBalance: number
  isActive: boolean
  note: string | null
  createdAt: string
}

export interface BankTransaction {
  id: string
  accountId: string
  transactionDate: string
  type: "DEPOSIT" | "WITHDRAWAL"
  amount: number
  description: string | null
  referenceNumber: string | null
  category: string | null
  paymentMode: string | null
  balanceAfter: number
  staffName: string | null
  note: string | null
  createdAt: string
  accountName?: string
  bankName?: string
}

export interface BankDashboard {
  accounts: BankAccount[]
  totalBalance: number
  monthDeposits: number
  monthWithdrawals: number
  recentTransactions: BankTransaction[]
}

export const getBankDashboard = async (): Promise<BankDashboard> => {
  const { data } = await request.get("/bank/dashboard")
  return data.data
}

export const listAccounts = async (): Promise<BankAccount[]> => {
  const { data } = await request.get("/bank/accounts")
  return data.data
}

export const createAccount = async (body: Partial<BankAccount>) => {
  const { data } = await request.post("/bank/accounts", body)
  return data.data
}

export const updateAccount = async (id: string, body: Partial<BankAccount>) => {
  const { data } = await request.put(`/bank/accounts/${id}`, body)
  return data.data
}

export const deleteAccount = async (id: string) => {
  const { data } = await request.delete(`/bank/accounts/${id}`)
  return data
}

export const listTransactions = async (params: { accountId: string; page?: number; from?: string; to?: string }) => {
  const qs = new URLSearchParams()
  qs.set("accountId", params.accountId)
  if (params.page) qs.set("page", String(params.page))
  if (params.from) qs.set("from", params.from)
  if (params.to) qs.set("to", params.to)
  const { data } = await request.get(`/bank/transactions?${qs}`)
  return data as { transactions: BankTransaction[]; total: number; page: number; totalPages: number }
}

export const addTransaction = async (body: {
  accountId: string; type: "DEPOSIT" | "WITHDRAWAL"; amount: number
  description?: string; referenceNumber?: string; category?: string
  paymentMode?: string; transactionDate?: string; note?: string
}) => {
  const { data } = await request.post("/bank/transactions", body)
  return data.data
}

export const deleteTransaction = async (id: string) => {
  const { data } = await request.delete(`/bank/transactions/${id}`)
  return data
}
