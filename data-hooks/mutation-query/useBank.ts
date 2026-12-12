import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import * as api from "@/data-hooks/requests/bank"

const KEYS = {
  dashboard: ["bank-dashboard"],
  accounts: ["bank-accounts"],
  transactions: (id: string) => ["bank-tx", id],
  allTransactions: ["bank-tx-all"],
  transfers: ["bank-transfers"],
  cheques: ["bank-cheques"],
  report: (id: string) => ["bank-report", id],
}

const invalidateAll = (qc: ReturnType<typeof useQueryClient>) => {
  qc.invalidateQueries({ queryKey: ["bank-tx"] })
  qc.invalidateQueries({ queryKey: KEYS.allTransactions })
  qc.invalidateQueries({ queryKey: KEYS.dashboard })
  qc.invalidateQueries({ queryKey: KEYS.accounts })
}

// ── Dashboard ──

export const useBankDashboard = () =>
  useQuery({ queryKey: KEYS.dashboard, queryFn: api.getBankDashboard })

// ── Accounts ──

export const useBankAccounts = () =>
  useQuery({ queryKey: KEYS.accounts, queryFn: api.listAccounts })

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

// ── Transactions ──

export const useBankTransactions = (accountId: string, page = 1, from?: string, to?: string) =>
  useQuery({
    queryKey: [...KEYS.transactions(accountId), page, from, to],
    queryFn: () => api.listTransactions({ accountId, page, from, to }),
    enabled: !!accountId,
  })

export const useAllBankTransactions = (page = 1, filters?: { from?: string; to?: string; type?: string; category?: string }) =>
  useQuery({
    queryKey: [...KEYS.allTransactions, page, filters],
    queryFn: () => api.listTransactions({ allAccounts: true, page, ...filters }),
  })

export const useAddTransaction = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.addTransaction,
    onSuccess: () => invalidateAll(qc),
  })
}

export const useReverseTransaction = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) => api.reverseTransaction(id, reason),
    onSuccess: () => invalidateAll(qc),
  })
}

export const useDeleteTransaction = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.deleteTransaction,
    onSuccess: () => invalidateAll(qc),
  })
}

// ── Fund Transfers ──

export const useBankTransfers = (page = 1, from?: string, to?: string) =>
  useQuery({
    queryKey: [...KEYS.transfers, page, from, to],
    queryFn: () => api.listTransfers({ page, from, to }),
  })

export const useCreateTransfer = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.createTransfer,
    onSuccess: () => { invalidateAll(qc); qc.invalidateQueries({ queryKey: KEYS.transfers }) },
  })
}

// ── Cheques ──

export const useBankCheques = (filters?: { accountId?: string; status?: string; direction?: string; page?: number }) =>
  useQuery({
    queryKey: [...KEYS.cheques, filters],
    queryFn: () => api.listCheques(filters || {}),
  })

export const useCreateCheque = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.createCheque,
    onSuccess: () => { qc.invalidateQueries({ queryKey: KEYS.cheques }); qc.invalidateQueries({ queryKey: KEYS.dashboard }) },
  })
}

export const useUpdateChequeStatus = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; status: string; clearanceDate?: string; bounceDate?: string; bounceReason?: string }) =>
      api.updateChequeStatus(id, body),
    onSuccess: () => { invalidateAll(qc); qc.invalidateQueries({ queryKey: KEYS.cheques }) },
  })
}

// ── Reports ──

export const useAccountReport = (accountId: string, from?: string, to?: string) =>
  useQuery({
    queryKey: [...KEYS.report(accountId), from, to],
    queryFn: () => api.getAccountReport(accountId, from, to),
    enabled: !!accountId,
  })
