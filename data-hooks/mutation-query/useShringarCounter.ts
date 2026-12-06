import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  getCounterAvailability,
  createCounterShringarBooking,
} from "@/data-hooks/requests/shringar-counter"

export const useShringarAvailability = () =>
  useQuery({
    queryKey: ["shringar-counter-availability"],
    queryFn: getCounterAvailability,
    staleTime: 60 * 1000,
  })

export const useCreateShringarBooking = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: createCounterShringarBooking,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["shringar-counter-availability"] })
    },
  })
}
