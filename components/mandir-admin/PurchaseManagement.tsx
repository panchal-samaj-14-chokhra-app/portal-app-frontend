"use client"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import {
  Plus, Search, ShoppingCart, PackageCheck,
  Loader2, Trash2, Eye, ChevronLeft, ChevronRight, X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import {
  Card, CardContent,
} from "@/components/ui/card"
import {
  listPOs, createPO, getPO, updatePOStatus, deletePO,
  createGoodsReceipt,
  type PurchaseOrder, type POStatus, type GoodsReceipt,
} from "@/data-hooks/requests/purchase-order"
import { listItems, listLocations, type ItemMaster } from "@/data-hooks/requests/inventory"

type Tab = "orders" | "receipts"

const TAB_LABELS: Record<Tab, { label: string; icon: typeof ShoppingCart }> = {
  orders: { label: "खरीद आदेश", icon: ShoppingCart },
  receipts: { label: "माल प्राप्ति", icon: PackageCheck },
}

const STATUS_COLORS: Record<POStatus, string> = {
  DRAFT: "bg-gray-100 text-gray-700",
  PENDING_APPROVAL: "bg-yellow-100 text-yellow-700",
  APPROVED: "bg-blue-100 text-blue-700",
  ORDERED: "bg-purple-100 text-purple-700",
  RECEIVED: "bg-green-100 text-green-700",
  PARTIALLY_RECEIVED: "bg-orange-100 text-orange-700",
  CANCELLED: "bg-red-100 text-red-700",
}

const STATUS_LABELS: Record<POStatus, string> = {
  DRAFT: "ड्राफ्ट",
  PENDING_APPROVAL: "स्वीकृति हेतु",
  APPROVED: "स्वीकृत",
  ORDERED: "ऑर्डर किया",
  RECEIVED: "प्राप्त",
  PARTIALLY_RECEIVED: "आंशिक प्राप्त",
  CANCELLED: "रद्द",
}

export default function PurchaseManagement() {
  const [tab, setTab] = useState<Tab>("orders")
  const qc = useQueryClient()

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-orange-700">खरीद एवं प्रोक्योरमेंट</h1>
      </div>

      <div className="flex gap-1 bg-orange-50 p-1 rounded-lg">
        {(Object.keys(TAB_LABELS) as Tab[]).map((t) => {
          const { label, icon: Icon } = TAB_LABELS[t]
          return (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                tab === t ? "bg-orange-500 text-white shadow-sm" : "text-gray-600 hover:bg-orange-100"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          )
        })}
      </div>

      {tab === "orders" && <PurchaseOrderTab qc={qc} />}
      {tab === "receipts" && <GoodsReceiptTab qc={qc} />}
    </div>
  )
}

// ── Purchase Order Tab ────────────────────────────────────────────

