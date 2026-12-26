"use client"

import { useState, useCallback } from "react"
import { toast } from "sonner"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import {
  Plus, Search, Package, MapPin, ArrowDownToLine, ArrowUpFromLine,
  Loader2, Pencil, X, ChevronLeft, ChevronRight, Camera, ImageIcon,
  Navigation, Check, RotateCcw, Clock, CheckCircle2, AlertCircle, Shield,
  ScanLine, BarChart3, ArrowRightLeft, ClipboardCheck, AlertTriangle, Printer,
  FileText, Users, BookOpen, Send, Eye,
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
  Card, CardContent, CardHeader, CardTitle,
} from "@/components/ui/card"
import {
  getInventoryConfig, listItems, createItem, updateItem,
  listLocations, createLocation,
  listLocationsWithSummary, getLocationDetail,
  listInward, createInward, uploadInwardPhoto, convertToAsset,
  submitInward, verifyInward, approveInward, postInwardStock,
  listOutward, createOutward, approveOutward, rejectOutward,
  getLocationPendingCounts, updateInwardLocation, approveInwardLocation, rejectInwardLocation,
  getStockSummary,
  scanBarcode, getStockBalance, getLowStockAlerts,
  createTransfer, listTransfers,
  createAudit, listAudits, getAudit, scanAuditItem, completeAudit,
  getItemLedger,
  createDocument, listDocuments, updateDocument, deleteDocument, getExpiringDocuments, getDocCategories,
  getInventoryUsers, getInventoryRoles, setInventoryRole,
  type ItemMaster, type InventoryConfig, type StorageLocation,
  type LocationWithSummary, type LocationDetail, type LocationPendingCounts,
  type ItemCategory, type SourceType, type LocationStatus, type InwardStatus,
  type StockBalanceItem, type LowStockAlert, type InventoryTransfer, type StockAudit,
  type InventoryLedger, type DocumentRegister, type InventoryUser,
} from "@/data-hooks/requests/inventory"

type Tab = "dashboard" | "items" | "inward" | "outward" | "locations" | "tracking" | "scan" | "stock" | "transfers" | "audit" | "alerts" | "documents" | "rbac"

const TAB_LABELS: Record<Tab, { label: string; icon: typeof Package }> = {
  dashboard: { label: "डैशबोर्ड", icon: Package },
  items: { label: "आइटम मास्टर", icon: Package },
  inward: { label: "स्टॉक रजिस्टर", icon: ArrowDownToLine },
  outward: { label: "स्टॉक आउट", icon: ArrowUpFromLine },
  locations: { label: "स्टोरेज", icon: MapPin },
  tracking: { label: "ट्रैकिंग", icon: Navigation },
  scan: { label: "स्कैन", icon: ScanLine },
  stock: { label: "स्टॉक बैलेंस", icon: BarChart3 },
  transfers: { label: "ट्रांसफर", icon: ArrowRightLeft },
  audit: { label: "ऑडिट", icon: ClipboardCheck },
  alerts: { label: "अलर्ट", icon: AlertTriangle },
  documents: { label: "दस्तावेज़", icon: FileText },
  rbac: { label: "भूमिका", icon: Users },
}

export default function InventoryManagement() {
  const [tab, setTab] = useState<Tab>("dashboard")
  const qc = useQueryClient()

  const { data: config } = useQuery({ queryKey: ["inv-config"], queryFn: getInventoryConfig })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-orange-700">Inventory Management</h1>
      </div>

      <div className="flex gap-1 bg-orange-50 p-1 rounded-lg overflow-x-auto [scrollbar-width:none] [-webkit-overflow-scrolling:touch] [&::-webkit-scrollbar]:hidden">
        {(Object.keys(TAB_LABELS) as Tab[]).map((t) => {
          const { label, icon: Icon } = TAB_LABELS[t]
          return (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                tab === t ? "bg-orange-500 text-white shadow-sm" : "text-gray-600 hover:bg-orange-100"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          )
        })}
      </div>

      {tab === "dashboard" && config && <DashboardTab config={config} />}
      {tab === "items" && config && <ItemMasterTab config={config} qc={qc} />}
      {tab === "inward" && config && <InwardTab config={config} qc={qc} />}
      {tab === "outward" && config && <OutwardTab config={config} qc={qc} />}
      {tab === "locations" && <LocationsTab qc={qc} />}
      {tab === "tracking" && config && <LocationTrackingTab config={config} qc={qc} />}
      {tab === "scan" && <ScanTab />}
      {tab === "stock" && <StockBalanceTab />}
      {tab === "transfers" && <TransferTab qc={qc} />}
      {tab === "audit" && <AuditTab qc={qc} />}
      {tab === "alerts" && <AlertsTab />}
      {tab === "documents" && <DocumentsTab qc={qc} />}
      {tab === "rbac" && <RBACTab qc={qc} />}
    </div>
  )
}

// ── Barcode Print Helper ────────────────────────────────────────

function printBarcodeLabels(items: { serial: string; itemName: string; date: string }[]) {
  const w = window.open("", "_blank", "width=400,height=600")
  if (!w) { toast.error("पॉपअप ब्लॉक है — कृपया अनुमति दें"); return }
  w.document.write(`<!DOCTYPE html><html><head>
    <title>बारकोड प्रिंट</title>
    <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js"><\/script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body { font-family: sans-serif; }
      .label { display: inline-flex; flex-direction: column; align-items: center; justify-content: center;
        width: 50mm; height: 25mm; border: 1px dashed #ccc; padding: 2mm; page-break-inside: avoid; }
      .label svg { max-width: 100%; max-height: 16mm; }
      .label .name { font-size: 7px; line-height: 1.2; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-top: 1px; }
      .label .date { font-size: 6px; color: #888; }
      @media print { body { margin: 0; } .no-print { display: none !important; } }
    </style>
  </head><body>
    <div class="no-print" style="padding:12px;text-align:center;border-bottom:1px solid #eee;margin-bottom:8px">
      <button onclick="window.print()" style="padding:8px 24px;background:#f97316;color:#fff;border:none;border-radius:6px;font-size:14px;cursor:pointer">
        🖨️ प्रिंट करें
      </button>
      <span style="margin-left:12px;color:#888;font-size:13px">${items.length} लेबल</span>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:4px;padding:4px;justify-content:center">
      ${items.map((it, i) => `
        <div class="label">
          <svg id="bc-${i}"></svg>
          <div class="name">${it.itemName}</div>
          <div class="date">${it.date}</div>
        </div>
      `).join("")}
    </div>
    <script>
      ${items.map((it, i) => `try { JsBarcode("#bc-${i}", "${it.serial}", { format: "CODE128", width: 2, height: 50, displayValue: true, fontSize: 12, font: "monospace", fontOptions: "bold", margin: 4, textMargin: 2 }); } catch(e) {}`).join("\n")}
    <\/script>
  </body></html>`)
  w.document.close()
}

// ── Dashboard Tab ───────────────────────────────────────────────

const WEIGHT_LABELS: Record<string, string> = { mg: "मि.ग्रा.", gram: "ग्राम", kg: "कि.ग्रा.", tola: "तोला", carat: "कैरेट" }
const CAT_LABELS: Record<string, string> = { PRECIOUS: "बहुमूल्य", CONSUMABLE: "उपभोग्य", FIXED_ASSET: "स्थायी", DOCUMENT: "दस्तावेज़" }
const MAT_LABELS: Record<string, string> = { GOLD: "सोना", SILVER: "चाँदी", DIAMOND: "हीरा", OTHER_PRECIOUS: "अन्य", FURNITURE: "फर्नीचर", ELECTRICAL: "इलेक्ट्रिकल", VEHICLE: "वाहन", UTENSIL: "बर्तन", OTHER_ASSET: "अन्य" }

