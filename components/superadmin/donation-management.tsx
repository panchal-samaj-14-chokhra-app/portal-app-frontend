"use client"

import { useEffect, useState, useCallback, useRef } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  CalendarDays, ChevronLeft, ChevronRight, Copy, Check, Download,
  Eye, FileSpreadsheet, Loader2, Printer, RefreshCw, Search, X,
} from "lucide-react"
import { getAccessToken } from "@/lib/auth/client"
import * as XLSX from "xlsx"

const API_URL = process.env.NEXT_PUBLIC_REQUEST_URL || process.env.NEXT_PUBLIC_API_URL

const PAYMENT_LABELS: Record<string, string> = {
  CASH: "नकद", UPI: "UPI", POS_CARD: "कार्ड", POS: "POS/कार्ड",
  CHEQUE: "चेक", DD: "डिमांड ड्राफ्ट", OTHER: "अन्य",
}
const fmtPayment = (m: string | null) => m ? (PAYMENT_LABELS[m] || m) : "—"

interface Donation {
  id: string
  orderId: string
  amount: number
  currency: string
  status: string
  customerName: string
  customerEmail: string
  customerPhone: string
  paymentMethod: string | null
  cfPaymentId: string | null
  note: string | null
  source: string
  createdAt: string
  paidAt: string | null
}

interface PaginatedResult {
  donations: Donation[]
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

function receiptNo(orderId: string) {
  return orderId.replace("donation_", "RCP-").split("_")[0] + orderId.slice(-6).toUpperCase()
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("hi-IN", {
    year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
  })
}

function formatAmount(n: number) {
  return `₹${n.toLocaleString("en-IN")}`
}

function donationType(note: string | null) {
  if (!note) return { label: "सामान्य दान", className: "bg-blue-50 text-blue-700 border-blue-200" }
  return { label: note, className: "bg-purple-50 text-purple-700 border-purple-200" }
}

function ReceiptView({ donation, onClose }: { donation: Donation; onClose: () => void }) {
  const rNo = receiptNo(donation.orderId)
  const st = STATUS_CONFIG[donation.status] || STATUS_CONFIG.PENDING
  const date = formatDate(donation.paidAt || donation.createdAt)

  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2 text-orange-700">
          <Eye className="w-5 h-5" />
          दान रसीद — {rNo}
        </DialogTitle>
      </DialogHeader>
      <div id="receipt-view" className="space-y-4 p-2">
        <div className="text-center space-y-1">
          <div className="text-xs text-orange-700 tracking-widest">॥ श्री त्रिपुरासुन्दरी नमः ॥</div>
          <div className="text-lg font-bold text-orange-800">मंदिर श्री त्रिपुरासुन्दरी</div>
          <div className="text-sm text-gray-600">व्यवस्थापक मण्डल</div>
        </div>

        <div className="flex items-center justify-between">
          <span className="font-mono text-sm font-bold">{rNo}</span>
          <Badge variant="outline" className={st.className}>{st.label}</Badge>
        </div>

        <div className="text-center py-3 bg-orange-50 rounded-lg">
          {donation.note && <div className="text-sm font-bold text-purple-700 mb-1">{donation.note}</div>}
          <div className="text-xs text-gray-500 uppercase tracking-wide">दान राशि</div>
          <div className="text-3xl font-bold text-orange-800">{formatAmount(donation.amount)}</div>
        </div>

        <div className="divide-y divide-gray-100 text-sm">
          <div className="flex justify-between py-2">
            <span className="text-gray-500">दानकर्ता</span>
            <span className="font-semibold">{donation.customerName}</span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-gray-500">फ़ोन</span>
            <span className="font-semibold">{donation.customerPhone}</span>
          </div>
          {donation.customerEmail && (
            <div className="flex justify-between py-2">
              <span className="text-gray-500">ईमेल</span>
              <span className="font-semibold text-xs break-all">{donation.customerEmail}</span>
            </div>
          )}
          {donation.paymentMethod && (
            <div className="flex justify-between py-2">
              <span className="text-gray-500">भुगतान माध्यम</span>
              <span className="font-semibold">{fmtPayment(donation.paymentMethod)}</span>
            </div>
          )}
          <div className="flex justify-between py-2">
            <span className="text-gray-500">दिनांक</span>
            <span className="font-semibold">{date}</span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-gray-500">Order ID</span>
            <span className="font-mono text-xs font-semibold break-all">{donation.orderId}</span>
          </div>
        </div>

        <div className="text-center text-xs text-gray-400 pt-2 border-t">
          यह कंप्यूटर जनित रसीद है। | श्री त्रिपुरा सुंदरी मंदिर ट्रस्ट, बांसवाड़ा
        </div>
      </div>
    </DialogContent>
  )
}

