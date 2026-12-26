"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import Link from "next/link"
import {
  TrendingUp, TrendingDown, IndianRupee, Banknote, Globe, Gift, Sparkles,
  ShoppingCart, Archive, AlertTriangle, Info, ArrowUpRight, ArrowDownRight, Clock,
  CalendarDays, Activity, Wallet, RefreshCw, Landmark,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useDashboard360 } from "@/data-hooks/mutation-query/useDashboard360"
import type { DashboardAlert, RecentTransaction, WeeklyTrend } from "@/data-hooks/requests/dashboard360"

const fmt = (n: number) => new Intl.NumberFormat("hi-IN").format(Math.round(n))

const MONTHS_HI = ["जनवरी","फ़रवरी","मार्च","अप्रैल","मई","जून","जुलाई","अगस्त","सितंबर","अक्टूबर","नवंबर","दिसंबर"]
const WEEKDAYS_HI = ["रवि","सोम","मंगल","बुध","गुरु","शुक्र","शनि"]

function hindiDateShort(iso: string) {
  const d = new Date(iso)
  return `${d.getDate()} ${MONTHS_HI[d.getMonth()]?.slice(0, 3)}`
}

function LiveClock() {
  const [time, setTime] = useState("")
  const [date, setDate] = useState("")
  useEffect(() => {
    const tick = () => {
      const now = new Date()
      setTime(now.toLocaleTimeString("hi-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }))
      setDate(`${WEEKDAYS_HI[now.getDay()]}, ${now.getDate()} ${MONTHS_HI[now.getMonth()]} ${now.getFullYear()}`)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])
  return (
    <div className="text-right">
      <p className="text-2xl font-bold font-mono text-orange-700 tracking-wide">{time}</p>
      <p className="text-xs text-gray-500 mt-0.5">{date}</p>
    </div>
  )
}

function MiniBarChart({ data }: { data: WeeklyTrend[] }) {
  if (!data.length) return <p className="text-xs text-gray-400 text-center py-4">डेटा उपलब्ध नहीं</p>
  const maxVal = Math.max(...data.map(d => Math.max(d.income, d.expense)), 1)

  return (
    <div className="flex items-end gap-1.5 h-28 px-1">
      {data.map((d, i) => {
        const ih = Math.max((d.income / maxVal) * 100, 2)
        const eh = Math.max((d.expense / maxVal) * 100, 2)
        const dayDate = new Date(d.date)
        const dayLabel = WEEKDAYS_HI[dayDate.getDay()]
        return (
          <div key={i} className="flex-1 flex flex-col items-center gap-0.5 group relative">
            <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none">
              आय: ₹{fmt(d.income)} | व्यय: ₹{fmt(d.expense)}
            </div>
            <div className="w-full flex gap-px justify-center" style={{ height: "100px", alignItems: "flex-end" }}>
              <div className="w-[45%] rounded-t-sm bg-emerald-400 transition-all" style={{ height: `${ih}%` }} />
              <div className="w-[45%] rounded-t-sm bg-red-300 transition-all" style={{ height: `${eh}%` }} />
            </div>
            <span className="text-[9px] text-gray-400 font-medium">{dayLabel}</span>
          </div>
        )
      })}
    </div>
  )
}

function AlertCard({ alert }: { alert: DashboardAlert }) {
  const isWarning = alert.type === "warning"
  const Icon = isWarning ? AlertTriangle : Info
  return (
    <Link href={alert.link || "#"}>
      <div className={`flex items-start gap-3 p-3 rounded-xl border transition-all hover:shadow-md cursor-pointer ${
        isWarning ? "bg-amber-50 border-amber-200 hover:border-amber-300" : "bg-blue-50 border-blue-200 hover:border-blue-300"
      }`}>
        <div className={`rounded-lg p-1.5 mt-0.5 ${isWarning ? "bg-amber-100" : "bg-blue-100"}`}>
          <Icon className={`h-4 w-4 ${isWarning ? "text-amber-600" : "text-blue-600"}`} />
        </div>
        <div className="flex-1 min-w-0">
          <p className={`text-sm font-semibold ${isWarning ? "text-amber-800" : "text-blue-800"}`}>{alert.title}</p>
          <p className={`text-xs mt-0.5 ${isWarning ? "text-amber-600" : "text-blue-600"}`}>{alert.message}</p>
        </div>
        <ArrowUpRight className={`h-4 w-4 flex-shrink-0 mt-1 ${isWarning ? "text-amber-400" : "text-blue-400"}`} />
      </div>
    </Link>
  )
}

const CATEGORY_LABELS: Record<string, string> = {
  CASH_DONATION: "नकद दान", ONLINE_DONATION: "ऑनलाइन दान", DONATION_BOX: "दान पेटी",
  SEVA_BOOKING: "पूजा बुकिंग (काउंटर)", ESTORE_SALE: "पूजा बुकिंग (वेबसाइट)",
  SHRINGAR_BOOKING: "श्रृंगार", EXPENSE: "खर्च",
  BANK_DEPOSIT: "बैंक जमा", BANK_WITHDRAWAL: "बैंक निकासी",
  OPENING_BALANCE: "शुरुआती शेष",
}

function RecentTxRow({ tx }: { tx: RecentTransaction }) {
  const isIncome = tx.type === "INCOME"
  return (
    <div className="flex items-center gap-3 py-2.5 border-b border-gray-50 last:border-0">
      <div className={`rounded-full p-1.5 ${isIncome ? "bg-emerald-50" : "bg-red-50"}`}>
        {isIncome
          ? <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
          : <TrendingDown className="h-3.5 w-3.5 text-red-500" />
        }
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-800 truncate">
          {tx.description || CATEGORY_LABELS[tx.category] || tx.category}
        </p>
        <p className="text-[11px] text-gray-400">
          {tx.donorName || tx.vendorName || ""} {tx.paymentMode ? `• ${tx.paymentMode}` : ""}
        </p>
      </div>
      <span className={`text-sm font-bold whitespace-nowrap ${isIncome ? "text-emerald-600" : "text-red-500"}`}>
        {isIncome ? "+" : "-"}₹{fmt(tx.amount)}
      </span>
    </div>
  )
}

function SourceCard({ label, count, amount, icon: Icon, link, cardCls, iconBg, iconCls, badgeCls }: {
  label: string; count: number; amount: number; icon: typeof ShoppingCart; link: string
  cardCls: string; iconBg: string; iconCls: string; badgeCls: string
}) {
  return (
    <Link href={link}>
      <Card className={`${cardCls} hover:shadow-md transition-all cursor-pointer h-full`}>
        <CardContent className="p-3">
          <div className="flex items-center justify-between mb-2">
            <div className={`rounded-lg p-1.5 ${iconBg}`}>
              <Icon className={`h-4 w-4 ${iconCls}`} />
            </div>
            <Badge variant="outline" className={`text-[10px] ${badgeCls} px-1.5`}>{count}</Badge>
          </div>
          <p className="text-[11px] text-gray-500 font-medium truncate">{label}</p>
          {amount > 0 && <p className="text-sm font-bold text-gray-900 mt-0.5">₹{fmt(amount)}</p>}
          {amount === 0 && count > 0 && <p className="text-sm font-bold text-gray-900 mt-0.5">{count} रसीद</p>}
          {amount === 0 && count === 0 && <p className="text-sm text-gray-300 mt-0.5">—</p>}
        </CardContent>
      </Card>
    </Link>
  )
}

function SkeletonDashboard() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex justify-between items-start">
        <div><Skeleton className="h-8 w-48 mb-2" /><Skeleton className="h-4 w-32" /></div>
        <Skeleton className="h-12 w-36" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
      </div>
    </div>
  )
}

export default function Dashboard360() {
  const { data, isLoading, refetch, dataUpdatedAt } = useDashboard360()

  if (isLoading || !data) return (
    <div className="mx-auto max-w-7xl px-3 sm:px-4 lg:px-6 py-6"><SkeletonDashboard /></div>
  )

  const { today: t, month: m, alerts, recentTransactions, weeklyTrend } = data

  const updatedLabel = dataUpdatedAt
    ? new Date(dataUpdatedAt).toLocaleTimeString("hi-IN", { hour: "2-digit", minute: "2-digit", hour12: true })
    : ""

  return (
    <div className="mx-auto max-w-7xl space-y-5">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Activity className="h-6 w-6 text-orange-500" />
            मंदिर 360° डैशबोर्ड
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">सभी सेवाओं का एक नज़र में अवलोकन</p>
        </div>
        <div className="flex items-center gap-4">
          <LiveClock />
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="border-orange-200 text-orange-600 hover:bg-orange-50 gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">ताज़ा करें</span>
          </Button>
        </div>
      </div>

      {/* ── Alerts ── */}
      {alerts.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {alerts.map((a, i) => <AlertCard key={i} alert={a} />)}
        </div>
      )}

      {/* ── Hero Cards: Today's Summary ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="col-span-2 lg:col-span-1 relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 p-5 text-white shadow-lg">
          <div className="absolute -right-3 -top-3 h-20 w-20 rounded-full bg-white/10" />
          <p className="text-emerald-100 text-[11px] font-semibold uppercase tracking-widest">आज की कुल आय</p>
          <p className="text-3xl font-extrabold mt-1.5 tracking-tight">₹{fmt(t.totalIncome)}</p>
          <div className="mt-2 flex items-center gap-1">
            <TrendingUp className="h-3.5 w-3.5 text-emerald-200" />
            <span className="text-[11px] text-emerald-200">{(t.pujaBookings.count + t.cashDonations.count + t.onlineDonations.count + t.donationBox.count + (t.shringar?.confirmed || 0) + (t.bankDeposits?.count || 0))} लेन-देन</span>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-red-400 to-red-500 p-5 text-white shadow-lg">
          <div className="absolute -right-3 -top-3 h-20 w-20 rounded-full bg-white/10" />
          <p className="text-red-100 text-[11px] font-semibold uppercase tracking-widest">आज का खर्च</p>
          <p className="text-3xl font-extrabold mt-1.5 tracking-tight">₹{fmt(t.totalExpense)}</p>
          <div className="mt-2 flex items-center gap-1">
            <TrendingDown className="h-3.5 w-3.5 text-red-200" />
            <span className="text-[11px] text-red-200">खर्च + बैंक निकासी</span>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 p-5 text-white shadow-lg">
          <div className="absolute -right-3 -top-3 h-20 w-20 rounded-full bg-white/10" />
          <p className="text-blue-100 text-[11px] font-semibold uppercase tracking-widest">आज का शुद्ध शेष</p>
          <p className="text-3xl font-extrabold mt-1.5 tracking-tight">₹{fmt(t.netIncome)}</p>
          <div className="mt-2 flex items-center gap-1">
            <IndianRupee className="h-3.5 w-3.5 text-blue-200" />
            <span className="text-[11px] text-blue-200">आय - व्यय</span>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 p-5 text-white shadow-lg">
          <div className="absolute -right-3 -top-3 h-20 w-20 rounded-full bg-white/10" />
          <p className="text-orange-100 text-[11px] font-semibold uppercase tracking-widest">माह की कुल आय</p>
          <p className="text-3xl font-extrabold mt-1.5 tracking-tight">₹{fmt(m.totalIncome)}</p>
          <div className="mt-2 flex items-center gap-1">
            <CalendarDays className="h-3.5 w-3.5 text-orange-200" />
            <span className="text-[11px] text-orange-200">{MONTHS_HI[new Date().getMonth()]}</span>
          </div>
        </div>
      </div>

      {/* ── Today's Breakdown: Individual Sources ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        <Link href="/mandir-admin/bookings">
          <Card className="border-blue-100 hover:border-blue-300 hover:shadow-md transition-all cursor-pointer h-full">
            <CardContent className="p-3">
              <div className="flex items-center justify-between mb-2">
                <div className="rounded-lg p-1.5 bg-blue-50">
                  <ShoppingCart className="h-4 w-4 text-blue-500" />
                </div>
                <Badge variant="outline" className="text-[10px] border-blue-200 text-blue-600 px-1.5">{t.pujaBookings.count}</Badge>
              </div>
              <p className="text-[11px] text-gray-500 font-medium">पूजा बुकिंग</p>
              {t.pujaBookings.amount > 0 && <p className="text-sm font-bold text-gray-900 mt-0.5">₹{fmt(t.pujaBookings.amount)}</p>}
              {t.pujaBookings.amount === 0 && <p className="text-sm text-gray-300 mt-0.5">—</p>}
              {(t.pujaBookings.counter.count > 0 || t.pujaBookings.website.count > 0) && (
                <div className="flex gap-2 mt-1.5 text-[10px]">
                  {t.pujaBookings.counter.count > 0 && <span className="text-blue-500">काउंटर: {t.pujaBookings.counter.count}</span>}
                  {t.pujaBookings.website.count > 0 && <span className="text-cyan-500">वेबसाइट: {t.pujaBookings.website.count}</span>}
                </div>
              )}
            </CardContent>
          </Card>
        </Link>
        <SourceCard label="नकद दान" count={t.cashDonations.count} amount={t.cashDonations.amount} icon={Banknote} link="/mandir-admin/nakad-daan"
          cardCls="border-orange-100 hover:border-orange-300" iconBg="bg-orange-50" iconCls="text-orange-500" badgeCls="border-orange-200 text-orange-600" />
        <SourceCard label="ऑनलाइन दान" count={t.onlineDonations.count} amount={t.onlineDonations.amount} icon={Globe} link="/mandir-admin/mandir?section=donations"
          cardCls="border-purple-100 hover:border-purple-300" iconBg="bg-purple-50" iconCls="text-purple-500" badgeCls="border-purple-200 text-purple-600" />
        <SourceCard label="दान पेटी" count={t.donationBox.count} amount={t.donationBox.amount} icon={Archive} link="/mandir-admin/donation-box"
          cardCls="border-amber-100 hover:border-amber-300" iconBg="bg-amber-50" iconCls="text-amber-500" badgeCls="border-amber-200 text-amber-600" />
        <SourceCard label="श्रृंगार" count={t.shringar.total} amount={t.shringar.revenue} icon={Sparkles} link="/mandir-admin/shringar"
          cardCls="border-pink-100 hover:border-pink-300" iconBg="bg-pink-50" iconCls="text-pink-500" badgeCls="border-pink-200 text-pink-600" />
        <SourceCard label="बैंक जमा" count={t.bankDeposits?.count || 0} amount={t.bankDeposits?.amount || 0} icon={Landmark} link="/mandir-admin/bank"
          cardCls="border-indigo-100 hover:border-indigo-300" iconBg="bg-indigo-50" iconCls="text-indigo-500" badgeCls="border-indigo-200 text-indigo-600" />
        <SourceCard label="बैंक निकासी" count={t.bankWithdrawals?.count || 0} amount={t.bankWithdrawals?.amount || 0} icon={ArrowDownRight} link="/mandir-admin/bank"
          cardCls="border-red-100 hover:border-red-300" iconBg="bg-red-50" iconCls="text-red-500" badgeCls="border-red-200 text-red-600" />
        <SourceCard label="वस्तु दान" count={t.vastuDonations.count} amount={0} icon={Gift} link="/mandir-admin/vastu-daan"
          cardCls="border-emerald-100 hover:border-emerald-300" iconBg="bg-emerald-50" iconCls="text-emerald-500" badgeCls="border-emerald-200 text-emerald-600" />
      </div>

      {/* ── Bottom Row: Trend + Month + Recent ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Weekly Trend Chart */}
        <Card className="lg:col-span-1 border-gray-100">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-gray-700 flex items-center gap-1.5">
                <Activity className="h-4 w-4 text-orange-500" />
                सप्ताह का रुझान
              </h3>
              <div className="flex gap-2 text-[10px]">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-400" />आय</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-300" />व्यय</span>
              </div>
            </div>
            <MiniBarChart data={weeklyTrend} />
          </CardContent>
        </Card>

        {/* Month Summary */}
        <Card className="border-gray-100">
          <CardContent className="p-4">
            <h3 className="text-sm font-bold text-gray-700 flex items-center gap-1.5 mb-3">
              <CalendarDays className="h-4 w-4 text-orange-500" />
              {MONTHS_HI[new Date().getMonth()]} सारांश
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-emerald-50">
                <span className="text-xs text-emerald-700 font-medium">कुल आय</span>
                <span className="text-sm font-bold text-emerald-700">₹{fmt(m.totalIncome)}</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-red-50">
                <span className="text-xs text-red-700 font-medium">कुल व्यय</span>
                <span className="text-sm font-bold text-red-700">₹{fmt(m.totalExpense)}</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-blue-50">
                <span className="text-xs text-blue-700 font-medium">शुद्ध शेष</span>
                <span className="text-sm font-bold text-blue-700">₹{fmt(m.netBalance)}</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-purple-50">
                <span className="text-xs text-purple-700 font-medium">ऑनलाइन दान</span>
                <span className="text-sm font-bold text-purple-700">₹{fmt(m.onlineDonations.amount)} ({m.onlineDonations.count})</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recent Transactions */}
        <Card className="border-gray-100">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-gray-700 flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-orange-500" />
                हाल के लेन-देन
              </h3>
              <Link href="/mandir-admin/ledger" className="text-[11px] text-orange-500 hover:text-orange-600 font-medium">
                सभी देखें →
              </Link>
            </div>
            <div className="max-h-[260px] overflow-y-auto pr-1">
              {recentTransactions.length > 0
                ? recentTransactions.map(tx => <RecentTxRow key={tx.id} tx={tx} />)
                : <p className="text-xs text-gray-400 text-center py-6">कोई लेन-देन नहीं</p>
              }
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Footer ── */}
      <div className="flex items-center justify-center gap-2 py-3 text-[11px] text-gray-400">
        <span>अंतिम अपडेट: {updatedLabel}</span>
        <span>•</span>
        <span>auto-refresh: 1 मिनट</span>
      </div>
    </div>
  )
}
