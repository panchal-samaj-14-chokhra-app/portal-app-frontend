"use client"

import { useState, useMemo } from "react"
import { format, isToday, isYesterday, differenceInHours } from "date-fns"
import {
  ShoppingCart, Sparkles, Banknote, Gift, Search, ChevronLeft, ChevronRight,
  Clock, IndianRupee, FileText, Globe, Monitor, Printer, Eye, Loader2,
  CalendarDays, TrendingUp, Bell,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import ReceiptView from "@/components/seva-counter/ReceiptView"
import { printSevaReceipt } from "@/lib/thermalReceipt"
import { useSevaBookings } from "@/data-hooks/mutation-query/useSevaCounter"
import { useShringarBookings } from "@/data-hooks/mutation-query/useShringar"
import { useCashDonationList } from "@/data-hooks/mutation-query/useCashDonation"
import { useDonationList } from "@/data-hooks/mutation-query/usePhysicalDonation"
import type { SevaBooking } from "@/data-hooks/requests/seva-counter"
import type { Booking as ShringarBookingType } from "@/data-hooks/requests/shringar"
import type { CashDonation } from "@/data-hooks/requests/cash-donation"

const fmt = (n: number) => `₹${n.toLocaleString("hi-IN")}`

const SOURCE_CONFIG: Record<string, { label: string; className: string }> = {
  OFFLINE_COUNTER: { label: "काउंटर", className: "bg-blue-50 text-blue-700 border-blue-200" },
  counter: { label: "काउंटर", className: "bg-blue-50 text-blue-700 border-blue-200" },
  website: { label: "वेबसाइट", className: "bg-purple-50 text-purple-700 border-purple-200" },
  admin: { label: "एडमिन", className: "bg-gray-50 text-gray-700 border-gray-200" },
}

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  PAID: { label: "सफल", className: "bg-green-100 text-green-800" },
  confirmed: { label: "पुष्ट", className: "bg-green-100 text-green-800" },
  PENDING: { label: "लंबित", className: "bg-amber-100 text-amber-800" },
  pending: { label: "लंबित", className: "bg-amber-100 text-amber-800" },
  CANCELLED: { label: "रद्द", className: "bg-red-100 text-red-800" },
  cancelled: { label: "रद्द", className: "bg-red-100 text-red-800" },
  FAILED: { label: "असफल", className: "bg-red-100 text-red-800" },
}

const TYPE_CONFIG = {
  seva: { label: "सेवा बुकिंग", icon: ShoppingCart, color: "text-blue-600", bg: "bg-blue-50", border: "border-blue-200" },
  shringar: { label: "श्रृंगार", icon: Sparkles, color: "text-pink-600", bg: "bg-pink-50", border: "border-pink-200" },
  cash: { label: "नकद दान", icon: Banknote, color: "text-green-600", bg: "bg-green-50", border: "border-green-200" },
  vastu: { label: "वस्तु दान", icon: Gift, color: "text-orange-600", bg: "bg-orange-50", border: "border-orange-200" },
}

const PAYMENT_LABELS: Record<string, string> = {
  CASH: "नकद", UPI: "UPI", POS_CARD: "कार्ड", CHEQUE: "चेक", OTHER: "अन्य",
}

const PURPOSE_MAP: Record<string, string> = {
  general: "सामान्य दान", construction: "मंदिर निर्माण", maintenance: "मंदिर रखरखाव",
  mata_charan: "माता रानी समर्पण", puja: "पूजा/अनुष्ठान", navratri: "नवरात्रि उत्सव",
  bhog: "भोग/प्रसाद सेवा", anna_kshetra: "अन्न क्षेत्र", gau_seva: "गौ सेवा", other: "अन्य",
}

const SLOT_LABELS: Record<string, string> = {
  pratah: "प्रातः श्रृंगार", madhyantar: "मध्यान्तर श्रृंगार",
}