function PurchaseOrderTab({ qc }: { qc: ReturnType<typeof useQueryClient> }) {
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [page, setPage] = useState(1)
  const [showAdd, setShowAdd] = useState(false)
  const [viewPO, setViewPO] = useState<string | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ["po-list", search, statusFilter, page],
    queryFn: () => listPOs({ search: search || undefined, status: statusFilter || undefined, page, limit: 20 }),
  })

  const delMut = useMutation({
    mutationFn: deletePO,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["po-list"] }),
  })

  const statusMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: POStatus }) => updatePOStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["po-list"] }),
  })

  return (
    <>
      <div className="flex flex-wrap gap-2 items-end">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="विक्रेता खोजें..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v === "all" ? "" : v); setPage(1) }}>
          <SelectTrigger className="w-full sm:w-[180px]"><SelectValue placeholder="सभी स्थिति" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">सभी स्थिति</SelectItem>
            {Object.entries(STATUS_LABELS).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button onClick={() => setShowAdd(true)} className="bg-orange-500 hover:bg-orange-600">
          <Plus className="w-4 h-4 mr-1" /> नया PO
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-orange-500" /></div>
      ) : (
        <>
          <div className="border rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-orange-50">
                <tr>
                  <th className="text-left px-3 py-2 font-medium">PO नंबर</th>
                  <th className="text-left px-3 py-2 font-medium">विक्रेता</th>
                  <th className="text-center px-3 py-2 font-medium">स्थिति</th>
                  <th className="text-right px-3 py-2 font-medium">कुल राशि</th>
                  <th className="text-left px-3 py-2 font-medium">तिथि</th>
                  <th className="text-right px-3 py-2 font-medium">कार्य</th>
                </tr>
              </thead>
              <tbody>
                {data?.orders.map((po) => (
                  <tr key={po.id} className="border-t hover:bg-gray-50">
                    <td className="px-3 py-2 font-mono text-xs">{po.poNumber}</td>
                    <td className="px-3 py-2 font-medium">{po.vendorName}</td>
                    <td className="px-3 py-2 text-center">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[po.status]}`}>
                        {STATUS_LABELS[po.status]}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right">₹{po.totalAmount.toLocaleString()}</td>
                    <td className="px-3 py-2 text-gray-600">{format(new Date(po.orderDate), "dd/MM/yyyy")}</td>
                    <td className="px-3 py-2 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button size="sm" variant="ghost" className="h-7 text-blue-500" onClick={() => setViewPO(po.id)}>
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
                        {po.status === "DRAFT" && (
                          <Button
                            size="sm" variant="ghost"
                            className="h-7 text-xs text-yellow-600"
                            onClick={() => statusMut.mutate({ id: po.id, status: "PENDING_APPROVAL" })}
                            disabled={statusMut.isPending}
                          >
                            भेजें
                          </Button>
                        )}
                        {po.status === "PENDING_APPROVAL" && (
                          <Button
                            size="sm" variant="ghost"
                            className="h-7 text-xs text-green-600"
                            onClick={() => statusMut.mutate({ id: po.id, status: "APPROVED" })}
                            disabled={statusMut.isPending}
                          >
                            स्वीकृत
                          </Button>
                        )}
                        {po.status === "APPROVED" && (
                          <Button
                            size="sm" variant="ghost"
                            className="h-7 text-xs text-purple-600"
                            onClick={() => statusMut.mutate({ id: po.id, status: "ORDERED" })}
                            disabled={statusMut.isPending}
                          >
                            ऑर्डर
                          </Button>
                        )}
                        {(po.status === "DRAFT" || po.status === "PENDING_APPROVAL") && (
                          <Button size="sm" variant="ghost" className="text-red-500 h-7" onClick={() => delMut.mutate(po.id)}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {!data?.orders.length && (
                  <tr><td colSpan={6} className="text-center py-8 text-gray-400">कोई खरीद आदेश नहीं मिला</td></tr>
                )}
              </tbody>
            </table>
          </div>
          {data && data.total > 20 && (
            <Pagination page={page} total={data.total} limit={20} onPageChange={setPage} />
          )}
        </>
      )}

      {showAdd && <AddPODialog onClose={() => setShowAdd(false)} qc={qc} />}
      {viewPO && <ViewPODialog poId={viewPO} onClose={() => setViewPO(null)} qc={qc} />}
    </>
  )
}

// ── Add PO Dialog ─────────────────────────────────────────────────

type POItemRow = { itemId: string; quantity: number; unitPrice: number; note: string }

function AddPODialog({ onClose, qc }: { onClose: () => void; qc: ReturnType<typeof useQueryClient> }) {
  const [vendor, setVendor] = useState({ vendorName: "", vendorPhone: "", vendorAddress: "" })
  const [expectedDate, setExpectedDate] = useState("")
  const [note, setNote] = useState("")
  const [items, setItems] = useState<POItemRow[]>([{ itemId: "", quantity: 1, unitPrice: 0, note: "" }])

  const { data: allItems } = useQuery({ queryKey: ["inv-items-all"], queryFn: () => listItems({ limit: 500 }) })

  const mut = useMutation({
    mutationFn: createPO,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["po-list"] }); onClose() },
  })

  const addRow = () => setItems((p) => [...p, { itemId: "", quantity: 1, unitPrice: 0, note: "" }])
  const removeRow = (i: number) => setItems((p) => p.filter((_, idx) => idx !== i))
  const updateRow = (i: number, field: keyof POItemRow, value: string | number) =>
    setItems((p) => p.map((r, idx) => idx === i ? { ...r, [field]: value } : r))

  const totalAmount = items.reduce((s, r) => s + r.quantity * r.unitPrice, 0)
  const canSubmit = vendor.vendorName.trim() && items.every((r) => r.itemId && r.quantity > 0)

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>नया खरीद आदेश बनाएं</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>विक्रेता नाम *</Label>
              <Input value={vendor.vendorName} onChange={(e) => setVendor((p) => ({ ...p, vendorName: e.target.value }))} />
            </div>
            <div>
              <Label>फोन</Label>
              <Input value={vendor.vendorPhone} onChange={(e) => setVendor((p) => ({ ...p, vendorPhone: e.target.value }))} />
            </div>
          </div>
          <div>
            <Label>पता</Label>
            <Input value={vendor.vendorAddress} onChange={(e) => setVendor((p) => ({ ...p, vendorAddress: e.target.value }))} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>अपेक्षित तिथि</Label>
              <Input type="date" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} />
            </div>
            <div>
              <Label>नोट</Label>
              <Input value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <Label className="text-base font-semibold">आइटम</Label>
              <Button size="sm" variant="outline" onClick={addRow}>
                <Plus className="w-3.5 h-3.5 mr-1" /> पंक्ति जोड़ें
              </Button>
            </div>
            <div className="space-y-2">
              {items.map((row, i) => (
                <div key={i} className="flex flex-wrap gap-2 items-end bg-gray-50 p-2 rounded-md">
                  <div className="flex-1 min-w-[150px]">
                    {i === 0 && <Label className="text-xs">आइटम *</Label>}
                    <Select value={row.itemId} onValueChange={(v) => updateRow(i, "itemId", v)}>
                      <SelectTrigger className="h-9"><SelectValue placeholder="चुनें" /></SelectTrigger>
                      <SelectContent>
                        {allItems?.items.map((it) => <SelectItem key={it.id} value={it.id}>{it.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="w-20">
                    {i === 0 && <Label className="text-xs">मात्रा *</Label>}
                    <Input type="number" min={1} className="h-9" value={row.quantity}
                      onChange={(e) => updateRow(i, "quantity", Number(e.target.value))} />
                  </div>
                  <div className="w-28">
                    {i === 0 && <Label className="text-xs">मूल्य/इकाई (₹)</Label>}
                    <Input type="number" min={0} className="h-9" value={row.unitPrice}
                      onChange={(e) => updateRow(i, "unitPrice", Number(e.target.value))} />
                  </div>
                  <div className="w-16 text-right text-sm font-medium text-orange-600 self-center">
                    ₹{(row.quantity * row.unitPrice).toLocaleString()}
                  </div>
                  {items.length > 1 && (
                    <Button size="sm" variant="ghost" className="h-9 text-red-500" onClick={() => removeRow(i)}>
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
            <p className="text-right mt-2 font-semibold text-orange-700">कुल: ₹{totalAmount.toLocaleString()}</p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>रद्द करें</Button>
          <Button
            onClick={() => mut.mutate({
              ...vendor,
              vendorPhone: vendor.vendorPhone || undefined,
              vendorAddress: vendor.vendorAddress || undefined,
              expectedDate: expectedDate || undefined,
              note: note || undefined,
              items: items.map((r) => ({
                itemId: r.itemId, quantity: r.quantity, unitPrice: r.unitPrice,
                note: r.note || undefined,
              })),
            })}
            disabled={!canSubmit || mut.isPending}
            className="bg-orange-500 hover:bg-orange-600"
          >
            {mut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "PO बनाएं"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── View PO Dialog ────────────────────────────────────────────────

function ViewPODialog({ poId, onClose, qc }: { poId: string; onClose: () => void; qc: ReturnType<typeof useQueryClient> }) {
  const { data: po, isLoading } = useQuery({ queryKey: ["po-detail", poId], queryFn: () => getPO(poId) })
  const [showGRN, setShowGRN] = useState(false)

  if (isLoading || !po) {
    return (
      <Dialog open onOpenChange={onClose}>
        <DialogContent><div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-orange-500" /></div></DialogContent>
      </Dialog>
    )
  }

  const canReceive = po.status === "ORDERED" || po.status === "APPROVED" || po.status === "PARTIALLY_RECEIVED"

  return (
    <>
      <Dialog open onOpenChange={onClose}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {po.poNumber}
              <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[po.status]}`}>
                {STATUS_LABELS[po.status]}
              </span>
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div><span className="text-gray-500">विक्रेता:</span> <strong>{po.vendorName}</strong></div>
              <div><span className="text-gray-500">फोन:</span> {po.vendorPhone || "—"}</div>
              <div><span className="text-gray-500">तिथि:</span> {format(new Date(po.orderDate), "dd/MM/yyyy")}</div>
              <div><span className="text-gray-500">अपेक्षित:</span> {po.expectedDate ? format(new Date(po.expectedDate), "dd/MM/yyyy") : "—"}</div>
              <div><span className="text-gray-500">कुल राशि:</span> <strong className="text-orange-600">₹{po.totalAmount.toLocaleString()}</strong></div>
              <div><span className="text-gray-500">बनाया:</span> {po.staffName || "—"}</div>
            </div>

            {po.note && <p className="text-sm text-gray-500 bg-gray-50 p-2 rounded">नोट: {po.note}</p>}

            <div>
              <h3 className="font-semibold text-sm mb-2">आइटम ({po.items.length})</h3>
              <div className="border rounded-lg overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-orange-50">
                    <tr>
                      <th className="text-left px-3 py-2 font-medium">आइटम</th>
                      <th className="text-right px-3 py-2 font-medium">मात्रा</th>
                      <th className="text-right px-3 py-2 font-medium">दर</th>
                      <th className="text-right px-3 py-2 font-medium">कुल</th>
                      <th className="text-right px-3 py-2 font-medium">प्राप्त</th>
                    </tr>
                  </thead>
                  <tbody>
                    {po.items.map((item) => (
                      <tr key={item.id} className="border-t">
                        <td className="px-3 py-2">{item.item.name}</td>
                        <td className="px-3 py-2 text-right">{item.quantity}</td>
                        <td className="px-3 py-2 text-right">₹{item.unitPrice.toLocaleString()}</td>
                        <td className="px-3 py-2 text-right">₹{item.totalPrice.toLocaleString()}</td>
                        <td className="px-3 py-2 text-right">
                          <span className={item.receivedQty >= item.quantity ? "text-green-600" : item.receivedQty > 0 ? "text-orange-600" : "text-gray-400"}>
                            {item.receivedQty}/{item.quantity}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {po.receipts.length > 0 && (
              <div>
                <h3 className="font-semibold text-sm mb-2">माल प्राप्ति रिकॉर्ड ({po.receipts.length})</h3>
                <div className="space-y-2">
                  {po.receipts.map((grn) => (
                    <Card key={grn.id}>
                      <CardContent className="p-3 text-sm">
                        <div className="flex justify-between">
                          <span className="font-mono text-xs">{grn.grnNumber}</span>
                          <span className="text-gray-500">{format(new Date(grn.receivedDate), "dd/MM/yyyy")}</span>
                        </div>
                        <div className="mt-1 text-gray-600">
                          {grn.items.map((gi) => `${gi.item.name} × ${gi.quantity}`).join(", ")}
                        </div>
                        {grn.invoiceNumber && <div className="text-xs text-gray-400 mt-1">इनवॉइस: {grn.invoiceNumber}</div>}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            {canReceive && (
              <Button onClick={() => setShowGRN(true)} className="bg-green-500 hover:bg-green-600">
                <PackageCheck className="w-4 h-4 mr-1" /> माल प्राप्ति दर्ज करें
              </Button>
            )}
            <Button variant="outline" onClick={onClose}>बंद करें</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {showGRN && <AddGRNDialog po={po} onClose={() => { setShowGRN(false); qc.invalidateQueries({ queryKey: ["po-detail", poId] }); qc.invalidateQueries({ queryKey: ["po-list"] }) }} qc={qc} />}
    </>
  )
}

// ── Add GRN Dialog ────────────────────────────────────────────────

type GRNItemRow = { itemId: string; quantity: number; condition: string; locationId: string }

function AddGRNDialog({ po, onClose, qc }: { po: PurchaseOrder; onClose: () => void; qc: ReturnType<typeof useQueryClient> }) {
  const [receivedBy, setReceivedBy] = useState("")
  const [invoiceNumber, setInvoiceNumber] = useState("")
  const [invoiceAmount, setInvoiceAmount] = useState(0)
  const [note, setNote] = useState("")
  const [items, setItems] = useState<GRNItemRow[]>(
    po.items
      .filter((pi) => pi.receivedQty < pi.quantity)
      .map((pi) => ({
        itemId: pi.itemId,
        quantity: pi.quantity - pi.receivedQty,
        condition: "good",
        locationId: "",
      }))
  )

  const { data: locations } = useQuery({ queryKey: ["inv-locations"], queryFn: listLocations })

  const mut = useMutation({
    mutationFn: createGoodsReceipt,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["po-detail"] }); qc.invalidateQueries({ queryKey: ["grn-list"] }); onClose() },
  })

  const updateRow = (i: number, field: keyof GRNItemRow, value: string | number) =>
    setItems((p) => p.map((r, idx) => idx === i ? { ...r, [field]: value } : r))

  const canSubmit = items.some((r) => r.quantity > 0)

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>माल प्राप्ति — {po.poNumber}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>प्राप्तकर्ता</Label>
              <Input value={receivedBy} onChange={(e) => setReceivedBy(e.target.value)} />
            </div>
            <div>
              <Label>इनवॉइस नंबर</Label>
              <Input value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>इनवॉइस राशि (₹)</Label>
              <Input type="number" min={0} value={invoiceAmount} onChange={(e) => setInvoiceAmount(Number(e.target.value))} />
            </div>
            <div>
              <Label>नोट</Label>
              <Input value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
          </div>

          <div>
            <Label className="text-base font-semibold">आइटम प्राप्ति</Label>
            <div className="space-y-2 mt-2">
              {items.map((row, i) => {
                const poItem = po.items.find((pi) => pi.itemId === row.itemId)
                return (
                  <div key={i} className="flex flex-wrap gap-2 items-end bg-gray-50 p-2 rounded-md">
                    <div className="flex-1 min-w-[150px]">
                      {i === 0 && <Label className="text-xs">आइटम</Label>}
                      <div className="text-sm font-medium py-1.5">{poItem?.item.name}</div>
                    </div>
                    <div className="w-28">
                      {i === 0 && <Label className="text-xs">प्राप्त मात्रा</Label>}
                      <Input type="number" min={0} max={poItem ? poItem.quantity - poItem.receivedQty : undefined}
                        className="h-9" value={row.quantity}
                        onChange={(e) => updateRow(i, "quantity", Number(e.target.value))} />
                    </div>
                    <div className="w-24">
                      {i === 0 && <Label className="text-xs">स्थिति</Label>}
                      <Select value={row.condition} onValueChange={(v) => updateRow(i, "condition", v)}>
                        <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="good">अच्छी</SelectItem>
                          <SelectItem value="damaged">क्षतिग्रस्त</SelectItem>
                          <SelectItem value="needs_repair">मरम्मत</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="w-36">
                      {i === 0 && <Label className="text-xs">स्थान</Label>}
                      <Select value={row.locationId} onValueChange={(v) => updateRow(i, "locationId", v)}>
                        <SelectTrigger className="h-9"><SelectValue placeholder="चुनें" /></SelectTrigger>
                        <SelectContent>
                          {locations?.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="text-xs text-gray-400 self-center w-16 text-right">
                      शेष: {poItem ? poItem.quantity - poItem.receivedQty : "?"}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>रद्द करें</Button>
          <Button
            onClick={() => mut.mutate({
              poId: po.id,
              receivedBy: receivedBy || undefined,
              note: note || undefined,
              invoiceNumber: invoiceNumber || undefined,
              invoiceAmount: invoiceAmount || undefined,
              items: items.filter((r) => r.quantity > 0).map((r) => ({
                itemId: r.itemId, quantity: r.quantity,
                condition: r.condition || undefined,
                locationId: r.locationId || undefined,
              })),
            })}
            disabled={!canSubmit || mut.isPending}
            className="bg-green-500 hover:bg-green-600"
          >
            {mut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "प्राप्ति दर्ज करें"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Goods Receipt Tab ─────────────────────────────────────────────

function GoodsReceiptTab({ qc }: { qc: ReturnType<typeof useQueryClient> }) {
  const [page, setPage] = useState(1)

  const { data, isLoading } = useQuery({
    queryKey: ["po-list-for-grn", page],
    queryFn: () => listPOs({ page, limit: 50 }),
  })

  const allReceipts: (GoodsReceipt & { poNumber: string; vendorName: string })[] = []
  if (data?.orders) {
    for (const po of data.orders) {
      for (const grn of po.receipts || []) {
        allReceipts.push({ ...grn, poNumber: po.poNumber, vendorName: po.vendorName })
      }
    }
  }
  allReceipts.sort((a, b) => new Date(b.receivedDate).getTime() - new Date(a.receivedDate).getTime())

  return (
    <>
      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-orange-500" /></div>
      ) : (
        <div className="border rounded-lg overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-orange-50">
              <tr>
                <th className="text-left px-3 py-2 font-medium">GRN नंबर</th>
                <th className="text-left px-3 py-2 font-medium">PO नंबर</th>
                <th className="text-left px-3 py-2 font-medium">विक्रेता</th>
                <th className="text-left px-3 py-2 font-medium">आइटम</th>
                <th className="text-left px-3 py-2 font-medium">इनवॉइस</th>
                <th className="text-left px-3 py-2 font-medium">तिथि</th>
              </tr>
            </thead>
            <tbody>
              {allReceipts.map((grn) => (
                <tr key={grn.id} className="border-t hover:bg-gray-50">
                  <td className="px-3 py-2 font-mono text-xs">{grn.grnNumber}</td>
                  <td className="px-3 py-2 font-mono text-xs">{grn.poNumber}</td>
                  <td className="px-3 py-2">{grn.vendorName}</td>
                  <td className="px-3 py-2 text-gray-600">
                    {grn.items.map((gi) => `${gi.item.name} × ${gi.quantity}`).join(", ")}
                  </td>
                  <td className="px-3 py-2 text-gray-600">{grn.invoiceNumber || "—"}</td>
                  <td className="px-3 py-2 text-gray-600">{format(new Date(grn.receivedDate), "dd/MM/yyyy")}</td>
                </tr>
              ))}
              {!allReceipts.length && (
                <tr><td colSpan={6} className="text-center py-8 text-gray-400">कोई माल प्राप्ति रिकॉर्ड नहीं</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

// ── Pagination ───────────────────────────────────────────────────

function Pagination({ page, total, limit, onPageChange }: { page: number; total: number; limit: number; onPageChange: (p: number) => void }) {
  const totalPages = Math.ceil(total / limit)
  return (
    <div className="flex items-center justify-between text-sm text-gray-600">
      <span>{total} में से {((page - 1) * limit) + 1}–{Math.min(page * limit, total)}</span>
      <div className="flex gap-1">
        <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  )
}
