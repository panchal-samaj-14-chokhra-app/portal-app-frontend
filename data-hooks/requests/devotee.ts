import request from "@/config/request"

export type CashDonationEntry = {
  amount: number
  date: string
  purpose: string
  receipt: string
}

export type OnlineDonationEntry = {
  amount: number
  date: string
  orderId: string
  source: string
}

export type PhysicalDonationEntry = {
  items: string
  quantity: number
  date: string
  receipt: string
}

export type Devotee = {
  name: string
  phone: string
  address: string
  cashDonations: CashDonationEntry[]
  onlineDonations: OnlineDonationEntry[]
  physicalDonations: PhysicalDonationEntry[]
  totalCash: number
  totalOnline: number
  totalPhysicalItems: number
}

export const listDevotees = async (filters?: { search?: string; page?: number; limit?: number }) => {
  const params = new URLSearchParams()
  if (filters?.search) params.set("search", filters.search)
  if (filters?.page) params.set("page", String(filters.page))
  if (filters?.limit) params.set("limit", String(filters.limit))
  const { data } = await request.get(`/devotees?${params}`)
  return data.data as { items: Devotee[]; total: number; page: number; limit: number }
}
