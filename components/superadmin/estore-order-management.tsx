"use client"

import { useEffect, useState, useCallback } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Copy, Check,
  Eye, FileSpreadsheet, Loader2, Mail, RefreshCw, Search, ShoppingBag, X,
} from "lucide-react"
import { getAccessToken } from "@/lib/auth/client"
import * as XLSX from "xlsx"

const API_URL = process.env.NEXT_PUBLIC_REQUEST_URL || process.env.NEXT_PUBLIC_API_URL

interface OrderItem {
  name: string
  quantity: number
  price: number
}

interface EstoreOrder {
  id: string
  orderId: string
  amount: number
  currency: string
  status: string
  customerName: string
  customerEmail: string | null
  customerPhone: string
  paymentMethod: string | null
  cfPaymentId: string | null
  items: OrderItem[]
  serviceDate: string | null
  source: string
  bookingNumber: string | null
  staffName: string | null
  transactionRef: string | null
  customerGotra: string | null
  createdAt: string
  paidAt: string | null
}

interface PaginatedResult {
  orders: EstoreOrder[]
  total: number
  page: number
  totalPages: number
  paidCount: number
  paidTotal: number
}

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  PAID: { label: "सफल", className: "bg-green-100 text-green-700 border-green-200" },
  PENDING: { label: "लंबित", className: "bg-yellow-100 text-yellow-700 border-yellow-200" },
  FAILED: { label: "असफल", className: "bg-red-100 text-red-700 border-red-200" },
  CANCELLED: { label: "रद्द", className: "bg-gray-100 text-gray-700 border-gray-200" },
  EXPIRED: { label: "समाप्त", className: "bg-gray-100 text-gray-600 border-gray-200" },
  REFUNDED: { label: "वापसी", className: "bg-blue-100 text-blue-700 border-blue-200" },
  DROPPED: { label: "छोड़ा गया", className: "bg-orange-100 text-orange-700 border-orange-200" },
}

function orderRef(order: EstoreOrder) {
  if (order.bookingNumber) return order.bookingNumber
  return "ESO-" + order.orderId.slice(-10).toUpperCase()
}

const SOURCE_LABELS: Record<string, { label: string; className: string }> = {
  website: { label: "वेबसाइट", className: "bg-blue-50 text-blue-700 border-blue-200" },
  OFFLINE_COUNTER: { label: "काउंटर", className: "bg-purple-50 text-purple-700 border-purple-200" },
}

const PAYMENT_LABELS: Record<string, string> = {
  CASH: "नकद",
  UPI: "UPI",
  POS: "POS (कार्ड)",
  POS_CARD: "POS (कार्ड)",
  CHEQUE: "चेक",
  DD: "डिमांड ड्राफ्ट",
  OTHER: "अन्य",
}
const fmtPayment = (m?: string | null) => (m ? PAYMENT_LABELS[m] || m : "—")

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("hi-IN", {
    year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
  })
}

function formatAmount(n: number) {
  return `₹${n.toLocaleString("en-IN")}`
}

function formatServiceDate(d: string) {
  return new Date(d).toLocaleDateString("hi-IN", { year: "numeric", month: "long", day: "numeric", weekday: "long" })
}

function itemsSummary(items: OrderItem[]) {
  if (!items || items.length === 0) return "—"
  if (items.length === 1) return items[0].name
  return `${items[0].name} +${items.length - 1} और`
}

