import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  getServices,
  lookupDevotee,
  createBooking,
  getBooking,
  listBookings,
  updatePaymentStatus,
  cancelBooking,
  getDashboard,
  type BookingFilters,
  type DevoteeInfo,
} from "@/data-hooks/requests/seva-counter"

export const useSevaServices = () =>
  useQuery({
    queryKey: ["seva-services"],
    queryFn: getServices,
    staleTime: 5 * 60 * 1000,
  })

export const useDevoteeLookup = (phone: string) =>
  useQuery({
    queryKey: ["devotee-lookup", phone],
    queryFn: () => lookupDevotee(phone),
    enabled: phone.replace(/\D/g, "").length >= 10,
    staleTime: 30 * 1000,
  })

export const useSevaBooking = (id: string) =>
  useQuery({
    queryKey: ["seva-booking", id],
    queryFn: () => getBooking(id),
    enabled: !!id,
    staleTime: 0,
  })

export const useSevaBookings = (filters: BookingFilters) =>
  useQuery({
    queryKey: ["seva-bookings", filters],
    queryFn: () => listBookings(filters),
    staleTime: 0,
  })

export const useSevaDashboard = (params?: { from?: string; to?: string }) =>
  useQuery({
    queryKey: ["seva-dashboard", params],
    queryFn: () => getDashboard(params),
    staleTime: 0,
  })

export const useCreateBooking = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: {
      customer: DevoteeInfo
      items: { name: string; price: number; quantity: number }[]
      serviceDate?: string
      paymentMethod: string
      paymentStatus: string
      transactionRef?: string
      note?: string
    }) => createBooking(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["seva-bookings"] })
      qc.invalidateQueries({ queryKey: ["seva-dashboard"] })
    },
  })
}

export const useUpdatePayment = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string
      payload: { paymentStatus?: string; paymentMethod?: string; transactionRef?: string }
    }) => updatePaymentStatus(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["seva-bookings"] })
      qc.invalidateQueries({ queryKey: ["seva-dashboard"] })
      qc.invalidateQueries({ queryKey: ["seva-booking"] })
    },
  })
}

export const useCancelBooking = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => cancelBooking(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["seva-bookings"] })
      qc.invalidateQueries({ queryKey: ["seva-dashboard"] })
      qc.invalidateQueries({ queryKey: ["seva-booking"] })
    },
  })
}
