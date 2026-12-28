"use client"

import { useMemo, useState } from "react"
import { CalendarDays, ChevronLeft, ChevronRight, Eye, List, Search, X } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { useShringarBookings } from "@/data-hooks/mutation-query/useShringar"
import { SessionExpiredError, type Booking } from "@/data-hooks/requests/shringar"
import { signOut } from "next-auth/react"
import { Loader2 } from "lucide-react"

const SLOT_LABELS: Record<string, string> = { pratah: "प्रातः दर्शन", madhyantar: "मध्यान्तर" }
const PAYMENT_STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  PAID: { label: "भुगतान सफल", cls: "bg-green-100 text-green-700" },
  PENDING: { label: "भुगतान बाकी", cls: "bg-amber-100 text-amber-700" },
  FAILED: { label: "भुगतान असफल", cls: "bg-red-100 text-red-700" },
  DROPPED: { label: "भुगतान छोड़ा", cls: "bg-gray-100 text-gray-600" },
}
const PAYMENT_LABELS: Record<string, string> = {
  CASH: "नक़द", UPI: "UPI", POS: "POS (कार्ड)", POS_CARD: "POS (कार्ड)",
  CHEQUE: "चेक", DD: "डिमांड ड्राफ्ट", OTHER: "अन्य",
}
const SOURCE_LABELS: Record<string, string> = { website: "वेबसाइट", admin: "एडमिन", counter: "सेवा काउंटर" }
const STATUS: Record<string, { label: string; badge: string; cell: string }> = {
  pending: { label: "प्रतीक्षा", badge: "bg-amber-100 text-amber-800", cell: "bg-amber-50 border-amber-300 text-amber-900" },
  confirmed: { label: "सफल", badge: "bg-green-100 text-green-700", cell: "bg-green-50 border-green-300 text-green-900" },
  blocked: { label: "बंद", badge: "bg-gray-200 text-gray-700", cell: "bg-gray-100 border-gray-300 text-gray-600" },
  cancelled: { label: "रद्द", badge: "bg-red-100 text-red-700", cell: "" },
}

const MONTHS = ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"]
const WEEKDAYS = ["रवि", "सोम", "मंगल", "बुध", "गुरु", "शुक्र", "शनि"]
const MONTHS_AHEAD = 24

