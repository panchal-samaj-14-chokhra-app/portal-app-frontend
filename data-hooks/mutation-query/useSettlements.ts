import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  getSettlementDashboard, getSettlementList, getSettlementDetail,
  generateSettlements, markSettled, getSettlementReport,
} from "@/data-hooks/requests/settlements"

export const useSettlementDashboard = () =>
  useQuery({ queryKey: ["settlement-dashboard"], queryFn: getSettlementDashboard, staleTime: 30_000 })

export const useSettlementList = (params: { page?: number; limit?: number; channel?: string; status?: string; from?: string; to?: string }) =>
  useQuery({ queryKey: ["settlement-list", params], queryFn: () => getSettlementList(params), staleTime: 15_000 })

export const useSettlementDetail = (id: string | null) =>
  useQuery({ queryKey: ["settlement-detail", id], queryFn: () => getSettlementDetail(id!), enabled: !!id, staleTime: 10_000 })

export const useSettlementReport = (params: { from?: string; to?: string }) =>
  useQuery({ queryKey: ["settlement-report", params], queryFn: () => getSettlementReport(params), staleTime: 60_000 })

export const useGenerateSettlements = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (date: string) => generateSettlements(date),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["settlement-dashboard"] })
      qc.invalidateQueries({ queryKey: ["settlement-list"] })
    },
  })
}

export const useMarkSettled = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; actualAmount: number; utrNumber?: string; remarks?: string; settledAt?: string }) =>
      markSettled(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["settlement-dashboard"] })
      qc.invalidateQueries({ queryKey: ["settlement-list"] })
      qc.invalidateQueries({ queryKey: ["settlement-detail"] })
    },
  })
}
