"use client"

import { useState } from "react"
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
  Sparkles,
  Users,
  Package,
  TrendingUp,
  CalendarDays,
  Ticket,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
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
import { useTokenDashboard } from "@/data-hooks/mutation-query/useToken"
import type { LucideIcon } from "lucide-react"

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
  OTHER: "अन्य",
}

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  PAID: { label: "सफल", className: "bg-green-100 text-green-800" },
  PENDING: { label: "लंबित", className: "bg-amber-100 text-amber-800" },
  CANCELLED: { label: "रद्द", className: "bg-red-100 text-red-800" },
}

const CASH_PURPOSE_LABELS: Record<string, string> = {
  general: "सामान्य दान", construction: "निर्माण कार्य", maintenance: "रख-रखाव",
  mata_charan: "माता चरण", puja: "पूजा/अर्चना", navratri: "नवरात्रि",
  bhog: "भोग/प्रसाद सेवा", anna_kshetra: "अन्न क्षेत्र", gau_seva: "गौ सेवा", other: "अन्य",
}

const VASTU_CATEGORY_LABELS: Record<string, string> = {
  metal: "धातु दान", clothing: "साड़ी एवं वस्त्र दान", food: "अन्न दान",
}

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
    <Card className={borderColor ? `border-l-4 ${borderColor}` : ""}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted-foreground truncate">{label}</p>
            <p className="mt-1 text-2xl font-bold">{value}</p>
            {subValue && <p className="text-xs text-muted-foreground">{subValue}</p>}
          </div>
          <div className={`rounded-lg p-2 ${bgColor} flex-shrink-0 ml-2`}>
            <Icon className={`h-5 w-5 ${iconColor}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function SectionSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Card key={i}>
          <CardContent className="p-4">
            <Skeleton className="mb-2 h-4 w-24" />
            <Skeleton className="h-8 w-32" />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

export default function CounterDashboard() {
  const [fromDate, setFromDate] = useState(todayStr())
  const [toDate, setToDate] = useState(todayStr())

  const dateFilters = { from: fromDate || undefined, to: toDate || undefined }
  const { data, isLoading } = useSevaDashboard(dateFilters)
  const { data: cashStats, isLoading: cashLoading } = useCashDashboard(dateFilters)
  const { data: vastuStats, isLoading: vastuLoading } = usePhysicalDashboard(dateFilters)
  const { data: tokenStats, isLoading: tokenLoading } = useTokenDashboard(dateFilters)

  const grandTotal = (data?.totalCollection || 0) + (cashStats?.totalAmount || 0) + (tokenStats?.totalAmount || 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-xl p-5 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <TrendingUp className="h-6 w-6" />
              काउंटर डैशबोर्ड
            </h1>
            <p className="text-orange-100 text-sm mt-1">सभी सेवाओं की रिपोर्ट एक नज़र में</p>
          </div>
          <div className="flex items-center gap-2 bg-white/15 rounded-lg p-2 backdrop-blur-sm">
            <CalendarDays className="h-4 w-4 text-orange-100" />
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="min-h-[40px] w-[140px] bg-white/20 border-white/30 text-white placeholder:text-white/60 [&::-webkit-calendar-picker-indicator]:invert"
            />
            <span className="text-orange-100 text-sm">से</span>
            <Input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="min-h-[40px] w-[140px] bg-white/20 border-white/30 text-white placeholder:text-white/60 [&::-webkit-calendar-picker-indicator]:invert"
            />
          </div>
        </div>

        {/* Grand Total */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white/15 rounded-lg p-3 backdrop-blur-sm">
            <p className="text-orange-100 text-xs">कुल नकद संग्रह</p>
            <p className="text-2xl font-bold">₹{fmtCurrency(grandTotal)}</p>
          </div>
          <div className="bg-white/15 rounded-lg p-3 backdrop-blur-sm">
            <p className="text-orange-100 text-xs">कुल बुकिंग / दान</p>
            <p className="text-2xl font-bold">{(data?.totalBookings || 0) + (cashStats?.totalDonations || 0) + (vastuStats?.totalDonations || 0) + (tokenStats?.totalTokens || 0)}</p>
          </div>
          <div className="bg-white/15 rounded-lg p-3 backdrop-blur-sm">
            <p className="text-orange-100 text-xs">वस्तु दान</p>
            <p className="text-2xl font-bold">{vastuStats?.totalItems || 0} वस्तुएं</p>
          </div>
        </div>
      </div>

      {/* ══ सेवा बुकिंग Section ══ */}
      <Card className="border-blue-200">
        <CardHeader className="pb-3 bg-gradient-to-r from-blue-50 to-white rounded-t-lg">
          <CardTitle className="text-lg flex items-center gap-2 text-blue-700">
            <ShoppingCart className="h-5 w-5" />
            सेवा बुकिंग रिपोर्ट
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          {isLoading ? <SectionSkeleton /> : data ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <StatCard label="कुल बुकिंग" value={String(data.totalBookings)} icon={ShoppingCart} iconColor="text-blue-600" bgColor="bg-blue-100" borderColor="border-blue-500" />
                <StatCard label="कुल संग्रह" value={`₹${fmtCurrency(data.totalCollection)}`} subValue={`${data.totalPaidCount} भुगतान`} icon={Wallet} iconColor="text-green-600" bgColor="bg-green-100" borderColor="border-green-500" />
                <StatCard label="लंबित भुगतान" value={`₹${fmtCurrency(data.pendingPayments.amount)}`} subValue={`${data.pendingPayments.count} बुकिंग`} icon={Clock} iconColor="text-amber-600" bgColor="bg-amber-100" borderColor="border-amber-500" />
                <StatCard label="नकद संग्रह" value={`₹${fmtCurrency(data.cashCollection.amount)}`} subValue={`${data.cashCollection.count} भुगतान`} icon={Banknote} iconColor="text-emerald-600" bgColor="bg-emerald-100" borderColor="border-emerald-500" />
              </div>

              {/* Payment Method Breakdown */}
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                <div className="flex items-center gap-3 rounded-lg border p-3 bg-blue-50/50">
                  <Smartphone className="h-5 w-5 text-blue-600" />
                  <div>
                    <p className="text-xs text-muted-foreground">UPI संग्रह</p>
                    <p className="font-bold">₹{fmtCurrency(data.upiCollection.amount)}</p>
                    <p className="text-xs text-muted-foreground">{data.upiCollection.count} भुगतान</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-lg border p-3 bg-purple-50/50">
                  <CreditCard className="h-5 w-5 text-purple-600" />
                  <div>
                    <p className="text-xs text-muted-foreground">कार्ड संग्रह</p>
                    <p className="font-bold">₹{fmtCurrency(data.cardCollection.amount)}</p>
                    <p className="text-xs text-muted-foreground">{data.cardCollection.count} भुगतान</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-lg border p-3 bg-gray-50">
                  <MoreHorizontal className="h-5 w-5 text-gray-600" />
                  <div>
                    <p className="text-xs text-muted-foreground">अन्य संग्रह</p>
                    <p className="font-bold">₹{fmtCurrency(data.otherCollection.amount)}</p>
                    <p className="text-xs text-muted-foreground">{data.otherCollection.count} भुगतान</p>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* ══ नकद दान Section ══ */}
      <Card className="border-orange-200">
        <CardHeader className="pb-3 bg-gradient-to-r from-orange-50 to-white rounded-t-lg">
          <CardTitle className="text-lg flex items-center gap-2 text-orange-700">
            <Banknote className="h-5 w-5" />
            नकद दान रिपोर्ट
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          {cashLoading ? <SectionSkeleton /> : cashStats ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                <StatCard label="कुल दान राशि" value={`₹${fmtCurrency(cashStats.totalAmount)}`} subValue={`${cashStats.totalDonations} दान`} icon={IndianRupee} iconColor="text-orange-600" bgColor="bg-orange-100" borderColor="border-orange-500" />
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
                      bgColor={isUPI ? "bg-purple-100" : isPOS ? "bg-blue-100" : "bg-emerald-100"}
                      borderColor={isUPI ? "border-purple-500" : isPOS ? "border-blue-500" : "border-emerald-500"}
                    />
                  )
                })}
              </div>

              {/* Purpose Breakdown */}
              {cashStats.byPurpose.length > 0 && (
                <div>
                  <p className="text-sm font-semibold text-muted-foreground mb-2">उद्देश्य अनुसार विवरण</p>
                  <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-4">
                    {cashStats.byPurpose.map((p) => (
                      <div key={p.purpose} className="flex items-center justify-between rounded-lg border p-3 bg-orange-50/50">
                        <div>
                          <p className="text-sm font-medium">{CASH_PURPOSE_LABELS[p.purpose] || p.purpose}</p>
                          <p className="text-xs text-muted-foreground">{p.count} दान</p>
                        </div>
                        <p className="font-bold text-orange-700">₹{fmtCurrency(p.total)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-muted-foreground text-center py-6">कोई नकद दान रिकॉर्ड नहीं</p>
          )}
        </CardContent>
      </Card>

      {/* ══ वस्तु दान Section ══ */}
      <Card className="border-amber-200">
        <CardHeader className="pb-3 bg-gradient-to-r from-amber-50 to-white rounded-t-lg">
          <CardTitle className="text-lg flex items-center gap-2 text-amber-700">
            <Gift className="h-5 w-5" />
            वस्तु दान रिपोर्ट
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          {vastuLoading ? <SectionSkeleton /> : vastuStats ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                <StatCard label="कुल वस्तु दान" value={String(vastuStats.totalDonations)} subValue="रसीदें" icon={Gift} iconColor="text-amber-600" bgColor="bg-amber-100" borderColor="border-amber-500" />
                <StatCard label="कुल वस्तुएं" value={String(vastuStats.totalItems)} subValue="आइटम" icon={Package} iconColor="text-amber-700" bgColor="bg-amber-50" borderColor="border-amber-400" />
                <StatCard label="अद्वितीय दाता" value={String(vastuStats.uniqueDonors)} subValue="व्यक्ति" icon={Users} iconColor="text-amber-600" bgColor="bg-amber-100" borderColor="border-amber-500" />
              </div>

              {/* Category Breakdown */}
              {vastuStats.byCategory.length > 0 && (
                <div>
                  <p className="text-sm font-semibold text-muted-foreground mb-2">श्रेणी अनुसार विवरण</p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {vastuStats.byCategory.map((cat) => (
                      <div key={cat.category} className="flex items-center justify-between rounded-lg border p-4 bg-amber-50/50">
                        <div>
                          <p className="font-medium">{VASTU_CATEGORY_LABELS[cat.category] || cat.category}</p>
                          <p className="text-xs text-muted-foreground">{cat.donationCount} दान में</p>
                        </div>
                        <Badge variant="outline" className="text-amber-700 border-amber-300 bg-amber-100 text-lg px-3">
                          {cat.itemCount}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-muted-foreground text-center py-6">कोई वस्तु दान रिकॉर्ड नहीं</p>
          )}
        </CardContent>
      </Card>

      {/* ══ टोकन Section ══ */}
      <Card className="border-purple-200">
        <CardHeader className="pb-3 bg-gradient-to-r from-purple-50 to-white rounded-t-lg">
          <CardTitle className="text-lg flex items-center gap-2 text-purple-700">
            <Ticket className="h-5 w-5" />
            टोकन रिपोर्ट
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          {tokenLoading ? <SectionSkeleton /> : tokenStats ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                <StatCard label="कुल टोकन" value={String(tokenStats.totalTokens)} icon={Ticket} iconColor="text-purple-600" bgColor="bg-purple-100" borderColor="border-purple-500" />
                <StatCard label="कुल राशि" value={`₹${fmtCurrency(tokenStats.totalAmount)}`} icon={IndianRupee} iconColor="text-purple-700" bgColor="bg-purple-50" borderColor="border-purple-400" />
              </div>

              {tokenStats.byType.length > 0 && (
                <div>
                  <p className="text-sm font-semibold text-muted-foreground mb-2">प्रकार अनुसार विवरण</p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {tokenStats.byType.map((t) => (
                      <div key={t.tokenTypeName} className="flex items-center justify-between rounded-lg border p-3 bg-purple-50/50">
                        <div>
                          <p className="font-medium">{t.tokenTypeName}</p>
                          <p className="text-xs text-muted-foreground">{t.count} टोकन</p>
                        </div>
                        <Badge variant="outline" className="text-purple-700 border-purple-300 bg-purple-100 px-3">
                          ₹{fmtCurrency(t.total)}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-muted-foreground text-center py-6">कोई टोकन रिकॉर्ड नहीं</p>
          )}
        </CardContent>
      </Card>

      {/* ══ Recent Bookings ══ */}
      {data?.recentBookings && data.recentBookings.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="h-5 w-5 text-gray-500" />
              हाल की बुकिंग
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>रसीद नं.</TableHead>
                    <TableHead>भक्त</TableHead>
                    <TableHead className="text-right">राशि</TableHead>
                    <TableHead>भुगतान</TableHead>
                    <TableHead>स्थिति</TableHead>
                    <TableHead>समय</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.recentBookings.map((order) => {
                    const st = STATUS_CONFIG[order.status] || { label: order.status, className: "" }
                    const orderDate = new Date(order.createdAt)
                    const timeStr = isToday(orderDate) ? format(orderDate, "HH:mm") : format(orderDate, "dd/MM")

                    return (
                      <TableRow key={order.id}>
                        <TableCell className="font-mono text-xs">
                          {order.bookingNumber || order.orderId.slice(0, 15)}
                        </TableCell>
                        <TableCell className="font-medium">{order.customerName}</TableCell>
                        <TableCell className="text-right font-semibold">₹{fmtCurrency(order.amount)}</TableCell>
                        <TableCell className="text-sm">{PAYMENT_LABELS[order.paymentMethod || ""] || "—"}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className={st.className}>{st.label}</Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{timeStr}</TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
