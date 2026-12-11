"use client"

import { useState } from "react"
import { format } from "date-fns"
import { Search, ChevronLeft, ChevronRight, Loader2, Eye, FileText, Download } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { useExpenses } from "@/data-hooks/mutation-query/useExpense"
import type { Expense } from "@/data-hooks/requests/expense"

const CATEGORY_LABELS: Record<string, string> = {
  pooja_samagri: "पूजा सामग्री", maintenance: "रखरखाव", utilities: "बिजली/पानी",
  salary: "वेतन", food: "भोग/प्रसाद", construction: "निर्माण",
  decoration: "सजावट", transport: "परिवहन", office: "कार्यालय", other: "अन्य",
}

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  PENDING: { label: "लंबित", className: "bg-yellow-100 text-yellow-800" },
  APPROVED: { label: "स्वीकृत", className: "bg-green-100 text-green-800" },
  REJECTED: { label: "अस्वीकृत", className: "bg-red-100 text-red-800" },
  PAID: { label: "भुगतान", className: "bg-blue-100 text-blue-800" },
}

const PAYMENT_LABELS: Record<string, string> = {
  CASH: "नकद", UPI: "UPI", BANK_TRANSFER: "बैंक ट्रांसफर",
  CHEQUE: "चेक", DD: "डिमांड ड्राफ्ट", POS_CARD: "कार्ड",
}

const TYPE_LABELS: Record<string, string> = {
  PURCHASE: "खरीद", SERVICE: "सेवा", MAINTENANCE: "रखरखाव",
}

const fmt = (n: number) => `₹${n.toLocaleString("hi-IN")}`

