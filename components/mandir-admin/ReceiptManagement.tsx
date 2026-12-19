"use client"

import { useState, useEffect, useCallback } from "react"
import { useQuery } from "@tanstack/react-query"
import { format } from "date-fns"
import { Search, FileText, Printer, ChevronLeft, ChevronRight } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { fetchReceipts, type Receipt } from "@/data-hooks/requests/receipt"

const fmt = (n: number) => new Intl.NumberFormat("hi-IN").format(Math.round(n))

const TYPE_OPTIONS = [
  { value: "ALL", label: "सभी रसीदें" },
  { value: "CASH_DONATION", label: "नकद दान" },
  { value: "PHYSICAL_DONATION", label: "वस्तु दान" },
  { value: "SEVA_BOOKING", label: "सेवा बुकिंग" },
  { value: "SHRINGAR", label: "श्रृंगार" },
]

const PAYMENT_LABELS: Record<string, string> = {
  CASH: "नकद", UPI: "UPI", POS_CARD: "कार्ड", CHEQUE: "चेक",
  DD: "डिमांड ड्राफ्ट", ONLINE: "ऑनलाइन", "—": "—",
}

const TYPE_COLORS: Record<string, string> = {
  CASH_DONATION: "bg-green-100 text-green-800",
  PHYSICAL_DONATION: "bg-blue-100 text-blue-800",
  SEVA_BOOKING: "bg-orange-100 text-orange-800",
  SHRINGAR: "bg-purple-100 text-purple-800",
}

