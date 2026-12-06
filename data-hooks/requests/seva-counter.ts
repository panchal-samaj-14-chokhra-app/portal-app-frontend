import request from "@/config/request"

export type SevaService = {
  name: string
  price: string | number
  description?: string
  image?: string
  availability?: string
  category?: string
  visibility?: string
}

export type CartItem = {
  service: SevaService
  quantity: number
  customPrice?: number
}

export type DevoteeInfo = {
  name: string
  phone: string
  email?: string
  gotra?: string
  address?: string
}

export type BookingItem = {
  id: string
  name: string
  price: number
  quantity: number
}

export type SevaBooking = {
  id: string
  orderId: string
  bookingNumber: string | null
  amount: number
  currency: string
  status: string
  customerName: string
  customerPhone: string
  customerEmail: string | null
  customerGotra: string | null
  customerAddress: string | null
  paymentMethod: string | null
  cfPaymentId: string | null
  transactionRef: string | null
  serviceDate: string | null
  source: string
  staffId: string | null
  staffName: string | null
  paidAt: string | null
  createdAt: string
  updatedAt: string
  items: BookingItem[]
}

export type BookingListResult = {
  orders: SevaBooking[]
  total: number
  page: number
  totalPages: number
  paidCount: number
  paidTotal: number
}

export type DashboardStats = {
  totalBookings: number
  totalCollection: number
  totalPaidCount: number
  cashCollection: { count: number; amount: number }
  upiCollection: { count: number; amount: number }
  cardCollection: { count: number; amount: number }
  otherCollection: { count: number; amount: number }
  pendingPayments: { count: number; amount: number }
  recentBookings: SevaBooking[]
}

export type BookingFilters = {
  page?: number
  limit?: number
  status?: string
  paymentMethod?: string
  from?: string
  to?: string
  search?: string
  source?: string
}

export const getServices = async (): Promise<SevaService[]> => {
  const { data } = await request.get("/seva-counter/services")
  return data.data || []
}

export const lookupDevotee = async (phone: string): Promise<DevoteeInfo | null> => {
  const { data } = await request.get("/seva-counter/devotee-lookup", {
    params: { phone },
  })
  return data.data
    ? {
        name: data.data.customerName,
        phone: data.data.customerPhone,
        email: data.data.customerEmail || "",
        gotra: data.data.customerGotra || "",
        address: data.data.customerAddress || "",
      }
    : null
}

export const createBooking = async (payload: {
  customer: DevoteeInfo
  items: { name: string; price: number; quantity: number }[]
  serviceDate?: string
  paymentMethod: string
  paymentStatus: string
  transactionRef?: string
  note?: string
}): Promise<SevaBooking> => {
  const { data } = await request.post("/seva-counter/bookings", payload)
  return data.data
}

export const getBooking = async (id: string): Promise<SevaBooking> => {
  const { data } = await request.get(`/seva-counter/bookings/${id}`)
  return data.data
}

export const getBookingByNumber = async (bookingNumber: string): Promise<SevaBooking> => {
  const { data } = await request.get(`/seva-counter/bookings/by-number/${encodeURIComponent(bookingNumber)}`)
  return data.data
}

export const listBookings = async (filters: BookingFilters): Promise<BookingListResult> => {
  const { data } = await request.get("/seva-counter/bookings", { params: filters })
  return data.data
}

export const updatePaymentStatus = async (
  id: string,
  payload: { paymentStatus?: string; paymentMethod?: string; transactionRef?: string }
): Promise<SevaBooking> => {
  const { data } = await request.patch(`/seva-counter/bookings/${id}/payment`, payload)
  return data.data
}

export const cancelBooking = async (id: string): Promise<SevaBooking> => {
  const { data } = await request.patch(`/seva-counter/bookings/${id}/cancel`)
  return data.data
}

export const getDashboard = async (params?: { from?: string; to?: string }): Promise<DashboardStats> => {
  const { data } = await request.get("/seva-counter/dashboard", { params })
  return data.data
}
