import request from "@/config/request"

// ══════════════════════════════════════════
// ── Online Payment Types ──
// ══════════════════════════════════════════

export interface OnlinePayment {
  id: string
  orderId: string
  gatewayPaymentId: string | null
  gatewayName: string
  source: string
  sourceId: string | null
  amount: number
  currency: string
  customerName: string | null
  customerPhone: string | null
  customerEmail: string | null
  paymentMethod: string | null
  paymentStatus: string
  paidAt: string | null
  settlementStatus: string
  settlementDate: string | null
  settlementAmount: number | null
  settlementRef: string | null
  gatewayCharges: number | null
  bankAccountId: string | null
  createdAt: string
}

export interface OnlineDashboard {
  totalCollection: number
  totalCount: number
  monthCollection: number
  monthCount: number
  todayCollection: number
  todayCount: number
  pendingSettlementAmount: number
  pendingSettlementCount: number
  totalSettled: number
  totalGatewayCharges: number
  bySource: { source: string; total: number; count: number }[]
  byMethod: { method: string; total: number; count: number }[]
  recentTransactions: OnlinePayment[]
}

// ══════════════════════════════════════════
// ── POS Payment Types ──
// ══════════════════════════════════════════

export interface PosPayment {
  id: string
  transactionDate: string
  source: string
  sourceId: string | null
  amount: number
  cardType: string | null
  cardNetwork: string | null
  cardLastFour: string | null
  terminalId: string | null
  approvalCode: string | null
  rrn: string | null
  batchNumber: string | null
  invoiceNumber: string | null
  customerName: string | null
  customerPhone: string | null
  paymentStatus: string
  settlementStatus: string
  settlementDate: string | null
  settlementAmount: number | null
  settlementRef: string | null
  posCharges: number | null
  bankAccountId: string | null
  staffName: string | null
  createdAt: string
}

export interface PosDashboard {
  totalCollection: number
  totalCount: number
  monthCollection: number
  monthCount: number
  todayCollection: number
  todayCount: number
  pendingSettlementAmount: number
  pendingSettlementCount: number
  totalSettled: number
  totalPosCharges: number
  bySource: { source: string; total: number; count: number }[]
  byCard: { network: string; total: number; count: number }[]
  recentTransactions: PosPayment[]
}

// ══════════════════════════════════════════
// ── Online Payment APIs ──
// ══════════════════════════════════════════

export const getOnlineDashboard = async (): Promise<OnlineDashboard> => {
  const { data } = await request.get("/payments/online/dashboard")
  return data.data
}

export const listOnlinePayments = async (params: {
  page?: number; source?: string; paymentStatus?: string
  settlementStatus?: string; from?: string; to?: string; search?: string
}) => {
  const qs = new URLSearchParams()
  if (params.page) qs.set("page", String(params.page))
  if (params.source) qs.set("source", params.source)
  if (params.paymentStatus) qs.set("paymentStatus", params.paymentStatus)
  if (params.settlementStatus) qs.set("settlementStatus", params.settlementStatus)
  if (params.from) qs.set("from", params.from)
  if (params.to) qs.set("to", params.to)
  if (params.search) qs.set("search", params.search)
  const { data } = await request.get(`/payments/online/transactions?${qs}`)
  return data as { transactions: OnlinePayment[]; total: number; page: number; totalPages: number }
}

export const settleOnlinePayment = async (id: string, body: {
  settlementStatus?: string; settlementDate?: string; settlementAmount?: number
  settlementRef?: string; gatewayCharges?: number; bankAccountId?: string
}) => {
  const { data } = await request.put(`/payments/online/transactions/${id}/settlement`, body)
  return data.data
}

export const bulkSettleOnline = async (body: {
  ids: string[]; settlementStatus?: string; settlementDate?: string; settlementAmount?: number
  settlementRef?: string; gatewayCharges?: number; bankAccountId?: string
}) => {
  const { data } = await request.post("/payments/online/bulk-settlement", body)
  return data.data
}

// ══════════════════════════════════════════
// ── POS Payment APIs ──
// ══════════════════════════════════════════

export const getPosDashboard = async (): Promise<PosDashboard> => {
  const { data } = await request.get("/payments/pos/dashboard")
  return data.data
}

export const listPosPayments = async (params: {
  page?: number; source?: string; settlementStatus?: string; from?: string; to?: string; search?: string
}) => {
  const qs = new URLSearchParams()
  if (params.page) qs.set("page", String(params.page))
  if (params.source) qs.set("source", params.source)
  if (params.settlementStatus) qs.set("settlementStatus", params.settlementStatus)
  if (params.from) qs.set("from", params.from)
  if (params.to) qs.set("to", params.to)
  if (params.search) qs.set("search", params.search)
  const { data } = await request.get(`/payments/pos/transactions?${qs}`)
  return data as { transactions: PosPayment[]; total: number; page: number; totalPages: number }
}

export const recordPosPayment = async (body: {
  source: string; amount: number; transactionDate?: string
  cardType?: string; cardNetwork?: string; cardLastFour?: string
  terminalId?: string; approvalCode?: string; rrn?: string
  batchNumber?: string; invoiceNumber?: string
  customerName?: string; customerPhone?: string; note?: string
}) => {
  const { data } = await request.post("/payments/pos/transactions", body)
  return data.data
}

export const settlePosPayment = async (id: string, body: {
  settlementStatus?: string; settlementDate?: string; settlementAmount?: number
  settlementRef?: string; posCharges?: number; bankAccountId?: string
}) => {
  const { data } = await request.put(`/payments/pos/transactions/${id}/settlement`, body)
  return data.data
}

export const bulkSettlePos = async (body: {
  ids: string[]; settlementStatus?: string; settlementDate?: string; settlementAmount?: number
  settlementRef?: string; posCharges?: number; bankAccountId?: string
}) => {
  const { data } = await request.post("/payments/pos/bulk-settlement", body)
  return data.data
}
