"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import { format, isToday } from "date-fns"
import {
  IndianRupee,
  Wallet,
  Banknote,
  Smartphone,
  CreditCard,
  MoreHorizontal,
  Clock,
  Gift,
  ShoppingCart,
  Users,
  Package,
  TrendingUp,
  CalendarDays,
  ArrowLeft,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useSevaDashboard } from "@/data-hooks/mutation-query/useSevaCounter"
import { useCashDashboard } from "@/data-hooks/mutation-query/useCashDonation"
import { usePhysicalDashboard } from "@/data-hooks/mutation-query/usePhysicalDonation"
import type { LucideIcon } from "lucide-react"
import ApiErrorCard from "./ApiErrorCard"

const APP_VERSION = "1.0.0"

const fmtCurrency = (n: number) => new Intl.NumberFormat("hi-IN").format(n)

const todayStr = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

const PAYMENT_LABELS: Record<string, string> = {
  CASH: "नकद",
  UPI: "UPI",
  POS_CARD: "कार्ड",
  POS: "POS/कार्ड",
  CHEQUE: "चेक",
  DD: "डिमांड ड्राफ्ट",
  OTHER: "अन्य",
}

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  PAID: { label: "सफल", className: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  PENDING: { label: "लंबित", className: "bg-amber-100 text-amber-800 border-amber-200" },
  CANCELLED: { label: "रद्द", className: "bg-red-100 text-red-800 border-red-200" },
}

const CASH_PURPOSE_LABELS: Record<string, string> = {
  general: "सामान्य दान", construction: "निर्माण कार्य", maintenance: "रख-रखाव",
  mata_charan: "माता चरण", puja: "पूजा/अर्चना", navratri: "नवरात्रि",
  bhog: "भोग/प्रसाद सेवा", anna_kshetra: "अन्न क्षेत्र", gau_seva: "गौ सेवा", other: "अन्य",
}

const VASTU_CATEGORY_LABELS: Record<string, string> = {
  metal: "धातु दान", clothing: "साड़ी एवं वस्त्र दान", food: "अन्न दान",
}

// ── Analog Clock ──
function AnalogClock() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const size = canvas.width
    const r = size / 2
    const now = new Date()
    const h = now.getHours() % 12
    const m = now.getMinutes()
    const s = now.getSeconds()

    ctx.clearRect(0, 0, size, size)

    // face
    ctx.beginPath()
    ctx.arc(r, r, r - 2, 0, Math.PI * 2)
    const faceGrad = ctx.createRadialGradient(r, r, r * 0.05, r, r, r - 2)
    faceGrad.addColorStop(0, "#fffbeb")
    faceGrad.addColorStop(1, "#fef3c7")
    ctx.fillStyle = faceGrad
    ctx.fill()
    ctx.strokeStyle = "#d97706"
    ctx.lineWidth = 2.5
    ctx.stroke()

    // inner ring
    ctx.beginPath()
    ctx.arc(r, r, r - 8, 0, Math.PI * 2)
    ctx.strokeStyle = "#fbbf2420"
    ctx.lineWidth = 1
    ctx.stroke()

    // hour markers
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6 - Math.PI / 2
      const isMajor = i % 3 === 0
      const outerR = r - 10
      const innerR = isMajor ? r - 22 : r - 17
      ctx.beginPath()
      ctx.moveTo(r + outerR * Math.cos(angle), r + outerR * Math.sin(angle))
      ctx.lineTo(r + innerR * Math.cos(angle), r + innerR * Math.sin(angle))
      ctx.strokeStyle = isMajor ? "#92400e" : "#b45309"
      ctx.lineWidth = isMajor ? 2.5 : 1.2
      ctx.lineCap = "round"
      ctx.stroke()
    }

    // hour hand
    const hAngle = ((h + m / 60) * Math.PI) / 6 - Math.PI / 2
    ctx.beginPath()
    ctx.moveTo(r, r)
    ctx.lineTo(r + (r * 0.5) * Math.cos(hAngle), r + (r * 0.5) * Math.sin(hAngle))
    ctx.strokeStyle = "#78350f"
    ctx.lineWidth = 3.5
    ctx.lineCap = "round"
    ctx.stroke()

    // minute hand
    const mAngle = ((m + s / 60) * Math.PI) / 30 - Math.PI / 2
    ctx.beginPath()
    ctx.moveTo(r, r)
    ctx.lineTo(r + (r * 0.68) * Math.cos(mAngle), r + (r * 0.68) * Math.sin(mAngle))
    ctx.strokeStyle = "#92400e"
    ctx.lineWidth = 2.5
    ctx.lineCap = "round"
    ctx.stroke()

    // second hand
    const sAngle = (s * Math.PI) / 30 - Math.PI / 2
    ctx.beginPath()
    ctx.moveTo(r - (r * 0.12) * Math.cos(sAngle), r - (r * 0.12) * Math.sin(sAngle))
    ctx.lineTo(r + (r * 0.72) * Math.cos(sAngle), r + (r * 0.72) * Math.sin(sAngle))
    ctx.strokeStyle = "#ea580c"
    ctx.lineWidth = 1
    ctx.lineCap = "round"
    ctx.stroke()

    // center dot
    ctx.beginPath()
    ctx.arc(r, r, 4, 0, Math.PI * 2)
    ctx.fillStyle = "#ea580c"
    ctx.fill()
    ctx.beginPath()
    ctx.arc(r, r, 2, 0, Math.PI * 2)
    ctx.fillStyle = "#fff"
    ctx.fill()
  }, [])

  useEffect(() => {
    draw()
    const id = setInterval(draw, 1000)
    return () => clearInterval(id)
  }, [draw])

  return <canvas ref={canvasRef} width={120} height={120} className="w-[120px] h-[120px]" />
}

