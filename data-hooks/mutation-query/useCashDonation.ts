import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  getCashConfig,
  createCashDonation,
  listCashDonations,
  getCashDonationById,
  getCashDashboard,
  getCollectors,
  type CashDonationFilters,
} from "@/data-hooks/requests/cash-donation"

export const useCashConfig = () =>
  useQuery({
    queryKey: ["cash-donation-config"],
    queryFn: getCashConfig,
    staleTime: 5 * 60 * 1000,
  })

export const useCreateCashDonation = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: createCashDonation,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["cash-donations"] }),
  })
}

export const useCashDonationList = (filters: CashDonationFilters) =>
  useQuery({
    queryKey: ["cash-donations", filters],
    queryFn: () => listCashDonations(filters),
    staleTime: 30 * 1000,
  })

export const useCashDonationDetail = (id: string | null) =>
  useQuery({
    queryKey: ["cash-donation", id],
    queryFn: () => getCashDonationById(id!),
    enabled: !!id,
  })

export const useCollectors = () =>
  useQuery({
    queryKey: ["cash-donation-collectors"],
    queryFn: getCollectors,
    staleTime: 5 * 60 * 1000,
  })

export const useCashDashboard = (filters?: { from?: string; to?: string }) =>
  useQuery({
    queryKey: ["cash-dashboard", filters],
    queryFn: () => getCashDashboard(filters),
    staleTime: 60 * 1000,
  })
