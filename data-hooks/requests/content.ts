import request from "@/config/request"

export const getContent = async (key: string) => {
  const { data } = await request.get(`/content/${key}`)
  return data.data
}

export const upsertContent = async (key: string, payload: any) => {
  const { data } = await request.put(`/content/${key}`, payload)
  return data.data
}

export const getSubscribers = async () => {
  const { data } = await request.get(`/subscriber`)
  return data
}

export const getContactMessages = async () => {
  const { data } = await request.get(`/subscriber/contact`)
  return data
}

export const broadcastEmail = async (payload: { subject: string; html: string }) => {
  const { data } = await request.post(`/subscriber/broadcast`, payload)
  return data
}

export const getDarshanHistory = async (page: number, limit: number, date?: string) => {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) })
  if (date) params.set("date", date)
  const { data } = await request.get(`/content/darshan-history?${params}`)
  return data
}
