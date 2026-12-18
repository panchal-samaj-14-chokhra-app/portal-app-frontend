import request from "@/config/request"

export type ShringarSlot = "pratah" | "madhyantar"

export type ShringarAvailability = {
  from: string
  to: string
  booked: Record<string, string[]>
}

export type ShringarCounterResponse = {
  id: string
  date: string
  slot: string | null
  name: string
  phone: string | null
  email: string | null
  status: string
  note: string | null
  source: string
  amount: number | null
  paymentStatus: string | null
  paymentMethod: string | null
  paidAt: string | null
  createdAt: string
  staffId?: string | null
  staffName?: string | null
  transactionRef?: string | null
}

export type ShringarTypeInfo = {
  label: string
  amount: number
}

export type ShringarCounterInfo = {
  data: ShringarAvailability
  slots: ShringarSlot[]
  slotLabels: Record<string, string>
  amount: number
  shringarTypes: Record<string, ShringarTypeInfo>
}

export const getCounterAvailability = async (): Promise<ShringarCounterInfo> => {
  const { data } = await request.get("/shringar/counter/availability")
  return data
}

export const createCounterShringarBooking = async (payload: {
  date: string
  slot: string
  name: string
  phone: string
  email?: string
  paymentMethod: string
  paymentStatus: string
  transactionRef?: string
  note?: string
  shringarType?: string
}): Promise<ShringarCounterResponse> => {
  const { data } = await request.post("/shringar/counter/bookings", payload)
  return data.data
}