// ── Stat Card ──
interface StatCardProps {
  label: string
  value: string
  subValue?: string
  icon: LucideIcon
  iconColor: string
  bgColor: string
  borderColor?: string
}

function StatCard({ label, value, subValue, icon: Icon, iconColor, bgColor, borderColor }: StatCardProps) {
  return (
    <div className={`group relative overflow-hidden rounded-xl border bg-white p-4 shadow-sm transition-all hover:shadow-md ${borderColor ? `border-l-4 ${borderColor}` : "border-gray-100"}`}>
      <div className="flex items-start justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
          <p className="mt-1.5 text-2xl font-bold text-gray-900">{value}</p>
          {subValue && <p className="mt-0.5 text-xs text-gray-400">{subValue}</p>}
        </div>
        <div className={`rounded-xl p-2.5 ${bgColor} flex-shrink-0 ml-3 shadow-sm`}>
          <Icon className={`h-5 w-5 ${iconColor}`} />
        </div>
      </div>
      <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none ${bgColor}`} style={{ opacity: 0.03 }} />
    </div>
  )
}

function SectionSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="rounded-xl border border-gray-100 bg-white p-4">
          <Skeleton className="mb-3 h-3 w-20" />
          <Skeleton className="h-7 w-28" />
          <Skeleton className="mt-1.5 h-3 w-16" />
        </div>
      ))}
    </div>
  )
}

export default function CounterDashboard() {
  const router = useRouter()
  const [fromDate, setFromDate] = useState(todayStr())
  const [toDate, setToDate] = useState(todayStr())
  const [currentTime, setCurrentTime] = useState("")

  useEffect(() => {
    const tick = () => setCurrentTime(new Date().toLocaleTimeString("hi-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  const dateFilters = { from: fromDate || undefined, to: toDate || undefined }
  const { data, isLoading, isError, error: dashError, refetch } = useSevaDashboard(dateFilters)
  const { data: cashStats, isLoading: cashLoading } = useCashDashboard(dateFilters)
  const { data: vastuStats, isLoading: vastuLoading } = usePhysicalDashboard(dateFilters)
  const grandTotal = (data?.totalCollection || 0) + (cashStats?.totalAmount || 0)

  if (isError) {
    return (
      <div className="p-6">
        <ApiErrorCard error={dashError} onRetry={() => refetch()} />
      </div>
    )
  }

  return (
    <div className="min-h-full bg-gradient-to-b from-orange-50/60 via-white to-amber-50/40">
      <div className="mx-auto max-w-6xl px-3 sm:px-4 lg:px-6 py-4 sm:py-6 space-y-6">

        {/* ── Top Bar: Back + Title + Clock ── */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              className="h-10 w-10 rounded-xl border-orange-200 hover:bg-orange-50 shadow-sm"
              onClick={() => router.push("/seva-counter")}
            >
              <ArrowLeft className="h-5 w-5 text-orange-600" />
            </Button>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
                <TrendingUp className="h-5 w-5 sm:h-6 sm:w-6 text-orange-500" />
                काउंटर डैशबोर्ड
              </h1>
              <p className="text-xs sm:text-sm text-gray-500">सभी सेवाओं की रिपोर्ट एक नज़र में</p>
            </div>
          </div>

          {/* Analog Clock + Date Filter */}
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex flex-col items-center">
              <AnalogClock />
              <p className="mt-1 text-xs font-mono text-orange-600 font-medium tracking-wide">{currentTime}</p>
            </div>
          </div>
        </div>

        {/* ── Date Filter Row ── */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-orange-200 bg-white px-3 py-2 shadow-sm">
            <CalendarDays className="h-4 w-4 text-orange-400" />
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="h-9 w-[130px] border-0 bg-transparent p-0 text-sm shadow-none focus-visible:ring-0"
            />
            <span className="text-xs text-gray-400 font-medium">से</span>
            <Input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="h-9 w-[130px] border-0 bg-transparent p-0 text-sm shadow-none focus-visible:ring-0"
            />
          </div>
          {/* Mobile clock */}
          <div className="sm:hidden flex items-center gap-2 rounded-xl border border-orange-200 bg-white px-3 py-2 shadow-sm">
            <Clock className="h-4 w-4 text-orange-400" />
            <span className="text-sm font-mono text-orange-600 font-medium">{currentTime}</span>
          </div>
        </div>

        {/* ── Grand Summary Cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 p-5 text-white shadow-lg">
            <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-white/10" />
            <div className="absolute -right-1 -bottom-6 h-20 w-20 rounded-full bg-white/5" />
            <p className="text-orange-100 text-xs font-medium uppercase tracking-wide">कुल नकद संग्रह</p>
            <p className="text-3xl font-bold mt-2">₹{fmtCurrency(grandTotal)}</p>
            <div className="mt-2 flex items-center gap-1.5">
              <IndianRupee className="h-3.5 w-3.5 text-orange-200" />
              <span className="text-xs text-orange-200">सेवा + नकद दान</span>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 p-5 text-white shadow-lg">
            <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-white/10" />
            <div className="absolute -right-1 -bottom-6 h-20 w-20 rounded-full bg-white/5" />
            <p className="text-blue-100 text-xs font-medium uppercase tracking-wide">कुल बुकिंग / दान</p>
            <p className="text-3xl font-bold mt-2">{(data?.totalBookings || 0) + (cashStats?.totalDonations || 0) + (vastuStats?.totalDonations || 0)}</p>
            <div className="mt-2 flex items-center gap-1.5">
              <ShoppingCart className="h-3.5 w-3.5 text-blue-200" />
              <span className="text-xs text-blue-200">रसीदें</span>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 p-5 text-white shadow-lg">
            <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-white/10" />
            <div className="absolute -right-1 -bottom-6 h-20 w-20 rounded-full bg-white/5" />
            <p className="text-amber-100 text-xs font-medium uppercase tracking-wide">वस्तु दान</p>
            <p className="text-3xl font-bold mt-2">{vastuStats?.totalItems || 0} <span className="text-lg font-normal">वस्तुएं</span></p>
            <div className="mt-2 flex items-center gap-1.5">
              <Gift className="h-3.5 w-3.5 text-amber-200" />
              <span className="text-xs text-amber-200">{vastuStats?.totalDonations || 0} रसीदें</span>
            </div>
          </div>
        </div>

        {/* ══ सेवा बुकिंग Section ══ */}
        <section className="rounded-2xl border border-blue-100 bg-white shadow-sm overflow-hidden">
          <div className="border-b border-blue-50 bg-gradient-to-r from-blue-50/80 to-white px-5 py-4">
            <h2 className="text-lg font-bold flex items-center gap-2 text-blue-700">
              <div className="rounded-lg bg-blue-100 p-1.5"><ShoppingCart className="h-4 w-4 text-blue-600" /></div>
              सेवा बुकिंग रिपोर्ट
            </h2>
          </div>
          <div className="p-4 sm:p-5">
            {isLoading ? <SectionSkeleton /> : data ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  <StatCard label="कुल बुकिंग" value={String(data.totalBookings)} icon={ShoppingCart} iconColor="text-blue-600" bgColor="bg-blue-50" borderColor="border-blue-500" />
                  <StatCard label="कुल संग्रह" value={`₹${fmtCurrency(data.totalCollection)}`} subValue={`${data.totalPaidCount} भुगतान`} icon={Wallet} iconColor="text-emerald-600" bgColor="bg-emerald-50" borderColor="border-emerald-500" />
                  <StatCard label="लंबित भुगतान" value={`₹${fmtCurrency(data.pendingPayments.amount)}`} subValue={`${data.pendingPayments.count} बुकिंग`} icon={Clock} iconColor="text-amber-600" bgColor="bg-amber-50" borderColor="border-amber-500" />
                  <StatCard label="नकद संग्रह" value={`₹${fmtCurrency(data.cashCollection.amount)}`} subValue={`${data.cashCollection.count} भुगतान`} icon={Banknote} iconColor="text-emerald-600" bgColor="bg-emerald-50" borderColor="border-emerald-500" />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="flex items-center gap-3 rounded-xl border border-blue-100 p-3.5 bg-blue-50/30">
                    <div className="rounded-lg bg-blue-100 p-2"><Smartphone className="h-4 w-4 text-blue-600" /></div>
                    <div>
                      <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wide">UPI संग्रह</p>
                      <p className="font-bold text-gray-900">₹{fmtCurrency(data.upiCollection.amount)}</p>
                      <p className="text-[11px] text-gray-400">{data.upiCollection.count} भुगतान</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-xl border border-purple-100 p-3.5 bg-purple-50/30">
                    <div className="rounded-lg bg-purple-100 p-2"><CreditCard className="h-4 w-4 text-purple-600" /></div>
                    <div>
                      <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wide">कार्ड संग्रह</p>
                      <p className="font-bold text-gray-900">₹{fmtCurrency(data.cardCollection.amount)}</p>
                      <p className="text-[11px] text-gray-400">{data.cardCollection.count} भुगतान</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-xl border border-gray-100 p-3.5 bg-gray-50/50">
                    <div className="rounded-lg bg-gray-100 p-2"><MoreHorizontal className="h-4 w-4 text-gray-600" /></div>
                    <div>
                      <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wide">अन्य संग्रह</p>
                      <p className="font-bold text-gray-900">₹{fmtCurrency(data.otherCollection.amount)}</p>
                      <p className="text-[11px] text-gray-400">{data.otherCollection.count} भुगतान</p>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </section>

        {/* ══ नकद दान Section ══ */}
        <section className="rounded-2xl border border-orange-100 bg-white shadow-sm overflow-hidden">
          <div className="border-b border-orange-50 bg-gradient-to-r from-orange-50/80 to-white px-5 py-4">
            <h2 className="text-lg font-bold flex items-center gap-2 text-orange-700">
              <div className="rounded-lg bg-orange-100 p-1.5"><Banknote className="h-4 w-4 text-orange-600" /></div>
              नकद दान रिपोर्ट
            </h2>
          </div>
          <div className="p-4 sm:p-5">
            {cashLoading ? <SectionSkeleton /> : cashStats ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                  <StatCard label="कुल दान राशि" value={`₹${fmtCurrency(cashStats.totalAmount)}`} subValue={`${cashStats.totalDonations} दान`} icon={IndianRupee} iconColor="text-orange-600" bgColor="bg-orange-50" borderColor="border-orange-500" />
                  {(cashStats.byPaymentMethod || []).map((pm) => {
                    const isUPI = pm.paymentMethod === "UPI"
                    const isPOS = pm.paymentMethod === "POS"
                    return (
                      <StatCard
                        key={pm.paymentMethod}
                        label={`${PAYMENT_LABELS[pm.paymentMethod] || pm.paymentMethod} से दान`}
                        value={`₹${fmtCurrency(pm.total)}`}
                        subValue={`${pm.count} दान`}
                        icon={isUPI ? Smartphone : isPOS ? CreditCard : Banknote}
                        iconColor={isUPI ? "text-purple-600" : isPOS ? "text-blue-600" : "text-emerald-600"}
                        bgColor={isUPI ? "bg-purple-50" : isPOS ? "bg-blue-50" : "bg-emerald-50"}
                        borderColor={isUPI ? "border-purple-500" : isPOS ? "border-blue-500" : "border-emerald-500"}
                      />
                    )
                  })}
                </div>

                {cashStats.byPurpose.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">उद्देश्य अनुसार विवरण</p>
                    <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-4">
                      {cashStats.byPurpose.map((p) => (
                        <div key={p.purpose} className="flex items-center justify-between rounded-xl border border-orange-100 p-3 bg-orange-50/30 hover:bg-orange-50/60 transition-colors">
                          <div>
                            <p className="text-sm font-medium text-gray-800">{CASH_PURPOSE_LABELS[p.purpose] || p.purpose}</p>
                            <p className="text-[11px] text-gray-400">{p.count} दान</p>
                          </div>
                          <p className="font-bold text-orange-700">₹{fmtCurrency(p.total)}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-gray-400 text-center py-8 text-sm">कोई नकद दान रिकॉर्ड नहीं</p>
            )}
          </div>
        </section>

        {/* ══ वस्तु दान Section ══ */}
        <section className="rounded-2xl border border-amber-100 bg-white shadow-sm overflow-hidden">
          <div className="border-b border-amber-50 bg-gradient-to-r from-amber-50/80 to-white px-5 py-4">
            <h2 className="text-lg font-bold flex items-center gap-2 text-amber-700">
              <div className="rounded-lg bg-amber-100 p-1.5"><Gift className="h-4 w-4 text-amber-600" /></div>
              वस्तु दान रिपोर्ट
            </h2>
          </div>
          <div className="p-4 sm:p-5">
            {vastuLoading ? <SectionSkeleton /> : vastuStats ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                  <StatCard label="कुल वस्तु दान" value={String(vastuStats.totalDonations)} subValue="रसीदें" icon={Gift} iconColor="text-amber-600" bgColor="bg-amber-50" borderColor="border-amber-500" />
                  <StatCard label="कुल वस्तुएं" value={String(vastuStats.totalItems)} subValue="आइटम" icon={Package} iconColor="text-amber-700" bgColor="bg-amber-50" borderColor="border-amber-400" />
                  <StatCard label="अद्वितीय दाता" value={String(vastuStats.uniqueDonors)} subValue="व्यक्ति" icon={Users} iconColor="text-amber-600" bgColor="bg-amber-50" borderColor="border-amber-500" />
                </div>

                {vastuStats.byCategory.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">श्रेणी अनुसार विवरण</p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {vastuStats.byCategory.map((cat) => (
                        <div key={cat.category} className="flex items-center justify-between rounded-xl border border-amber-100 p-4 bg-amber-50/30 hover:bg-amber-50/60 transition-colors">
                          <div>
                            <p className="font-medium text-gray-800">{VASTU_CATEGORY_LABELS[cat.category] || cat.category}</p>
                            <p className="text-[11px] text-gray-400">{cat.donationCount} दान में</p>
                          </div>
                          <Badge variant="outline" className="text-amber-700 border-amber-300 bg-amber-100 text-lg px-3 font-bold">
                            {cat.itemCount}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-gray-400 text-center py-8 text-sm">कोई वस्तु दान रिकॉर्ड नहीं</p>
            )}
          </div>
        </section>

        {/* ══ Recent Bookings ══ */}
        {data?.recentBookings && data.recentBookings.length > 0 && (
          <section className="rounded-2xl border border-gray-100 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-gray-50 bg-gradient-to-r from-gray-50/80 to-white px-5 py-4">
              <h2 className="text-lg font-bold flex items-center gap-2 text-gray-700">
                <div className="rounded-lg bg-gray-100 p-1.5"><Clock className="h-4 w-4 text-gray-600" /></div>
                हाल की बुकिंग
              </h2>
            </div>
            <div className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50/50">
                      <TableHead className="text-xs font-semibold uppercase tracking-wide text-gray-500">रसीद नं.</TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wide text-gray-500">भक्त</TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wide text-gray-500 text-right">राशि</TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wide text-gray-500">भुगतान</TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wide text-gray-500">स्थिति</TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wide text-gray-500">समय</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.recentBookings.map((order) => {
                      const st = STATUS_CONFIG[order.status] || { label: order.status, className: "" }
                      const orderDate = new Date(order.createdAt)
                      const timeStr = isToday(orderDate) ? format(orderDate, "HH:mm") : format(orderDate, "dd/MM")
                      return (
                        <TableRow key={order.id} className="hover:bg-orange-50/30 transition-colors">
                          <TableCell className="font-mono text-xs text-gray-600">
                            {order.bookingNumber || order.orderId.slice(0, 15)}
                          </TableCell>
                          <TableCell className="font-medium text-gray-900">{order.customerName}</TableCell>
                          <TableCell className="text-right font-bold text-gray-900">₹{fmtCurrency(order.amount)}</TableCell>
                          <TableCell className="text-sm text-gray-600">{PAYMENT_LABELS[order.paymentMethod || ""] || "—"}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className={`text-[11px] font-medium border ${st.className}`}>{st.label}</Badge>
                          </TableCell>
                          <TableCell className="text-sm text-gray-400 font-mono">{timeStr}</TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>
          </section>
        )}

        {/* ── Footer: Version + Branding ── */}
        <footer className="pt-4 pb-6">
          <div className="flex flex-col items-center gap-2">
            <div className="h-px w-32 bg-gradient-to-r from-transparent via-orange-200 to-transparent" />
            <div className="flex items-center gap-2 text-[11px] text-gray-400">
              <span>Mandir Seva Counter</span>
              <span className="text-gray-300">|</span>
              <span>v{APP_VERSION}</span>
            </div>
            <p className="text-[11px] text-gray-400">
              Powered by{" "}
              <a
                href="https://placego.online"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-orange-500 hover:text-orange-600 transition-colors"
              >
                PlaceGo.online
              </a>
            </p>
          </div>
        </footer>

      </div>
    </div>
  )
}