type UnifiedEntry = {
  id: string
  type: "seva" | "shringar" | "cash" | "vastu"
  name: string
  phone: string
  amount: number
  status: string
  source: string
  payment: string
  detail: string
  date: Date
  raw: any
}

function timeLabel(d: Date): string {
  const hrs = differenceInHours(new Date(), d)
  if (hrs < 1) return "अभी"
  if (isToday(d)) return `आज ${format(d, "hh:mm a")}`
  if (isYesterday(d)) return `कल ${format(d, "hh:mm a")}`
  return format(d, "dd/MM/yyyy hh:mm a")
}

export default function BookingManagementPage() {
  const [search, setSearch] = useState("")
  const [typeFilter, setTypeFilter] = useState("")
  const [sourceFilter, setSourceFilter] = useState("")
  const [page, setPage] = useState(1)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [sevaDetail, setSevaDetail] = useState<SevaBooking | null>(null)
  const [dismissedNew, setDismissedNew] = useState(false)
  const limit = 25

  const { data: sevaData, isLoading: sevaLoading } = useSevaBookings({ page: 1, limit: 100 })
  const { data: shringarData, isLoading: shringarLoading } = useShringarBookings()
  const { data: cashData, isLoading: cashLoading } = useCashDonationList({ page: 1, limit: 100 })
  const { data: vastuData, isLoading: vastuLoading } = useDonationList({ page: 1, limit: 100 })

  const isLoading = sevaLoading || shringarLoading || cashLoading || vastuLoading

  const allEntries = useMemo(() => {
    const entries: UnifiedEntry[] = []

    sevaData?.orders?.forEach((o) => {
      entries.push({
        id: `seva-${o.id}`,
        type: "seva",
        name: o.customerName,
        phone: o.customerPhone || "",
        amount: o.amount,
        status: o.status,
        source: o.source || "OFFLINE_COUNTER",
        payment: PAYMENT_LABELS[o.paymentMethod || ""] || o.paymentMethod || "—",
        detail: o.items.map((i) => i.name).join(", "),
        date: new Date(o.createdAt),
        raw: o,
      })
    })

    shringarData?.data?.filter((b) => b.status !== "blocked").forEach((b) => {
      entries.push({
        id: `shringar-${b.id}`,
        type: "shringar",
        name: b.name,
        phone: b.phone || "",
        amount: b.amount || 0,
        status: b.status,
        source: b.source || "counter",
        payment: PAYMENT_LABELS[b.paymentMethod || ""] || b.paymentMethod || "—",
        detail: `${format(new Date(b.date), "dd/MM/yyyy")} — ${SLOT_LABELS[b.slot || ""] || b.slot || ""}`,
        date: new Date(b.createdAt),
        raw: b,
      })
    })

    cashData?.donations?.forEach((d) => {
      entries.push({
        id: `cash-${d.id}`,
        type: "cash",
        name: d.donorName,
        phone: d.donorPhone || "",
        amount: d.totalAmount,
        status: "PAID",
        source: "OFFLINE_COUNTER",
        payment: PAYMENT_LABELS[d.paymentMethod] || d.paymentMethod || "नकद",
        detail: PURPOSE_MAP[d.purpose] || d.customPurpose || d.purpose,
        date: new Date(d.createdAt),
        raw: d,
      })
    })

    vastuData?.donations?.forEach((d: any) => {
      entries.push({
        id: `vastu-${d.id}`,
        type: "vastu",
        name: d.donorName,
        phone: d.donorPhone || "",
        amount: 0,
        status: "PAID",
        source: "OFFLINE_COUNTER",
        payment: "—",
        detail: `${d.items?.length || 0} वस्तुएं`,
        date: new Date(d.createdAt),
        raw: d,
      })
    })

    entries.sort((a, b) => b.date.getTime() - a.date.getTime())
    return entries
  }, [sevaData, shringarData, cashData, vastuData])

  const filtered = useMemo(() => {
    let list = allEntries
    if (typeFilter) list = list.filter((e) => e.type === typeFilter)
    if (sourceFilter) {
      list = list.filter((e) => {
        if (sourceFilter === "counter") return e.source === "OFFLINE_COUNTER" || e.source === "counter"
        if (sourceFilter === "website") return e.source === "website"
        return true
      })
    }
    if (search) {
      const q = search.toLowerCase()
      list = list.filter((e) =>
        e.name.toLowerCase().includes(q) || e.phone.includes(q) || e.detail.toLowerCase().includes(q)
      )
    }
    return list
  }, [allEntries, typeFilter, sourceFilter, search])

  const totalPages = Math.ceil(filtered.length / limit)
  const paged = filtered.slice((page - 1) * limit, page * limit)

  const todayEntries = allEntries.filter((e) => isToday(e.date))
  const todayRevenue = todayEntries.reduce((s, e) => s + e.amount, 0)
  const newCount = allEntries.filter((e) => differenceInHours(new Date(), e.date) < 6).length

  const typeCounts = useMemo(() => {
    const counts = { seva: 0, shringar: 0, cash: 0, vastu: 0 }
    todayEntries.forEach((e) => counts[e.type]++)
    return counts
  }, [todayEntries])

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <CalendarDays className="h-6 w-6 text-orange-500" />
            बुकिंग एक्टिविटी
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">सभी सेवाओं का लाइव लॉग</p>
        </div>
        {!dismissedNew && newCount > 0 && (
          <button
            onClick={() => setDismissedNew(true)}
            className="relative flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-white text-sm font-semibold shadow-lg shadow-orange-200 animate-pulse hover:animate-none hover:bg-orange-600 transition"
          >
            <Bell className="h-4 w-4" />
            {newCount} नई
            <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-red-500 border-2 border-white" />
          </button>
        )}
      </div>

      {/* Today Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Card className="border-0 shadow-sm bg-gradient-to-br from-emerald-50 to-emerald-100 col-span-2 lg:col-span-1">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-emerald-600 mb-1">
              <IndianRupee className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-wide">आज की आय</span>
            </div>
            <p className="text-2xl font-extrabold text-emerald-700">{isLoading ? "..." : fmt(todayRevenue)}</p>
            <p className="text-xs text-emerald-500 mt-0.5">{todayEntries.length} लेन-देन</p>
          </CardContent>
        </Card>
        {(["seva", "shringar", "cash", "vastu"] as const).map((t) => {
          const cfg = TYPE_CONFIG[t]
          const Icon = cfg.icon
          return (
            <Card key={t} className={`border-0 shadow-sm ${cfg.bg}`}>
              <CardContent className="p-4">
                <div className={`flex items-center gap-2 ${cfg.color} mb-1`}>
                  <Icon className="h-4 w-4" />
                  <span className="text-xs font-semibold uppercase tracking-wide">{cfg.label}</span>
                </div>
                <p className={`text-2xl font-extrabold ${cfg.color}`}>{isLoading ? "..." : typeCounts[t]}</p>
                <p className="text-xs text-gray-500">आज</p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Filters */}
      <Card className="border-gray-100 shadow-sm">
        <CardContent className="p-3">
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="नाम, मोबाइल, या विवरण खोजें..."
                className="pl-10"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              />
            </div>
            <Select value={typeFilter} onValueChange={(v) => { setTypeFilter(v === "all" ? "" : v); setPage(1) }}>
              <SelectTrigger className="w-full sm:w-[150px]"><SelectValue placeholder="सभी प्रकार" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">सभी प्रकार</SelectItem>
                <SelectItem value="seva">सेवा बुकिंग</SelectItem>
                <SelectItem value="shringar">श्रृंगार</SelectItem>
                <SelectItem value="cash">नकद दान</SelectItem>
                <SelectItem value="vastu">वस्तु दान</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sourceFilter} onValueChange={(v) => { setSourceFilter(v === "all" ? "" : v); setPage(1) }}>
              <SelectTrigger className="w-full sm:w-[150px]"><SelectValue placeholder="सभी स्रोत" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">सभी स्रोत</SelectItem>
                <SelectItem value="counter">काउंटर</SelectItem>
                <SelectItem value="website">वेबसाइट</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Activity Feed */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <FileText className="h-10 w-10 mx-auto mb-3 opacity-50" />
          <p>कोई बुकिंग नहीं मिली</p>
        </div>
      ) : (
        <div className="space-y-2">
          {paged.map((entry) => {
            const cfg = TYPE_CONFIG[entry.type]
            const Icon = cfg.icon
            const isNew = differenceInHours(new Date(), entry.date) < 6
            const isExpanded = expandedId === entry.id
            const st = STATUS_CONFIG[entry.status]
            const src = SOURCE_CONFIG[entry.source] || SOURCE_CONFIG["OFFLINE_COUNTER"]

            return (
              <div key={entry.id}>
                <button
                  onClick={() => {
                    if (entry.type === "seva") {
                      setSevaDetail(entry.raw)
                    } else {
                      setExpandedId(isExpanded ? null : entry.id)
                    }
                  }}
                  className={`w-full text-left rounded-xl border p-4 transition-all hover:shadow-md ${
                    isExpanded ? `${cfg.bg} ${cfg.border}` : "bg-white border-gray-100 hover:border-gray-200"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {/* Type Icon */}
                    <div className={`flex-shrink-0 h-10 w-10 rounded-xl ${cfg.bg} flex items-center justify-center`}>
                      <Icon className={`h-5 w-5 ${cfg.color}`} />
                    </div>

                    {/* Main Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-gray-900 truncate">{entry.name}</span>
                        {isNew && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-bold text-white">
                            NEW
                          </span>
                        )}
                        <Badge variant="outline" className={`text-[10px] ${src?.className || ""}`}>
                          {src?.label || entry.source}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 text-xs text-gray-500">
                        <span className={`font-medium ${cfg.color}`}>{cfg.label}</span>
                        <span>·</span>
                        <span className="truncate">{entry.detail}</span>
                      </div>
                    </div>

                    {/* Amount + Status + Time */}
                    <div className="flex-shrink-0 text-right space-y-1">
                      {entry.amount > 0 && (
                        <p className="font-bold text-gray-900">{fmt(entry.amount)}</p>
                      )}
                      <div className="flex items-center gap-1.5 justify-end">
                        {st && (
                          <Badge variant="outline" className={`text-[10px] ${st.className}`}>
                            {st.label}
                          </Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-gray-400 flex items-center gap-1 justify-end">
                        <Clock className="h-3 w-3" />
                        {timeLabel(entry.date)}
                      </p>
                    </div>
                  </div>
                </button>

                {/* Expanded Detail (non-seva) */}
                {isExpanded && entry.type !== "seva" && (
                  <div className={`mt-1 rounded-xl ${cfg.bg} border ${cfg.border} p-4 text-sm space-y-2 animate-in fade-in-0 slide-in-from-top-2 duration-200`}>
                    {entry.type === "shringar" && (() => {
                      const b = entry.raw as ShringarBookingType
                      return (
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <p><span className="font-semibold">भक्त:</span> {b.name}</p>
                            <p><span className="font-semibold">मोबाइल:</span> {b.phone || "—"}</p>
                            <p><span className="font-semibold">तिथि:</span> {format(new Date(b.date), "dd/MM/yyyy")}</p>
                            <p><span className="font-semibold">स्लॉट:</span> {SLOT_LABELS[b.slot || ""] || b.slot || "—"}</p>
                            <p><span className="font-semibold">राशि:</span> {b.amount ? fmt(b.amount) : "—"}</p>
                            <p><span className="font-semibold">भुगतान:</span> {PAYMENT_LABELS[b.paymentMethod || ""] || b.paymentMethod || "—"}</p>
                          </div>
                          {b.note && <p className="text-xs text-gray-600"><span className="font-semibold">नोट:</span> {b.note}</p>}
                        </>
                      )
                    })()}

                    {entry.type === "cash" && (() => {
                      const d = entry.raw as CashDonation
                      return (
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <p><span className="font-semibold">रसीद:</span> {d.receiptNumber}</p>
                            <p><span className="font-semibold">दाता:</span> {d.donorName}</p>
                            <p><span className="font-semibold">मोबाइल:</span> {d.donorPhone || "—"}</p>
                            <p><span className="font-semibold">उपलक्ष्य:</span> {PURPOSE_MAP[d.purpose] || d.customPurpose || d.purpose}</p>
                            <p><span className="font-semibold">राशि:</span> {fmt(d.totalAmount)}</p>
                            <p><span className="font-semibold">भुगतान:</span> {PAYMENT_LABELS[d.paymentMethod] || d.paymentMethod || "नकद"}</p>
                          </div>
                          {d.note && <p className="text-xs text-gray-600"><span className="font-semibold">नोट:</span> {d.note}</p>}
                          <p className="text-xs text-gray-500">काउंटर: {d.staffName || "—"} · {format(new Date(d.createdAt), "dd/MM/yyyy hh:mm a")}</p>
                        </>
                      )
                    })()}

                    {entry.type === "vastu" && (() => {
                      const d = entry.raw as any
                      return (
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <p><span className="font-semibold">रसीद:</span> {d.receiptNumber}</p>
                            <p><span className="font-semibold">दाता:</span> {d.donorName}</p>
                            <p><span className="font-semibold">मोबाइल:</span> {d.donorPhone || "—"}</p>
                            <p><span className="font-semibold">वस्तुएं:</span> {d.items?.length || 0}</p>
                          </div>
                          {d.items?.map((it: any, i: number) => (
                            <div key={i} className="ml-2 border-l-2 border-orange-200 pl-2 text-xs">
                              <span className="font-medium">{it.itemType || it.description}</span>
                              {it.weight != null && <span> — {it.weight} {it.weightUnit}</span>}
                              {(it.quantity || 0) > 1 && <span> × {it.quantity}</span>}
                            </div>
                          ))}
                          <p className="text-xs text-gray-500">काउंटर: {d.staffName || "—"} · {format(new Date(d.createdAt), "dd/MM/yyyy hh:mm a")}</p>
                        </>
                      )
                    })()}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">
            {filtered.length} में से {(page - 1) * limit + 1}–{Math.min(page * limit, filtered.length)}
          </p>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm flex items-center px-2">{page} / {totalPages}</span>
            <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Seva Booking Detail Dialog */}
      <Dialog open={!!sevaDetail} onOpenChange={() => setSevaDetail(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>बुकिंग विवरण</DialogTitle>
          </DialogHeader>
          {sevaDetail && <ReceiptView booking={sevaDetail} />}
          <div className="flex gap-2 mt-2">
            <Button variant="outline" className="flex-1" onClick={() => {
              if (!sevaDetail) return
              printSevaReceipt({
                bookingNumber: sevaDetail.bookingNumber,
                orderId: sevaDetail.orderId,
                createdAt: sevaDetail.createdAt,
                customerName: sevaDetail.customerName,
                customerPhone: sevaDetail.customerPhone,
                customerGotra: sevaDetail.customerGotra,
                customerAddress: sevaDetail.customerAddress,
                items: sevaDetail.items.map((i: any) => ({ name: i.name, price: i.price, quantity: i.quantity })),
                amount: sevaDetail.amount,
                paymentMethod: sevaDetail.paymentMethod,
                status: sevaDetail.status,
                transactionRef: sevaDetail.transactionRef,
                serviceDate: sevaDetail.serviceDate,
                staffName: sevaDetail.staffName,
              })
            }}>
              <Printer className="h-4 w-4 mr-2" /> प्रिंट
            </Button>
            <Button className="flex-1 bg-orange-500 hover:bg-orange-600" onClick={() => setSevaDetail(null)}>
              बंद करें
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
