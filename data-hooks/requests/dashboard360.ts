import request from "@/config/request"

export interface TodayStats {
  totalIncome: number
  totalExpense: number
  netIncome: number
  pujaBookings: {
    count: number; amount: number
    counter: { count: number; amount: number }
    website: { count: number; amount: number }
  }
  cashDonations: { count: number; amount: number }
  onlineDonations: { count: number; amount: number }
  donationBox: { count: number; amount: number }
  bankDeposits?: { count: number; amount: number }
  bankWithdrawals?: { count: number; amount: number }
  vastuDonations: { count: number }
  shringar: { total: number; confirmed: number; pending: number; revenue: number }
}

export interface MonthStats {
  totalIncome: number
  totalExpense: number
  netBalance: number
  onlineDonations: { count: number; amount: number }
}

export interface DashboardAlert {
  type: "warning" | "info" | "error" | "success"
  title: string
  message: string
  link?: string
}

export interface RecentTransaction {
  id: string
  transactionDate: string
  type: "INCOME" | "EXPENSE"
  category: string
  amount: number
  description: string | null
  paymentMode: string | null
  donorName: string | null
  vendorName: string | null
}

export interface WeeklyTrend {
  date: string
  income: number
  expense: number
}

export interface Dashboard360Data {
  today: TodayStats
  month: MonthStats
  alerts: DashboardAlert[]
  recentTransactions: RecentTransaction[]
  weeklyTrend: WeeklyTrend[]
}

export const getDashboard360 = async (): Promise<Dashboard360Data> => {
  const { data } = await request.get("/dashboard/360")
  return data.data
}