function DashboardTab({ config }: { config: InventoryConfig }) {
  const { data, isLoading } = useQuery({ queryKey: ["inv-dashboard"], queryFn: getStockSummary })

  if (isLoading) return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-orange-500" /></div>
  if (!data) return null

  const precious = (data.precious || []) as { materialType: string; purity: string | null; pieces: number; totalWeight: number; weightUnit: string; totalValue: number }[]
  const fixedAssets = (data.fixedAssets || []) as { materialType: string; pieces: number; totalValue: number }[]
  const consumables = (data.consumables || []) as { itemId: string; itemName: string; unit: string; totalIn: number; totalOut: number; balance: number; totalValue: number }[]

  const preciousTotal = { pieces: precious.reduce((s, p) => s + p.pieces, 0), value: precious.reduce((s, p) => s + p.totalValue, 0) }
  const fixedTotal = { pieces: fixedAssets.reduce((s, f) => s + f.pieces, 0), value: fixedAssets.reduce((s, f) => s + f.totalValue, 0) }
  const consumableTotal = { value: consumables.reduce((s, c) => s + c.totalValue, 0) }
  const grandTotal = preciousTotal.value + fixedTotal.value + consumableTotal.value

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">बहुमूल्य वस्तुएं</p>
            <p className="text-2xl font-bold text-yellow-700">{preciousTotal.pieces} पीस</p>
            <p className="text-xs text-yellow-600">₹{preciousTotal.value.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">स्थायी संपत्ति</p>
            <p className="text-2xl font-bold text-blue-700">{fixedTotal.pieces} पीस</p>
            <p className="text-xs text-blue-600">₹{fixedTotal.value.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card className="border-green-200 bg-green-50">
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">उपभोग्य सामग्री</p>
            <p className="text-2xl font-bold text-green-700">{consumables.length} आइटम</p>
            <p className="text-xs text-green-600">₹{consumableTotal.value.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card className="border-orange-200 bg-orange-50">
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">कुल मूल्य</p>
            <p className="text-2xl font-bold text-orange-700">₹{grandTotal.toLocaleString()}</p>
          </CardContent>
        </Card>
      </div>

      {/* Precious Summary — material + purity wise */}
      {precious.length > 0 && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base text-yellow-700">🏆 बहुमूल्य वस्तुएं</CardTitle></CardHeader>
          <CardContent>
            <div className="border rounded-lg overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-yellow-50">
                  <tr>
                    <th className="text-left px-3 py-2 font-medium">धातु</th>
                    <th className="text-left px-3 py-2 font-medium">शुद्धता</th>
                    <th className="text-right px-3 py-2 font-medium">पीस</th>
                    <th className="text-right px-3 py-2 font-medium">कुल वज़न</th>
                    <th className="text-right px-3 py-2 font-medium">मूल्य</th>
                  </tr>
                </thead>
                <tbody>
                  {precious.map((p, i) => (
                    <tr key={i} className="border-t hover:bg-gray-50">
                      <td className="px-3 py-2 font-medium">{MAT_LABELS[p.materialType] || p.materialType}</td>
                      <td className="px-3 py-2">{p.purity || "—"}</td>
                      <td className="px-3 py-2 text-right">{p.pieces}</td>
                      <td className="px-3 py-2 text-right">{p.totalWeight > 0 ? `${p.totalWeight.toFixed(2)} ${WEIGHT_LABELS[p.weightUnit] || p.weightUnit}` : "—"}</td>
                      <td className="px-3 py-2 text-right font-medium">₹{p.totalValue.toLocaleString()}</td>
                    </tr>
                  ))}
                  <tr className="border-t bg-yellow-50 font-bold">
                    <td className="px-3 py-2" colSpan={2}>कुल</td>
                    <td className="px-3 py-2 text-right">{preciousTotal.pieces}</td>
                    <td className="px-3 py-2 text-right">—</td>
                    <td className="px-3 py-2 text-right">₹{preciousTotal.value.toLocaleString()}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Fixed Asset Summary — by type */}
      {fixedAssets.length > 0 && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base text-blue-700">🏢 स्थायी संपत्ति</CardTitle></CardHeader>
          <CardContent>
            <div className="border rounded-lg overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-blue-50">
                  <tr>
                    <th className="text-left px-3 py-2 font-medium">प्रकार</th>
                    <th className="text-right px-3 py-2 font-medium">पीस</th>
                    <th className="text-right px-3 py-2 font-medium">मूल्य</th>
                  </tr>
                </thead>
                <tbody>
                  {fixedAssets.map((f, i) => (
                    <tr key={i} className="border-t hover:bg-gray-50">
                      <td className="px-3 py-2 font-medium">{MAT_LABELS[f.materialType] || f.materialType}</td>
                      <td className="px-3 py-2 text-right">{f.pieces}</td>
                      <td className="px-3 py-2 text-right font-medium">₹{f.totalValue.toLocaleString()}</td>
                    </tr>
                  ))}
                  <tr className="border-t bg-blue-50 font-bold">
                    <td className="px-3 py-2">कुल</td>
                    <td className="px-3 py-2 text-right">{fixedTotal.pieces}</td>
                    <td className="px-3 py-2 text-right">₹{fixedTotal.value.toLocaleString()}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Consumable Summary — item-wise stock balance */}
      {consumables.length > 0 && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base text-green-700">📦 उपभोग्य सामग्री</CardTitle></CardHeader>
          <CardContent>
            <div className="border rounded-lg overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-green-50">
                  <tr>
                    <th className="text-left px-3 py-2 font-medium">आइटम</th>
                    <th className="text-right px-3 py-2 font-medium">इन</th>
                    <th className="text-right px-3 py-2 font-medium">आउट</th>
                    <th className="text-right px-3 py-2 font-medium">बैलेंस</th>
                    <th className="text-right px-3 py-2 font-medium">मूल्य</th>
                  </tr>
                </thead>
                <tbody>
                  {consumables.map((c) => (
                    <tr key={c.itemId} className="border-t hover:bg-gray-50">
                      <td className="px-3 py-2 font-medium">{c.itemName}</td>
                      <td className="px-3 py-2 text-right text-green-600">{c.totalIn}</td>
                      <td className="px-3 py-2 text-right text-red-600">{c.totalOut}</td>
                      <td className="px-3 py-2 text-right font-bold">{c.balance} {config.units[c.unit] || c.unit}</td>
                      <td className="px-3 py-2 text-right">₹{c.totalValue.toLocaleString()}</td>
                    </tr>
                  ))}
                  <tr className="border-t bg-green-50 font-bold">
                    <td className="px-3 py-2" colSpan={3}>कुल</td>
                    <td className="px-3 py-2 text-right">—</td>
                    <td className="px-3 py-2 text-right">₹{consumableTotal.value.toLocaleString()}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {precious.length === 0 && fixedAssets.length === 0 && consumables.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center text-gray-400">
            <Package className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>अभी कोई स्टॉक नहीं है — दान या खरीद से आइटम आएंगे</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// ── Item Master Tab ──────────────────────────────────────────────

function ItemMasterTab({ config, qc }: { config: InventoryConfig; qc: ReturnType<typeof useQueryClient> }) {
  const [search, setSearch] = useState("")
  const [catFilter, setCatFilter] = useState("")
  const [page, setPage] = useState(1)
  const [showAdd, setShowAdd] = useState(false)
  const [editItem, setEditItem] = useState<ItemMaster | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ["inv-items", search, catFilter, page],
    queryFn: () => listItems({ search: search || undefined, category: catFilter || undefined, page, limit: 20 }),
  })

  return (
    <>
      <div className="flex flex-wrap gap-2 items-end">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="आइटम खोजें..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="pl-9"
          />
        </div>
        <Select value={catFilter} onValueChange={(v) => { setCatFilter(v === "all" ? "" : v); setPage(1) }}>
          <SelectTrigger className="w-full sm:w-[180px]"><SelectValue placeholder="सभी श्रेणी" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">सभी श्रेणी</SelectItem>
            {Object.entries(config.itemCategories).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button onClick={() => setShowAdd(true)} className="bg-orange-500 hover:bg-orange-600">
          <Plus className="w-4 h-4 mr-1" /> नया आइटम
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
                  <th className="text-left px-3 py-2 font-medium">नाम</th>
                  <th className="text-left px-3 py-2 font-medium">श्रेणी</th>
                  <th className="text-left px-3 py-2 font-medium">इकाई</th>
                  <th className="text-center px-3 py-2 font-medium">टिकाऊ</th>
                  <th className="text-right px-3 py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {data?.items.map((item) => (
                  <tr key={item.id} className="border-t hover:bg-gray-50">
                    <td className="px-3 py-2 font-medium">{item.name}</td>
                    <td className="px-3 py-2 text-gray-600">{config.itemCategories[item.category] || item.category}</td>
                    <td className="px-3 py-2 text-gray-600">{config.units[item.unit] || item.unit}</td>
                    <td className="px-3 py-2 text-center">{item.isDurable ? "✓" : "—"}</td>
                    <td className="px-3 py-2 text-right">
                      <Button size="sm" variant="ghost" className="text-orange-500 h-7" onClick={() => setEditItem(item)}>
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
                {!data?.items.length && (
                  <tr><td colSpan={5} className="text-center py-8 text-gray-400">कोई आइटम नहीं मिला</td></tr>
                )}
              </tbody>
            </table>
          </div>
          {data && data.total > 20 && (
            <Pagination page={page} total={data.total} limit={20} onPageChange={setPage} />
          )}
        </>
      )}

      {showAdd && <AddItemDialog config={config} onClose={() => setShowAdd(false)} qc={qc} />}
      {editItem && <EditItemDialog config={config} item={editItem} onClose={() => setEditItem(null)} qc={qc} />}
    </>
  )
}

function EditItemDialog({ config, item, onClose, qc }: { config: InventoryConfig; item: ItemMaster; onClose: () => void; qc: ReturnType<typeof useQueryClient> }) {
  const [form, setForm] = useState({ name: item.name, category: item.category as ItemCategory, unit: item.unit, description: item.description || "", isDurable: item.isDurable })
  const mut = useMutation({
    mutationFn: (payload: Record<string, unknown>) => updateItem(item.id, payload),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["inv-items"] }); toast.success("आइटम अपडेट हो गया"); onClose() },
    onError: (e: any) => toast.error(e?.response?.data?.message || "आइटम अपडेट नहीं हुआ"),
  })

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>आइटम संपादित करें</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>नाम *</Label>
            <Input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
          </div>
          <div>
            <Label>श्रेणी *</Label>
            <Select value={form.category} onValueChange={(v) => setForm((p) => ({ ...p, category: v as ItemCategory }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(config.itemCategories).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>इकाई</Label>
            <Select value={form.unit} onValueChange={(v) => setForm((p) => ({ ...p, unit: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(config.units).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>विवरण</Label>
            <Input value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isDurable} onChange={(e) => setForm((p) => ({ ...p, isDurable: e.target.checked }))} />
            टिकाऊ वस्तु (Asset Register योग्य)
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>रद्द करें</Button>
          <Button onClick={() => mut.mutate(form)} disabled={!form.name.trim() || mut.isPending} className="bg-orange-500 hover:bg-orange-600">
            {mut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "अपडेट करें"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function AddItemDialog({ config, onClose, qc }: { config: InventoryConfig; onClose: () => void; qc: ReturnType<typeof useQueryClient> }) {
  const [form, setForm] = useState({ name: "", category: "CONSUMABLE" as ItemCategory, materialType: "", unit: "pcs", description: "", isDurable: false })
  const matOptions = config.materialTypes?.[form.category] || {}
  const mut = useMutation({
    mutationFn: createItem,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["inv-items"] }); toast.success("नया आइटम जोड़ा गया"); onClose() },
    onError: (e: any) => toast.error(e?.response?.data?.message || "आइटम नहीं बन पाया"),
  })

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>नया आइटम जोड़ें</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>नाम *</Label>
            <Input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
          </div>
          <div>
            <Label>श्रेणी *</Label>
            <Select value={form.category} onValueChange={(v) => setForm((p) => ({ ...p, category: v as ItemCategory, materialType: "", isDurable: v === "PRECIOUS" || v === "FIXED_ASSET" }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(config.itemCategories).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {Object.keys(matOptions).length > 0 && (
            <div>
              <Label>{form.category === "PRECIOUS" ? "धातु *" : "प्रकार *"}</Label>
              <Select value={form.materialType} onValueChange={(v) => setForm((p) => ({ ...p, materialType: v }))}>
                <SelectTrigger><SelectValue placeholder="चुनें..." /></SelectTrigger>
                <SelectContent>
                  {Object.entries(matOptions).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div>
            <Label>इकाई</Label>
            <Select value={form.unit} onValueChange={(v) => setForm((p) => ({ ...p, unit: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(config.units).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>विवरण</Label>
            <Input value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isDurable} onChange={(e) => setForm((p) => ({ ...p, isDurable: e.target.checked }))} />
            टिकाऊ वस्तु (Asset Register योग्य)
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>रद्द करें</Button>
          <Button
            onClick={() => {
              const payload: any = { ...form }
              if (!payload.materialType) delete payload.materialType
              mut.mutate(payload)
            }}
            disabled={!form.name.trim() || (Object.keys(matOptions).length > 0 && !form.materialType) || mut.isPending}
            className="bg-orange-500 hover:bg-orange-600"
          >
            {mut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "जोड़ें"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Inward Tab ───────────────────────────────────────────────────

function InwardTab({ config, qc }: { config: InventoryConfig; qc: ReturnType<typeof useQueryClient> }) {
  const [sourceFilter, setSourceFilter] = useState("")
  const [searchQ, setSearchQ] = useState("")
  const [page, setPage] = useState(1)
  const [showAdd, setShowAdd] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ["inv-inward", sourceFilter, searchQ, page],
    queryFn: () => listInward({ sourceType: sourceFilter || undefined, q: searchQ || undefined, page, limit: 20 }),
  })

  const [justConverted, setJustConverted] = useState<Record<string, string>>({})
  const assetMut = useMutation({
    mutationFn: (id: string) => convertToAsset(id),
    onSuccess: (data: any, inwardId: string) => {
      const code = data?.assetCode || "सफल"
      setJustConverted((prev) => ({ ...prev, [inwardId]: code }))
      toast.success(`✅ एसेट रजिस्टर में जोड़ा गया — कोड: ${code}`)
      qc.invalidateQueries({ queryKey: ["inv-inward"] })
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || "एसेट नहीं बन पाया"),
  })

  const inwardWorkflow = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "submit" | "verify" | "approve" | "post" }) => {
      if (action === "submit") return submitInward(id)
      if (action === "verify") return verifyInward(id)
      if (action === "approve") return approveInward(id)
      return postInwardStock(id)
    },
    onSuccess: () => { toast.success("स्थिति अपडेट हो गई"); qc.invalidateQueries({ queryKey: ["inv-inward"] }) },
    onError: (err: any) => toast.error(err?.response?.data?.message || "अपडेट नहीं हुआ"),
  })

  const [ledgerItemId, setLedgerItemId] = useState<string | null>(null)

  return (
    <>
      <div className="flex flex-wrap gap-2 items-end">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            className="pl-9"
            placeholder="बारकोड, इनवर्ड नं., आइटम से खोजें..."
            value={searchQ}
            onChange={(e) => { setSearchQ(e.target.value); setPage(1) }}
          />
        </div>
        <Select value={sourceFilter} onValueChange={(v) => { setSourceFilter(v === "all" ? "" : v); setPage(1) }}>
          <SelectTrigger className="w-full sm:w-[200px]"><SelectValue placeholder="सभी स्रोत" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">सभी स्रोत</SelectItem>
            {Object.entries(config.sourceTypes).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button onClick={() => setShowAdd(true)} className="bg-orange-500 hover:bg-orange-600">
          <Plus className="w-4 h-4 mr-1" /> प्रारंभिक स्टॉक जोड़ें
        </Button>
        {data?.items && data.items.filter(i => i.barcodeSerial).length > 0 && (
          <Button
            variant="outline"
            className="border-orange-300 text-orange-700"
            onClick={() => {
              const labels = data.items.filter(i => i.barcodeSerial).map(i => ({
                serial: i.barcodeSerial!,
                itemName: i.item?.name || "—",
                date: format(new Date(i.receivedDate), "dd/MM/yy"),
              }))
              printBarcodeLabels(labels)
            }}
          >
            <Printer className="w-4 h-4 mr-1" /> सभी प्रिंट
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-orange-500" /></div>
      ) : (
        <>
          <div className="border rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-orange-50">
                <tr>
                  <th className="text-left px-3 py-2 font-medium">इनवर्ड नं.</th>
                  <th className="text-left px-3 py-2 font-medium">बारकोड</th>
                  <th className="text-center px-3 py-2 font-medium w-10">फोटो</th>
                  <th className="text-left px-3 py-2 font-medium">आइटम</th>
                  <th className="text-left px-3 py-2 font-medium">स्रोत</th>
                  <th className="text-right px-3 py-2 font-medium">मात्रा</th>
                  <th className="text-right px-3 py-2 font-medium">वज़न</th>
                  <th className="text-right px-3 py-2 font-medium">मूल्य</th>
                  <th className="text-left px-3 py-2 font-medium">स्थान</th>
                  <th className="text-center px-3 py-2 font-medium">स्थिति</th>
                  <th className="text-left px-3 py-2 font-medium">तिथि</th>
                  <th className="text-right px-3 py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {data?.items.map((inv) => (
                  <tr key={inv.id} className="border-t hover:bg-gray-50">
                    <td className="px-3 py-2 font-mono text-xs">{inv.inwardNumber}</td>
                    <td className="px-3 py-2 font-mono text-xs text-blue-600">
                      <span className="inline-flex items-center gap-1">
                        {inv.barcodeSerial || "—"}
                        {inv.barcodeSerial && (
                          <button
                            title="बारकोड प्रिंट करें"
                            className="text-gray-400 hover:text-orange-600 transition-colors p-0.5"
                            onClick={() => printBarcodeLabels([{
                              serial: inv.barcodeSerial!,
                              itemName: inv.item?.name || "—",
                              date: format(new Date(inv.receivedDate), "dd/MM/yy"),
                            }])}
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-center">
                      {inv.photoUrl ? (
                        <a href={inv.photoUrl} target="_blank" rel="noopener noreferrer" title="फोटो देखें">
                          <ImageIcon className="w-4 h-4 text-orange-500 mx-auto" />
                        </a>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 font-medium">{inv.item?.name}</td>
                    <td className="px-3 py-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        inv.sourceType === "DONATED" ? "bg-green-100 text-green-700" :
                        inv.sourceType === "PURCHASED" ? "bg-blue-100 text-blue-700" :
                        "bg-gray-100 text-gray-700"
                      }`}>
                        {config.sourceTypes[inv.sourceType] || inv.sourceType}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right">{inv.quantity}</td>
                    <td className="px-3 py-2 text-right text-gray-600">{inv.weight ? `${inv.weight} ${inv.weightUnit || ""}` : "—"}</td>
                    <td className="px-3 py-2 text-right">{inv.totalValue ? `₹${inv.totalValue.toLocaleString()}` : "—"}</td>
                    <td className="px-3 py-2 text-gray-600">
                      <div className="flex items-center gap-1.5">
                        {inv.location?.name || "—"}
                        {inv.locationStatus && (
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                            inv.locationStatus === "pending" ? "bg-orange-100 text-orange-700" :
                            inv.locationStatus === "updated" ? "bg-blue-100 text-blue-700" :
                            inv.locationStatus === "approved" ? "bg-green-100 text-green-700" :
                            "bg-gray-100 text-gray-700"
                          }`}>
                            {inv.locationStatus === "pending" ? "लंबित" :
                             inv.locationStatus === "updated" ? "पुष्टि हेतु" :
                             inv.locationStatus === "approved" ? "✓" : ""}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-center">
                      {(() => {
                        const s = (inv as any).status as InwardStatus | undefined
                        if (!s || s === "STOCK_POSTED") return <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-green-100 text-green-700">स्टॉक</span>
                        const labels: Record<string, { label: string; cls: string }> = {
                          DRAFT: { label: "ड्राफ्ट", cls: "bg-gray-100 text-gray-600" },
                          SUBMITTED: { label: "सबमिट", cls: "bg-blue-100 text-blue-700" },
                          VERIFIED: { label: "सत्यापित", cls: "bg-purple-100 text-purple-700" },
                          APPROVED: { label: "स्वीकृत", cls: "bg-emerald-100 text-emerald-700" },
                        }
                        const info = labels[s] || labels.DRAFT
                        return (
                          <div className="flex flex-col items-center gap-1">
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${info.cls}`}>{info.label}</span>
                            <div className="flex gap-0.5">
                              {s === "DRAFT" && <button className="text-[9px] px-1.5 py-0.5 rounded bg-blue-500 text-white hover:bg-blue-600" onClick={() => inwardWorkflow.mutate({ id: inv.id, action: "submit" })}>सबमिट</button>}
                              {s === "SUBMITTED" && <button className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500 text-white hover:bg-purple-600" onClick={() => inwardWorkflow.mutate({ id: inv.id, action: "verify" })}>सत्यापन</button>}
                              {(s === "SUBMITTED" || s === "VERIFIED") && <button className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500 text-white hover:bg-emerald-600" onClick={() => inwardWorkflow.mutate({ id: inv.id, action: "approve" })}>स्वीकृत</button>}
                              {(s === "APPROVED" || s === "VERIFIED" || s === "SUBMITTED" || s === "DRAFT") && <button className="text-[9px] px-1.5 py-0.5 rounded bg-orange-500 text-white hover:bg-orange-600" onClick={() => inwardWorkflow.mutate({ id: inv.id, action: "post" })}>स्टॉक</button>}
                            </div>
                          </div>
                        )
                      })()}
                    </td>
                    <td className="px-3 py-2 text-gray-600">{format(new Date(inv.receivedDate), "dd/MM/yyyy")}</td>
                    <td className="px-3 py-2 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button className="text-gray-400 hover:text-blue-600 p-0.5" title="लेजर देखें" onClick={() => setLedgerItemId(inv.itemId)}>
                          <BookOpen className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {inv.asset || justConverted[inv.id] ? (
                        <span className="text-xs bg-green-50 text-green-700 border border-green-200 rounded-full px-2 py-1 inline-flex items-center gap-1" title="एसेट रजिस्टर में जुड़ा">
                          <CheckCircle2 className="w-3.5 h-3.5" /> {inv.asset?.assetCode || justConverted[inv.id]}
                        </span>
                      ) : inv.item?.isDurable ? (
                        <Button size="sm" variant="outline" className="text-blue-600 border-blue-200 hover:bg-blue-50 h-7 text-xs gap-1" disabled={assetMut.isPending} onClick={() => assetMut.mutate(inv.id)} title="एसेट में जोड़ें">
                          {assetMut.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Shield className="w-3.5 h-3.5" />} एसेट बनाएं
                        </Button>
                      ) : null}
                    </td>
                  </tr>
                ))}
                {!data?.items.length && (
                  <tr><td colSpan={12} className="text-center py-8 text-gray-400">कोई इनवर्ड रिकॉर्ड नहीं</td></tr>
                )}
              </tbody>
            </table>
          </div>
          {data && data.total > 20 && (
            <Pagination page={page} total={data.total} limit={20} onPageChange={setPage} />
          )}
        </>
      )}

      {showAdd && <AddInwardDialog config={config} onClose={() => setShowAdd(false)} qc={qc} />}
      {ledgerItemId && <LedgerDialog itemId={ledgerItemId} onClose={() => setLedgerItemId(null)} />}
    </>
  )
}

function AddInwardDialog({ config, onClose, qc }: { config: InventoryConfig; onClose: () => void; qc: ReturnType<typeof useQueryClient> }) {
  const [form, setForm] = useState({
    itemId: "", sourceType: "OPENING_STOCK" as SourceType, quantity: 1,
    unitPrice: 0, weight: "", weightUnit: "", purity: "", locationId: "", custodian: "", note: "", receivedDate: "",
  })
  const [photo, setPhoto] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)

  const { data: items } = useQuery({ queryKey: ["inv-items-all"], queryFn: () => listItems({ limit: 500 }) })
  const { data: locations } = useQuery({ queryKey: ["inv-locations"], queryFn: listLocations })

  const mut = useMutation({
    mutationFn: async (payload: any) => {
      const qty = payload.quantity || 1
      const unitPrice = payload.unitPrice || 0
      const selectedItem = items?.items.find(i => i.id === payload.itemId)
      const isPieces = selectedItem?.unit === "pcs"

      if (!isPieces) {
        return await createInward({
          ...payload,
          quantity: qty,
          unitPrice,
          totalValue: unitPrice * qty,
        })
      }
      let firstRecord: any = null
      for (let p = 0; p < qty; p++) {
        const rec = await createInward({
          ...payload,
          quantity: 1,
          unitPrice,
          totalValue: unitPrice,
          note: qty > 1 ? `${payload.note || "प्रारंभिक स्टॉक"} (${p + 1}/${qty})` : (payload.note || undefined),
        })
        if (!firstRecord) firstRecord = rec
      }
      return firstRecord
    },
    onSuccess: async (data) => {
      if (photo && data?.id) {
        try { await uploadInwardPhoto(data.id, photo) } catch { toast.error("फ़ोटो अपलोड नहीं हो पाई, लेकिन एंट्री दर्ज हो गई") }
      }
      qc.invalidateQueries({ queryKey: ["inv-inward"] })
      if (data?.barcodeSerial) {
        toast.success("स्टॉक दर्ज हो गया — बारकोड प्रिंट हो रहा है", { duration: 3000 })
        const selItem = items?.items.find(i => i.id === data.itemId)
        printBarcodeLabels([{
          serial: data.barcodeSerial,
          itemName: selItem?.name || data.item?.name || "—",
          date: format(new Date(), "dd/MM/yy"),
        }])
      } else {
        toast.success("प्रारंभिक स्टॉक दर्ज हो गया")
      }
      onClose()
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || "स्टॉक इनवर्ड नहीं हो पाया"),
  })

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null
    setPhoto(file)
    if (file) {
      const url = URL.createObjectURL(file)
      setPhotoPreview(url)
    } else {
      setPhotoPreview(null)
    }
  }

  const totalValue = form.quantity * form.unitPrice

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>प्रारंभिक स्टॉक जोड़ें</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>आइटम *</Label>
            <Select value={form.itemId} onValueChange={(v) => setForm((p) => ({ ...p, itemId: v }))}>
              <SelectTrigger><SelectValue placeholder="आइटम चुनें" /></SelectTrigger>
              <SelectContent>
                {items?.items.map((i) => <SelectItem key={i.id} value={i.id}>{i.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <p className="text-xs text-orange-600 bg-orange-50 rounded p-2">स्रोत: प्रारंभिक स्टॉक — पहले से मौजूद सामान यहाँ जोड़ें</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>मात्रा *</Label>
              <Input type="number" min={1} value={form.quantity} onChange={(e) => setForm((p) => ({ ...p, quantity: Number(e.target.value) }))} />
            </div>
            <div>
              <Label>प्रति इकाई मूल्य (₹)</Label>
              <Input type="number" min={0} value={form.unitPrice} onChange={(e) => setForm((p) => ({ ...p, unitPrice: Number(e.target.value) }))} />
            </div>
          </div>
          {totalValue > 0 && <p className="text-sm text-orange-600 font-medium">कुल मूल्य: ₹{totalValue.toLocaleString()}</p>}
          {(() => {
            const selectedItem = items?.items.find((i) => i.id === form.itemId)
            const isPrecious = selectedItem?.category === "PRECIOUS"
            const matType = selectedItem?.materialType || ""
            const purityOpts = config.purityOptions?.[matType] || []
            return (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <Label>वजन{isPrecious ? " *" : ""}</Label>
                  <Input type="number" value={form.weight} onChange={(e) => setForm((p) => ({ ...p, weight: e.target.value }))} />
                </div>
                <div>
                  <Label>वजन इकाई</Label>
                  <Select value={form.weightUnit} onValueChange={(v) => setForm((p) => ({ ...p, weightUnit: v }))}>
                    <SelectTrigger><SelectValue placeholder="चुनें" /></SelectTrigger>
                    <SelectContent>
                      {["mg", "gram", "kg", "tola", "carat"].map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>शुद्धता{isPrecious ? " *" : ""}</Label>
                  {purityOpts.length > 0 ? (
                    <Select value={form.purity} onValueChange={(v) => setForm((p) => ({ ...p, purity: v }))}>
                      <SelectTrigger><SelectValue placeholder="चुनें" /></SelectTrigger>
                      <SelectContent>
                        {purityOpts.map((p: string) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input placeholder="22K, 24K..." value={form.purity} onChange={(e) => setForm((p) => ({ ...p, purity: e.target.value }))} />
                  )}
                </div>
              </div>
            )
          })()}
          <div>
            <Label>स्टोरेज स्थान</Label>
            <Select value={form.locationId} onValueChange={(v) => setForm((p) => ({ ...p, locationId: v }))}>
              <SelectTrigger><SelectValue placeholder="चुनें" /></SelectTrigger>
              <SelectContent>
                {locations?.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>जिम्मेदार व्यक्ति</Label>
            <Input value={form.custodian} onChange={(e) => setForm((p) => ({ ...p, custodian: e.target.value }))} />
          </div>
          <div>
            <Label>आइटम फोटो</Label>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 px-3 py-2 border rounded-md cursor-pointer hover:bg-gray-50 text-sm">
                <Camera className="w-4 h-4" />
                {photo ? photo.name.slice(0, 20) : "फोटो चुनें"}
                <input type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
              </label>
              {photoPreview && (
                <div className="relative">
                  <img src={photoPreview} alt="preview" className="w-12 h-12 object-cover rounded border" />
                  <button type="button" onClick={() => { setPhoto(null); setPhotoPreview(null) }} className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center text-xs">×</button>
                </div>
              )}
            </div>
          </div>
          <div>
            <Label>प्राप्ति तिथि</Label>
            <Input type="date" value={form.receivedDate} onChange={(e) => setForm((p) => ({ ...p, receivedDate: e.target.value }))} />
          </div>
          <div>
            <Label>नोट</Label>
            <Input value={form.note} onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>रद्द करें</Button>
          <Button
            onClick={() => mut.mutate({
              itemId: form.itemId,
              sourceType: "OPENING_STOCK",
              quantity: form.quantity,
              unitPrice: form.unitPrice,
              weight: form.weight ? Number(form.weight) : undefined,
              weightUnit: form.weightUnit || undefined,
              purity: form.purity || undefined,
              locationId: form.locationId || undefined,
              custodian: form.custodian || undefined,
              note: form.note || undefined,
              receivedDate: form.receivedDate ? new Date(form.receivedDate).toISOString() : undefined,
            })}
            disabled={!form.itemId || mut.isPending}
            className="bg-orange-500 hover:bg-orange-600"
          >
            {mut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "सेव करें"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Outward Tab ──────────────────────────────────────────────────

function OutwardTab({ config, qc }: { config: InventoryConfig; qc: ReturnType<typeof useQueryClient> }) {
  const [page, setPage] = useState(1)
  const [searchQ, setSearchQ] = useState("")
  const [showAdd, setShowAdd] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ["inv-outward", searchQ, page],
    queryFn: () => listOutward({ q: searchQ || undefined, page, limit: 20 }),
  })

  const approveMut = useMutation({
    mutationFn: approveOutward,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["inv-outward"] }); toast.success("स्वीकृत हो गया") },
    onError: (e: any) => toast.error(e?.response?.data?.message || "स्वीकृति विफल"),
  })

  const rejectMut = useMutation({
    mutationFn: rejectOutward,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["inv-outward"] }); toast.success("अस्वीकृत किया गया") },
    onError: (e: any) => toast.error(e?.response?.data?.message || "अस्वीकृति विफल"),
  })

  return (
    <>
      <div className="flex flex-wrap gap-2 items-end">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            className="pl-9"
            placeholder="आउटवर्ड नं., आइटम, जारी किसको से खोजें..."
            value={searchQ}
            onChange={(e) => { setSearchQ(e.target.value); setPage(1) }}
          />
        </div>
        <Button onClick={() => setShowAdd(true)} className="bg-orange-500 hover:bg-orange-600">
          <Plus className="w-4 h-4 mr-1" /> नया आउटवर्ड
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-orange-500" /></div>
      ) : (
        <div className="border rounded-lg overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-orange-50">
              <tr>
                <th className="text-left px-3 py-2 font-medium">आउटवर्ड नं.</th>
                <th className="text-left px-3 py-2 font-medium">आइटम</th>
                <th className="text-right px-3 py-2 font-medium">मात्रा</th>
                <th className="text-left px-3 py-2 font-medium">उद्देश्य</th>
                <th className="text-left px-3 py-2 font-medium">जारी किसको</th>
                <th className="text-left px-3 py-2 font-medium">स्थिति</th>
                <th className="text-left px-3 py-2 font-medium">तिथि</th>
              </tr>
            </thead>
            <tbody>
              {data?.items.map((out) => (
                <tr key={out.id} className="border-t hover:bg-gray-50">
                  <td className="px-3 py-2 font-mono text-xs">{out.outwardNumber}</td>
                  <td className="px-3 py-2 font-medium">{out.item?.name}</td>
                  <td className="px-3 py-2 text-right">{out.quantity}</td>
                  <td className="px-3 py-2">{config.outwardPurposes[out.purpose] || out.purpose}</td>
                  <td className="px-3 py-2 text-gray-600">{out.issuedTo || "—"}</td>
                  <td className="px-3 py-2">
                    {out.outwardStatus === "pending_approval" ? (
                      <div className="flex items-center gap-1">
                        <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">स्वीकृति हेतु</span>
                        <button
                          className="text-green-600 hover:bg-green-50 rounded p-0.5"
                          title="स्वीकृत करें"
                          disabled={approveMut.isPending}
                          onClick={() => approveMut.mutate(out.id)}
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          className="text-red-600 hover:bg-red-50 rounded p-0.5"
                          title="अस्वीकृत करें"
                          disabled={rejectMut.isPending}
                          onClick={() => rejectMut.mutate(out.id)}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : out.outwardStatus === "rejected" ? (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700">अस्वीकृत</span>
                    ) : (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700">स्वीकृत</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-gray-600">{format(new Date(out.outwardDate), "dd/MM/yyyy")}</td>
                </tr>
              ))}
              {!data?.items.length && (
                <tr><td colSpan={7} className="text-center py-8 text-gray-400">कोई आउटवर्ड रिकॉर्ड नहीं</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {showAdd && <AddOutwardDialog config={config} onClose={() => setShowAdd(false)} qc={qc} />}
    </>
  )
}

function AddOutwardDialog({ config, onClose, qc }: { config: InventoryConfig; onClose: () => void; qc: ReturnType<typeof useQueryClient> }) {
  const [form, setForm] = useState({ itemId: "", quantity: 1, purpose: "consumed", issuedTo: "", note: "", outwardDate: "" })
  const { data: items } = useQuery({ queryKey: ["inv-items-outward"], queryFn: () => listItems({ limit: 500 }) })

  const mut = useMutation({
    mutationFn: createOutward,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["inv-outward"] }); toast.success("स्टॉक आउटवर्ड दर्ज हो गया"); onClose() },
    onError: (e: any) => toast.error(e?.response?.data?.message || "स्टॉक आउटवर्ड नहीं हो पाया"),
  })

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>नया स्टॉक आउटवर्ड</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>आइटम *</Label>
            <Select value={form.itemId} onValueChange={(v) => setForm((p) => ({ ...p, itemId: v }))}>
              <SelectTrigger><SelectValue placeholder="आइटम चुनें" /></SelectTrigger>
              <SelectContent>
                {items?.items.filter(i => i.category !== "DOCUMENT").map((i) => (
                  <SelectItem key={i.id} value={i.id}>
                    {i.name}
                    {i.category === "PRECIOUS" && " 🔒"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {(() => {
              const sel = items?.items.find(i => i.id === form.itemId)
              if (sel?.category === "PRECIOUS") return <p className="text-xs text-amber-600 bg-amber-50 rounded p-2 mt-1">बहुमूल्य वस्तु — स्वीकृति आवश्यक होगी</p>
              return null
            })()}
          </div>
          <div>
            <Label>मात्रा *</Label>
            <Input type="number" min={1} value={form.quantity} onChange={(e) => setForm((p) => ({ ...p, quantity: Number(e.target.value) }))} />
          </div>
          <div>
            <Label>उद्देश्य *</Label>
            <Select value={form.purpose} onValueChange={(v) => setForm((p) => ({ ...p, purpose: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(config.outwardPurposes).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>जारी किसको</Label>
            <Input value={form.issuedTo} onChange={(e) => setForm((p) => ({ ...p, issuedTo: e.target.value }))} />
          </div>
          <div>
            <Label>आउटवर्ड तिथि</Label>
            <Input type="date" value={form.outwardDate} onChange={(e) => setForm((p) => ({ ...p, outwardDate: e.target.value }))} />
          </div>
          <div>
            <Label>नोट</Label>
            <Input value={form.note} onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>रद्द करें</Button>
          <Button
            onClick={() => mut.mutate({ ...form, issuedTo: form.issuedTo || undefined, note: form.note || undefined, outwardDate: form.outwardDate ? new Date(form.outwardDate).toISOString() : undefined })}
            disabled={!form.itemId || mut.isPending}
            className="bg-orange-500 hover:bg-orange-600"
          >
            {mut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "सेव करें"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Locations Tab ────────────────────────────────────────────────

function LocationsTab({ qc }: { qc: ReturnType<typeof useQueryClient> }) {
  const [showAdd, setShowAdd] = useState(false)
  const [selectedLocId, setSelectedLocId] = useState<string | null>(null)
  const { data: locations, isLoading } = useQuery({ queryKey: ["inv-locations-summary"], queryFn: listLocationsWithSummary })
  const { data: config } = useQuery({ queryKey: ["inv-config"], queryFn: getInventoryConfig })

  return (
    <>
      <div className="flex justify-between items-center">
        <p className="text-sm text-gray-500">कुल {locations?.length || 0} स्टोरेज स्थान</p>
        <Button onClick={() => setShowAdd(true)} className="bg-orange-500 hover:bg-orange-600">
          <Plus className="w-4 h-4 mr-1" /> नया स्थान
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-orange-500" /></div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {locations?.map((loc) => (
            <Card key={loc.id} className={`cursor-pointer transition-shadow hover:shadow-md ${selectedLocId === loc.id ? "ring-2 ring-orange-400" : ""}`}
              onClick={() => setSelectedLocId(selectedLocId === loc.id ? null : loc.id)}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-orange-100 text-orange-700 text-xs font-bold">{loc.index}</span>
                      <MapPin className="w-4 h-4 text-orange-500" />
                      <span className="font-medium">{loc.name}</span>
                    </div>
                    {loc.type && <p className="text-xs text-gray-500 mt-1 ml-8">{loc.type}</p>}
                    {(loc as any).parent && (
                      <p className="text-xs text-purple-600 mt-0.5 ml-8">↳ {(loc as any).parent.name} के अंदर</p>
                    )}
                    {(loc as any).barcodeCode && (
                      <p className="text-xs font-mono text-orange-600 mt-0.5 ml-8">📋 {(loc as any).barcodeCode}</p>
                    )}
                    {loc.description && <p className="text-xs text-gray-400 mt-0.5 ml-8">{loc.description}</p>}
                    {(loc as any).children?.length > 0 && (
                      <p className="text-xs text-blue-600 mt-0.5 ml-8">{(loc as any).children.length} उप-स्थान</p>
                    )}
                    <div className="mt-2 ml-8 flex flex-wrap gap-2">
                      <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">{loc.entryCount} एंट्री</span>
                      <span className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded-full">मात्रा: {loc.totalQty}</span>
                      {loc.totalValue > 0 && <span className="text-xs bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full">₹{loc.totalValue.toLocaleString()}</span>}
                    </div>
                    {loc.entryCount === 0 && <p className="text-xs text-gray-400 mt-2 ml-8 italic">खाली — कोई आइटम नहीं</p>}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {!locations?.length && <p className="text-gray-400 col-span-full text-center py-8">कोई स्थान नहीं जोड़ा गया</p>}
        </div>
      )}

      {selectedLocId && config && <LocationDetailView locationId={selectedLocId} config={config} onClose={() => setSelectedLocId(null)} />}
      {showAdd && <AddLocationDialog onClose={() => setShowAdd(false)} qc={qc} />}
    </>
  )
}

function LocationDetailView({ locationId, config, onClose }: { locationId: string; config: InventoryConfig; onClose: () => void }) {
  const { data, isLoading } = useQuery({
    queryKey: ["inv-location-detail", locationId],
    queryFn: () => getLocationDetail(locationId),
  })

  if (isLoading) return <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-orange-500" /></div>
  if (!data) return null

  return (
    <Card className="mt-4 border-orange-200">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg text-orange-700 flex items-center gap-2">
              <MapPin className="w-5 h-5" /> {data.location.name} — सामान सूची
            </CardTitle>
            <p className="text-sm text-gray-500 mt-1">
              {data.totalItems} प्रकार के आइटम • {data.totalEntries} एंट्री • कुल मूल्य: ₹{data.totalValue.toLocaleString()}
            </p>
          </div>
          <Button size="sm" variant="ghost" onClick={onClose}><X className="w-4 h-4" /></Button>
        </div>
      </CardHeader>
      <CardContent>
        {data.items.length === 0 ? (
          <p className="text-center text-gray-400 py-6">इस स्थान पर कोई आइटम नहीं रखा गया</p>
        ) : (
          <div className="border rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-orange-50">
                <tr>
                  <th className="text-left px-3 py-2 font-medium w-8">#</th>
                  <th className="text-left px-3 py-2 font-medium">आइटम</th>
                  <th className="text-left px-3 py-2 font-medium">श्रेणी</th>
                  <th className="text-right px-3 py-2 font-medium">कुल मात्रा</th>
                  <th className="text-right px-3 py-2 font-medium">मूल्य</th>
                  <th className="text-left px-3 py-2 font-medium">स्थिति</th>
                  <th className="text-left px-3 py-2 font-medium">जिम्मेदार</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item, idx) => {
                  const latestEntry = item.entries[0]
                  return (
                    <tr key={item.itemId} className="border-t hover:bg-gray-50">
                      <td className="px-3 py-2 text-gray-400 font-mono text-xs">{idx + 1}</td>
                      <td className="px-3 py-2 font-medium">{item.itemName}</td>
                      <td className="px-3 py-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          item.category === "PRECIOUS" ? "bg-yellow-100 text-yellow-800" :
                          item.category === "CONSUMABLE" ? "bg-green-100 text-green-700" :
                          item.category === "FIXED_ASSET" ? "bg-blue-100 text-blue-700" :
                          "bg-gray-100 text-gray-700"
                        }`}>
                          {config.itemCategories[item.category] || item.category}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right font-medium">{item.totalQty} {config.units[item.unit] || item.unit}</td>
                      <td className="px-3 py-2 text-right">₹{item.totalValue.toLocaleString()}</td>
                      <td className="px-3 py-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          latestEntry?.condition === "good" ? "bg-green-100 text-green-700" :
                          latestEntry?.condition === "damaged" ? "bg-red-100 text-red-700" :
                          "bg-yellow-100 text-yellow-700"
                        }`}>
                          {config.conditions[latestEntry?.condition] || latestEntry?.condition || "—"}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-gray-600">{latestEntry?.custodian || "—"}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function AddLocationDialog({ onClose, qc }: { onClose: () => void; qc: ReturnType<typeof useQueryClient> }) {
  const [form, setForm] = useState({ name: "", type: "", description: "", parentId: "" })
  const { data: existingLocations } = useQuery({ queryKey: ["inv-locations"], queryFn: listLocations })
  const mut = useMutation({
    mutationFn: createLocation,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["inv-locations-summary"] }); qc.invalidateQueries({ queryKey: ["inv-locations"] }); toast.success("नया स्थान जोड़ा गया"); onClose() },
    onError: (e: any) => toast.error(e?.response?.data?.message || "स्थान नहीं बन पाया"),
  })

  const LOCATION_TYPES = [
    { value: "treasury", label: "तिजोरी" },
    { value: "store_room", label: "स्टोर रूम" },
    { value: "locker", label: "लॉकर" },
    { value: "office", label: "कार्यालय" },
    { value: "kitchen", label: "रसोई" },
    { value: "temple", label: "मंदिर परिसर" },
    { value: "godown", label: "गोदाम" },
    { value: "other", label: "अन्य" },
  ]

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>नया स्टोरेज स्थान</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>नाम *</Label><Input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="जैसे: मंदिर तिजोरी, मुख्य स्टोर रूम" /></div>
          <div>
            <Label>प्रकार *</Label>
            <Select value={form.type} onValueChange={(v) => setForm((p) => ({ ...p, type: v }))}>
              <SelectTrigger><SelectValue placeholder="प्रकार चुनें" /></SelectTrigger>
              <SelectContent>
                {LOCATION_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>मुख्य स्थान (ऊपरी स्तर)</Label>
            <Select value={form.parentId} onValueChange={(v) => setForm((p) => ({ ...p, parentId: v }))}>
              <SelectTrigger><SelectValue placeholder="कोई नहीं — यह मुख्य स्थान है" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">कोई नहीं — मुख्य स्थान</SelectItem>
                {existingLocations?.filter((l: any) => !l.parentId).map((l: any) => (
                  <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.parentId && form.parentId !== "none" && (
              <p className="text-xs text-purple-600 mt-1">यह उप-स्थान {existingLocations?.find((l: any) => l.id === form.parentId)?.name || ""} के अंदर बनेगा</p>
            )}
          </div>
          <div><Label>विवरण</Label><Input value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} placeholder="इस स्थान के बारे में जानकारी" /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>रद्द करें</Button>
          <Button onClick={() => mut.mutate({ ...form, parentId: form.parentId && form.parentId !== "none" ? form.parentId : undefined })} disabled={!form.name.trim() || mut.isPending} className="bg-orange-500 hover:bg-orange-600">
            {mut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "जोड़ें"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Location Tracking Tab ───────────────────────────────────────

function LocationTrackingTab({ config, qc }: { config: InventoryConfig; qc: ReturnType<typeof useQueryClient> }) {
  const [statusFilter, setStatusFilter] = useState<string>("pending")
  const [page, setPage] = useState(1)
  const [updateTarget, setUpdateTarget] = useState<string | null>(null)

  const { data: counts } = useQuery({
    queryKey: ["inv-location-counts"],
    queryFn: getLocationPendingCounts,
  })

  const { data, isLoading } = useQuery({
    queryKey: ["inv-inward-tracking", statusFilter, page],
    queryFn: () => listInward({ locationStatus: statusFilter === "all" ? undefined : statusFilter, page, limit: 20 }),
  })

  const approveMut = useMutation({
    mutationFn: approveInwardLocation,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["inv-inward-tracking"] }); qc.invalidateQueries({ queryKey: ["inv-location-counts"] }); qc.invalidateQueries({ queryKey: ["inv-inward"] }); toast.success("स्थान स्वीकृत हो गया") },
    onError: (e: any) => toast.error(e?.response?.data?.message || "स्वीकृति नहीं हो पाई"),
  })

  const rejectMut = useMutation({
    mutationFn: rejectInwardLocation,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["inv-inward-tracking"] }); qc.invalidateQueries({ queryKey: ["inv-location-counts"] }); qc.invalidateQueries({ queryKey: ["inv-inward"] }); toast.success("स्थान अस्वीकृत किया गया") },
    onError: (e: any) => toast.error(e?.response?.data?.message || "अस्वीकृति नहीं हो पाई"),
  })

  const SUMMARY_CARDS: { key: string; label: string; color: string; bgColor: string; icon: typeof Clock }[] = [
    { key: "pending", label: "स्थान लंबित", color: "text-orange-700", bgColor: "bg-orange-50 border-orange-200", icon: Clock },
    { key: "updated", label: "पुष्टि हेतु", color: "text-blue-700", bgColor: "bg-blue-50 border-blue-200", icon: AlertCircle },
    { key: "approved", label: "स्वीकृत", color: "text-green-700", bgColor: "bg-green-50 border-green-200", icon: CheckCircle2 },
  ]

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {SUMMARY_CARDS.map((c) => {
          const Icon = c.icon
          const count = counts?.[c.key as keyof LocationPendingCounts] || 0
          return (
            <Card
              key={c.key}
              className={`cursor-pointer border ${c.bgColor} ${statusFilter === c.key ? "ring-2 ring-orange-400" : ""}`}
              onClick={() => { setStatusFilter(c.key); setPage(1) }}
            >
              <CardContent className="p-4 flex items-center gap-3">
                <Icon className={`w-8 h-8 ${c.color}`} />
                <div>
                  <p className={`text-2xl font-bold ${c.color}`}>{count}</p>
                  <p className="text-xs text-gray-600">{c.label}</p>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <div className="flex items-center gap-2">
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1) }}>
          <SelectTrigger className="w-full sm:w-[200px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">सभी स्थिति</SelectItem>
            <SelectItem value="pending">स्थान लंबित</SelectItem>
            <SelectItem value="updated">पुष्टि हेतु</SelectItem>
            <SelectItem value="approved">स्वीकृत</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-orange-500" /></div>
      ) : (
        <>
          <div className="border rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-orange-50">
                <tr>
                  <th className="text-left px-3 py-2 font-medium">इनवर्ड नं.</th>
                  <th className="text-left px-3 py-2 font-medium">आइटम</th>
                  <th className="text-left px-3 py-2 font-medium">स्रोत</th>
                  <th className="text-right px-3 py-2 font-medium">मात्रा</th>
                  <th className="text-left px-3 py-2 font-medium">किसके पास</th>
                  <th className="text-left px-3 py-2 font-medium">स्थान</th>
                  <th className="text-left px-3 py-2 font-medium">स्थिति</th>
                  <th className="text-right px-3 py-2 font-medium">कार्रवाई</th>
                </tr>
              </thead>
              <tbody>
                {data?.items.map((inv) => (
                  <tr key={inv.id} className="border-t hover:bg-gray-50">
                    <td className="px-3 py-2 font-mono text-xs">{inv.inwardNumber}</td>
                    <td className="px-3 py-2 font-medium">{inv.item?.name}</td>
                    <td className="px-3 py-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        inv.sourceType === "DONATED" ? "bg-green-100 text-green-700" :
                        inv.sourceType === "PURCHASED" ? "bg-blue-100 text-blue-700" :
                        "bg-gray-100 text-gray-700"
                      }`}>
                        {config.sourceTypes[inv.sourceType] || inv.sourceType}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right">{inv.quantity}</td>
                    <td className="px-3 py-2 text-gray-600">{inv.custodian || "—"}</td>
                    <td className="px-3 py-2 text-gray-600">{inv.location?.name || "—"}</td>
                    <td className="px-3 py-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        inv.locationStatus === "pending" ? "bg-orange-100 text-orange-700" :
                        inv.locationStatus === "updated" ? "bg-blue-100 text-blue-700" :
                        inv.locationStatus === "approved" ? "bg-green-100 text-green-700" :
                        "bg-gray-100 text-gray-700"
                      }`}>
                        {inv.locationStatus === "pending" ? "स्थान लंबित" :
                         inv.locationStatus === "updated" ? "पुष्टि हेतु" :
                         inv.locationStatus === "approved" ? "स्वीकृत" : inv.locationStatus || "—"}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right">
                      {inv.locationStatus === "pending" && (
                        <Button size="sm" className="bg-orange-500 hover:bg-orange-600 h-7 text-xs" onClick={() => setUpdateTarget(inv.id)}>
                          <MapPin className="w-3 h-3 mr-1" /> स्थान अपडेट करें
                        </Button>
                      )}
                      {inv.locationStatus === "updated" && (
                        <div className="flex gap-1 justify-end">
                          <Button size="sm" className="bg-green-600 hover:bg-green-700 h-7 text-xs" disabled={approveMut.isPending} onClick={() => approveMut.mutate(inv.id)}>
                            {approveMut.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <><Check className="w-3 h-3 mr-1" /> स्वीकृत</>}
                          </Button>
                          <Button size="sm" variant="outline" className="border-red-300 text-red-600 hover:bg-red-50 h-7 text-xs" disabled={rejectMut.isPending} onClick={() => rejectMut.mutate(inv.id)}>
                            {rejectMut.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <><RotateCcw className="w-3 h-3 mr-1" /> वापस</>}
                          </Button>
                        </div>
                      )}
                      {inv.locationStatus === "approved" && (
                        <span className="text-xs text-green-600 flex items-center gap-1 justify-end">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {inv.locationApprovedBy && <span>{inv.locationApprovedBy}</span>}
                          {inv.locationApprovedAt && <span className="text-gray-400">({format(new Date(inv.locationApprovedAt), "dd/MM")})</span>}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
                {!data?.items.length && (
                  <tr><td colSpan={8} className="text-center py-8 text-gray-400">कोई रिकॉर्ड नहीं</td></tr>
                )}
              </tbody>
            </table>
          </div>
          {data && data.total > 20 && (
            <Pagination page={page} total={data.total} limit={20} onPageChange={setPage} />
          )}
        </>
      )}

      {updateTarget && <UpdateLocationDialog inwardId={updateTarget} onClose={() => setUpdateTarget(null)} qc={qc} />}
    </>
  )
}

function UpdateLocationDialog({ inwardId, onClose, qc }: { inwardId: string; onClose: () => void; qc: ReturnType<typeof useQueryClient> }) {
  const [locationId, setLocationId] = useState("")
  const { data: locations } = useQuery({ queryKey: ["inv-locations"], queryFn: listLocations })

  const mut = useMutation({
    mutationFn: () => updateInwardLocation(inwardId, locationId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inv-inward-tracking"] })
      qc.invalidateQueries({ queryKey: ["inv-location-counts"] })
      qc.invalidateQueries({ queryKey: ["inv-inward"] })
      toast.success("स्थान अपडेट हो गया")
      onClose()
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || "स्थान अपडेट नहीं हुआ"),
  })

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>स्थान अपडेट करें</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>स्टोरेज स्थान चुनें *</Label>
            <Select value={locationId} onValueChange={setLocationId}>
              <SelectTrigger><SelectValue placeholder="स्थान चुनें" /></SelectTrigger>
              <SelectContent>
                {locations?.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>रद्द करें</Button>
          <Button onClick={() => mut.mutate()} disabled={!locationId || mut.isPending} className="bg-orange-500 hover:bg-orange-600">
            {mut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "अपडेट करें"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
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

// ── Scan Tab ────────────────────────────────────────────────────

function ScanTab() {
  const [barcode, setBarcode] = useState("")
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  const handleScan = async () => {
    if (!barcode.trim()) return
    setLoading(true)
    setError("")
    setResult(null)
    try {
      const data = await scanBarcode(barcode.trim())
      setResult(data)
    } catch (e: any) {
      setError(e?.response?.data?.message || "बारकोड नहीं मिला")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle className="text-orange-700 flex items-center gap-2"><ScanLine className="w-5 h-5" /> बारकोड स्कैन</CardTitle></CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Input
              placeholder="बारकोड नंबर दर्ज करें या स्कैन करें..."
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleScan()}
              autoFocus
            />
            <Button onClick={handleScan} disabled={loading} className="bg-orange-500 hover:bg-orange-600">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            </Button>
          </div>
          {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">
              {result.type === "inventory" && "इन्वेंटरी आइटम"}
              {result.type === "asset" && "एसेट"}
              {result.type === "location" && "स्टोरेज स्थान"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {result.type === "inventory" && (
              <div className="space-y-2 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div><span className="text-gray-500">आइटम:</span> <strong>{result.data.item?.name}</strong></div>
                  <div><span className="text-gray-500">इनवर्ड नं:</span> {result.data.inwardNumber}</div>
                  <div><span className="text-gray-500">मात्रा:</span> {result.data.quantity}</div>
                  <div><span className="text-gray-500">स्थिति:</span> {result.data.condition}</div>
                  <div><span className="text-gray-500">स्थान:</span> {result.data.location?.name || "—"}</div>
                  <div><span className="text-gray-500">जिम्मेदार:</span> {result.data.custodian || "—"}</div>
                </div>
                {result.data.weight && <div><span className="text-gray-500">वजन:</span> {result.data.weight} {result.data.weightUnit}</div>}
              </div>
            )}
            {result.type === "asset" && (
              <div className="space-y-2 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div><span className="text-gray-500">नाम:</span> <strong>{result.data.name}</strong></div>
                  <div><span className="text-gray-500">कोड:</span> {result.data.assetCode}</div>
                  <div><span className="text-gray-500">श्रेणी:</span> {result.data.category}</div>
                  <div><span className="text-gray-500">स्थिति:</span> {result.data.status}</div>
                  <div><span className="text-gray-500">मूल्य:</span> {result.data.currentValue ? `₹${result.data.currentValue}` : "—"}</div>
                  <div><span className="text-gray-500">जिम्मेदार:</span> {result.data.custodian || "—"}</div>
                </div>
              </div>
            )}
            {result.type === "location" && (
              <div className="space-y-2 text-sm">
                <div><span className="text-gray-500">स्थान:</span> <strong>{result.data.location?.name}</strong></div>
                <div><span className="text-gray-500">कुल आइटम:</span> {result.data.totalItems}</div>
                <div><span className="text-gray-500">कुल एंट्री:</span> {result.data.totalEntries}</div>
                <div><span className="text-gray-500">कुल मूल्य:</span> ₹{result.data.totalValue?.toLocaleString("en-IN")}</div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// ── Stock Balance Tab ───────────────────────────────────────────

function StockBalanceTab() {
  const [locationId, setLocationId] = useState("")
  const [category, setCategory] = useState("")
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set())

  const { data: locations } = useQuery({ queryKey: ["inv-locations"], queryFn: listLocations })
  const { data: balance, isLoading } = useQuery({
    queryKey: ["stock-balance", locationId, category],
    queryFn: () => getStockBalance({
      locationId: locationId && locationId !== "all" ? locationId : undefined,
      category: category && category !== "all" ? category : undefined,
    }),
  })

  const toggleGroup = (key: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }

  type BalanceItem = { itemId: string; itemName: string; category: string; materialType?: string | null; unit: string; inQty: number; outQty: number; balance: number; totalWeight?: number; totalValue: number; isLow: boolean; minStock: number }

  const grouped = (balance || []).reduce<Record<string, { label: string; color: string; bg: string; items: BalanceItem[]; totalPieces: number; totalWeight: number; totalValue: number; unit: string }>>((acc, b) => {
    const key = b.materialType || b.category || "OTHER"
    if (!acc[key]) {
      const label = MAT_LABELS[key] || CAT_LABELS[key] || key
      const colorMap: Record<string, { color: string; bg: string }> = {
        GOLD: { color: "text-yellow-700", bg: "bg-yellow-50" },
        SILVER: { color: "text-gray-700", bg: "bg-gray-50" },
        DIAMOND: { color: "text-blue-700", bg: "bg-blue-50" },
        CONSUMABLE: { color: "text-green-700", bg: "bg-green-50" },
        FIXED_ASSET: { color: "text-blue-700", bg: "bg-blue-50" },
      }
      const c = colorMap[key] || { color: "text-orange-700", bg: "bg-orange-50" }
      acc[key] = { label, ...c, items: [], totalPieces: 0, totalWeight: 0, totalValue: 0, unit: b.unit }
    }
    acc[key].items.push(b)
    acc[key].totalPieces += b.balance
    acc[key].totalWeight += b.totalWeight || 0
    acc[key].totalValue += b.totalValue
    return acc
  }, {})

  const totalValue = balance?.reduce((s, b) => s + b.totalValue, 0) || 0
  const totalPieces = balance?.reduce((s, b) => s + b.balance, 0) || 0

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        <Select value={locationId} onValueChange={setLocationId}>
          <SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="सभी स्थान" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">सभी स्थान</SelectItem>
            {locations?.map(l => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="सभी श्रेणी" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">सभी श्रेणी</SelectItem>
            <SelectItem value="PRECIOUS">बहुमूल्य</SelectItem>
            <SelectItem value="CONSUMABLE">उपभोग्य</SelectItem>
            <SelectItem value="FIXED_ASSET">स्थायी संपत्ति</SelectItem>
            <SelectItem value="DOCUMENT">दस्तावेज़</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <Card><CardContent className="p-3 sm:p-4 text-center">
          <div className="text-lg sm:text-2xl font-bold text-orange-600">{totalPieces}</div>
          <div className="text-[10px] sm:text-xs text-gray-500">कुल पीस</div>
        </CardContent></Card>
        <Card><CardContent className="p-3 sm:p-4 text-center">
          <div className="text-lg sm:text-2xl font-bold text-green-600">₹{totalValue.toLocaleString("en-IN")}</div>
          <div className="text-[10px] sm:text-xs text-gray-500">कुल मूल्य</div>
        </CardContent></Card>
        <Card><CardContent className="p-3 sm:p-4 text-center">
          <div className="text-lg sm:text-2xl font-bold text-orange-600">{Object.keys(grouped).length}</div>
          <div className="text-[10px] sm:text-xs text-gray-500">प्रकार</div>
        </CardContent></Card>
      </div>

      {isLoading ? (
        <div className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto text-orange-400" /></div>
      ) : Object.keys(grouped).length === 0 ? (
        <Card><CardContent className="py-8 text-center text-gray-400">कोई स्टॉक नहीं</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {Object.entries(grouped).map(([key, group]) => {
            const isOpen = expandedGroups.has(key)
            return (
              <Card key={key} className="overflow-hidden">
                <button
                  onClick={() => toggleGroup(key)}
                  className={`w-full flex items-center justify-between p-3 sm:p-4 ${group.bg} hover:opacity-90 transition-opacity`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`text-base sm:text-lg font-bold ${group.color}`}>{group.label}</span>
                    <span className="text-xs text-gray-500">({group.items.length} आइटम)</span>
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    <span className="font-bold">{group.totalPieces} पीस</span>
                    {group.totalWeight > 0 && (
                      <span className="text-gray-600">{group.totalWeight.toFixed(2)} {group.unit}</span>
                    )}
                    <span className="font-medium text-green-700">₹{group.totalValue.toLocaleString("en-IN")}</span>
                    <ChevronRight className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? "rotate-90" : ""}`} />
                  </div>
                </button>
                {isOpen && (
                  <div className="border-t">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="text-left p-2 font-medium">आइटम</th>
                          <th className="text-right p-2 font-medium">पीस</th>
                          <th className="text-right p-2 font-medium">वज़न</th>
                          <th className="text-right p-2 font-medium">मूल्य</th>
                          <th className="text-center p-2 font-medium">स्थिति</th>
                        </tr>
                      </thead>
                      <tbody>
                        {group.items.map(b => (
                          <tr key={b.itemId} className={`border-t ${b.isLow ? "bg-red-50" : "hover:bg-gray-50"}`}>
                            <td className="p-2 font-medium">{b.itemName}</td>
                            <td className="p-2 text-right font-bold">{b.balance}</td>
                            <td className="p-2 text-right text-gray-600">{b.totalWeight ? `${b.totalWeight.toFixed(2)} ${b.unit}` : "—"}</td>
                            <td className="p-2 text-right">₹{b.totalValue.toLocaleString("en-IN")}</td>
                            <td className="p-2 text-center">
                              {b.isLow ? (
                                <span className="text-red-600 text-xs font-medium flex items-center justify-center gap-1"><AlertTriangle className="w-3 h-3" /> कम</span>
                              ) : (
                                <span className="text-green-600 text-xs"><CheckCircle2 className="w-3 h-3 inline" /> ठीक</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ── Transfer Tab ────────────────────────────────────────────────

function TransferTab({ qc }: { qc: ReturnType<typeof useQueryClient> }) {
  const [showForm, setShowForm] = useState(false)
  const [selectedInward, setSelectedInward] = useState("")
  const [toLocation, setToLocation] = useState("")
  const [reason, setReason] = useState("")

  const { data: locations } = useQuery({ queryKey: ["inv-locations"], queryFn: listLocations })
  const { data: inwardData } = useQuery({ queryKey: ["inv-inward-all"], queryFn: () => listInward({ limit: 200 }) })
  const { data: transfers, isLoading } = useQuery({ queryKey: ["inv-transfers"], queryFn: () => listTransfers() })

  const itemsWithLocation = inwardData?.items?.filter(i => i.locationId) || []

  const transferMut = useMutation({
    mutationFn: () => createTransfer({ inwardId: selectedInward, toLocationId: toLocation, reason }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inv-transfers"] })
      qc.invalidateQueries({ queryKey: ["inv-inward-all"] })
      setShowForm(false)
      setSelectedInward("")
      setToLocation("")
      setReason("")
      toast.success("ट्रांसफर हो गया")
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || "ट्रांसफर नहीं हुआ"),
  })

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-medium text-gray-600">स्थानांतरण इतिहास</h3>
        <Button onClick={() => setShowForm(true)} className="bg-orange-500 hover:bg-orange-600">
          <ArrowRightLeft className="w-4 h-4 mr-1" /> नया ट्रांसफर
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto text-orange-400" /></div>
      ) : (
        <div className="space-y-2">
          {transfers?.items?.map(t => (
            <Card key={t.id}>
              <CardContent className="p-3">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-medium text-sm">{t.itemName}</div>
                    <div className="text-xs text-gray-500 mt-1">
                      {t.fromLocationName} <ArrowRightLeft className="w-3 h-3 inline mx-1" /> {t.toLocationName}
                    </div>
                    {t.reason && <div className="text-xs text-gray-400 mt-1">कारण: {t.reason}</div>}
                  </div>
                  <div className="text-right text-xs text-gray-500">
                    <div>{t.transferNumber}</div>
                    <div>{format(new Date(t.createdAt), "dd/MM/yyyy")}</div>
                    {t.staffName && <div>{t.staffName}</div>}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {(!transfers?.items?.length) && <p className="text-center text-gray-400 py-4">कोई ट्रांसफर नहीं</p>}
        </div>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent>
          <DialogHeader><DialogTitle>आइटम ट्रांसफर करें</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>आइटम चुनें</Label>
              <Select value={selectedInward} onValueChange={setSelectedInward}>
                <SelectTrigger><SelectValue placeholder="आइटम चुनें" /></SelectTrigger>
                <SelectContent>
                  {itemsWithLocation.map(i => (
                    <SelectItem key={i.id} value={i.id}>
                      {i.item?.name} — {i.inwardNumber} ({i.location?.name})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>नया स्थान</Label>
              <Select value={toLocation} onValueChange={setToLocation}>
                <SelectTrigger><SelectValue placeholder="स्थान चुनें" /></SelectTrigger>
                <SelectContent>
                  {locations?.map(l => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>कारण (वैकल्पिक)</Label>
              <Input value={reason} onChange={e => setReason(e.target.value)} placeholder="ट्रांसफर का कारण" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>रद्द करें</Button>
            <Button onClick={() => transferMut.mutate()} disabled={!selectedInward || !toLocation || transferMut.isPending} className="bg-orange-500 hover:bg-orange-600">
              {transferMut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "ट्रांसफर करें"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ── Audit Tab ────────────────────────────────────────────────────

function AuditTab({ qc }: { qc: ReturnType<typeof useQueryClient> }) {
  const [showCreate, setShowCreate] = useState(false)
  const [auditLocationId, setAuditLocationId] = useState("")
  const [activeAuditId, setActiveAuditId] = useState("")
  const [scanInput, setScanInput] = useState("")

  const { data: locations } = useQuery({ queryKey: ["inv-locations"], queryFn: listLocations })
  const { data: audits, isLoading } = useQuery({ queryKey: ["inv-audits"], queryFn: () => listAudits() })
  const { data: activeAudit, refetch: refetchAudit } = useQuery({
    queryKey: ["inv-audit", activeAuditId],
    queryFn: () => getAudit(activeAuditId),
    enabled: !!activeAuditId,
  })

  const createMut = useMutation({
    mutationFn: () => createAudit({ locationId: auditLocationId }),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["inv-audits"] })
      setShowCreate(false)
      setAuditLocationId("")
      setActiveAuditId(data.id)
      toast.success(`ऑडिट शुरू — ${data.totalExpected} आइटम`)
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || "ऑडिट नहीं बना"),
  })

  const scanMut = useMutation({
    mutationFn: (inwardId: string) => scanAuditItem(activeAuditId, { inwardId }),
    onSuccess: () => {
      refetchAudit()
      setScanInput("")
      toast.success("स्कैन हो गया")
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || "स्कैन नहीं हुआ"),
  })

  const completeMut = useMutation({
    mutationFn: () => completeAudit(activeAuditId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["inv-audits"] })
      refetchAudit()
      toast.success("ऑडिट पूर्ण")
    },
  })

  const handleScanSubmit = async () => {
    if (!scanInput.trim()) return
    try {
      const result = await scanBarcode(scanInput.trim())
      if (result?.type === "inventory") {
        scanMut.mutate(result.data.id)
      } else {
        toast.error("यह बारकोड इन्वेंटरी आइटम नहीं है")
      }
    } catch {
      toast.error("बारकोड नहीं मिला")
    }
  }

  if (activeAudit) {
    const foundCount = activeAudit.items?.filter(i => ["found", "quantity_mismatch"].includes(i.status)).length || 0
    const pendingCount = activeAudit.items?.filter(i => i.status === "pending").length || 0
    const damagedCount = activeAudit.items?.filter(i => i.status === "damaged").length || 0
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="font-medium">{activeAudit.auditNumber} — {activeAudit.locationName}</h3>
            <p className="text-xs text-gray-500">
              {foundCount}/{activeAudit.totalExpected} स्कैन | {pendingCount} बाकी
            </p>
          </div>
          <div className="flex gap-2">
            {activeAudit.status === "in_progress" && (
              <Button size="sm" onClick={() => completeMut.mutate()} disabled={completeMut.isPending} className="bg-green-600 hover:bg-green-700">
                <CheckCircle2 className="w-4 h-4 mr-1" /> पूर्ण करें
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={() => setActiveAuditId("")}>
              <X className="w-4 h-4 mr-1" /> बंद करें
            </Button>
          </div>
        </div>

        {activeAudit.status === "in_progress" && (
          <Card>
            <CardContent className="p-3">
              <div className="flex gap-2">
                <Input
                  placeholder="बारकोड स्कैन करें..."
                  value={scanInput}
                  onChange={e => setScanInput(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleScanSubmit()}
                  autoFocus
                />
                <Button onClick={handleScanSubmit} className="bg-orange-500 hover:bg-orange-600">
                  <ScanLine className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="space-y-1">
          {activeAudit.items?.map(item => (
            <div key={item.id} className={`flex flex-wrap justify-between items-center p-2 rounded text-sm gap-1 ${
              item.status === "found" ? "bg-green-50" :
              item.status === "damaged" ? "bg-red-50" :
              item.status === "quantity_mismatch" ? "bg-amber-50" :
              "bg-gray-50"
            }`}>
              <div className="flex items-center gap-2 min-w-0">
                {item.status === "found" ? (
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                ) : item.status === "damaged" ? (
                  <AlertCircle className="w-4 h-4 text-red-500" />
                ) : item.status === "quantity_mismatch" ? (
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                ) : (
                  <Clock className="w-4 h-4 text-gray-400" />
                )}
                <span>{item.itemName}</span>
                <span className="text-gray-400">× {item.expectedQty}</span>
                {item.status === "quantity_mismatch" && <span className="text-amber-600 text-xs">(मिला: {item.foundQty})</span>}
                {item.status === "damaged" && <span className="text-red-600 text-xs">(क्षतिग्रस्त)</span>}
                {item.condition && item.condition !== "good" && item.status !== "damaged" && (
                  <span className="text-xs text-orange-600">({item.condition === "needs_repair" ? "मरम्मत आवश्यक" : item.condition})</span>
                )}
              </div>
              {item.scannedAt && (
                <span className="text-xs text-gray-400">{format(new Date(item.scannedAt), "HH:mm")}</span>
              )}
              {item.status === "pending" && activeAudit.status === "in_progress" && (
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" className="text-xs h-7 text-green-600" onClick={() => scanMut.mutate(item.inwardId)}>
                    मिला
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>

        {activeAudit.status === "completed" && (
          <Card className="border-green-200 bg-green-50">
            <CardContent className="p-4">
              <h4 className="font-medium text-green-700 mb-2">ऑडिट रिपोर्ट</h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4 text-sm">
                <div><span className="text-gray-500">अपेक्षित:</span> <strong>{activeAudit.totalExpected}</strong></div>
                <div><span className="text-gray-500">मिले:</span> <strong className="text-green-600">{activeAudit.totalFound}</strong></div>
                <div><span className="text-gray-500">गायब:</span> <strong className="text-red-600">{activeAudit.totalMissing}</strong></div>
                <div><span className="text-gray-500">क्षतिग्रस्त:</span> <strong className="text-orange-600">{activeAudit.totalDamaged || 0}</strong></div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-medium text-gray-600">भौतिक सत्यापन (ऑडिट)</h3>
        <Button onClick={() => setShowCreate(true)} className="bg-orange-500 hover:bg-orange-600">
          <ClipboardCheck className="w-4 h-4 mr-1" /> नया ऑडिट
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto text-orange-400" /></div>
      ) : (
        <div className="space-y-2">
          {audits?.items?.map(a => (
            <Card key={a.id} className="cursor-pointer hover:border-orange-300" onClick={() => setActiveAuditId(a.id)}>
              <CardContent className="p-3 flex justify-between items-center">
                <div>
                  <div className="font-medium text-sm">{a.auditNumber}</div>
                  <div className="text-xs text-gray-500">{a.locationName} | {format(new Date(a.createdAt), "dd/MM/yyyy")}</div>
                </div>
                <div className="text-right">
                  <span className={`text-xs px-2 py-1 rounded ${
                    a.status === "completed" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"
                  }`}>
                    {a.status === "completed" ? "पूर्ण" : "चालू"}
                  </span>
                  <div className="text-xs text-gray-400 mt-1">
                    {a.totalFound}/{a.totalExpected}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {(!audits?.items?.length) && <p className="text-center text-gray-400 py-4">कोई ऑडिट नहीं</p>}
        </div>
      )}

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader><DialogTitle>नया ऑडिट शुरू करें</DialogTitle></DialogHeader>
          <div>
            <Label>स्थान चुनें</Label>
            <Select value={auditLocationId} onValueChange={setAuditLocationId}>
              <SelectTrigger><SelectValue placeholder="स्थान चुनें" /></SelectTrigger>
              <SelectContent>
                {locations?.map(l => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <p className="text-xs text-gray-400 mt-2">इस स्थान पर रखी सभी चीजों की सूची बनेगी — फिर एक-एक स्कैन करके verify करें</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>रद्द करें</Button>
            <Button onClick={() => createMut.mutate()} disabled={!auditLocationId || createMut.isPending} className="bg-orange-500 hover:bg-orange-600">
              {createMut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "शुरू करें"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ── Alerts Tab ──────────────────────────────────────────────────

function AlertsTab() {
  const { data: alerts, isLoading } = useQuery({
    queryKey: ["low-stock-alerts"],
    queryFn: getLowStockAlerts,
  })

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium text-gray-600 flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 text-red-500" /> कम स्टॉक अलर्ट
      </h3>

      {isLoading ? (
        <div className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto text-orange-400" /></div>
      ) : alerts?.length === 0 ? (
        <Card className="border-green-200">
          <CardContent className="p-6 text-center">
            <CheckCircle2 className="w-10 h-10 text-green-400 mx-auto mb-2" />
            <p className="text-green-700 font-medium">सब ठीक है!</p>
            <p className="text-sm text-gray-500">कोई आइटम न्यूनतम स्टॉक से नीचे नहीं है</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {alerts?.map(a => {
            const sev = (a as any).severity as string | undefined
            const borderCls = sev === "critical" ? "border-red-300" : sev === "low" ? "border-orange-200" : "border-yellow-200"
            const sevLabel = sev === "critical" ? "गंभीर" : sev === "low" ? "कम" : "रीऑर्डर"
            const sevCls = sev === "critical" ? "bg-red-100 text-red-700" : sev === "low" ? "bg-orange-100 text-orange-700" : "bg-yellow-100 text-yellow-700"
            return (
              <Card key={a.itemId} className={borderCls}>
                <CardContent className="p-3 flex justify-between items-center">
                  <div>
                    <div className="font-medium text-sm flex items-center gap-2">
                      <AlertTriangle className={`w-4 h-4 ${sev === "critical" ? "text-red-500" : sev === "low" ? "text-orange-500" : "text-yellow-500"}`} />
                      {a.itemName}
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${sevCls}`}>{sevLabel}</span>
                    </div>
                    <div className="text-xs text-gray-500 mt-1">{CAT_LABELS[a.category] || a.category}</div>
                  </div>
                  <div className="text-right">
                    <div className={`font-bold ${sev === "critical" ? "text-red-600" : "text-orange-600"}`}>{a.currentStock} {a.unit}</div>
                    <div className="text-xs text-gray-400">न्यूनतम: {a.minStock} {a.unit}</div>
                    <div className="text-xs text-red-500">कमी: {a.deficit} {a.unit}</div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ── Ledger Dialog ──────────────────────────────────────────────

const LEDGER_TYPE_LABELS: Record<string, string> = {
  INWARD: "इनवर्ड",
  OUTWARD: "आउटवर्ड",
  TRANSFER_IN: "ट्रांसफर इन",
  TRANSFER_OUT: "ट्रांसफर आउट",
  CONVERT_TO_ASSET: "एसेट में",
  AUDIT_ADJUSTMENT: "ऑडिट",
}

function LedgerDialog({ itemId, onClose }: { itemId: string; onClose: () => void }) {
  const [page, setPage] = useState(1)
  const { data, isLoading } = useQuery({
    queryKey: ["inv-ledger", itemId, page],
    queryFn: () => getItemLedger(itemId, { page, limit: 20 }),
  })

  return (
    <Dialog open onOpenChange={() => onClose()}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-orange-700">इन्वेंटरी लेजर</DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <div className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto text-orange-400" /></div>
        ) : (
          <>
            <table className="w-full text-sm border">
              <thead className="bg-orange-50">
                <tr>
                  <th className="text-left px-3 py-2 font-medium">तिथि</th>
                  <th className="text-left px-3 py-2 font-medium">प्रकार</th>
                  <th className="text-right px-3 py-2 font-medium">मात्रा</th>
                  <th className="text-right px-3 py-2 font-medium">शेष</th>
                  <th className="text-left px-3 py-2 font-medium">संदर्भ</th>
                  <th className="text-left px-3 py-2 font-medium">कर्मचारी</th>
                </tr>
              </thead>
              <tbody>
                {data?.items.map((entry) => (
                  <tr key={entry.id} className="border-t hover:bg-gray-50">
                    <td className="px-3 py-2 text-xs">{format(new Date(entry.createdAt), "dd/MM/yy HH:mm")}</td>
                    <td className="px-3 py-2">
                      <span className={`text-xs px-1.5 py-0.5 rounded-full ${entry.quantity > 0 ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                        {LEDGER_TYPE_LABELS[entry.transactionType] || entry.transactionType}
                      </span>
                    </td>
                    <td className={`px-3 py-2 text-right font-mono ${entry.quantity > 0 ? "text-green-600" : "text-red-600"}`}>
                      {entry.quantity > 0 ? `+${entry.quantity}` : entry.quantity}
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-medium">{entry.balanceAfter}</td>
                    <td className="px-3 py-2 text-xs text-gray-500 font-mono">{entry.referenceNumber || "—"}</td>
                    <td className="px-3 py-2 text-xs text-gray-600">{entry.staffName || "—"}</td>
                  </tr>
                ))}
                {!data?.items.length && (
                  <tr><td colSpan={6} className="text-center py-6 text-gray-400">कोई लेजर एंट्री नहीं</td></tr>
                )}
              </tbody>
            </table>
            {data && data.total > 20 && (
              <Pagination page={page} total={data.total} limit={20} onPageChange={setPage} />
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

// ── Documents Tab ──────────────────────────────────────────────

const DOC_STATUS_LABELS: Record<string, string> = { active: "सक्रिय", expired: "समाप्त", archived: "संग्रहित" }

function DocumentsTab({ qc }: { qc: ReturnType<typeof useQueryClient> }) {
  const [catFilter, setCatFilter] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [showAdd, setShowAdd] = useState(false)
  const [editDoc, setEditDoc] = useState<DocumentRegister | null>(null)

  const { data: categories } = useQuery({ queryKey: ["doc-categories"], queryFn: getDocCategories })
  const { data, isLoading } = useQuery({
    queryKey: ["inv-documents", catFilter, statusFilter, search, page],
    queryFn: () => listDocuments({ category: catFilter || undefined, status: statusFilter || undefined, search: search || undefined, page, limit: 20 }),
  })
  const { data: expiring } = useQuery({ queryKey: ["doc-expiring"], queryFn: () => getExpiringDocuments(30) })

  const deleteMut = useMutation({
    mutationFn: deleteDocument,
    onSuccess: () => { toast.success("दस्तावेज़ हटाया"); qc.invalidateQueries({ queryKey: ["inv-documents"] }) },
    onError: (err: any) => toast.error(err?.response?.data?.message || "हटाया नहीं जा सका"),
  })

  return (
    <div className="space-y-4">
      {expiring && expiring.length > 0 && (
        <Card className="border-amber-300 bg-amber-50">
          <CardContent className="p-3">
            <div className="text-sm font-medium text-amber-800 flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4" /> {expiring.length} दस्तावेज़ 30 दिन में समाप्त हो रहे हैं
            </div>
            <div className="flex flex-wrap gap-2">
              {expiring.slice(0, 5).map(d => (
                <span key={d.id} className="text-xs bg-amber-100 text-amber-800 rounded-full px-2 py-1">
                  {d.title} — {d.expiryDate ? format(new Date(d.expiryDate), "dd/MM/yyyy") : ""}
                </span>
              ))}
              {expiring.length > 5 && <span className="text-xs text-amber-600">+{expiring.length - 5} और</span>}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-wrap gap-2 items-end">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input className="pl-9" placeholder="खोजें..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
        </div>
        <Select value={catFilter} onValueChange={(v) => { setCatFilter(v === "all" ? "" : v); setPage(1) }}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="सभी श्रेणी" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">सभी श्रेणी</SelectItem>
            {categories && Object.entries(categories).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v === "all" ? "" : v); setPage(1) }}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="सभी स्थिति" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">सभी स्थिति</SelectItem>
            {Object.entries(DOC_STATUS_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button onClick={() => setShowAdd(true)} className="bg-orange-500 hover:bg-orange-600">
          <Plus className="w-4 h-4 mr-1" /> दस्तावेज़ जोड़ें
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto text-orange-400" /></div>
      ) : (
        <>
          <div className="border rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-orange-50">
                <tr>
                  <th className="text-left px-3 py-2 font-medium">नं.</th>
                  <th className="text-left px-3 py-2 font-medium">शीर्षक</th>
                  <th className="text-left px-3 py-2 font-medium">श्रेणी</th>
                  <th className="text-left px-3 py-2 font-medium">दस्तावेज़ नं.</th>
                  <th className="text-left px-3 py-2 font-medium">जारीकर्ता</th>
                  <th className="text-left px-3 py-2 font-medium">समाप्ति</th>
                  <th className="text-center px-3 py-2 font-medium">स्थिति</th>
                  <th className="text-right px-3 py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {data?.items.map(doc => (
                  <tr key={doc.id} className="border-t hover:bg-gray-50">
                    <td className="px-3 py-2 font-mono text-xs">{doc.docNumber}</td>
                    <td className="px-3 py-2 font-medium">{doc.title}</td>
                    <td className="px-3 py-2 text-xs">{categories?.[doc.category] || doc.category}</td>
                    <td className="px-3 py-2 text-xs text-gray-600">{doc.documentNumber || "—"}</td>
                    <td className="px-3 py-2 text-xs text-gray-600">{doc.issuingAuthority || "—"}</td>
                    <td className="px-3 py-2 text-xs">{doc.expiryDate ? format(new Date(doc.expiryDate), "dd/MM/yyyy") : "—"}</td>
                    <td className="px-3 py-2 text-center">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                        doc.status === "active" ? "bg-green-100 text-green-700" :
                        doc.status === "expired" ? "bg-red-100 text-red-700" :
                        "bg-gray-100 text-gray-600"
                      }`}>{DOC_STATUS_LABELS[doc.status] || doc.status}</span>
                    </td>
                    <td className="px-3 py-2 text-right">
                      <div className="flex justify-end gap-1">
                        <button className="text-gray-400 hover:text-blue-600 p-1" onClick={() => setEditDoc(doc)}><Pencil className="w-3.5 h-3.5" /></button>
                        <button className="text-gray-400 hover:text-red-600 p-1" onClick={() => { if (confirm("हटाना चाहते हैं?")) deleteMut.mutate(doc.id) }}><X className="w-3.5 h-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!data?.items.length && (
                  <tr><td colSpan={8} className="text-center py-8 text-gray-400">कोई दस्तावेज़ नहीं</td></tr>
                )}
              </tbody>
            </table>
          </div>
          {data && data.total > 20 && <Pagination page={page} total={data.total} limit={20} onPageChange={setPage} />}
        </>
      )}

      {(showAdd || editDoc) && (
        <AddEditDocDialog
          categories={categories || {}}
          doc={editDoc}
          onClose={() => { setShowAdd(false); setEditDoc(null) }}
          qc={qc}
        />
      )}
    </div>
  )
}

function AddEditDocDialog({ categories, doc, onClose, qc }: { categories: Record<string, string>; doc: DocumentRegister | null; onClose: () => void; qc: ReturnType<typeof useQueryClient> }) {
  const [title, setTitle] = useState(doc?.title || "")
  const [category, setCategory] = useState(doc?.category || "")
  const [documentNumber, setDocumentNumber] = useState(doc?.documentNumber || "")
  const [issuingAuthority, setIssuingAuthority] = useState(doc?.issuingAuthority || "")
  const [issueDate, setIssueDate] = useState(doc?.issueDate?.split("T")[0] || "")
  const [expiryDate, setExpiryDate] = useState(doc?.expiryDate?.split("T")[0] || "")
  const [reminderDays, setReminderDays] = useState(doc?.reminderDays?.toString() || "30")
  const [description, setDescription] = useState(doc?.description || "")
  const [note, setNote] = useState(doc?.note || "")

  const mutation = useMutation({
    mutationFn: () => {
      const payload: any = { title, category, documentNumber: documentNumber || undefined, issuingAuthority: issuingAuthority || undefined, issueDate: issueDate || undefined, expiryDate: expiryDate || undefined, reminderDays: reminderDays ? parseInt(reminderDays) : undefined, description: description || undefined, note: note || undefined }
      return doc ? updateDocument(doc.id, payload) : createDocument(payload)
    },
    onSuccess: () => { toast.success(doc ? "अपडेट हो गया" : "दस्तावेज़ जोड़ा गया"); qc.invalidateQueries({ queryKey: ["inv-documents"] }); qc.invalidateQueries({ queryKey: ["doc-expiring"] }); onClose() },
    onError: (err: any) => toast.error(err?.response?.data?.message || "सहेजा नहीं जा सका"),
  })

  return (
    <Dialog open onOpenChange={() => onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-orange-700">{doc ? "दस्तावेज़ संपादित करें" : "नया दस्तावेज़"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>शीर्षक *</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <Label>श्रेणी *</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger><SelectValue placeholder="चुनें" /></SelectTrigger>
              <SelectContent>
                {Object.entries(categories).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>दस्तावेज़ नं.</Label><Input value={documentNumber} onChange={(e) => setDocumentNumber(e.target.value)} /></div>
            <div><Label>जारीकर्ता</Label><Input value={issuingAuthority} onChange={(e) => setIssuingAuthority(e.target.value)} /></div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><Label>जारी तिथि</Label><Input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} /></div>
            <div><Label>समाप्ति तिथि</Label><Input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} /></div>
            <div><Label>रिमाइंडर (दिन)</Label><Input type="number" value={reminderDays} onChange={(e) => setReminderDays(e.target.value)} /></div>
          </div>
          <div><Label>विवरण</Label><Input value={description} onChange={(e) => setDescription(e.target.value)} /></div>
          <div><Label>नोट</Label><Input value={note} onChange={(e) => setNote(e.target.value)} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>रद्द करें</Button>
          <Button className="bg-orange-500 hover:bg-orange-600" disabled={!title || !category || mutation.isPending} onClick={() => mutation.mutate()}>
            {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : null}
            {doc ? "अपडेट" : "जोड़ें"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── RBAC Tab ───────────────────────────────────────────────────

const ROLE_LABELS: Record<string, string> = {
  viewer: "दर्शक",
  operator: "ऑपरेटर",
  verifier: "सत्यापनकर्ता",
  approver: "स्वीकृतिकर्ता",
  admin: "व्यवस्थापक",
}

const ROLE_COLORS: Record<string, string> = {
  viewer: "bg-gray-100 text-gray-700",
  operator: "bg-blue-100 text-blue-700",
  verifier: "bg-purple-100 text-purple-700",
  approver: "bg-emerald-100 text-emerald-700",
  admin: "bg-orange-100 text-orange-700",
}

function RBACTab({ qc }: { qc: ReturnType<typeof useQueryClient> }) {
  const { data: users, isLoading } = useQuery({ queryKey: ["inv-rbac-users"], queryFn: getInventoryUsers })

  const roleMut = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: string | null }) => setInventoryRole(userId, role),
    onSuccess: () => { toast.success("भूमिका अपडेट हो गई"); qc.invalidateQueries({ queryKey: ["inv-rbac-users"] }) },
    onError: (err: any) => toast.error(err?.response?.data?.message || "अपडेट नहीं हुआ"),
  })

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium text-gray-600 flex items-center gap-2">
        <Users className="w-4 h-4 text-orange-500" /> इन्वेंटरी भूमिका प्रबंधन
      </h3>

      <div className="flex flex-wrap gap-3 mb-4">
        {Object.entries(ROLE_LABELS).map(([k, v]) => (
          <div key={k} className={`text-xs px-2 py-1 rounded-full ${ROLE_COLORS[k]}`}>
            {v}
          </div>
        ))}
      </div>

      {isLoading ? (
        <div className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto text-orange-400" /></div>
      ) : !users?.length ? (
        <Card className="border-gray-200">
          <CardContent className="p-6 text-center">
            <p className="text-gray-500">कोई इन्वेंटरी उपयोगकर्ता नहीं</p>
          </CardContent>
        </Card>
      ) : (
        <div className="border rounded-lg overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-orange-50">
              <tr>
                <th className="text-left px-3 py-2 font-medium">नाम</th>
                <th className="text-left px-3 py-2 font-medium">ईमेल</th>
                <th className="text-center px-3 py-2 font-medium">वर्तमान भूमिका</th>
                <th className="text-center px-3 py-2 font-medium">बदलें</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} className="border-t hover:bg-gray-50">
                  <td className="px-3 py-2 font-medium">{u.fullName}</td>
                  <td className="px-3 py-2 text-gray-600 text-xs">{u.email}</td>
                  <td className="px-3 py-2 text-center">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${ROLE_COLORS[u.inventoryRole || ""] || "bg-gray-100 text-gray-500"}`}>
                      {u.inventoryRole ? (ROLE_LABELS[u.inventoryRole] || u.inventoryRole) : "कोई नहीं"}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-center">
                    <Select value={u.inventoryRole || ""} onValueChange={(v) => roleMut.mutate({ userId: u.id, role: v === "none" ? null : v })}>
                      <SelectTrigger className="w-[140px] h-7 text-xs mx-auto"><SelectValue placeholder="चुनें" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">हटाएँ</SelectItem>
                        {Object.entries(ROLE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