export default function VoucherTable() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("")
  const [category, setCategory] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [detail, setDetail] = useState<Expense | null>(null)

  const { data, isLoading } = useExpenses({
    page, limit: 20,
    search: search || undefined,
    status: status || undefined,
    category: category || undefined,
    from: dateFrom || undefined,
    to: dateTo || undefined,
  })

  return (
    <>
      <div className="space-y-4">
        {/* Summary */}
        {data && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-xs text-gray-500">कुल वाउचर</p>
                <p className="text-xl font-bold text-gray-900">{data.total}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-xs text-gray-500">कुल राशि</p>
                <p className="text-xl font-bold text-orange-700">{fmt(data.totalAmount)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-xs text-gray-500">स्वीकृत</p>
                <p className="text-xl font-bold text-green-700">
                  {data.expenses.filter(e => e.status === "APPROVED").length}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-xs text-gray-500">लंबित</p>
                <p className="text-xl font-bold text-yellow-700">
                  {data.expenses.filter(e => e.status === "PENDING").length}
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <div className="relative lg:col-span-2">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input placeholder="वाउचर नं., विवरण खोजें" className="pl-10" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
              </div>
              <Select value={status} onValueChange={(v) => { setStatus(v === "all" ? "" : v); setPage(1) }}>
                <SelectTrigger><SelectValue placeholder="सभी स्थिति" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">सभी स्थिति</SelectItem>
                  <SelectItem value="PENDING">लंबित</SelectItem>
                  <SelectItem value="APPROVED">स्वीकृत</SelectItem>
                  <SelectItem value="REJECTED">अस्वीकृत</SelectItem>
                </SelectContent>
              </Select>
              <Select value={category} onValueChange={(v) => { setCategory(v === "all" ? "" : v); setPage(1) }}>
                <SelectTrigger><SelectValue placeholder="सभी श्रेणी" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">सभी श्रेणी</SelectItem>
                  {Object.entries(CATEGORY_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
              <Input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1) }} />
              <Input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1) }} />
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-orange-500" /></div>
            ) : !data?.expenses?.length ? (
              <div className="py-12 text-center text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>कोई वाउचर नहीं मिला</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-xs">
                    <tr>
                      <th className="p-3 text-left">वाउचर नं.</th>
                      <th className="p-3 text-left">दिनांक</th>
                      <th className="p-3 text-left">श्रेणी</th>
                      <th className="p-3 text-left hidden md:table-cell">विवरण</th>
                      <th className="p-3 text-left hidden lg:table-cell">प्रकार</th>
                      <th className="p-3 text-left hidden lg:table-cell">भुगतान</th>
                      <th className="p-3 text-right">राशि</th>
                      <th className="p-3 text-center">स्थिति</th>
                      <th className="p-3 text-left hidden lg:table-cell">काउंटर</th>
                      <th className="p-3 text-center w-16"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.expenses.map((e) => {
                      const st = STATUS_CONFIG[e.status] || { label: e.status, className: "" }
                      return (
                        <tr key={e.id} className="border-t hover:bg-gray-50 cursor-pointer" onClick={() => setDetail(e)}>
                          <td className="p-3 font-mono text-xs text-orange-700">{e.voucherNumber}</td>
                          <td className="p-3 text-xs">{format(new Date(e.expenseDate), "dd/MM/yyyy")}</td>
                          <td className="p-3">
                            <Badge variant="outline" className="text-xs">{CATEGORY_LABELS[e.category] || e.category}</Badge>
                          </td>
                          <td className="p-3 hidden md:table-cell text-xs text-gray-600 max-w-[200px] truncate">
                            {e.description || "—"}
                          </td>
                          <td className="p-3 hidden lg:table-cell">
                            {e.purchaseType && (
                              <Badge variant="secondary" className="text-xs">{TYPE_LABELS[e.purchaseType] || e.purchaseType}</Badge>
                            )}
                          </td>
                          <td className="p-3 hidden lg:table-cell text-xs">
                            {PAYMENT_LABELS[e.paymentMode] || e.paymentMode}
                          </td>
                          <td className="p-3 text-right font-bold text-orange-700">{fmt(e.amount)}</td>
                          <td className="p-3 text-center">
                            <Badge className={`text-xs ${st.className}`}>{st.label}</Badge>
                          </td>
                          <td className="p-3 hidden lg:table-cell text-xs text-gray-600">{e.staffName || "—"}</td>
                          <td className="p-3 text-center">
                            <Button size="sm" variant="ghost" onClick={(ev) => { ev.stopPropagation(); setDetail(e) }}>
                              <Eye className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pagination */}
        {(data?.totalPages || 0) > 1 && (
          <div className="flex justify-center items-center gap-3">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm">{page} / {data?.totalPages}</span>
            <Button size="sm" variant="outline" disabled={page >= (data?.totalPages || 1)} onClick={() => setPage(page + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      {/* Detail Dialog */}
      <Dialog open={!!detail} onOpenChange={(open) => { if (!open) setDetail(null) }}>
        <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-orange-700 flex items-center gap-2">
              <FileText className="h-5 w-5" /> वाउचर विवरण
            </DialogTitle>
          </DialogHeader>
          {detail && (
            <div className="space-y-4">
              <div className="border rounded-lg p-5 bg-white text-sm space-y-3">
                <div className="text-center border-b border-dashed pb-3">
                  <p className="text-sm text-orange-700">॥ श्री त्रिपुरासुन्दरी नमः ॥</p>
                  <h2 className="text-lg font-bold">श्री त्रिपुरासुन्दरी मंदिर</h2>
                  <p className="text-xs text-gray-600">व्यवस्थापक मण्डल, बांसवाड़ा (राज.)</p>
                  <p className="mt-2 font-semibold text-orange-700">व्यय वाउचर</p>
                  <p className="text-xs text-gray-500">{detail.voucherNumber}</p>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-500">दिनांक:</span>
                    <span className="font-medium">{format(new Date(detail.expenseDate), "dd/MM/yyyy")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">श्रेणी:</span>
                    <span className="font-medium">{CATEGORY_LABELS[detail.category] || detail.category}</span>
                  </div>
                  {detail.purchaseType && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">प्रकार:</span>
                      <span className="font-medium">{TYPE_LABELS[detail.purchaseType] || detail.purchaseType}</span>
                    </div>
                  )}
                  {detail.description && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">विवरण:</span>
                      <span className="font-medium text-right max-w-[60%]">{detail.description}</span>
                    </div>
                  )}
                  {detail.vendorName && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">विक्रेता:</span>
                      <span className="font-medium">{detail.vendorName} {detail.vendorMobile && `(${detail.vendorMobile})`}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-gray-500">भुगतान:</span>
                    <span className="font-medium">{PAYMENT_LABELS[detail.paymentMode] || detail.paymentMode}</span>
                  </div>
                  {detail.billNumber && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">बिल नं.:</span>
                      <span className="font-medium">{detail.billNumber}</span>
                    </div>
                  )}
                </div>

                <div className="border-t border-dashed pt-2">
                  <div className="flex justify-between text-lg font-bold">
                    <span>कुल राशि</span>
                    <span className="text-orange-700">{fmt(detail.amount)}</span>
                  </div>
                </div>

                <div className="border-t border-dashed pt-2 space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">स्थिति:</span>
                    <Badge className={`text-xs ${(STATUS_CONFIG[detail.status] || {}).className || ""}`}>
                      {(STATUS_CONFIG[detail.status] || {}).label || detail.status}
                    </Badge>
                  </div>
                  {detail.approvedBy && (
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">अनुमोदनकर्ता:</span>
                      <span>{detail.approvedBy}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">काउंटर:</span>
                    <span>{detail.staffName || "—"}</span>
                  </div>
                </div>

                {detail.billPhotoUrl && (
                  <div className="border-t border-dashed pt-2">
                    <p className="text-xs text-gray-500 mb-2">बिल फोटो:</p>
                    <a href={detail.billPhotoUrl} target="_blank" rel="noopener noreferrer">
                      <img src={detail.billPhotoUrl} alt="Bill" className="w-full max-h-48 object-contain rounded border" />
                    </a>
                  </div>
                )}

                {detail.note && (
                  <div className="border-t border-dashed pt-2">
                    <p className="text-xs"><span className="text-gray-500">टिप्पणी:</span> {detail.note}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
