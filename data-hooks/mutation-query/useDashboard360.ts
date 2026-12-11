import { useQuery } from "@tanstack/react-query"
import { getDashboard360 } from "@/data-hooks/requests/dashboard360"

export const useDashboard360 = () =>
  useQuery({
    queryKey: ["dashboard-360"],
    queryFn: getDashboard360,
    refetchInterval: 60_000,
    staleTime: 30_000,
  })
