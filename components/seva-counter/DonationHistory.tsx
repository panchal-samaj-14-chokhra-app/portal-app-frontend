"use client"

import { useState } from "react"
import { format } from "date-fns"
import {
  Gift,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  Printer,
  MapPin,
  Image as ImageIcon,
  Loader2,
  PackageCheck,
  Clock,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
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
  useDonationList,
  useDonationDetail,
  useDonationCollectors,
} from "@/data-hooks/mutation-query/usePhysicalDonation"
import type { PhysicalDonation } from "@/data-hooks/requests/physical-donation"
import { listLocations, updateInwardLocation } from "@/data-hooks/requests/inventory"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Label } from "@/components/ui/label"
import Link from "next/link"

const CATEGORY_LABELS: Record<string, string> = {
  metal: "धातु दान",
  clothing: "साड़ी एवं वस्त्र दान",
  food: "अन्न दान",
}

const UNIT_LABELS: Record<string, string> = {
  mg: "मिलीग्राम", gram: "ग्राम", kg: "किलोग्राम", carat: "कैरेट",
  quintal: "क्विंटल", litre: "लीटर", piece: "पीस", bag: "बोरी",
}

export default function DonationHistory() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [staffId, setStaffId] = useState("")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [stockInDonation, setStockInDonation] = useState<{ pendingInwards: { id: string; itemName: string }[]; receiptNumber: string } | null>(null)
  const qc = useQueryClient()

  const { data: collectors } = useDonationCollectors()
  const { data, isLoading } = useDonationList({
    page,
    limit: 20,
    search: search || undefined,
    category: category || undefined,
    from: dateFrom || undefined,
    to: dateTo || undefined,
    staffId: staffId || undefined,
  })

  const { data: detail } = useDonationDetail(selectedId)

  const handlePrint = () => {
    if (!detail) return
    const { printPhysicalDonationReceipt } = require("@/lib/thermalReceipt")
    printPhysicalDonationReceipt({
      receiptNumber: detail.receiptNumber,
      donorName: detail.donorName,
      donorPhone: detail.donorPhone,
      donorAddress: detail.donorAddress,
      items: detail.items.map((it: any) => ({
        name: `${it.itemType}${it.description ? ` (${it.description})` : ""}${it.color ? ` | ${it.color}` : ""}`,
        quantity: it.quantity || 1,
        unit: it.weight != null ? `${it.weight} ${UNIT_LABELS[it.weightUnit || ""] || it.weightUnit || ""}` : undefined,
      })),
      note: detail.note,
      staffName: detail.staffName,
      createdAt: detail.createdAt,
    })
  }

  return (
    <>
      <div className="p-4 sm:p-6">
        <div className="mx-auto max-w-5xl space-y-4">
          {/* Header */}
          <div className="flex items-center gap-3">
            <Gift className="h-6 w-6 text-orange-600" />
            <h1 className="text-2xl font-bold">वस्तु दान रिकॉर्ड</h1>
          </div>

          {/* Filters */}
          <Card>
            <CardContent className="p-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                <div className="relative lg:col-span-2">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="नाम, मोबाइल या रसीद नंबर"
                    className="pl-10 min-h-[44px]"
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                  />
                </div>
                <Select value={category} onValueChange={(v) => { setCategory(v === "all" ? "" : v); setPage(1) }}>
                  <SelectTrigger className="min-h-[44px]"><SelectValue placeholder="सभी श्रेणी" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">सभी श्रेणी</SelectItem>
                    <SelectItem value="metal">धातु दान</SelectItem>
                    <SelectItem value="clothing">वस्त्र दान</SelectItem>
                    <SelectItem value="food">अन्न दान</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={staffId} onValueChange={(v) => { setStaffId(v === "all" ? "" : v); setPage(1) }}>
                  <SelectTrigger className="min-h-[44px]"><SelectValue placeholder="सभी काउंटर" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">सभी काउंटर</SelectItem>
                    {collectors?.map((c) => <SelectItem key={c.staffId} value={c.staffId}>{c.staffName}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Input
                  type="date"
                  className="min-h-[44px]"
                  value={dateFrom}
                  onChange={(e) => { setDateFrom(e.target.value); setPage(1) }}
                />
                <Input
                  type="date"
                  className="min-h-[44px]"
                  value={dateTo}
                  onChange={(e) => { setDateTo(e.target.value); setPage(1) }}
                />
              </div>
            </CardContent>
          </Card>

          {/* Table */}
          <Card>
            <CardContent className="p-0">
              {isLoading ? (
                <div className="flex justify-center py-16">
                  <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
                </div>
              ) : !data?.donations?.length ? (
                <div className="py-16 text-center text-muted-foreground">
                  <Gift className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p>कोई दान रिकॉर्ड नहीं मिला</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-gray-50/80 text-left">
                        <th className="px-3 py-3 font-semibold whitespace-nowrap">रसीद नं.</th>
                        <th className="px-3 py-3 font-semibold whitespace-nowrap">दाता</th>
                        <th className="px-3 py-3 font-semibold whitespace-nowrap">वस्तु विवरण</th>
                        <th className="px-3 py-3 font-semibold whitespace-nowrap">वज़न/मात्रा</th>
                        <th className="px-3 py-3 font-semibold whitespace-nowrap">बारकोड</th>
                        <th className="px-3 py-3 font-semibold whitespace-nowrap">दिनांक</th>
                        <th className="px-3 py-3 font-semibold whitespace-nowrap">काउंटर</th>
                        <th className="px-3 py-3 font-semibold whitespace-nowrap">इन्वेंटरी</th>
                        <th className="px-3 py-3 font-semibold text-right whitespace-nowrap">देखें</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {data.donations.map((d) => (
                        <tr key={d.id} className="hover:bg-gray-50/50 align-top">
                          <td className="px-3 py-3 font-mono text-xs text-orange-700 whitespace-nowrap">
                            {d.receiptNumber}
                          </td>
                          <td className="px-3 py-3 min-w-[140px]">
                            <p className="font-medium">{d.donorName}</p>
                            {d.donorPhone && <p className="text-xs text-muted-foreground">{d.donorPhone}</p>}
                            {d.donorAddress && <p className="text-xs text-muted-foreground truncate max-w-[160px]" title={d.donorAddress}>{d.donorAddress}</p>}
                          </td>
                          <td className="px-3 py-3 min-w-[180px]">
                            {d.items.map((it, i) => (
                              <div key={i} className={i > 0 ? "mt-1 pt-1 border-t border-dashed border-gray-200" : ""}>
                                <p className="font-medium text-xs">
                                  {it.description ? (
                                    <>
                                      {it.description}
                                      <Badge variant="outline" className="text-[10px] ml-1 py-0">{it.itemType}</Badge>
                                    </>
                                  ) : (
                                    <>
                                      <Badge variant="outline" className="text-[10px] mr-1 py-0">{CATEGORY_LABELS[it.category] || it.category}</Badge>
                                      {it.itemType}
                                    </>
                                  )}
                                </p>
                                {it.color && <p className="text-xs text-gray-400">रंग: {it.color}</p>}
                              </div>
                            ))}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            {d.items.map((it, i) => (
                              <div key={i} className={`text-xs ${i > 0 ? "mt-1 pt-1 border-t border-dashed border-gray-200" : ""}`}>
                                {it.weight != null && it.weight > 0 && (
                                  <span className="font-medium">{it.weight} {UNIT_LABELS[it.weightUnit || ""] || it.weightUnit}</span>
                                )}
                                {(it.quantity || 0) > 1 && (
                                  <span className="text-gray-500">{it.weight ? " × " : ""}{it.quantity} पीस</span>
                                )}
                                {(!it.weight && (!it.quantity || it.quantity <= 1)) && <span className="text-gray-400">—</span>}
                              </div>
                            ))}
                          </td>
                          <td className="px-3 py-3">
                            {d.items.map((it, i) => (
                              <div key={i} className={`text-xs font-mono ${i > 0 ? "mt-1 pt-1 border-t border-dashed border-gray-200" : ""}`}>
                                {it.serialNumber ? (
                                  <span className="text-orange-600">{it.serialNumber}</span>
                                ) : (
                                  <span className="text-gray-400">—</span>
                                )}
                              </div>
                            ))}
                          </td>
                          <td className="px-3 py-3 text-muted-foreground text-xs whitespace-nowrap">
                            {format(new Date(d.createdAt), "dd/MM/yyyy")}
                            <br />
                            <span className="text-[10px]">{format(new Date(d.createdAt), "hh:mm a")}</span>
                          </td>
                          <td className="px-3 py-3 text-muted-foreground text-xs whitespace-nowrap">
                            {d.staffName || "—"}
                          </td>
                          <td className="px-3 py-3">
                            {d.inventoryStatus === "done" ? (
                              <Badge className="bg-green-100 text-green-700 text-xs gap-1">
                                <PackageCheck className="h-3 w-3" /> पूर्ण
                              </Badge>
                            ) : d.inventoryStatus === "pending" && (d.pendingInwards?.length ?? 0) > 0 ? (
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-orange-600 border-orange-200 hover:bg-orange-50 h-7 text-xs gap-1"
                                onClick={() => setStockInDonation({ pendingInwards: d.pendingInwards!, receiptNumber: d.receiptNumber })}
                              >
                                <MapPin className="h-3 w-3" /> स्टॉक इन ({d.pendingCount})
                              </Button>
                            ) : d.inventoryStatus === "pending" ? (
                              <Link href="/mandir-admin/inventory">
                                <Badge className="bg-yellow-100 text-yellow-700 text-xs gap-1 cursor-pointer hover:bg-yellow-200">
                                  <Clock className="h-3 w-3" /> {d.pendingCount} पेंडिंग
                                </Badge>
                              </Link>
                            ) : (
                              <span className="text-xs text-gray-400">—</span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-orange-600"
                              onClick={() => setSelectedId(d.id)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination */}
              {data && data.totalPages > 1 && (
                <div className="flex items-center justify-between border-t px-4 py-3">
                  <p className="text-xs text-muted-foreground">
                    कुल {data.total} रिकॉर्ड — पृष्ठ {data.page}/{data.totalPages}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage(page - 1)}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= data.totalPages}
                      onClick={() => setPage(page + 1)}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Stock In Dialog */}
      {stockInDonation && (
        <StockInDialog
          pendingInwards={stockInDonation.pendingInwards}
          receiptNumber={stockInDonation.receiptNumber}
          onClose={() => setStockInDonation(null)}
          onSuccess={() => { setStockInDonation(null); qc.invalidateQueries({ queryKey: ["physical-donations"] }) }}
        />
      )}

      {/* Detail Dialog */}
      <Dialog open={!!selectedId} onOpenChange={(o) => !o && setSelectedId(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-orange-700">दान विवरण</DialogTitle>
          </DialogHeader>

          {detail ? (
            <div className="space-y-4">
              {/* Summary */}
              <div className="border rounded-lg p-4 bg-orange-50/50 text-sm space-y-1">
                <p><span className="font-semibold">रसीद:</span> {detail.receiptNumber}</p>
                <p><span className="font-semibold">दाता:</span> {detail.donorName}</p>
                {detail.donorPhone && <p><span className="font-semibold">मोबाइल:</span> {detail.donorPhone}</p>}
                <p><span className="font-semibold">दिनांक:</span> {format(new Date(detail.createdAt), "dd/MM/yyyy hh:mm a")}</p>
                <p><span className="font-semibold">वस्तुएं:</span> {detail.items.length}</p>
                {detail.items.map((it, i) => (
                  <div key={i} className="ml-3 text-xs text-muted-foreground">
                    • {it.description ? `${it.description} (${it.itemType})` : it.itemType} — {CATEGORY_LABELS[it.category]}
                    {it.weight != null && ` — ${it.weight} ${UNIT_LABELS[it.weightUnit || ""] || it.weightUnit}`}
                  </div>
                ))}
                {detail.latitude && detail.longitude && (
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3" />
                    {detail.latitude.toFixed(4)}, {detail.longitude.toFixed(4)}
                  </p>
                )}
              </div>

              {/* Photos */}
              {detail.photos?.length > 0 && (
                <div>
                  <p className="text-sm font-semibold mb-2 flex items-center gap-1">
                    <ImageIcon className="h-4 w-4" /> फ़ोटो ({detail.photos.length})
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {detail.photos.map((p) => (
                      <a key={p.id} href={p.url} target="_blank" rel="noopener noreferrer">
                        <img src={p.url} alt="" className="w-full aspect-square object-cover rounded border" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Actions */}
              <Button variant="outline" className="w-full min-h-[44px]" onClick={handlePrint}>
                <Printer className="h-4 w-4 mr-2" /> रसीद प्रिंट करें
              </Button>
            </div>
          ) : (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-orange-500" />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

function StockInDialog({ pendingInwards, receiptNumber, onClose, onSuccess }: {
  pendingInwards: { id: string; itemName: string }[]
  receiptNumber: string
  onClose: () => void
  onSuccess: () => void
}) {
  const [locationId, setLocationId] = useState("")
  const [saving, setSaving] = useState(false)
  const { data: locations } = useQuery({ queryKey: ["inv-locations"], queryFn: listLocations })

  const handleSave = async () => {
    if (!locationId) return
    setSaving(true)
    try {
      for (const inw of pendingInwards) {
        await updateInwardLocation(inw.id, locationId)
      }
      toast.success(`${pendingInwards.length} आइटम का स्थान अपडेट किया गया`)
      onSuccess()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "स्थान अपडेट नहीं हो पाया")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-orange-700">स्टॉक इन — स्थान असाइन करें</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <p className="text-sm text-gray-500">रसीद: <span className="font-mono text-orange-600">{receiptNumber}</span></p>
          <div className="border rounded-lg p-3 bg-orange-50/50 space-y-1">
            <p className="text-xs font-medium text-gray-600">{pendingInwards.length} आइटम — स्थान लंबित:</p>
            {pendingInwards.map((inw) => (
              <p key={inw.id} className="text-sm ml-2">• {inw.itemName}</p>
            ))}
          </div>
          <div>
            <Label>स्टोरेज स्थान चुनें *</Label>
            <Select value={locationId} onValueChange={setLocationId}>
              <SelectTrigger className="min-h-[44px]"><SelectValue placeholder="स्थान चुनें" /></SelectTrigger>
              <SelectContent>
                {locations?.map((l) => (
                  <SelectItem key={l.id} value={l.id}>{l.name}{l.barcodeCode ? ` (${l.barcodeCode})` : ""}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-2">
          <Button variant="outline" onClick={onClose}>रद्द करें</Button>
          <Button
            onClick={handleSave}
            disabled={!locationId || saving}
            className="bg-orange-500 hover:bg-orange-600"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <><MapPin className="h-4 w-4 mr-1" /> स्थान सेव करें</>}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
