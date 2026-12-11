import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  listTransactions,
  getLedgerSummary,
  getDailySummary,
  getCategories,
  getCashBook,
  setOpeningBalance,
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

export const useCashBook = (params?: { from?: string; to?: string }) =>
  useQuery({
    queryKey: ["cash-book", params],
    queryFn: () => getCashBook(params),
    staleTime: 0,
  })

export const useSetOpeningBalance = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: setOpeningBalance,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cash-book"] })
      qc.invalidateQueries({ queryKey: ["ledger-summary"] })
    },
  })
}

export const useBackfill = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: runBackfill,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ledger-transactions"] })
      qc.invalidateQueries({ queryKey: ["ledger-summary"] })
      qc.invalidateQueries({ queryKey: ["daily-summary"] })
      qc.invalidateQueries({ queryKey: ["cash-book"] })
    },
  })
}
