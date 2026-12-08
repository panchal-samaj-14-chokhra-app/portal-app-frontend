import request from "@/config/request"

export type TokenFieldDef = {
  key: string
  label: string
  type: "text" | "number" | "select"
  required?: boolean
  options?: string[]
}

export type TokenType = {
  id: string
  name: string
  description: string | null
  defaultPrice: number
  fields: TokenFieldDef[]
  isActive: boolean
  sortOrder: number
  createdAt: string
}

export type Pujari = {
  id: string
  name: string
  phone: string | null
  isActive: boolean
  createdAt: string
}

export type Token = {
  id: string
  serialNumber: string
  tokenTypeId: string
  tokenTypeName: string
  pujariId: string | null
  pujariName: string | null
  price: number
  customerName: string
  customerPhone: string | null
  dynamicFields: Record<string, string>
  note: string | null
  staffId: string | null
  staffName: string | null
  status: string
  createdAt: string
}

export type TokenConfig = {
  tokenTypes: TokenType[]
  pujaris: Pujari[]
}

export type TokenListResponse = {
  tokens: Token[]
  total: number
  page: number
  totalPages: number
}

export type TokenFilters = {
  page?: number
  limit?: number
  search?: string
  tokenTypeId?: string
  from?: string
  to?: string
}

export type TokenDashboard = {
  totalTokens: number
  totalAmount: number
  byType: { tokenTypeName: string; count: number; total: number }[]
}

export const getTokenConfig = async (): Promise<TokenConfig> => {
  const { data } = await request.get("/tokens/config")
  return data
}

export const listTokenTypes = async (): Promise<TokenType[]> => {
  const { data } = await request.get("/tokens/types")
  return data.data
}

export const createTokenType = async (payload: {
  name: string; description?: string; defaultPrice: number; fields: TokenFieldDef[]
}): Promise<TokenType> => {
  const { data } = await request.post("/tokens/types", payload)
  return data.data
}

export const updateTokenType = async ({ id, ...payload }: {
  id: string; name?: string; description?: string; defaultPrice?: number; fields?: TokenFieldDef[]; isActive?: boolean; sortOrder?: number
}): Promise<TokenType> => {
  const { data } = await request.patch(`/tokens/types/${id}`, payload)
  return data.data
}

export const listPujaris = async (): Promise<Pujari[]> => {
  const { data } = await request.get("/tokens/pujaris")
  return data.data
}

export const createPujari = async (payload: { name: string; phone?: string }): Promise<Pujari> => {
  const { data } = await request.post("/tokens/pujaris", payload)
  return data.data
}

export const updatePujari = async ({ id, ...payload }: {
  id: string; name?: string; phone?: string; isActive?: boolean
}): Promise<Pujari> => {
  const { data } = await request.patch(`/tokens/pujaris/${id}`, payload)
  return data.data
}

export const createToken = async (payload: {
  tokenTypeId: string; pujariId?: string; price?: number; customerName: string;
  customerPhone?: string; dynamicFields?: Record<string, string>; note?: string
}): Promise<Token> => {
  const { data } = await request.post("/tokens", payload)
  return data.data
}

export const getTokenById = async (id: string): Promise<Token> => {
  const { data } = await request.get(`/tokens/${id}`)
  return data.data
}

export const listTokens = async (filters: TokenFilters): Promise<TokenListResponse> => {
  const params = new URLSearchParams()
  if (filters.page) params.set("page", String(filters.page))
  if (filters.limit) params.set("limit", String(filters.limit))
  if (filters.search) params.set("search", filters.search)
  if (filters.tokenTypeId) params.set("tokenTypeId", filters.tokenTypeId)
  if (filters.from) params.set("from", filters.from)
  if (filters.to) params.set("to", filters.to)
  const { data } = await request.get(`/tokens/list?${params.toString()}`)
  return data
}

export const getTokenDashboard = async (filters?: { from?: string; to?: string }): Promise<TokenDashboard> => {
  const params = new URLSearchParams()
  if (filters?.from) params.set("from", filters.from)
  if (filters?.to) params.set("to", filters.to)
  const { data } = await request.get(`/tokens/dashboard?${params.toString()}`)
  return data.data
}
