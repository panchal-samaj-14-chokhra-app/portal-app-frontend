import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  getExpenseConfig,
  createExpense,
  getExpenseById,
  listExpenses,
  updateExpenseStatus,
  updateExpense,
  deleteExpense,
  getExpenseDashboard,
  type ExpenseFilters,
  type ExpenseStatus,
} from "@/data-hooks/requests/expense"

export const useExpenseConfig = () =>
  useQuery({
    queryKey: ["expense-config"],
    queryFn: getExpenseConfig,
    staleTime: 10 * 60 * 1000,
  })

export const useExpense = (id: string) =>
  useQuery({
    queryKey: ["expense", id],
    queryFn: () => getExpenseById(id),
    enabled: !!id,
    staleTime: 0,
  })

export const useExpenses = (filters: ExpenseFilters) =>
  useQuery({
    queryKey: ["expenses", filters],
    queryFn: () => listExpenses(filters),
    staleTime: 0,
  })

export const useExpenseDashboard = (params?: { from?: string; to?: string }) =>
  useQuery({
    queryKey: ["expense-dashboard", params],
    queryFn: () => getExpenseDashboard(params),
    staleTime: 0,
  })

export const useCreateExpense = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: Parameters<typeof createExpense>[0]) =>
      createExpense(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses"] })
      qc.invalidateQueries({ queryKey: ["expense-dashboard"] })
    },
  })
}

export const useUpdateExpenseStatus = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ExpenseStatus }) =>
      updateExpenseStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses"] })
      qc.invalidateQueries({ queryKey: ["expense-dashboard"] })
      qc.invalidateQueries({ queryKey: ["expense"] })
    },
  })
}

export const useUpdateExpense = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string
      payload: Parameters<typeof updateExpense>[1]
    }) => updateExpense(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses"] })
      qc.invalidateQueries({ queryKey: ["expense-dashboard"] })
      qc.invalidateQueries({ queryKey: ["expense"] })
    },
  })
}

export const useDeleteExpense = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteExpense(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses"] })
      qc.invalidateQueries({ queryKey: ["expense-dashboard"] })
    },
  })
}
