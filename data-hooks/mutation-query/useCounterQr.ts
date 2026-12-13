import { useMutation, useQuery } from "@tanstack/react-query"
import { createCounterQrOrder, checkCounterQrStatus } from "@/data-hooks/requests/counterQr"

export const useCreateQrOrder = () =>
  useMutation({ mutationFn: createCounterQrOrder })

export const useQrStatus = (orderId: string | null, enabled: boolean) =>
  useQuery({
    queryKey: ["counter-qr-status", orderId],
    queryFn: () => checkCounterQrStatus(orderId!),
    enabled: !!orderId && enabled,
    refetchInterval: 3000,
  })
