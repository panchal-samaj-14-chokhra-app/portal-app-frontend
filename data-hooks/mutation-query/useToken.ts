import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  getTokenConfig, listTokenTypes, createTokenType, updateTokenType,
  listPujaris, createPujari, updatePujari,
  createToken, getTokenById, listTokens, getTokenDashboard,
  type TokenFilters,
} from "@/data-hooks/requests/token"

export const useTokenConfig = () =>
  useQuery({ queryKey: ["token-config"], queryFn: getTokenConfig, staleTime: 5 * 60 * 1000 })

export const useTokenTypes = () =>
  useQuery({ queryKey: ["token-types"], queryFn: listTokenTypes, staleTime: 60 * 1000 })

export const useCreateTokenType = () => {
  const qc = useQueryClient()
  return useMutation({ mutationFn: createTokenType, onSuccess: () => { qc.invalidateQueries({ queryKey: ["token-types"] }); qc.invalidateQueries({ queryKey: ["token-config"] }) } })
}

export const useUpdateTokenType = () => {
  const qc = useQueryClient()
  return useMutation({ mutationFn: updateTokenType, onSuccess: () => { qc.invalidateQueries({ queryKey: ["token-types"] }); qc.invalidateQueries({ queryKey: ["token-config"] }) } })
}

export const usePujaris = () =>
  useQuery({ queryKey: ["token-pujaris"], queryFn: listPujaris, staleTime: 60 * 1000 })

export const useCreatePujari = () => {
  const qc = useQueryClient()
  return useMutation({ mutationFn: createPujari, onSuccess: () => { qc.invalidateQueries({ queryKey: ["token-pujaris"] }); qc.invalidateQueries({ queryKey: ["token-config"] }) } })
}

export const useUpdatePujari = () => {
  const qc = useQueryClient()
  return useMutation({ mutationFn: updatePujari, onSuccess: () => { qc.invalidateQueries({ queryKey: ["token-pujaris"] }); qc.invalidateQueries({ queryKey: ["token-config"] }) } })
}

export const useCreateToken = () => {
  const qc = useQueryClient()
  return useMutation({ mutationFn: createToken, onSuccess: () => qc.invalidateQueries({ queryKey: ["tokens"] }) })
}

export const useTokenDetail = (id: string | null) =>
  useQuery({ queryKey: ["token", id], queryFn: () => getTokenById(id!), enabled: !!id })

export const useTokenList = (filters: TokenFilters) =>
  useQuery({ queryKey: ["tokens", filters], queryFn: () => listTokens(filters), staleTime: 30 * 1000 })

export const useTokenDashboard = (filters?: { from?: string; to?: string }) =>
  useQuery({ queryKey: ["token-dashboard", filters], queryFn: () => getTokenDashboard(filters), staleTime: 60 * 1000 })