function ReceiptDetailDialog({ receipt, onClose }: { receipt: Receipt; onClose: () => void }) {
  const printReceipt = () => {
    const w = window.open("", "_blank", "width=420,height=600")
    if (!w) return
    w.document.write(`<!DOCTYPE html><html><head><title>रसीद — ${receipt.receiptNumber}</title>
    <style>
      body { font-family: sans-serif; max-width: 400px; margin: 20px auto; font-size: 14px; }
      .header { text-align: center; margin-bottom: 12px; }
      .header h2 { margin: 4px 0; font-size: 18px; }
      .header p { margin: 2px 0; color: #666; font-size: 12px; }
      .divider { border-top: 1px dashed #ccc; margin: 8px 0; }
      .row { display: flex; justify-content: space-between; margin: 4px 0; }
      .label { font-weight: 600; }
      .amount { font-size: 22px; font-weight: bold; text-align: center; margin: 12px 0; }
      .footer { text-align: center; font-size: 11px; color: #999; margin-top: 16px; }
      @media print { body { margin: 0; } }
    </style></head><body>
      <div class="header">
        <p style="color:#c2410c;">॥ श्री त्रिपुरासुन्दरी नमः ॥</p>
        <h2>श्री त्रिपुरासुन्दरी मंदिर</h2>
        <p>व्यवस्थापक मण्डल, बांसवाड़ा (राज.)</p>
      </div>
      <div class="divider"></div>
      <div class="row"><span class="label">रसीद संख्या:</span><span>${receipt.receiptNumber}</span></div>
      <div class="row"><span class="label">दिनांक:</span><span>${format(new Date(receipt.date), "dd/MM/yyyy hh:mm a")}</span></div>
      <div class="divider"></div>
      <div class="row"><span class="label">नाम:</span><span>${receipt.name}</span></div>
      ${receipt.phone ? `<div class="row"><span class="label">मोबाइल:</span><span>${receipt.phone}</span></div>` : ""}
      <div class="row"><span class="label">प्रकार:</span><span>${receipt.typeLabel}</span></div>
      <div class="divider"></div>
      ${receipt.amount > 0 ? `<div class="amount">₹${fmt(receipt.amount)}</div>` : `<div style="text-align:center;margin:12px 0;font-weight:600;">${receipt.note || "वस्तु दान"}</div>`}
      <div class="divider"></div>
      <div class="row"><span class="label">भुगतान:</span><span>${PAYMENT_LABELS[receipt.paymentMethod] || receipt.paymentMethod}</span></div>
      ${receipt.staffName ? `<div class="row"><span class="label">काउंटर:</span><span>${receipt.staffName}</span></div>` : ""}
      ${receipt.note && receipt.amount > 0 ? `<div class="row"><span class="label">विवरण:</span><span>${receipt.note}</span></div>` : ""}
      <div class="divider"></div>
      <div class="footer">
        <p>यह कंप्यूटर जनित रसीद है</p>
        <p>श्री त्रिपुरा सुंदरी मंदिर ट्रस्ट, बांसवाड़ा</p>
      </div>
    </body></html>`)
    w.document.close()
    setTimeout(() => { w.print() }, 300)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="p-6">
          <div className="text-center mb-4">
            <p className="text-sm text-orange-700">॥ श्री त्रिपुरासुन्दरी नमः ॥</p>
            <h2 className="text-xl font-bold">श्री त्रिपुरासुन्दरी मंदिर</h2>
            <p className="text-sm text-gray-500">व्यवस्थापक मण्डल, बांसवाड़ा (राज.)</p>
          </div>

          <div className="border-t border-dashed border-gray-300 my-3" />

          <div className="flex justify-between text-sm mb-2">
            <span><span className="font-semibold">रसीद संख्या:</span> {receipt.receiptNumber}</span>
            <span className="text-gray-500">{format(new Date(receipt.date), "dd/MM/yyyy")}</span>
          </div>

          <div className="space-y-1 text-sm mb-3">
            <p><span className="font-semibold">नाम:</span> {receipt.name}</p>
            {receipt.phone && <p><span className="font-semibold">मोबाइल:</span> {receipt.phone}</p>}
            <p><span className="font-semibold">प्रकार:</span> <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${TYPE_COLORS[receipt.type]}`}>{receipt.typeLabel}</span></p>
          </div>

          <div className="border-t border-dashed border-gray-300 my-3" />

          {receipt.amount > 0 ? (
            <p className="text-center text-3xl font-extrabold text-gray-900 my-4">₹{fmt(receipt.amount)}</p>
          ) : (
            <p className="text-center text-lg font-semibold text-gray-700 my-4">{receipt.note || "वस्तु दान"}</p>
          )}

          <div className="border-t border-dashed border-gray-300 my-3" />

          <div className="space-y-1 text-sm">
            <p><span className="font-semibold">भुगतान:</span> {PAYMENT_LABELS[receipt.paymentMethod] || receipt.paymentMethod}</p>
            {receipt.staffName && <p><span className="font-semibold">काउंटर:</span> {receipt.staffName}</p>}
            {receipt.note && receipt.amount > 0 && <p><span className="font-semibold">विवरण:</span> {receipt.note}</p>}
          </div>

          <div className="border-t border-dashed border-gray-300 my-3" />

          <div className="text-center text-xs text-gray-400">
            <p>यह कंप्यूटर जनित रसीद है</p>
            <p>श्री त्रिपुरा सुंदरी मंदिर ट्रस्ट, बांसवाड़ा</p>
          </div>
        </div>

        <div className="flex gap-2 p-4 border-t">
          <Button variant="outline" className="flex-1" onClick={onClose}>बंद करें</Button>
          <Button className="flex-1 bg-orange-600 hover:bg-orange-700 gap-1" onClick={printReceipt}>
            <Printer className="h-4 w-4" /> प्रिंट करें
          </Button>
        </div>
      </div>
    </div>
  )
}

export default function ReceiptManagement() {
  const [type, setType] = useState("ALL")
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<Receipt | null>(null)
  const limit = 30

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400)
    return () => clearTimeout(t)
  }, [search])

  useEffect(() => { setPage(1) }, [type, debouncedSearch, dateFrom, dateTo])

  const { data, isLoading } = useQuery({
    queryKey: ["receipts", type, debouncedSearch, dateFrom, dateTo, page],
    queryFn: () => fetchReceipts({
      type: type === "ALL" ? undefined : type,
      search: debouncedSearch || undefined,
      from: dateFrom || undefined,
      to: dateTo || undefined,
      page,
      limit,
    }),
  })

  const receipts = data?.receipts || []
  const total = data?.total || 0
  const totalPages = Math.ceil(total / limit)

  return (
    <div className="p-3 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-800 flex items-center gap-2">
          <FileText className="h-6 w-6 text-orange-600" />
          रसीद रजिस्टर
        </h1>
        <span className="text-sm text-gray-500">कुल: {total} रसीदें</span>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2 flex-wrap">
        <div className="relative w-full sm:w-[250px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="रसीद नं, नाम, मोबाइल..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TYPE_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-full sm:w-[160px]" />
        <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-full sm:w-[160px]" />
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-3 py-2 text-left font-medium text-gray-600">#</th>
              <th className="px-3 py-2 text-left font-medium text-gray-600">रसीद नं</th>
              <th className="px-3 py-2 text-left font-medium text-gray-600">प्रकार</th>
              <th className="px-3 py-2 text-left font-medium text-gray-600">नाम</th>
              <th className="px-3 py-2 text-left font-medium text-gray-600 hidden sm:table-cell">मोबाइल</th>
              <th className="px-3 py-2 text-right font-medium text-gray-600">राशि</th>
              <th className="px-3 py-2 text-left font-medium text-gray-600 hidden sm:table-cell">भुगतान</th>
              <th className="px-3 py-2 text-left font-medium text-gray-600">दिनांक</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={8} className="text-center py-8 text-gray-400">लोड हो रहा है...</td></tr>
            ) : receipts.length === 0 ? (
              <tr><td colSpan={8} className="text-center py-8 text-gray-400">कोई रसीद नहीं मिली</td></tr>
            ) : (
              receipts.map((r, i) => (
                <tr
                  key={`${r.type}-${r.id}`}
                  className="border-t hover:bg-orange-50 cursor-pointer transition-colors"
                  onClick={() => setSelected(r)}
                >
                  <td className="px-3 py-2 text-gray-400">{(page - 1) * limit + i + 1}</td>
                  <td className="px-3 py-2 font-mono text-xs">{r.receiptNumber}</td>
                  <td className="px-3 py-2">
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${TYPE_COLORS[r.type]}`}>
                      {r.typeLabel}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-medium">{r.name}</td>
                  <td className="px-3 py-2 hidden sm:table-cell text-gray-500">{r.phone}</td>
                  <td className="px-3 py-2 text-right font-semibold">
                    {r.amount > 0 ? `₹${fmt(r.amount)}` : "—"}
                  </td>
                  <td className="px-3 py-2 hidden sm:table-cell text-gray-500">
                    {PAYMENT_LABELS[r.paymentMethod] || r.paymentMethod}
                  </td>
                  <td className="px-3 py-2 text-gray-500 text-xs">
                    {format(new Date(r.date), "dd/MM/yy")}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-500">
            पृष्ठ {page} / {totalPages}
          </span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Detail Dialog */}
      {selected && <ReceiptDetailDialog receipt={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
