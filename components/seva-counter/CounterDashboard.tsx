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
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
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
import { Gift } from "lucide-react"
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
  OTHER: "अन्य",
}

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  PAID: { label: "सफल", className: "bg-green-100 text-green-800" },
  PENDING: { label: "लंबित", className: "bg-amber-100 text-amber-800" },
  CANCELLED: { label: "रद्द", className: "bg-red-100 text-red-800" },
}

interface StatCardProps {
  label: string
  value: string
  subValue?: string
  icon: LucideIcon
  iconColor: string
  bgColor: string
}

function StatCard({ label, value, subValue, icon: Icon, iconColor, bgColor }: StatCardProps) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-bold">{value}</p>
            {subValue && <p className="text-xs text-muted-foreground">{subValue}</p>}
          </div>
          <div className={`rounded-lg p-2 ${bgColor}`}>
            <Icon className={`h-5 w-5 ${iconColor}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default function CounterDashboard() {
  const [fromDate, setFromDate] = useState(todayStr())
  const [toDate, setToDate] = useState(todayStr())

  const { data, isLoading } = useSevaDashboard({
    from: fromDate || undefined,
    to: toDate || undefined,
  })
  const { data: cashStats, isLoading: cashLoading } = useCashDashboard({
    from: fromDate || undefined,
    to: toDate || undefined,
  })

  return (
    <div className="space-y-6">
      {/* Header + Date Filter */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">काउंटर डैशबोर्ड</h1>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">से:</span>
          <Input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="min-h-[44px] w-[160px]"
          />
          <span className="text-sm text-muted-foreground">तक:</span>
          <Input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="min-h-[44px] w-[160px]"
          />
        </div>
      </div>

      {/* Stat Cards */}
      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 7 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <Skeleton className="mb-2 h-4 w-24" />
                <Skeleton className="h-8 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : data ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <StatCard
            label="कुल बुकिंग"
            value={String(data.totalBookings)}
            icon={IndianRupee}
            iconColor="text-blue-600"
            bgColor="bg-blue-100"
          />
          <StatCard
            label="कुल संग्रह"
            value={`₹${fmtCurrency(data.totalCollection)}`}
            subValue={`${data.totalPaidCount} भुगतान`}
            icon={Wallet}
            iconColor="text-green-600"
            bgColor="bg-green-100"
          />
          <StatCard
            label="नकद संग्रह"
            value={`₹${fmtCurrency(data.cashCollection.amount)}`}
            subValue={`${data.cashCollection.count} भुगतान`}
            icon={Banknote}
            iconColor="text-emerald-600"
            bgColor="bg-emerald-100"
          />
          <StatCard
            label="UPI संग्रह"
            value={`₹${fmtCurrency(data.upiCollection.amount)}`}
            subValue={`${data.upiCollection.count} भुगतान`}
            icon={Smartphone}
            iconColor="text-blue-600"
            bgColor="bg-blue-100"
          />
          <StatCard
            label="कार्ड संग्रह"
            value={`₹${fmtCurrency(data.cardCollection.amount)}`}
            subValue={`${data.cardCollection.count} भुगतान`}
            icon={CreditCard}
            iconColor="text-purple-600"
            bgColor="bg-purple-100"
          />
          <StatCard
            label="अन्य संग्रह"
            value={`₹${fmtCurrency(data.otherCollection.amount)}`}
            subValue={`${data.otherCollection.count} भुगतान`}
            icon={MoreHorizontal}
            iconColor="text-gray-600"
            bgColor="bg-gray-100"
          />
          <StatCard
            label="लंबित भुगतान"
            value={`₹${fmtCurrency(data.pendingPayments.amount)}`}
            subValue={`${data.pendingPayments.count} बुकिंग`}
            icon={Clock}
            iconColor="text-amber-600"
            bgColor="bg-amber-100"
          />
          {cashStats && (
            <StatCard
              label="नकद दान"
              value={`₹${fmtCurrency(cashStats.totalAmount)}`}
              subValue={`${cashStats.totalDonations} दान`}
              icon={Gift}
              iconColor="text-orange-600"
              bgColor="bg-orange-100"
            />
          )}
        </div>
      ) : null}

      {/* Recent Bookings */}
      {data?.recentBookings && data.recentBookings.length > 0 && (
        <div>
          <h2 className="mb-3 text-lg font-semibold">हाल की बुकिंग</h2>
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
                  const st = STATUS_CONFIG[order.status] || {
                    label: order.status,
                    className: "",
                  }
                  const orderDate = new Date(order.createdAt)
                  const timeStr = isToday(orderDate)
                    ? format(orderDate, "HH:mm")
                    : format(orderDate, "dd/MM")

                  return (
                    <TableRow key={order.id}>
                      <TableCell className="font-mono text-xs">
                        {order.bookingNumber || order.orderId.slice(0, 15)}
                      </TableCell>
                      <TableCell className="font-medium">{order.customerName}</TableCell>
                      <TableCell className="text-right font-semibold">
                        ₹{fmtCurrency(order.amount)}
                      </TableCell>
                      <TableCell className="text-sm">
                        {PAYMENT_LABELS[order.paymentMethod || ""] || "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={st.className}>
                          {st.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{timeStr}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  )
}
