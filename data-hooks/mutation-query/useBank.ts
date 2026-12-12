import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import * as api from "@/data-hooks/requests/bank"

const KEYS = { dashboard: ["bank-dashboard"], accounts: ["bank-accounts"], transactions: (id: string) => ["bank-tx", id] }

export const useBankDashboard = () =>
  useQuery({ queryKey: KEYS.dashboard, queryFn: api.getBankDashboard })

export const useBankAccounts = () =>
  useQuery({ queryKey: KEYS.accounts, queryFn: api.listAccounts })

export const useBankTransactions = (accountId: string, page = 1, from?: string, to?: string) =>
  useQuery({
    queryKey: [...KEYS.transactions(accountId), page, from, to],
    queryFn: () => api.listTransactions({ accountId, page, from, to }),
    enabled: !!accountId,
  })

export const useCreateAccount = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.createAccount,
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEYS.accounts }); qc.invalidateQueries({ queryKey: KEYS.dashboard }) },
  })
}

export const useUpdateAccount = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: Partial<api.BankAccount> & { id: string }) => api.updateAccount(id, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEYS.accounts }); qc.invalidateQueries({ queryKey: KEYS.dashboard }) },
  })
}

export const useDeleteAccount = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.deleteAccount,
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEYS.accounts }); qc.invalidateQueries({ queryKey: KEYS.dashboard }) },
  })
}

export const useAddTransaction = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.addTransaction,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bank-tx"] })
      qc.invalidateQueries({ queryKey: KEYS.dashboard })
      qc.invalidateQueries({ queryKey: KEYS.accounts })
    },
  })
}

export const useDeleteTransaction = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.deleteTransaction,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bank-tx"] })
      qc.invalidateQueries({ queryKey: KEYS.dashboard })
      qc.invalidateQueries({ queryKey: KEYS.accounts })
    },
  })
}
