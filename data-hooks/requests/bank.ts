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
  openingDate: string | null
  accountStatus: string
  signatories: string | null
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
  linkedVoucherId: string | null
  linkedType: string | null
  txStatus: string
  isReversed: boolean
  reversalId: string | null
  transferId: string | null
  createdAt: string
  accountName?: string
  bankName?: string
}

export interface BankCheque {
  id: string
  accountId: string
  chequeNumber: string
  chequeDate: string
  amount: number
  direction: "ISSUED" | "RECEIVED"
  partyName: string | null
  purpose: string | null
  status: "PENDING" | "CLEARED" | "BOUNCED" | "CANCELLED"
  clearanceDate: string | null
  bounceDate: string | null
  bounceReason: string | null
  linkedTransactionId: string | null
  note: string | null
  staffName: string | null
  createdAt: string
  accountName?: string
  bankName?: string
}

export interface BankTransfer {
  id: string
  fromAccountId: string
  toAccountId: string
  amount: number
  transferDate: string
  referenceNumber: string | null
  description: string | null
  status: string
  staffName: string | null
  note: string | null
  createdAt: string
  fromAccountName?: string
  fromBankName?: string
  toAccountName?: string
  toBankName?: string
}

export interface BankDashboard {
  accounts: BankAccount[]
  totalBalance: number
  monthDeposits: number
  monthWithdrawals: number
  monthDepositCount: number
  monthWithdrawalCount: number
  todayDeposits: number
  todayWithdrawals: number
  pendingChequeCount: number
  pendingChequeAmount: number
  recentTransactions: BankTransaction[]
}

export interface AccountReport {
  account: BankAccount
  transactions: BankTransaction[]
  summary: { type: string; category: string; total: number; count: number }[]
  totalDeposits: number
  totalWithdrawals: number
  netChange: number
  transactionCount: number
}

// ── Dashboard ──

export const getBankDashboard = async (): Promise<BankDashboard> => {
  const { data } = await request.get("/bank/dashboard")
  return data.data
}

// ── Accounts ──

export const listAccounts = async (): Promise<BankAccount[]> => {
  const { data } = await request.get("/bank/accounts")
  return data.data
}

export const getAccount = async (id: string): Promise<BankAccount> => {
  const { data } = await request.get(`/bank/accounts/${id}`)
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

// ── Transactions ──

export const listTransactions = async (params: {
  accountId?: string; page?: number; from?: string; to?: string
  type?: string; category?: string; allAccounts?: boolean
}) => {
  const qs = new URLSearchParams()
  if (params.accountId) qs.set("accountId", params.accountId)
  if (params.page) qs.set("page", String(params.page))
  if (params.from) qs.set("from", params.from)
  if (params.to) qs.set("to", params.to)
  if (params.type) qs.set("type", params.type)
  if (params.category) qs.set("category", params.category)
  if (params.allAccounts) qs.set("allAccounts", "true")
  const { data } = await request.get(`/bank/transactions?${qs}`)
  return data as { transactions: BankTransaction[]; total: number; page: number; totalPages: number }
}

export const addTransaction = async (body: {
  accountId: string; type: "DEPOSIT" | "WITHDRAWAL"; amount: number
  description?: string; referenceNumber?: string; category?: string
  paymentMode?: string; transactionDate?: string; note?: string
  linkedVoucherId?: string; linkedType?: string
}) => {
  const { data } = await request.post("/bank/transactions", body)
  return data.data
}

export const reverseTransaction = async (id: string, reason?: string) => {
  const { data } = await request.post(`/bank/transactions/${id}/reverse`, { reason })
  return data.data
}

export const deleteTransaction = async (id: string) => {
  const { data } = await request.delete(`/bank/transactions/${id}`)
  return data
}

// ── Fund Transfers ──

export const listTransfers = async (params: { page?: number; from?: string; to?: string }) => {
  const qs = new URLSearchParams()
  if (params.page) qs.set("page", String(params.page))
  if (params.from) qs.set("from", params.from)
  if (params.to) qs.set("to", params.to)
  const { data } = await request.get(`/bank/transfers?${qs}`)
  return data as { transfers: BankTransfer[]; total: number; page: number; totalPages: number }
}

export const createTransfer = async (body: {
  fromAccountId: string; toAccountId: string; amount: number
  transferDate?: string; referenceNumber?: string; description?: string; note?: string
}) => {
  const { data } = await request.post("/bank/transfers", body)
  return data.data
}

// ── Cheques ──

export const listCheques = async (params: { accountId?: string; status?: string; direction?: string; page?: number }) => {
  const qs = new URLSearchParams()
  if (params.accountId) qs.set("accountId", params.accountId)
  if (params.status) qs.set("status", params.status)
  if (params.direction) qs.set("direction", params.direction)
  if (params.page) qs.set("page", String(params.page))
  const { data } = await request.get(`/bank/cheques?${qs}`)
  return data as { cheques: BankCheque[]; total: number; page: number; totalPages: number }
}

export const createCheque = async (body: {
  accountId: string; chequeNumber: string; amount: number
  chequeDate?: string; direction?: string; partyName?: string; purpose?: string; note?: string
}) => {
  const { data } = await request.post("/bank/cheques", body)
  return data.data
}

export const updateChequeStatus = async (id: string, body: {
  status: string; clearanceDate?: string; bounceDate?: string; bounceReason?: string
}) => {
  const { data } = await request.put(`/bank/cheques/${id}/status`, body)
  return data.data
}

// ── Reports ──

export const getAccountReport = async (accountId: string, from?: string, to?: string): Promise<AccountReport> => {
  const qs = new URLSearchParams()
  if (from) qs.set("from", from)
  if (to) qs.set("to", to)
  const { data } = await request.get(`/bank/reports/${accountId}?${qs}`)
  return data.data
}
