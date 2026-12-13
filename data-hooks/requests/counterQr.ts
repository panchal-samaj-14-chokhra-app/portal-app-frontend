import request from "@/config/request"

export interface QrOrderResponse {
  orderId: string
  paymentSessionId: string
  qrCode: string
  qrType: "upi_intent" | "link"
  amount: number
  cfEnv: string
  expiresAt: string | null
}

export interface QrStatusResponse {
  orderId: string
  orderStatus: string
  orderAmount: number
  paymentMethod?: string
  cfPaymentId?: string
  paidAt?: string
}

export const createCounterQrOrder = async (body: {
  amount: number; name: string; phone: string; email?: string
  source: string; sourceId?: string; note?: string
}): Promise<QrOrderResponse> => {
  const { data } = await request.post("/counter-qr/create", body)
  return data.data
}

export const checkCounterQrStatus = async (orderId: string): Promise<QrStatusResponse> => {
  const { data } = await request.get(`/counter-qr/status/${orderId}`)
  return data.data
}
