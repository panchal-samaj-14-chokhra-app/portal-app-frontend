import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  getProfile,
  updateProfile,
  changePassword,
  getLoginHistory,
} from "@/data-hooks/requests/profile"

export const useProfile = () =>
  useQuery({
    queryKey: ["user-profile"],
    queryFn: getProfile,
    staleTime: 60 * 1000,
  })

export const useUpdateProfile = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: updateProfile,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["user-profile"] }),
  })
}

export const useChangePassword = () =>
  useMutation({ mutationFn: changePassword })

export const useLoginHistory = () =>
  useQuery({
    queryKey: ["login-history"],
    queryFn: getLoginHistory,
    staleTime: 30 * 1000,
  })
