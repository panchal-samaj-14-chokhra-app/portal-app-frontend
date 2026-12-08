import request from "@/config/request"

export type UserProfile = {
  id: string
  fullName: string
  email: string | null
  mobileNumber: string | null
  globalRole: string
  createdAt: string
  lastLogin: string | null
}

export type LoginSession = {
  id: string
  createdAt: number
  lastUsedAt: number
  userAgent: string | null
  ip: string | null
}

export const getProfile = async (): Promise<UserProfile> => {
  const { data } = await request.get("/api/auth/profile")
  return data.data
}

export const updateProfile = async (payload: {
  mobileNumber?: string
  email?: string
}): Promise<UserProfile> => {
  const { data } = await request.patch("/api/auth/profile", payload)
  return data.data
}

export const changePassword = async (payload: {
  currentPassword: string
  newPassword: string
}): Promise<{ message: string }> => {
  const { data } = await request.post("/api/auth/change-password", payload)
  return data
}

export const getLoginHistory = async (): Promise<LoginSession[]> => {
  const { data } = await request.get("/api/auth/login-history")
  return data.data
}