const pad = (n: number) => String(n).padStart(2, "0")
const ymd = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`
const todayIST = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })
const prettyDate = (s: string) => {
  const [y, m, d] = s.split("-").map(Number)
  return `${d} ${MONTHS[m - 1]} ${y}`
}
const fmtPayment = (m?: string | null) => (m ? PAYMENT_LABELS[m] || m : "—")

export default function ShringarOverview() {
  const { data, isLoading, error } = useShringarBookings()

  const today = todayIST()
  const bookings: Booking[] = data?.data || []

  const [view, setView] = useState<"calendar" | "list">("calendar")
  const [monthIdx, setMonthIdx] = useState(0)
  const [detailDate, setDetailDate] = useState("")
  const [q, setQ] = useState("")
  const [statusFilter, setStatusFilter] = useState("active")
  const [scope, setScope] = useState<"upcoming" | "all">("upcoming")

  const active = useMemo(() => bookings.filter((b) => b.status !== "cancelled"), [bookings])
  const byDate = useMemo(() => {
    const m = new Map<string, Booking[]>()
    for (const b of active) {
      const list = m.get(b.date) || []
      list.push(b)
      m.set(b.date, list)
    }
    return m
  }, [active])

  const upcoming = active.filter((b) => b.date >= today)
  const counts = {
    pending: upcoming.filter((b) => b.status === "pending").length,
    confirmed: upcoming.filter((b) => b.status === "confirmed").length,
    blocked: upcoming.filter((b) => b.status === "blocked").length,
    paid: upcoming.filter((b) => b.paymentStatus === "PAID").length,
  }

  const months = useMemo(() => {
    const [y, m] = today.split("-").map(Number)
    return Array.from({ length: MONTHS_AHEAD + 1 }, (_, i) => {
      const d = new Date(Date.UTC(y, m - 1 + i, 1))
      return { y: d.getUTCFullYear(), m: d.getUTCMonth() }
    })
  }, [today])

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return bookings
      .filter((b) => (scope === "upcoming" ? b.date >= today : true))
      .filter((b) => (statusFilter === "active" ? b.status !== "cancelled" : statusFilter === "all" ? true : b.status === statusFilter))
      .filter((b) => !needle || `${b.name} ${b.phone || ""} ${b.email || ""}`.toLowerCase().includes(needle))
  }, [bookings, q, statusFilter, scope, today])

  if (error instanceof SessionExpiredError) {
    return (
      <Card className="border-orange-200/60 bg-white/90">
        <CardContent className="space-y-3 py-8 text-center">
          <p className="font-medium text-gray-800">{error.message}</p>
          <Button onClick={() => signOut({ callbackUrl: "/login" })} className="bg-orange-600 hover:bg-orange-700">
            फिर से लॉगिन करें
          </Button>
        </CardContent>
      </Card>
    )
  }
  if (error) {
    return <p className="py-10 text-center text-red-600">बुकिंग लोड नहीं हो सकी: {(error as Error).message}</p>
  }
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-7 w-7 animate-spin text-orange-600" />
      </div>
    )
  }

  const cur = months[monthIdx]
  const firstWd = new Date(Date.UTC(cur.y, cur.m, 1)).getUTCDay()
  const daysInMonth = new Date(Date.UTC(cur.y, cur.m + 1, 0)).getUTCDate()
  const cells: (number | null)[] = [...Array(firstWd).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)]

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { k: "paid", n: counts.paid, t: "भुगतान सफल", color: "text-green-700" },
          { k: "pending", n: counts.pending, t: "प्रतीक्षा", color: "text-amber-700" },
          { k: "confirmed", n: counts.confirmed, t: "सफल", color: "text-blue-700" },
          { k: "blocked", n: counts.blocked, t: "बंद तिथियाँ", color: "text-gray-600" },
        ].map((c) => (
          <Card key={c.k} className="border-orange-200/60 bg-white/90">
            <CardContent className="p-3 text-center">
              <p className={`text-2xl font-bold ${c.color}`}>{c.n}</p>
              <p className="text-xs text-gray-500">{c.t} (आगामी)</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-orange-200/60 bg-white/90">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center text-orange-700">
              <CalendarDays className="mr-2 h-5 w-5" />
              श्रृंगार बुकिंग
            </CardTitle>
            <div className="inline-flex rounded-md border border-orange-200 p-0.5">
              <Button size="sm" variant={view === "calendar" ? "default" : "ghost"} onClick={() => setView("calendar")} className={view === "calendar" ? "bg-orange-600 hover:bg-orange-700" : ""}>
                <CalendarDays className="mr-1 h-4 w-4" />कैलेंडर
              </Button>
              <Button size="sm" variant={view === "list" ? "default" : "ghost"} onClick={() => setView("list")} className={view === "list" ? "bg-orange-600 hover:bg-orange-700" : ""}>
                <List className="mr-1 h-4 w-4" />सूची
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {view === "calendar" ? (
            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <Button size="sm" variant="outline" onClick={() => setMonthIdx((i) => Math.max(0, i - 1))} disabled={monthIdx === 0}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {MONTHS[cur.m]} {cur.y}
                  </h3>
                  <select
                    value={monthIdx}
                    onChange={(e) => setMonthIdx(Number(e.target.value))}
                    className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                  >
                    {months.map((mo, i) => (
                      <option key={i} value={i}>{MONTHS[mo.m]} {mo.y}</option>
                    ))}
                  </select>
                </div>
                <Button size="sm" variant="outline" onClick={() => setMonthIdx((i) => Math.min(months.length - 1, i + 1))} disabled={monthIdx === months.length - 1}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-gray-500">
                {WEEKDAYS.map((w) => <div key={w} className="py-1">{w}</div>)}
              </div>
              <div className="mt-1 grid grid-cols-7 gap-1">
                {cells.map((d, i) => {
                  if (d === null) return <div key={`b${i}`} />
                  const date = ymd(cur.y, cur.m, d)
                  const list = byDate.get(date) || []
                  const past = date < today
                  const topStatus = list[0]?.status
                  const cellCls = list.length > 0
                    ? (list.length >= 2 ? "bg-orange-50 border-orange-300 text-orange-900" : STATUS[topStatus]?.cell || "")
                    : past ? "border-transparent bg-gray-50 text-gray-400" : "border-gray-200 bg-white text-gray-800 hover:border-orange-400"
                  return (
                    <button
                      key={date}
                      type="button"
                      onClick={() => setDetailDate(date)}
                      className={`min-h-[3.75rem] rounded-md border p-1 text-left transition hover:shadow sm:min-h-[4.5rem] ${cellCls}`}
                    >
                      <span className="block text-xs font-semibold sm:text-sm">{d}</span>
                      {list.length === 1 && (
                        <span className="mt-0.5 block truncate text-[10px] leading-tight sm:text-xs">
                          {list[0].status === "blocked" ? "बंद" : list[0].name}
                          {list[0].slot && <span className="text-[8px]"> ({SLOT_LABELS[list[0].slot] || list[0].slot})</span>}
                        </span>
                      )}
                      {list.length >= 2 && (
                        <span className="mt-0.5 block text-[10px] leading-tight sm:text-xs">{list.length} बुकिंग</span>
                      )}
                    </button>
                  )
                })}
              </div>

              <div className="mt-3 flex flex-wrap gap-3 text-xs text-gray-600">
                {["pending", "confirmed", "blocked"].map((k) => (
                  <span key={k} className="flex items-center gap-1.5">
                    <span className={`h-3.5 w-3.5 rounded border ${STATUS[k].cell}`} />
                    {STATUS[k].label}
                  </span>
                ))}
                <span className="flex items-center gap-1.5">
                  <span className="h-3.5 w-3.5 rounded border border-gray-200 bg-white" /> खाली
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
                  <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="नाम, मोबाइल या ईमेल से खोजें" className="pl-8" />
                </div>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm">
                  <option value="active">सक्रिय</option>
                  <option value="pending">प्रतीक्षा</option>
                  <option value="confirmed">सफल</option>
                  <option value="blocked">बंद</option>
                  <option value="cancelled">रद्द</option>
                  <option value="all">सभी</option>
                </select>
                <select value={scope} onChange={(e) => setScope(e.target.value as "upcoming" | "all")} className="h-10 rounded-md border border-input bg-background px-3 text-sm">
                  <option value="upcoming">आगामी तिथियाँ</option>
                  <option value="all">सभी तिथियाँ</option>
                </select>
              </div>

              {rows.length === 0 ? (
                <p className="py-10 text-center text-gray-500">कोई बुकिंग नहीं मिली।</p>
              ) : (
                <div className="overflow-x-auto rounded-md border">
                  <table className="w-full min-w-[700px] text-sm">
                    <thead className="bg-orange-50 text-left text-xs uppercase text-gray-600">
                      <tr>
                        <th className="p-2.5">श्रृंगार तिथि</th>
                        <th className="p-2.5">स्लॉट</th>
                        <th className="p-2.5">नाम</th>
                        <th className="p-2.5">मोबाइल</th>
                        <th className="p-2.5">स्थिति</th>
                        <th className="p-2.5">भुगतान</th>
                        <th className="p-2.5">राशि</th>
                        <th className="p-2.5">स्रोत</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {rows.map((b) => {
                        const ps = b.paymentStatus ? PAYMENT_STATUS_LABELS[b.paymentStatus] : null
                        return (
                          <tr key={b.id} className={b.paymentStatus === "PAID" ? "bg-green-50/40" : b.status === "pending" ? "bg-amber-50/50" : ""}>
                            <td className="whitespace-nowrap p-2.5 font-medium">{prettyDate(b.date)}</td>
                            <td className="p-2.5 text-xs">{b.slot ? SLOT_LABELS[b.slot] || b.slot : "—"}</td>
                            <td className="p-2.5">{b.status === "blocked" ? <span className="text-gray-500">{b.name}</span> : b.name}</td>
                            <td className="p-2.5">{b.phone || "—"}</td>
                            <td className="p-2.5">
                              <Badge className={`border-transparent ${STATUS[b.status]?.badge}`}>{STATUS[b.status]?.label}</Badge>
                            </td>
                            <td className="p-2.5">
                              {ps ? (
                                <Badge className={`border-transparent ${ps.cls}`}>{ps.label}</Badge>
                              ) : (
                                <span className="text-gray-400">—</span>
                              )}
                            </td>
                            <td className="p-2.5 font-medium">{b.amount ? `₹${Number(b.amount).toLocaleString("en-IN")}` : "—"}</td>
                            <td className="p-2.5 text-xs text-gray-500">
                              {b.staffName && b.source === "admin" ? b.staffName : (SOURCE_LABELS[b.source] || b.source)}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Date detail dialog */}
      <Dialog open={!!detailDate} onOpenChange={(o) => !o && setDetailDate("")}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-orange-700">{detailDate && prettyDate(detailDate)}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {(["pratah", "madhyantar"] as const).map((slotKey) => {
              const booking = (byDate.get(detailDate) || []).find(b => b.slot === slotKey)
              const ps = booking?.paymentStatus ? PAYMENT_STATUS_LABELS[booking.paymentStatus] : null
              return (
                <div
                  key={slotKey}
                  className={`rounded-lg border p-3 ${
                    booking
                      ? booking.status === "blocked"
                        ? "border-gray-300 bg-gray-50"
                        : booking.paymentStatus === "PAID"
                          ? "border-green-200 bg-green-50/50"
                          : "border-orange-200 bg-orange-50/30"
                      : "border-dashed border-gray-300"
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                      {SLOT_LABELS[slotKey]}
                    </span>
                  </div>
                  {booking ? (
                    <div>
                      <p className="font-medium text-gray-900">{booking.status === "blocked" ? "बंद" : booking.name}</p>
                      {booking.phone && <p className="text-xs text-gray-500">{booking.phone}</p>}
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        {ps && <Badge className={`border-transparent text-[11px] ${ps.cls}`}>{ps.label}</Badge>}
                        {booking.amount != null && <span className="text-xs font-semibold text-green-700">₹{Number(booking.amount).toLocaleString("en-IN")}</span>}
                        {booking.paymentMethod && <span className="text-[11px] text-gray-500">{fmtPayment(booking.paymentMethod)}</span>}
                        <span className="text-[11px] text-gray-400">{SOURCE_LABELS[booking.source] || booking.source}</span>
                      </div>
                    </div>
                  ) : (
                    <p className="py-1 text-center text-xs text-gray-400">खाली</p>
                  )}
                </div>
              )
            })}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
