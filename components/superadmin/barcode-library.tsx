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
  ScanLine,
  Trash2,
  X,
  Camera,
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { toast } from "sonner"
import { useBarcodeList, useBarcodeLookup, useRemoveDonationItem } from "@/data-hooks/mutation-query/usePhysicalDonation"
import { getBarcodeBySerial } from "@/data-hooks/requests/physical-donation"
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
  const [showScanner, setShowScanner] = useState(false)
  const [scanSerial, setScanSerial] = useState("")
  const [scanResult, setScanResult] = useState<any>(null)
  const [scanLoading, setScanLoading] = useState(false)
  const [scanError, setScanError] = useState("")
  const [removeItemId, setRemoveItemId] = useState<string | null>(null)
  const scannerRef = useRef<HTMLDivElement>(null)
  const html5QrScannerRef = useRef<any>(null)

  const removeMutation = useRemoveDonationItem()

  const handleScanLookup = async (serial: string) => {
    if (!serial.trim()) return
    setScanLoading(true)
    setScanError("")
    setScanResult(null)
    try {
      const result = await getBarcodeBySerial(serial.trim())
      setScanResult(result)
    } catch {
      setScanError("बारकोड नहीं मिला")
    } finally {
      setScanLoading(false)
    }
  }

  const startCameraScanner = async () => {
    try {
      const { Html5Qrcode } = await import("html5-qrcode")
      if (html5QrScannerRef.current) {
        try { await html5QrScannerRef.current.stop() } catch {}
      }
      const scanner = new Html5Qrcode("barcode-scanner-region")
      html5QrScannerRef.current = scanner
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 280, height: 100 } },
        (decodedText: string) => {
          setScanSerial(decodedText)
          handleScanLookup(decodedText)
          scanner.stop().catch(() => {})
          html5QrScannerRef.current = null
        },
        () => {}
      )
    } catch {
      toast.error("कैमरा एक्सेस नहीं मिला")
    }
  }

  const stopCameraScanner = () => {
    if (html5QrScannerRef.current) {
      html5QrScannerRef.current.stop().catch(() => {})
      html5QrScannerRef.current = null
    }
  }

  const handleRemoveItem = async () => {
    if (!removeItemId) return
    try {
      await removeMutation.mutateAsync(removeItemId)
      toast.success("वस्तु सफलतापूर्वक हटा दी गई")
      setRemoveItemId(null)
      setScanResult(null)
      setDetailItem(null)
    } catch {
      toast.error("वस्तु हटाने में त्रुटि")
    }
  }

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

        {/* Scanner Button */}
        <div className="flex gap-2">
          <Button
            className="bg-gradient-to-r from-orange-500 to-orange-600 text-white"
            onClick={() => { setShowScanner(true); setScanResult(null); setScanSerial(""); setScanError("") }}
          >
            <ScanLine className="h-4 w-4 mr-2" /> बारकोड स्कैन करें
          </Button>
        </div>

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
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-red-500 hover:text-red-700"
                              onClick={() => setRemoveItemId(item.id!)}
                            >
                              <Trash2 className="h-4 w-4" />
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
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setSelected(new Set([detailItem.serialNumber!]))
                    setShowPrint(true)
                  }}
                >
                  <Printer className="h-4 w-4 mr-1.5" /> रीप्रिंट
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 text-red-600 border-red-200 hover:bg-red-50"
                  onClick={() => setRemoveItemId(detailItem.id!)}
                >
                  <Trash2 className="h-4 w-4 mr-1.5" /> हटाएं
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Scanner Dialog */}
      <Dialog
        open={showScanner}
        onOpenChange={(o) => {
          if (!o) { stopCameraScanner(); setShowScanner(false) }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ScanLine className="h-5 w-5 text-orange-600" />
              बारकोड स्कैन करें
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Manual entry */}
            <div className="flex gap-2">
              <Input
                placeholder="सीरियल नंबर टाइप करें..."
                value={scanSerial}
                onChange={(e) => setScanSerial(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleScanLookup(scanSerial)}
                className="flex-1"
              />
              <Button
                onClick={() => handleScanLookup(scanSerial)}
                disabled={scanLoading || !scanSerial.trim()}
                className="bg-orange-500 hover:bg-orange-600 text-white"
              >
                {scanLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              </Button>
            </div>

            {/* Camera scanner */}
            <div>
              <Button
                variant="outline"
                className="w-full"
                onClick={startCameraScanner}
              >
                <Camera className="h-4 w-4 mr-2" /> कैमरा से स्कैन करें
              </Button>
              <div id="barcode-scanner-region" ref={scannerRef} className="mt-2 rounded-lg overflow-hidden" />
            </div>

            {/* Scan error */}
            {scanError && (
              <div className="text-center py-3 text-red-600 bg-red-50 rounded-lg text-sm">
                {scanError}
              </div>
            )}

            {/* Scan result */}
            {scanResult && (
              <div className="border rounded-lg p-4 bg-green-50 border-green-200 space-y-3">
                <p className="text-sm font-semibold text-green-700">बारकोड मिला!</p>
                <div className="text-sm space-y-1">
                  <p><span className="font-semibold">सीरियल:</span> {scanResult.item?.serialNumber}</p>
                  <p><span className="font-semibold">वस्तु:</span> {scanResult.item?.itemType}</p>
                  <p><span className="font-semibold">श्रेणी:</span> {CATEGORY_LABELS[scanResult.item?.category] || scanResult.item?.category}</p>
                  {scanResult.item?.weight != null && (
                    <p><span className="font-semibold">वजन:</span> {scanResult.item.weight} {UNIT_LABELS[scanResult.item.weightUnit || ""] || scanResult.item.weightUnit}</p>
                  )}
                  {scanResult.item?.description && (
                    <p><span className="font-semibold">विवरण:</span> {scanResult.item.description}</p>
                  )}
                  <div className="border-t border-green-200 pt-1.5 mt-1.5">
                    <p><span className="font-semibold">दाता:</span> {scanResult.donation?.donorName}</p>
                    <p><span className="font-semibold">रसीद:</span> {scanResult.donation?.receiptNumber}</p>
                    <p><span className="font-semibold">दिनांक:</span> {scanResult.donation?.createdAt && format(new Date(scanResult.donation.createdAt), "dd/MM/yyyy hh:mm a")}</p>
                  </div>
                </div>
                <div className="flex gap-2 pt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      if (scanResult.item?.serialNumber) {
                        setSelected(new Set([scanResult.item.serialNumber]))
                        setShowPrint(true)
                      }
                    }}
                  >
                    <Printer className="h-3.5 w-3.5 mr-1.5" /> रीप्रिंट
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1 text-red-600 border-red-200 hover:bg-red-50"
                    onClick={() => scanResult.item?.id && setRemoveItemId(scanResult.item.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1.5" /> हटाएं
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Remove Confirmation */}
      <AlertDialog open={!!removeItemId} onOpenChange={(o) => !o && setRemoveItemId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-red-600 flex items-center gap-2">
              <Trash2 className="h-5 w-5" /> वस्तु हटाने की पुष्टि
            </AlertDialogTitle>
            <AlertDialogDescription>
              क्या आप वाकई इस वस्तु को इन्वेंटरी से हटाना चाहते हैं? यह क्रिया पूर्ववत नहीं की जा सकती।
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>रद्द करें</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRemoveItem}
              className="bg-red-600 hover:bg-red-700 text-white"
              disabled={removeMutation.isPending}
            >
              {removeMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <Trash2 className="h-4 w-4 mr-1.5" />}
              हां, हटाएं
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