export default function DonationManagement() {
  const [data, setData] = useState<PaginatedResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState("all")
  const [fromDate, setFromDate] = useState("")
  const [toDate, setToDate] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [viewDonation, setViewDonation] = useState<Donation | null>(null)

  useEffect(() => {
    const t = setTimeout(() => { setDebouncedSearch(searchQuery); setPage(1) }, 400)
    return () => clearTimeout(t)
  }, [searchQuery])

  const fetchDonations = useCallback(async () => {
    setLoading(true)
    try {
      const token = await getAccessToken()
      const params = new URLSearchParams({ page: String(page), limit: "20" })
      if (statusFilter !== "all") params.set("status", statusFilter)
      if (fromDate) params.set("from", fromDate)
      if (toDate) params.set("to", toDate)
      if (debouncedSearch.trim()) params.set("search", debouncedSearch.trim())

      const res = await fetch(`${API_URL}/donations/list?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const json = await res.json()
      if (json.success) setData(json.data)
    } catch (err) {
      console.error("Failed to fetch donations:", err)
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter, fromDate, toDate, debouncedSearch])

  useEffect(() => { fetchDonations() }, [fetchDonations])

  const copyText = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(text)
      setTimeout(() => setCopiedId(null), 2000)
    })
  }

  const exportExcel = async () => {
    if (!data?.donations?.length) return
    try {
      const token = await getAccessToken()
      const params = new URLSearchParams({ page: "1", limit: "10000" })
      if (statusFilter !== "all") params.set("status", statusFilter)
      if (fromDate) params.set("from", fromDate)
      if (toDate) params.set("to", toDate)

      const res = await fetch(`${API_URL}/donations/list?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const json = await res.json()
      const allDonations: Donation[] = json.success ? json.data.donations : data.donations

      const rows = allDonations.map((d) => ({
        "रसीद संख्या": receiptNo(d.orderId),
        "Order ID": d.orderId,
        "दानकर्ता": d.customerName,
        "फ़ोन": d.customerPhone,
        "ईमेल": d.customerEmail,
        "प्रकार": d.note || "सामान्य दान",
        "राशि (₹)": d.amount,
        "भुगतान माध्यम": fmtPayment(d.paymentMethod),
        "स्टेटस": STATUS_CONFIG[d.status]?.label || d.status,
        "दिनांक": formatDate(d.createdAt),
        "भुगतान तिथि": d.paidAt ? formatDate(d.paidAt) : "",
      }))

      const ws = XLSX.utils.json_to_sheet(rows)
      const colWidths = [
        { wch: 28 }, { wch: 36 }, { wch: 16 }, { wch: 14 }, { wch: 28 },
        { wch: 10 }, { wch: 16 }, { wch: 12 }, { wch: 24 }, { wch: 24 },
      ]
      ws["!cols"] = colWidths

      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, "Donations")
      const dateLabel = fromDate && toDate ? `${fromDate}_to_${toDate}` : new Date().toISOString().slice(0, 10)
      XLSX.writeFile(wb, `donations_${dateLabel}.xlsx`)
    } catch (err) {
      console.error("Excel export error:", err)
    }
  }

  const clearDateFilter = () => {
    setFromDate("")
    setToDate("")
    setPage(1)
  }

  const downloadReceipt = async (d: Donation) => {
    const rNo = receiptNo(d.orderId)
    const date = formatDate(d.paidAt || d.createdAt)
    const amount = d.amount.toLocaleString("en-IN")

    const html = `
      <div style="width:800px;padding:40px;font-family:sans-serif;background:#fff;">
        <div style="height:4px;background:linear-gradient(90deg,#8B0000,#D4A017);border-radius:2px;margin-bottom:30px;"></div>
        <div style="text-align:center;padding-bottom:20px;margin-bottom:25px;">
          <div style="font-size:11px;color:#8B0000;letter-spacing:2px;margin-bottom:10px;">॥ श्री त्रिपुरासुन्दरी नमः ॥</div>
          <div style="font-size:20px;font-weight:bold;color:#8B0000;margin-bottom:3px;">मंदिर श्री त्रिपुरासुन्दरी</div>
          <div style="font-size:13px;font-weight:600;color:#444;margin-bottom:2px;">व्यवस्थापक मण्डल</div>
          <div style="font-size:11px;color:#777;">पंचाल समाज चौदह चोखरा (जिला बाँसवाड़ा, डूंगरपुर, उदयपुर, प्रतापगढ़)</div>
          <div style="font-size:10px;color:#999;margin-top:2px;">ग्राम उम्राई, पंचायत समिति तलवाड़ा, जिला बाँसवाड़ा (राज.) | रजि.नं. देव/उदय/288/दि.23-12-78 | मोबाइल: 9680607101</div>
        </div>
        <div style="text-align:center;margin-bottom:25px;">
          <div style="font-size:16px;font-weight:bold;color:#333;letter-spacing:1px;">दान रसीद / Donation Receipt</div>
          <div style="width:60px;height:2px;background:#D4A017;margin:8px auto 0;border-radius:1px;"></div>
        </div>
        <div style="display:flex;justify-content:space-between;margin-bottom:25px;font-size:12px;color:#555;">
          <div>क्रमांक: <strong style="color:#222;">${rNo}</strong></div>
          <div>दिनांक: <strong style="color:#222;">${date}</strong></div>
        </div>
        <div style="text-align:center;padding:20px;margin-bottom:25px;background:linear-gradient(135deg,#FFF9F0,#FFF5E6);border-radius:10px;">
          ${d.note ? `<div style="font-size:14px;font-weight:bold;color:#6B21A8;margin-bottom:6px;">${d.note}</div>` : ''}
          <div style="font-size:11px;color:#8B0000;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;">दान राशि / Donation Amount</div>
          <div style="font-size:36px;font-weight:bold;color:#8B0000;">₹${amount}/-</div>
        </div>
        <div style="margin-bottom:25px;">
          <div style="display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid #eee;">
            <span style="font-size:12px;color:#888;">दानकर्ता का नाम</span>
            <span style="font-size:13px;font-weight:600;color:#222;">${d.customerName}</span>
          </div>
          <div style="display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid #eee;">
            <span style="font-size:12px;color:#888;">फ़ोन नंबर</span>
            <span style="font-size:13px;font-weight:600;color:#222;">${d.customerPhone}</span>
          </div>
          <div style="display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid #eee;">
            <span style="font-size:12px;color:#888;">ईमेल</span>
            <span style="font-size:13px;font-weight:600;color:#222;">${d.customerEmail || "—"}</span>
          </div>
          <div style="display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid #eee;">
            <span style="font-size:12px;color:#888;">भुगतान माध्यम</span>
            <span style="font-size:13px;font-weight:600;color:#222;">${fmtPayment(d.paymentMethod) || "Online"}</span>
          </div>
          <div style="display:flex;justify-content:space-between;padding:12px 0;">
            <span style="font-size:12px;color:#888;">Order ID</span>
            <span style="font-size:11px;font-weight:600;color:#222;">${d.orderId}</span>
          </div>
        </div>
        <div style="padding-top:20px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-end;">
            <div style="font-size:9px;color:#aaa;line-height:1.5;">
              <div>यह कंप्यूटर जनित रसीद है, हस्ताक्षर की आवश्यकता नहीं है।</div>
              <div>This is a computer-generated receipt.</div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11px;color:#555;border-top:1px solid #ccc;padding-top:5px;">व्यवस्थापक मण्डल</div>
            </div>
          </div>
        </div>
        <div style="height:4px;background:linear-gradient(90deg,#D4A017,#8B0000);border-radius:2px;margin-top:25px;"></div>
      </div>`

    const container = document.createElement("div")
    container.style.cssText = "position:fixed;left:-9999px;top:0;background:#fff;"
    container.innerHTML = html
    document.body.appendChild(container)

    try {
      const { default: html2canvas } = await import("html2canvas-pro")
      const { jsPDF } = await import("jspdf")
      const canvas = await html2canvas(container, { scale: 2, backgroundColor: "#ffffff" })
      document.body.removeChild(container)

      const imgData = canvas.toDataURL("image/png")
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" })
      const pdfW = pdf.internal.pageSize.getWidth()
      const imgH = (canvas.height * pdfW) / canvas.width
      pdf.addImage(imgData, "PNG", 0, 10, pdfW, imgH)
      pdf.save(`receipt_${rNo}.pdf`)
    } catch (err) {
      document.body.removeChild(container)
      console.error("Receipt download error:", err)
    }
  }

  return (
    <div className="space-y-4">
      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="border-green-200/60 bg-green-50/40">
          <CardContent className="p-3 text-center">
            <p className="text-xs text-gray-500">सफल दान</p>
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
            <p className="text-xs text-gray-500">कुल रिकॉर्ड</p>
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
          placeholder="नाम, फ़ोन नंबर, या रसीद संख्या से खोजें..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9 h-10"
        />
      </div>

      {/* Filters: all in one row */}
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
            <SelectItem value="CANCELLED">रद्द</SelectItem>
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
          <Button variant="outline" size="sm" className="h-9" onClick={fetchDonations} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-1.5 ${loading ? "animate-spin" : ""}`} />
            रिफ्रेश
          </Button>
          <Button variant="outline" size="sm" className="h-9" onClick={exportExcel} disabled={!data?.donations?.length}>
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
      ) : !data?.donations?.length ? (
        <div className="text-center py-12 text-gray-500">कोई दान रिकॉर्ड नहीं मिला</div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto rounded-xl border border-gray-200">
            <table className="w-full text-sm">
              <thead className="bg-gradient-to-r from-orange-50 to-orange-100 text-left">
                <tr>
                  <th className="px-3 py-3 font-semibold text-gray-700">रसीद संख्या</th>
                  <th className="px-3 py-3 font-semibold text-gray-700">दानकर्ता</th>
                  <th className="px-3 py-3 font-semibold text-gray-700">फ़ोन</th>
                  <th className="px-3 py-3 font-semibold text-gray-700">प्रकार</th>
                  <th className="px-3 py-3 font-semibold text-gray-700">राशि</th>
                  <th className="px-3 py-3 font-semibold text-gray-700">माध्यम</th>
                  <th className="px-3 py-3 font-semibold text-gray-700">स्टेटस</th>
                  <th className="px-3 py-3 font-semibold text-gray-700">दिनांक</th>
                  <th className="px-3 py-3 font-semibold text-gray-700">Order ID</th>
                  <th className="px-3 py-3 font-semibold text-gray-700 text-center">रसीद</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.donations.map((d) => {
                  const rNo = receiptNo(d.orderId)
                  const st = STATUS_CONFIG[d.status] || STATUS_CONFIG.PENDING
                  return (
                    <tr key={d.id} className="hover:bg-orange-50/40 transition-colors">
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-1">
                          <span className="font-mono font-semibold text-gray-900">{rNo}</span>
                          <button onClick={() => copyText(rNo)} className="text-gray-400 hover:text-orange-600 p-0.5">
                            {copiedId === rNo ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 font-medium text-gray-900">{d.customerName}</td>
                      <td className="px-3 py-2.5 text-gray-600">{d.customerPhone}</td>
                      <td className="px-3 py-2.5">
                        <Badge variant="outline" className={donationType(d.note).className + " text-xs"}>
                          {donationType(d.note).label}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5 font-semibold text-gray-900">{formatAmount(d.amount)}</td>
                      <td className="px-3 py-2.5 text-gray-600">{fmtPayment(d.paymentMethod)}</td>
                      <td className="px-3 py-2.5">
                        <Badge variant="outline" className={st.className}>{st.label}</Badge>
                      </td>
                      <td className="px-3 py-2.5 text-gray-600 text-xs">{formatDate(d.createdAt)}</td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-1">
                          <span className="font-mono text-xs text-gray-500 max-w-[140px] truncate">{d.orderId}</span>
                          <button onClick={() => copyText(d.orderId)} className="text-gray-400 hover:text-orange-600 p-0.5">
                            {copiedId === d.orderId ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Button variant="ghost" size="sm" onClick={() => setViewDonation(d)} className="text-orange-600 hover:text-orange-700 hover:bg-orange-50 h-8 w-8 p-0" title="देखें">
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => downloadReceipt(d)} className="text-green-600 hover:text-green-700 hover:bg-green-50 h-8 w-8 p-0" title="डाउनलोड">
                            <Download className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {data.donations.map((d) => {
              const rNo = receiptNo(d.orderId)
              const st = STATUS_CONFIG[d.status] || STATUS_CONFIG.PENDING
              return (
                <Card key={d.id} className="border-gray-200">
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-sm font-bold text-gray-900">{rNo}</span>
                        <button onClick={() => copyText(rNo)} className="text-gray-400 hover:text-orange-600">
                          {copiedId === rNo ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      <Badge variant="outline" className={st.className}>{st.label}</Badge>
                    </div>
                    <div className="text-center">
                      <Badge variant="outline" className={donationType(d.note).className + " text-xs mb-1"}>
                        {donationType(d.note).label}
                      </Badge>
                      <div><span className="text-2xl font-bold text-orange-700">{formatAmount(d.amount)}</span></div>
                    </div>
                    <div className="grid grid-cols-2 gap-1 text-sm">
                      <div className="text-gray-500">दानकर्ता</div>
                      <div className="text-right font-medium">{d.customerName}</div>
                      <div className="text-gray-500">फ़ोन</div>
                      <div className="text-right font-medium">{d.customerPhone}</div>
                      {d.customerEmail && <>
                        <div className="text-gray-500">ईमेल</div>
                        <div className="text-right font-medium text-xs break-all">{d.customerEmail}</div>
                      </>}
                      {d.paymentMethod && <>
                        <div className="text-gray-500">माध्यम</div>
                        <div className="text-right font-medium">{fmtPayment(d.paymentMethod)}</div>
                      </>}
                      <div className="text-gray-500">दिनांक</div>
                      <div className="text-right font-medium text-xs">{formatDate(d.createdAt)}</div>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                      <span className="font-mono text-xs text-gray-400 truncate max-w-[180px]">{d.orderId}</span>
                      <div className="flex items-center gap-1">
                        <button onClick={() => copyText(d.orderId)} className="text-gray-400 hover:text-orange-600 p-1">
                          {copiedId === d.orderId ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                        <button onClick={() => setViewDonation(d)} className="text-orange-600 hover:text-orange-700 p-1" title="देखें">
                          <Eye className="w-4 h-4" />
                        </button>
                        <button onClick={() => downloadReceipt(d)} className="text-green-600 hover:text-green-700 p-1" title="डाउनलोड">
                          <Download className="w-4 h-4" />
                        </button>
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

      {/* Receipt view dialog */}
      <Dialog open={!!viewDonation} onOpenChange={(open) => { if (!open) setViewDonation(null) }}>
        {viewDonation && <ReceiptView donation={viewDonation} onClose={() => setViewDonation(null)} />}
      </Dialog>
    </div>
  )
}
