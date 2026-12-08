"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { format } from "date-fns"
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Printer,
  Loader2,
  QrCode,
  Eye,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useBarcodeList } from "@/data-hooks/mutation-query/usePhysicalDonation"
import type { BarcodeItem } from "@/data-hooks/requests/physical-donation"

const CATEGORY_LABELS: Record<string, string> = {
  metal: "धातु", clothing: "वस्त्र", food: "अन्न",
}

const UNIT_LABELS: Record<string, string> = {
  mg: "मिली.ग्रा.", gram: "ग्राम", kg: "किलो", carat: "कैरेट",
  quintal: "क्विंटल", litre: "ली.", piece: "पीस", bag: "बोरी",
}

function BarcodeLabel({ item, labelRef }: { item: BarcodeItem; labelRef?: React.RefObject<HTMLDivElement | null> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!canvasRef.current || !item.serialNumber) return
    import("jsbarcode").then((JsBarcode) => {
      JsBarcode.default(canvasRef.current!, item.serialNumber!, {
        format: "CODE128",
        width: 1.2,
        height: 30,
        displayValue: false,
        margin: 2,
      })
    })
  }, [item.serialNumber])

  return (
    <div
      ref={labelRef}
      className="barcode-label inline-flex flex-col items-center justify-center border border-gray-300 bg-white px-1.5 py-0.5"
      style={{ width: "143.6px", height: "56.7px" }}
    >
      <canvas ref={canvasRef} className="max-w-full" style={{ maxHeight: "24px" }} />
      <p className="text-[7px] font-mono font-bold leading-tight mt-0.5">{item.serialNumber}</p>
      <p className="text-[6px] leading-tight truncate max-w-full">{item.itemType}</p>
      <p className="text-[5.5px] text-gray-500 leading-tight">
        {format(new Date(item.donationDate), "dd/MM/yy")}
      </p>
    </div>
  )
}

