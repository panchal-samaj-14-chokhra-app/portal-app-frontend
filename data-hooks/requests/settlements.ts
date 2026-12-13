import request from "@/config/request"

export interface Settlement {
  id: string
  channel: "POS" | "CASHFREE"
  settlementDate: string
  transactionCount: number
  expectedAmount: number
  actualAmount: number | null
  fees: number | null
  feePercent: number | null
  utrNumber: string | null
  status: "PENDING" | "SETTLED" | "MISMATCH"
  settledAt: string | null
  remarks: string | null
  createdBy: string | null
  settledBy: string | null
  createdAt: string
  _count?: { transactions: number }
}

export interface SettlementTransaction {
  id: string
  settlementId: string
  transactionId: string
  amount: number
  source: string | null
  sourceId: string | null
  ledger?: {
    id: string
    category: string
    description: string | null
    amount: number
    paymentMode: string | null
    donorName: string | null
    transactionDate: string
  }
}

export interface SettlementDetail extends Settlement {
  transactions: SettlementTransaction[]
}

export interface SettlementDashboard {
  pending: { count: number; amount: number }
  settledThisWeek: { count: number; amount: number }
  avgFeePercent: number
  mismatchCount: number
  recentPending: Settlement[]
}

export interface SettlementListResponse {
  settlements: Settlement[]
  total: number
  page: number
  totalPages: number
}

export interface SettlementReport {
  [channel: string]: {
    total: number
    settled: number
    pending: number
    mismatch: number
    expected: number
    actual: number
    fees: number
  }
}

export const getSettlementDashboard = async (): Promise<SettlementDashboard> => {
  const { data } = await request.get("/settlements/dashboard")
  return data.data
}

export const getSettlementList = async (params: {
  page?: number; limit?: number; channel?: string; status?: string; from?: string; to?: string
}): Promise<SettlementListResponse> => {
  const { data } = await request.get("/settlements/list", { params })
  return data.data
}

export const getSettlementDetail = async (id: string): Promise<SettlementDetail> => {
  const { data } = await request.get(`/settlements/${id}`)
  return data.data
}

export const generateSettlements = async (date: string) => {
  const { data } = await request.post("/settlements/generate", { date })
  return data.data
}

export const markSettled = async (id: string, body: {
  actualAmount: number; utrNumber?: string; remarks?: string; settledAt?: string
}) => {
  const { data } = await request.put(`/settlements/${id}/settle`, body)
  return data.data
}

export const getSettlementReport = async (params: { from?: string; to?: string }): Promise<SettlementReport> => {
  const { data } = await request.get("/settlements/report", { params })
  return data.data
}
