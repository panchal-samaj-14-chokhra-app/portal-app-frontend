import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  listTransactions,
  getLedgerSummary,
  getDailySummary,
  getCategories,
  runBackfill,
  type LedgerFilters,
} from "@/data-hooks/requests/financial-ledger"

export const useLedgerTransactions = (filters: LedgerFilters) =>
  useQuery({
    queryKey: ["ledger-transactions", filters],
    queryFn: () => listTransactions(filters),
    staleTime: 0,
  })

export const useLedgerSummary = (params?: { from?: string; to?: string }) =>
  useQuery({
    queryKey: ["ledger-summary", params],
    queryFn: () => getLedgerSummary(params),
    staleTime: 0,
  })

export const useDailySummary = (params?: { from?: string; to?: string }) =>
  useQuery({
    queryKey: ["daily-summary", params],
    queryFn: () => getDailySummary(params),
    staleTime: 0,
  })

export const useLedgerCategories = () =>
  useQuery({
    queryKey: ["ledger-categories"],
    queryFn: getCategories,
    staleTime: 10 * 60 * 1000,
  })

export const useBackfill = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: runBackfill,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ledger-transactions"] })
      qc.invalidateQueries({ queryKey: ["ledger-summary"] })
      qc.invalidateQueries({ queryKey: ["daily-summary"] })
    },
  })
}