export default function BarcodeLibrary() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [showPrint, setShowPrint] = useState(false)
  const [detailItem, setDetailItem] = useState<BarcodeItem | null>(null)

  const { data, isLoading } = useBarcodeList({
    page,
    limit: 50,
    search: search || undefined,
    category: category || undefined,
    from: dateFrom || undefined,
    to: dateTo || undefined,
  })

  const toggleSelect = (serial: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(serial)) next.delete(serial)
      else next.add(serial)
      return next
    })
  }

  const toggleAll = () => {
    if (!data?.items) return
    const allSerials = data.items.map((i) => i.serialNumber!).filter(Boolean)
    if (allSerials.every((s) => selected.has(s))) {
      setSelected((prev) => {
        const next = new Set(prev)
        allSerials.forEach((s) => next.delete(s))
        return next
      })
    } else {
      setSelected((prev) => {
        const next = new Set(prev)
        allSerials.forEach((s) => next.add(s))
        return next
      })
    }
  }

  const selectedItems = data?.items?.filter((i) => selected.has(i.serialNumber!)) || []

  return (
    <>
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          .barcode-print-area, .barcode-print-area * { visibility: visible !important; }
          .barcode-print-area {
            position: absolute; left: 0; top: 0;
            display: flex; flex-wrap: wrap; gap: 2mm;
            padding: 3mm;
          }
          .barcode-label { break-inside: avoid; }
        }
      `}</style>

      <div className="space-y-4">
        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="relative lg:col-span-2">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="सीरियल नं., वस्तु, दाता नाम या रसीद"
                  className="pl-10"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                />
              </div>
              <Select value={category} onValueChange={(v) => { setCategory(v === "all" ? "" : v); setPage(1) }}>
                <SelectTrigger><SelectValue placeholder="सभी श्रेणी" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">सभी श्रेणी</SelectItem>
                  <SelectItem value="metal">धातु</SelectItem>
                  <SelectItem value="clothing">वस्त्र</SelectItem>
                  <SelectItem value="food">अन्न</SelectItem>
                </SelectContent>
              </Select>
              <Input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1) }} />
              <Input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1) }} />
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        {selected.size > 0 && (
          <div className="flex items-center gap-3 bg-orange-50 border border-orange-200 rounded-lg px-4 py-2">
            <span className="text-sm font-medium text-orange-700">{selected.size} चयनित</span>
            <Button size="sm" variant="outline" className="border-orange-300 text-orange-700" onClick={() => setShowPrint(true)}>
              <Printer className="h-4 w-4 mr-1.5" /> लेबल प्रिंट करें
            </Button>
            <Button size="sm" variant="ghost" className="text-gray-500" onClick={() => setSelected(new Set())}>
              रद्द करें
            </Button>
          </div>
        )}

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex justify-center py-16">
                <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
              </div>
            ) : !data?.items?.length ? (
              <div className="py-16 text-center text-muted-foreground">
                <QrCode className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>कोई बारकोड रिकॉर्ड नहीं</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-gray-50/80 text-left">
                      <th className="px-3 py-2.5 w-10">
                        <Checkbox
                          checked={data.items.every((i) => selected.has(i.serialNumber!))}
                          onCheckedChange={toggleAll}
                        />
                      </th>
                      <th className="px-3 py-2.5 font-semibold">सीरियल नं.</th>
                      <th className="px-3 py-2.5 font-semibold">वस्तु</th>
                      <th className="px-3 py-2.5 font-semibold hidden sm:table-cell">श्रेणी</th>
                      <th className="px-3 py-2.5 font-semibold hidden md:table-cell">वजन/संख्या</th>
                      <th className="px-3 py-2.5 font-semibold hidden lg:table-cell">दाता</th>
                      <th className="px-3 py-2.5 font-semibold hidden lg:table-cell">दिनांक</th>
                      <th className="px-3 py-2.5 font-semibold text-right">बारकोड</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {data.items.map((item) => (
                      <tr key={item.serialNumber} className="hover:bg-gray-50/50">
                        <td className="px-3 py-2.5">
                          <Checkbox
                            checked={selected.has(item.serialNumber!)}
                            onCheckedChange={() => toggleSelect(item.serialNumber!)}
                          />
                        </td>
                        <td className="px-3 py-2.5 font-mono text-xs text-orange-700 font-semibold">
                          {item.serialNumber}
                        </td>
                        <td className="px-3 py-2.5">
                          <p className="font-medium">{item.itemType}</p>
                          {item.description && <p className="text-xs text-muted-foreground">{item.description}</p>}
                        </td>
                        <td className="px-3 py-2.5 hidden sm:table-cell">
                          <Badge variant="outline" className="text-xs">{CATEGORY_LABELS[item.category]}</Badge>
                        </td>
                        <td className="px-3 py-2.5 hidden md:table-cell text-muted-foreground text-xs">
                          {item.weight != null && `${item.weight} ${UNIT_LABELS[item.weightUnit || ""] || item.weightUnit || ""}`}
                          {(item.quantity || 0) > 1 && ` × ${item.quantity}`}
                        </td>
                        <td className="px-3 py-2.5 hidden lg:table-cell text-xs">
                          {item.donorName}
                        </td>
                        <td className="px-3 py-2.5 hidden lg:table-cell text-xs text-muted-foreground">
                          {format(new Date(item.donationDate), "dd/MM/yyyy")}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="sm" onClick={() => setDetailItem(item)}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelected(new Set([item.serialNumber!]))
                                setShowPrint(true)
                              }}
                            >
                              <Printer className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {data && data.totalPages > 1 && (
              <div className="flex items-center justify-between border-t px-4 py-3">
                <p className="text-xs text-muted-foreground">
                  कुल {data.total} — पृष्ठ {data.page}/{data.totalPages}
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Print Dialog */}
      <Dialog open={showPrint} onOpenChange={setShowPrint}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>बारकोड लेबल प्रिंट (38 × 15 mm)</DialogTitle>
          </DialogHeader>
          <div className="barcode-print-area flex flex-wrap gap-2 p-2">
            {selectedItems.map((item) => (
              <BarcodeLabel key={item.serialNumber} item={item} />
            ))}
          </div>
          <div className="flex justify-end gap-2 mt-4 print:hidden">
            <Button variant="outline" onClick={() => setShowPrint(false)}>बंद करें</Button>
            <Button
              className="bg-orange-500 hover:bg-orange-600 text-white"
              onClick={() => window.print()}
            >
              <Printer className="h-4 w-4 mr-2" /> प्रिंट करें
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog open={!!detailItem} onOpenChange={(o) => !o && setDetailItem(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>बारकोड विवरण</DialogTitle>
          </DialogHeader>
          {detailItem && (
            <div className="space-y-4">
              <div className="flex justify-center">
                <BarcodeLabel item={detailItem} />
              </div>
              <div className="text-sm space-y-1.5 border rounded-lg p-3 bg-gray-50">
                <p><span className="font-semibold">सीरियल:</span> {detailItem.serialNumber}</p>
                <p><span className="font-semibold">वस्तु:</span> {detailItem.itemType}</p>
                <p><span className="font-semibold">श्रेणी:</span> {CATEGORY_LABELS[detailItem.category]}</p>
                {detailItem.weight != null && (
                  <p><span className="font-semibold">वजन:</span> {detailItem.weight} {UNIT_LABELS[detailItem.weightUnit || ""]}</p>
                )}
                {detailItem.description && <p><span className="font-semibold">विवरण:</span> {detailItem.description}</p>}
                <div className="border-t pt-1.5 mt-1.5">
                  <p><span className="font-semibold">दाता:</span> {detailItem.donorName}</p>
                  <p><span className="font-semibold">रसीद:</span> {detailItem.receiptNumber}</p>
                  <p><span className="font-semibold">दिनांक:</span> {format(new Date(detailItem.donationDate), "dd/MM/yyyy hh:mm a")}</p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
