"use client"

import { useState, useRef } from "react"
import { format } from "date-fns"
import { toast } from "sonner"
import { Search, ChevronLeft, ChevronRight, Printer, Download, Loader2, Eye } from "lucide-react"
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
import { useCashDonationList, useCollectors } from "@/data-hooks/mutation-query/useCashDonation"
import type { CashDonation } from "@/data-hooks/requests/cash-donation"

const PURPOSE_MAP: Record<string, string> = {
  general: "सामान्य दान", construction: "मंदिर निर्माण", maintenance: "मंदिर रखरखाव",
  mata_charan: "माता रानी समर्पण", puja: "पूजा/अनुष्ठान", navratri: "नवरात्रि उत्सव",
  bhog: "भोग/प्रसाद सेवा", anna_kshetra: "अन्न क्षेत्र", gau_seva: "गौ सेवा", other: "अन्य",
}

const PAYMENT_LABEL: Record<string, string> = { CASH: "नकद", UPI: "UPI", POS: "POS/कार्ड", CHEQUE: "चेक", DD: "डिमांड ड्राफ्ट" }

const NOTE_DENOMS = [500, 200, 100, 50, 20, 10]
const COIN_DENOMS = [20, 10, 5, 2, 1]

export default function CashDonationHistory() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [purpose, setPurpose] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [staffId, setStaffId] = useState("")
  const [detail, setDetail] = useState<CashDonation | null>(null)
  const detailRef = useRef<HTMLDivElement>(null)

  const { data: collectors } = useCollectors()
  const { data, isLoading } = useCashDonationList({
    page, limit: 20, search: search || undefined, purpose: purpose || undefined, from: dateFrom || undefined, to: dateTo || undefined, staffId: staffId || undefined,
  })

  const fmt = (n: number) => `₹${n.toLocaleString("hi-IN")}`

  const handlePrintDetail = () => window.print()

  const handleDownloadPDF = async () => {
    if (!detailRef.current || !detail) return
    try {
      const { default: html2canvas } = await import("html2canvas-pro")
      const { default: jsPDF } = await import("jspdf")
      const canvas = await html2canvas(detailRef.current, { scale: 2, useCORS: true })
      const imgData = canvas.toDataURL("image/png")
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: [80, canvas.height * 80 / canvas.width] })
      pdf.addImage(imgData, "PNG", 0, 0, 80, canvas.height * 80 / canvas.width)
      pdf.save(`nakad-daan-${detail.receiptNumber}.pdf`)
    } catch { toast.error("PDF बनाने में त्रुटि") }
  }

  return (
    <>
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          .cash-detail-receipt, .cash-detail-receipt * { visibility: visible !important; }
          .cash-detail-receipt { position: absolute; left: 0; top: 0; width: 100%; }
        }
      `}</style>

      <div className="space-y-4">
        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <div className="relative lg:col-span-2">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input placeholder="नाम, मोबाइल या रसीद नं." className="pl-10" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
              </div>
              <Select value={purpose} onValueChange={(v) => { setPurpose(v === "all" ? "" : v); setPage(1) }}>
                <SelectTrigger><SelectValue placeholder="सभी उपलक्ष्य" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">सभी उपलक्ष्य</SelectItem>
                  {Object.entries(PURPOSE_MAP).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={staffId} onValueChange={(v) => { setStaffId(v === "all" ? "" : v); setPage(1) }}>
                <SelectTrigger><SelectValue placeholder="सभी काउंटर" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">सभी काउंटर</SelectItem>
                  {collectors?.map((c) => <SelectItem key={c.staffId} value={c.staffId}>{c.staffName}</SelectItem>)}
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
              <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-green-500" /></div>
            ) : !data?.donations?.length ? (
              <p className="text-center text-muted-foreground py-12">कोई रिकॉर्ड नहीं मिला</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-xs">
                    <tr>
                      <th className="p-3 text-left">रसीद नं.</th>
                      <th className="p-3 text-left">दाता</th>
                      <th className="p-3 text-left">उपलक्ष्य</th>
                      <th className="p-3 text-center">भुगतान</th>
                      <th className="p-3 text-right">राशि</th>
                      <th className="p-3 text-left">काउंटर</th>
                      <th className="p-3 text-left">दिनांक</th>
                      <th className="p-3 text-center w-16"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.donations.map((d) => (
                      <tr key={d.id} className="border-t hover:bg-gray-50 cursor-pointer" onClick={() => setDetail(d)}>
                        <td className="p-3 font-mono text-xs">{d.receiptNumber}</td>
                        <td className="p-3">
                          <p className="font-medium">{d.donorName}</p>
                          {d.donorPhone && <p className="text-xs text-muted-foreground">{d.donorPhone}</p>}
                        </td>
                        <td className="p-3">
                          <Badge variant="outline" className="text-xs">{PURPOSE_MAP[d.purpose] || d.customPurpose || d.purpose}</Badge>
                        </td>
                        <td className="p-3 text-center">
                          <Badge variant="secondary" className="text-xs">{PAYMENT_LABEL[d.paymentMethod] || d.paymentMethod || "नकद"}</Badge>
                        </td>
                        <td className="p-3 text-right font-bold text-orange-700">{fmt(d.totalAmount)}</td>
                        <td className="p-3 text-xs text-gray-600">{d.staffName || "—"}</td>
                        <td className="p-3 text-xs">{format(new Date(d.createdAt), "dd/MM/yyyy hh:mm a")}</td>
                        <td className="p-3 text-center">
                          <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setDetail(d) }}>
                            <Eye className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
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
            <DialogTitle className="text-orange-700">नकद दान रसीद</DialogTitle>
          </DialogHeader>
          {detail && (
            <div className="space-y-4">
              <div ref={detailRef} className="cash-detail-receipt border border-gray-300 bg-white p-5 text-sm rounded">
                <div className="mb-3 text-center">
                  <p className="text-sm text-orange-700">॥ श्री त्रिपुरासुन्दरी नमः ॥</p>
                  <h2 className="text-lg font-bold">श्री त्रिपुरासुन्दरी मंदिर</h2>
                  <p className="text-xs text-gray-600">व्यवस्थापक मण्डल, बांसवाड़ा (राज.)</p>
                  <div className="mt-2 border-t border-dashed" />
                  <p className="mt-1 font-semibold text-orange-700">दान रसीद</p>
                  <p className="text-xs text-gray-500">{detail.receiptNumber}</p>
                </div>
                <div className="space-y-1 text-sm">
                  <p><span className="font-semibold">दाता:</span> {detail.donorName}</p>
                  {detail.donorPhone && <p><span className="font-semibold">मोबाइल:</span> {detail.donorPhone}</p>}
                  <p><span className="font-semibold">दिनांक:</span> {format(new Date(detail.createdAt), "dd/MM/yyyy hh:mm a")}</p>
                  <p><span className="font-semibold">उपलक्ष्य:</span> {PURPOSE_MAP[detail.purpose] || detail.customPurpose}</p>
                  <p><span className="font-semibold">भुगतान:</span> {PAYMENT_LABEL[detail.paymentMethod] || detail.paymentMethod || "नकद"}</p>
                  {detail.transactionRef && <p><span className="font-semibold">Ref:</span> {detail.transactionRef}</p>}
                </div>
                <div className="my-2 border-t border-dashed" />
                <div className="space-y-1 text-sm">
                  {NOTE_DENOMS.filter((dn) => detail.denominations?.notes?.[dn]).map((dn) => (
                    <div key={dn} className="flex justify-between ml-2">
                      <span>₹{dn} × {detail.denominations.notes[dn]}</span>
                      <span>{fmt(dn * detail.denominations.notes[dn])}</span>
                    </div>
                  ))}
                  {COIN_DENOMS.filter((dn) => detail.denominations?.coins?.[dn]).map((dn) => (
                    <div key={dn} className="flex justify-between ml-2">
                      <span>₹{dn} (सिक्का) × {detail.denominations.coins[dn]}</span>
                      <span>{fmt(dn * detail.denominations.coins[dn])}</span>
                    </div>
                  ))}
                  <div className="flex justify-between font-bold border-t border-dashed pt-1 mt-1">
                    <span>कुल</span><span>{fmt(detail.totalAmount)}</span>
                  </div>
                </div>
                {(detail.countedBy || detail.verifiedBy) && (
                  <div className="mt-2 text-xs border-t border-dashed pt-1 space-y-0.5">
                    {detail.countedBy && <p>गणनाकर्ता: {detail.countedBy}</p>}
                    {detail.verifiedBy && <p>सत्यापनकर्ता: {detail.verifiedBy}</p>}
                  </div>
                )}
                <div className="mt-3 text-center text-xs text-gray-500">
                  <p>काउंटर: {detail.staffName || "—"}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1 min-h-[44px]" onClick={handlePrintDetail}>
                  <Printer className="h-4 w-4 mr-2" /> प्रिंट
                </Button>
                <Button variant="outline" className="flex-1 min-h-[44px]" onClick={handleDownloadPDF}>
                  <Download className="h-4 w-4 mr-2" /> PDF
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