function OrderDetailView({ order, onClose }: { order: EstoreOrder; onClose: () => void }) {
  const ref = orderRef(order)
  const st = STATUS_CONFIG[order.status] || STATUS_CONFIG.PENDING
  const srcCfg = SOURCE_LABELS[order.source] || SOURCE_LABELS.website
  const date = formatDate(order.paidAt || order.createdAt)

  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-orange-700">
          <ShoppingBag className="w-5 h-5" />
          {order.source === "OFFLINE_COUNTER" ? "काउंटर बुकिंग" : "ई-सेवा ऑर्डर"} — {ref}
        </DialogTitle>
      </DialogHeader>
      <div className="space-y-4 p-2">
        <div className="text-center space-y-1">
          <div className="text-xs text-orange-700 tracking-widest">॥ श्री त्रिपुरासुन्दरी नमः ॥</div>
          <div className="text-lg font-bold text-orange-800">मंदिर श्री त्रिपुरासुन्दरी</div>
          <div className="text-sm text-gray-600">पूजा बुकिंग (वेबसाइट)</div>
        </div>

        <div className="flex items-center justify-between">
          <span className="font-mono text-sm font-bold">{ref}</span>
          <Badge variant="outline" className={st.className}>{st.label}</Badge>
        </div>

        <div className="text-center py-3 bg-orange-50 rounded-lg">
          <div className="text-xs text-gray-500 uppercase tracking-wide">कुल राशि</div>
          <div className="text-3xl font-bold text-orange-800">{formatAmount(order.amount)}</div>
        </div>

        {order.items && order.items.length > 0 && (
          <div className="border rounded-lg overflow-hidden">
            <div className="bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-700 uppercase tracking-wide">
              बुक की गई सेवाएँ
            </div>
            <div className="divide-y divide-gray-100">
              {order.items.map((item, i) => (
                <div key={i} className="flex items-center justify-between px-3 py-2 text-sm">
                  <div>
                    <span className="font-medium text-gray-900">{item.name}</span>
                    <span className="text-gray-400 ml-1">×{item.quantity}</span>
                  </div>
                  <span className="font-semibold text-gray-700">{formatAmount(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {order.serviceDate && (
          <div className="text-center py-3 bg-amber-50 rounded-lg border border-dashed border-amber-300">
            <div className="text-xs text-amber-700 uppercase tracking-wide">सेवा तिथि</div>
            <div className="text-lg font-bold text-orange-800 mt-1">📅 {formatServiceDate(order.serviceDate)}</div>
          </div>
        )}

        <div className="divide-y divide-gray-100 text-sm">
          <div className="flex justify-between py-2">
            <span className="text-gray-500">भक्त का नाम</span>
            <span className="font-semibold">{order.customerName}</span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-gray-500">फ़ोन</span>
            <span className="font-semibold">{order.customerPhone}</span>
          </div>
          {order.customerEmail && (
            <div className="flex justify-between py-2">
              <span className="text-gray-500">ईमेल</span>
              <span className="font-semibold text-xs break-all">{order.customerEmail}</span>
            </div>
          )}
          {order.paymentMethod && (
            <div className="flex justify-between py-2">
              <span className="text-gray-500">भुगतान माध्यम</span>
              <span className="font-semibold">{fmtPayment(order.paymentMethod)}</span>
            </div>
          )}
          <div className="flex justify-between py-2">
            <span className="text-gray-500">दिनांक</span>
            <span className="font-semibold">{date}</span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-gray-500">स्रोत</span>
            <Badge variant="outline" className={srcCfg.className}>{srcCfg.label}</Badge>
          </div>
          {order.customerGotra && (
            <div className="flex justify-between py-2">
              <span className="text-gray-500">गोत्र</span>
              <span className="font-semibold">{order.customerGotra}</span>
            </div>
          )}
          {order.transactionRef && (
            <div className="flex justify-between py-2">
              <span className="text-gray-500">लेनदेन संदर्भ</span>
              <span className="font-mono text-xs font-semibold">{order.transactionRef}</span>
            </div>
          )}
          {order.staffName && (
            <div className="flex justify-between py-2">
              <span className="text-gray-500">काउंटर स्टाफ</span>
              <span className="font-semibold">{order.staffName}</span>
            </div>
          )}
          <div className="flex justify-between py-2">
            <span className="text-gray-500">Order ID</span>
            <span className="font-mono text-xs font-semibold break-all">{order.orderId}</span>
          </div>
        </div>

        <div className="text-center text-xs text-gray-400 pt-2 border-t">
          यह कंप्यूटर जनित रसीद है। | श्री त्रिपुरा सुंदरी मंदिर ट्रस्ट, बांसवाड़ा
        </div>
      </div>
    </DialogContent>
  )
}

export default function EstoreOrderManagement() {
  const [data, setData] = useState<PaginatedResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState("all")
  const [fromDate, setFromDate] = useState("")
  const [toDate, setToDate] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [sourceFilter, setSourceFilter] = useState("all")
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [viewOrder, setViewOrder] = useState<EstoreOrder | null>(null)
  const [expandedRow, setExpandedRow] = useState<string | null>(null)
  const [sendingReceiptId, setSendingReceiptId] = useState<string | null>(null)

  const handleSendReceipt = async (order: EstoreOrder) => {
    setSendingReceiptId(order.id)
    try {
      const token = await getAccessToken()
      const res = await fetch(`${API_URL}/estore-orders/admin/orders/${order.id}/send-receipt`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      })
      const json = await res.json()
      if (json.success) {
        alert(json.message || "रसीद ईमेल भेज दी गई")
      } else {
        alert(json.message || "रसीद भेजने में त्रुटि")
      }
    } catch {
      alert("रसीद भेजने में त्रुटि")
    } finally {
      setSendingReceiptId(null)
    }
  }

  useEffect(() => {
    const t = setTimeout(() => { setDebouncedSearch(searchQuery); setPage(1) }, 400)
    return () => clearTimeout(t)
  }, [searchQuery])

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      const token = await getAccessToken()
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (statusFilter !== "all") params.set("status", statusFilter)
      if (sourceFilter !== "all") params.set("source", sourceFilter)
      if (fromDate) params.set("from", fromDate)
      if (toDate) params.set("to", toDate)
      if (debouncedSearch.trim()) params.set("search", debouncedSearch.trim())

      const res = await fetch(`${API_URL}/estore-orders/list?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const json = await res.json()
      if (json.success) setData(json.data)
    } catch (err) {
      console.error("Failed to fetch estore orders:", err)
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter, sourceFilter, fromDate, toDate, debouncedSearch])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  const copyText = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(text)
      setTimeout(() => setCopiedId(null), 2000)
    })
  }

  const exportExcel = async () => {
    if (!data?.orders?.length) return
    try {
      const token = await getAccessToken()
      const params = new URLSearchParams({ page: "1", limit: "10000" })
      if (statusFilter !== "all") params.set("status", statusFilter)
      if (fromDate) params.set("from", fromDate)
      if (toDate) params.set("to", toDate)

      const res = await fetch(`${API_URL}/estore-orders/list?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const json = await res.json()
      const allOrders: EstoreOrder[] = json.success ? json.data.orders : data.orders

      const rows = allOrders.map((o) => ({
        "ऑर्डर संख्या": orderRef(o),
        "Order ID": o.orderId,
        "भक्त का नाम": o.customerName,
        "फ़ोन": o.customerPhone,
        "ईमेल": o.customerEmail,
        "सेवाएँ": o.items?.map((it) => `${it.name} ×${it.quantity}`).join(", ") || "",
        "राशि (₹)": o.amount,
        "सेवा तिथि": o.serviceDate ? formatServiceDate(o.serviceDate) : "",
        "भुगतान माध्यम": fmtPayment(o.paymentMethod),
        "स्टेटस": STATUS_CONFIG[o.status]?.label || o.status,
        "दिनांक": formatDate(o.createdAt),
        "भुगतान तिथि": o.paidAt ? formatDate(o.paidAt) : "",
      }))

      const ws = XLSX.utils.json_to_sheet(rows)
      ws["!cols"] = [
        { wch: 20 }, { wch: 36 }, { wch: 16 }, { wch: 14 }, { wch: 28 },
        { wch: 40 }, { wch: 10 }, { wch: 16 }, { wch: 12 }, { wch: 24 }, { wch: 24 },
      ]

      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, "Estore Orders")
      const dateLabel = fromDate && toDate ? `${fromDate}_to_${toDate}` : new Date().toISOString().slice(0, 10)
      XLSX.writeFile(wb, `estore_orders_${dateLabel}.xlsx`)
    } catch (err) {
      console.error("Excel export error:", err)
    }
  }

  const clearDateFilter = () => {
    setFromDate("")
    setToDate("")
    setPage(1)
  }

  return (
    <div className="space-y-4">
      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="border-green-200/60 bg-green-50/40">
          <CardContent className="p-3 text-center">
            <p className="text-xs text-gray-500">सफल ऑर्डर</p>
            <p className="text-xl font-bold text-green-700">{data?.paidCount ?? 0}</p>
          </CardContent>
        </Card>
        <Card className="border-orange-200/60 bg-orange-50/40">
          <CardContent className="p-3 text-center">
            <p className="text-xs text-gray-500">कुल राशि (सफल)</p>
            <p className="text-xl font-bold text-orange-700">{formatAmount(data?.paidTotal ?? 0)}</p>
          </CardContent>
        </Card>
        <Card className="border-blue-200/60 bg-blue-50/40">
          <CardContent className="p-3 text-center">
            <p className="text-xs text-gray-500">कुल ऑर्डर</p>
            <p className="text-xl font-bold text-blue-700">{data?.total ?? 0}</p>
          </CardContent>
        </Card>
        <Card className="border-purple-200/60 bg-purple-50/40">
          <CardContent className="p-3 text-center">
            <p className="text-xs text-gray-500">पेज</p>
            <p className="text-xl font-bold text-purple-700">{page}/{data?.totalPages ?? 1}</p>
          </CardContent>
        </Card>
      </div>

      {/* Search bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          placeholder="नाम, फ़ोन नंबर, या ऑर्डर संख्या से खोजें..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9 h-10"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1) }}>
          <SelectTrigger className="w-32 h-9">
            <SelectValue placeholder="स्टेटस" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">सभी</SelectItem>
            <SelectItem value="PAID">सफल</SelectItem>
            <SelectItem value="PENDING">लंबित</SelectItem>
            <SelectItem value="FAILED">असफल</SelectItem>
            <SelectItem value="REFUNDED">वापसी</SelectItem>
            <SelectItem value="DROPPED">छोड़ा गया</SelectItem>
          </SelectContent>
        </Select>

        <Select value={sourceFilter} onValueChange={(v) => { setSourceFilter(v); setPage(1) }}>
          <SelectTrigger className="w-32 h-9">
            <SelectValue placeholder="स्रोत" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">सभी स्रोत</SelectItem>
            <SelectItem value="website">वेबसाइट</SelectItem>
            <SelectItem value="OFFLINE_COUNTER">काउंटर</SelectItem>
          </SelectContent>
        </Select>

        <Input
          type="date"
          value={fromDate}
          onChange={(e) => { setFromDate(e.target.value); setPage(1) }}
          className="w-36 h-9 text-sm"
        />
        <span className="text-gray-400 text-xs">से</span>
        <Input
          type="date"
          value={toDate}
          onChange={(e) => { setToDate(e.target.value); setPage(1) }}
          className="w-36 h-9 text-sm"
        />
        {(fromDate || toDate) && (
          <Button variant="ghost" size="icon" onClick={clearDateFilter} className="text-red-500 hover:text-red-700 hover:bg-red-50 h-9 w-9">
            <X className="w-4 h-4" />
          </Button>
        )}

        <div className="ml-auto flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-9" onClick={fetchOrders} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-1.5 ${loading ? "animate-spin" : ""}`} />
            रिफ्रेश
          </Button>
          <Button variant="outline" size="sm" className="h-9" onClick={exportExcel} disabled={!data?.orders?.length}>
            <FileSpreadsheet className="w-4 h-4 mr-1.5" />
            Excel
          </Button>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
        </div>
      ) : !data?.orders?.length ? (
        <div className="text-center py-12 text-gray-500">कोई ई-सेवा ऑर्डर नहीं मिला</div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto rounded-xl border border-gray-200">
            <table className="w-full text-sm">
              <thead className="bg-gradient-to-r from-orange-50 to-orange-100 text-left">
                <tr>
                  <th className="px-3 py-3 font-semibold text-gray-700">ऑर्डर संख्या</th>
                  <th className="px-3 py-3 font-semibold text-gray-700">भक्त</th>
                  <th className="px-3 py-3 font-semibold text-gray-700">फ़ोन</th>
                  <th className="px-3 py-3 font-semibold text-gray-700">सेवाएँ</th>
                  <th className="px-3 py-3 font-semibold text-gray-700">राशि</th>
                  <th className="px-3 py-3 font-semibold text-gray-700">माध्यम</th>
                  <th className="px-3 py-3 font-semibold text-gray-700">स्टेटस</th>
                  <th className="px-3 py-3 font-semibold text-gray-700">सेवा तिथि</th>
                  <th className="px-3 py-3 font-semibold text-gray-700">दिनांक</th>
                  <th className="px-3 py-3 font-semibold text-gray-700 text-center">विवरण</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.orders.map((o) => {
                  const ref = orderRef(o)
                  const st = STATUS_CONFIG[o.status] || STATUS_CONFIG.PENDING
                  const srcCfg = SOURCE_LABELS[o.source] || SOURCE_LABELS.website
                  const isExpanded = expandedRow === o.id
                  return (
                    <>
                      <tr key={o.id} className="hover:bg-orange-50/40 transition-colors">
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-1">
                            <span className="font-mono font-semibold text-gray-900">{ref}</span>
                            <button onClick={() => copyText(ref)} className="text-gray-400 hover:text-orange-600 p-0.5">
                              {copiedId === ref ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                          <Badge variant="outline" className={`text-[10px] mt-0.5 ${srcCfg.className}`}>{srcCfg.label}</Badge>
                        </td>
                        <td className="px-3 py-2.5 font-medium text-gray-900">{o.customerName}</td>
                        <td className="px-3 py-2.5 text-gray-600">{o.customerPhone}</td>
                        <td className="px-3 py-2.5 text-gray-600">
                          <button
                            onClick={() => setExpandedRow(isExpanded ? null : o.id)}
                            className="flex items-center gap-1 text-orange-600 hover:text-orange-700"
                          >
                            {itemsSummary(o.items)}
                            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                          </button>
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-gray-900">{formatAmount(o.amount)}</td>
                        <td className="px-3 py-2.5 text-gray-600">{fmtPayment(o.paymentMethod)}</td>
                        <td className="px-3 py-2.5">
                          <Badge variant="outline" className={st.className}>{st.label}</Badge>
                        </td>
                        <td className="px-3 py-2.5 text-gray-600 text-xs">{o.serviceDate ? formatServiceDate(o.serviceDate) : "—"}</td>
                        <td className="px-3 py-2.5 text-gray-600 text-xs">{formatDate(o.createdAt)}</td>
                        <td className="px-3 py-2.5 text-center">
                          <Button variant="ghost" size="sm" onClick={() => setViewOrder(o)} className="text-orange-600 hover:text-orange-700 hover:bg-orange-50 h-8 w-8 p-0" title="विवरण देखें">
                            <Eye className="w-4 h-4" />
                          </Button>
                          {o.customerEmail && o.status === "PAID" && (
                            <Button variant="ghost" size="sm" onClick={() => handleSendReceipt(o)} disabled={sendingReceiptId === o.id} className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 h-8 w-8 p-0" title="रसीद भेजें">
                              {sendingReceiptId === o.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                            </Button>
                          )}
                        </td>
                      </tr>
                      {isExpanded && o.items && o.items.length > 0 && (
                        <tr key={`${o.id}-items`} className="bg-orange-50/30">
                          <td colSpan={10} className="px-6 py-2">
                            <div className="text-xs font-semibold text-orange-700 mb-1">बुक की गई सेवाएँ:</div>
                            <div className="grid gap-1">
                              {o.items.map((item, i) => (
                                <div key={i} className="flex items-center justify-between text-sm">
                                  <span className="text-gray-700">{item.name} <span className="text-gray-400">×{item.quantity}</span></span>
                                  <span className="font-semibold text-gray-700">{formatAmount(item.price * item.quantity)}</span>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {data.orders.map((o) => {
              const ref = orderRef(o)
              const st = STATUS_CONFIG[o.status] || STATUS_CONFIG.PENDING
              const srcCfg = SOURCE_LABELS[o.source] || SOURCE_LABELS.website
              return (
                <Card key={o.id} className="border-gray-200">
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-sm font-bold text-gray-900">{ref}</span>
                        <button onClick={() => copyText(ref)} className="text-gray-400 hover:text-orange-600">
                          {copiedId === ref ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      <div className="flex items-center gap-1">
                        <Badge variant="outline" className={st.className}>{st.label}</Badge>
                        <Badge variant="outline" className={`text-[10px] ${srcCfg.className}`}>{srcCfg.label}</Badge>
                      </div>
                    </div>
                    <div className="text-center">
                      <span className="text-2xl font-bold text-orange-700">{formatAmount(o.amount)}</span>
                    </div>
                    {o.items && o.items.length > 0 && (
                      <div className="bg-orange-50/60 rounded-lg p-2 space-y-1">
                        <div className="text-xs font-semibold text-orange-700">सेवाएँ:</div>
                        {o.items.map((item, i) => (
                          <div key={i} className="flex justify-between text-sm">
                            <span>{item.name} <span className="text-gray-400">×{item.quantity}</span></span>
                            <span className="font-semibold">{formatAmount(item.price * item.quantity)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-1 text-sm">
                      {o.serviceDate && <>
                        <div className="text-gray-500">सेवा तिथि</div>
                        <div className="text-right font-semibold text-orange-700">{formatServiceDate(o.serviceDate)}</div>
                      </>}
                      <div className="text-gray-500">भक्त</div>
                      <div className="text-right font-medium">{o.customerName}</div>
                      <div className="text-gray-500">फ़ोन</div>
                      <div className="text-right font-medium">{o.customerPhone}</div>
                      {o.customerEmail && <>
                        <div className="text-gray-500">ईमेल</div>
                        <div className="text-right font-medium text-xs break-all">{o.customerEmail}</div>
                      </>}
                      {o.paymentMethod && <>
                        <div className="text-gray-500">माध्यम</div>
                        <div className="text-right font-medium">{fmtPayment(o.paymentMethod)}</div>
                      </>}
                      <div className="text-gray-500">दिनांक</div>
                      <div className="text-right font-medium text-xs">{formatDate(o.createdAt)}</div>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                      <span className="font-mono text-xs text-gray-400 truncate max-w-[180px]">{o.orderId}</span>
                      <div className="flex items-center gap-1">
                        <button onClick={() => copyText(o.orderId)} className="text-gray-400 hover:text-orange-600 p-1">
                          {copiedId === o.orderId ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                        <button onClick={() => setViewOrder(o)} className="text-orange-600 hover:text-orange-700 p-1" title="विवरण देखें">
                          <Eye className="w-4 h-4" />
                        </button>
                        {o.customerEmail && o.status === "PAID" && (
                          <button onClick={() => handleSendReceipt(o)} disabled={sendingReceiptId === o.id} className="text-emerald-600 hover:text-emerald-700 p-1" title="रसीद भेजें">
                            {sendingReceiptId === o.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                          </button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {/* Pagination */}
          {(data.totalPages > 1) && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                <ChevronLeft className="w-4 h-4 mr-1" />पिछला
              </Button>
              <span className="text-sm text-gray-600">{page} / {data.totalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>
                अगला<ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          )}
        </>
      )}

      {/* Order detail dialog */}
      <Dialog open={!!viewOrder} onOpenChange={(open) => { if (!open) setViewOrder(null) }}>
        {viewOrder && <OrderDetailView order={viewOrder} onClose={() => setViewOrder(null)} />}
      </Dialog>
    </div>
  )
}
