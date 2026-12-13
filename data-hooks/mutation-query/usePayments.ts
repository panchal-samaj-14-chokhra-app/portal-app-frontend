import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import * as api from "@/data-hooks/requests/payments"

const KEYS = {
  onlineDashboard: ["online-pay-dashboard"],
  onlineList: ["online-pay-list"],
  posDashboard: ["pos-pay-dashboard"],
  posList: ["pos-pay-list"],
}

// ── Online Payments ──

export const useOnlineDashboard = () =>
  useQuery({ queryKey: KEYS.onlineDashboard, queryFn: api.getOnlineDashboard })

export const useOnlinePayments = (page = 1, filters?: {
  source?: string; paymentStatus?: string; settlementStatus?: string
  from?: string; to?: string; search?: string
}) =>
  useQuery({
    queryKey: [...KEYS.onlineList, page, filters],
    queryFn: () => api.listOnlinePayments({ page, ...filters }),
  })

export const useSettleOnline = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Parameters<typeof api.settleOnlinePayment>[1]) =>
      api.settleOnlinePayment(id, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEYS.onlineList }); qc.invalidateQueries({ queryKey: KEYS.onlineDashboard }) },
  })
}

export const useBulkSettleOnline = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.bulkSettleOnline,
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEYS.onlineList }); qc.invalidateQueries({ queryKey: KEYS.onlineDashboard }) },
  })
}

// ── POS Payments ──

export const usePosDashboard = () =>
  useQuery({ queryKey: KEYS.posDashboard, queryFn: api.getPosDashboard })

export const usePosPayments = (page = 1, filters?: {
  source?: string; settlementStatus?: string; from?: string; to?: string; search?: string
}) =>
  useQuery({
    queryKey: [...KEYS.posList, page, filters],
    queryFn: () => api.listPosPayments({ page, ...filters }),
  })

export const useRecordPos = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.recordPosPayment,
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEYS.posList }); qc.invalidateQueries({ queryKey: KEYS.posDashboard }) },
  })
}

export const useSettlePos = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Parameters<typeof api.settlePosPayment>[1]) =>
      api.settlePosPayment(id, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEYS.posList }); qc.invalidateQueries({ queryKey: KEYS.posDashboard }) },
  })
}

export const useBulkSettlePos = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.bulkSettlePos,
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEYS.posList }); qc.invalidateQueries({ queryKey: KEYS.posDashboard }) },
  })
}
