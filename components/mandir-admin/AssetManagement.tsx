"use client"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import {
  Plus, Search, Loader2, Trash2, ChevronLeft, ChevronRight,
  ShieldCheck, Wrench, Eye, ArrowLeft, Package,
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
  getAssetConfig, listAssets, createAsset, deleteAsset, getAsset,
  addMaintenance, verifyAsset,
  type Asset, type AssetConfig, type AssetStatus,
} from "@/data-hooks/requests/asset"

const STATUS_COLORS: Record<AssetStatus, string> = {
  ACTIVE: "bg-green-100 text-green-700",
  UNDER_MAINTENANCE: "bg-yellow-100 text-yellow-700",
  DAMAGED: "bg-red-100 text-red-700",
  DISPOSED: "bg-gray-200 text-gray-600",
  TRANSFERRED: "bg-blue-100 text-blue-700",
}

export default function AssetManagement() {
  const [detailId, setDetailId] = useState<string | null>(null)
  const qc = useQueryClient()
  const { data: config } = useQuery({ queryKey: ["asset-config"], queryFn: getAssetConfig })

  if (detailId && config) {
    return <AssetDetail id={detailId} config={config} onBack={() => setDetailId(null)} qc={qc} />
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-orange-700">संपत्ति रजिस्टर (Asset Register)</h1>
      {config && <AssetListView config={config} qc={qc} onSelect={setDetailId} />}
    </div>
  )
}

// ── Asset List ───────────────────────────────────────────────────

function AssetListView({ config, qc, onSelect }: { config: AssetConfig; qc: ReturnType<typeof useQueryClient>; onSelect: (id: string) => void }) {
  const [search, setSearch] = useState("")
  const [catFilter, setCatFilter] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [page, setPage] = useState(1)
  const [showAdd, setShowAdd] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ["assets", search, catFilter, statusFilter, page],
    queryFn: () => listAssets({ search: search || undefined, category: catFilter || undefined, status: statusFilter || undefined, page, limit: 20 }),
  })

  const delMut = useMutation({
    mutationFn: deleteAsset,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["assets"] }),
  })

  return (
    <>
      <div className="flex flex-wrap gap-2 items-end">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="संपत्ति खोजें..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="pl-9"
          />
        </div>
        <Select value={catFilter} onValueChange={(v) => { setCatFilter(v === "all" ? "" : v); setPage(1) }}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="सभी श्रेणी" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">सभी श्रेणी</SelectItem>
            {Object.entries(config.categories).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v === "all" ? "" : v); setPage(1) }}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="सभी स्थिति" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">सभी स्थिति</SelectItem>
            {Object.entries(config.statuses).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button onClick={() => setShowAdd(true)} className="bg-orange-500 hover:bg-orange-600">
          <Plus className="w-4 h-4 mr-1" /> नई संपत्ति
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
                  <th className="text-left px-3 py-2 font-medium">कोड</th>
                  <th className="text-left px-3 py-2 font-medium">नाम</th>
                  <th className="text-left px-3 py-2 font-medium">श्रेणी</th>
                  <th className="text-left px-3 py-2 font-medium">स्थिति</th>
                  <th className="text-left px-3 py-2 font-medium">जिम्मेदार</th>
                  <th className="text-right px-3 py-2 font-medium">मूल्य (₹)</th>
                  <th className="text-left px-3 py-2 font-medium">अंतिम सत्यापन</th>
                  <th className="text-right px-3 py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {data?.assets.map((asset) => (
                  <tr key={asset.id} className="border-t hover:bg-gray-50 cursor-pointer" onClick={() => onSelect(asset.id)}>
                    <td className="px-3 py-2 font-mono text-xs">{asset.assetCode}</td>
                    <td className="px-3 py-2 font-medium">{asset.name}</td>
                    <td className="px-3 py-2 text-gray-600">{config.categories[asset.category] || asset.category}</td>
                    <td className="px-3 py-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[asset.status] || "bg-gray-100 text-gray-700"}`}>
                        {config.statuses[asset.status] || asset.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-gray-600">{asset.custodian || "—"}</td>
                    <td className="px-3 py-2 text-right">{asset.currentValue ? `₹${asset.currentValue.toLocaleString()}` : "—"}</td>
                    <td className="px-3 py-2 text-gray-600">{asset.lastVerifiedAt ? format(new Date(asset.lastVerifiedAt), "dd/MM/yyyy") : "—"}</td>
                    <td className="px-3 py-2 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex gap-1 justify-end">
                        <Button size="sm" variant="ghost" className="text-orange-500 h-7" onClick={() => onSelect(asset.id)}>
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
                        <Button size="sm" variant="ghost" className="text-red-500 h-7" onClick={() => delMut.mutate(asset.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!data?.assets.length && (
                  <tr><td colSpan={8} className="text-center py-8 text-gray-400">कोई संपत्ति नहीं मिली</td></tr>
                )}
              </tbody>
            </table>
          </div>
          {data && data.total > 20 && (
            <Pagination page={page} total={data.total} limit={20} onPageChange={setPage} />
          )}
        </>
      )}

      {showAdd && <AddAssetDialog config={config} onClose={() => setShowAdd(false)} qc={qc} />}
    </>
  )
}

// ── Add Asset Dialog ─────────────────────────────────────────────

function AddAssetDialog({ config, onClose, qc }: { config: AssetConfig; onClose: () => void; qc: ReturnType<typeof useQueryClient> }) {
  const [form, setForm] = useState({
    name: "", category: "other", description: "",
    purchaseValue: "", currentValue: "", custodian: "",
    vendorName: "", invoiceNumber: "", warrantyExpiry: "",
    condition: "good", note: "",
  })

  const mut = useMutation({
    mutationFn: (payload: Record<string, unknown>) => createAsset(payload),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["assets"] }); onClose() },
  })

  const handleSubmit = () => {
    mut.mutate({
      name: form.name,
      category: form.category,
      description: form.description || undefined,
      purchaseValue: form.purchaseValue ? Number(form.purchaseValue) : undefined,
      currentValue: form.currentValue ? Number(form.currentValue) : undefined,
      custodian: form.custodian || undefined,
      vendorName: form.vendorName || undefined,
      invoiceNumber: form.invoiceNumber || undefined,
      warrantyExpiry: form.warrantyExpiry || undefined,
      condition: form.condition,
      note: form.note || undefined,
    })
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>नई संपत्ति जोड़ें</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>नाम *</Label>
            <Input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="जैसे: जनरेटर, AC, मूर्ति" />
          </div>
          <div>
            <Label>श्रेणी *</Label>
            <Select value={form.category} onValueChange={(v) => setForm((p) => ({ ...p, category: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(config.categories).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>विवरण</Label>
            <Input value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>खरीद मूल्य (₹)</Label>
              <Input type="number" min={0} value={form.purchaseValue} onChange={(e) => setForm((p) => ({ ...p, purchaseValue: e.target.value }))} />
            </div>
            <div>
              <Label>वर्तमान मूल्य (₹)</Label>
              <Input type="number" min={0} value={form.currentValue} onChange={(e) => setForm((p) => ({ ...p, currentValue: e.target.value }))} />
            </div>
          </div>
          <div>
            <Label>जिम्मेदार व्यक्ति</Label>
            <Input value={form.custodian} onChange={(e) => setForm((p) => ({ ...p, custodian: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>विक्रेता</Label>
              <Input value={form.vendorName} onChange={(e) => setForm((p) => ({ ...p, vendorName: e.target.value }))} />
            </div>
            <div>
              <Label>इनवॉइस नंबर</Label>
              <Input value={form.invoiceNumber} onChange={(e) => setForm((p) => ({ ...p, invoiceNumber: e.target.value }))} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>वारंटी समाप्ति</Label>
              <Input type="date" value={form.warrantyExpiry} onChange={(e) => setForm((p) => ({ ...p, warrantyExpiry: e.target.value }))} />
            </div>
            <div>
              <Label>कंडीशन</Label>
              <Select value={form.condition} onValueChange={(v) => setForm((p) => ({ ...p, condition: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="new">नया</SelectItem>
                  <SelectItem value="good">अच्छा</SelectItem>
                  <SelectItem value="fair">ठीक</SelectItem>
                  <SelectItem value="poor">खराब</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label>नोट</Label>
            <Input value={form.note} onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>रद्द करें</Button>
          <Button onClick={handleSubmit} disabled={!form.name.trim() || mut.isPending} className="bg-orange-500 hover:bg-orange-600">
            {mut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "जोड़ें"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Asset Detail View ────────────────────────────────────────────

function AssetDetail({ id, config, onBack, qc }: { id: string; config: AssetConfig; onBack: () => void; qc: ReturnType<typeof useQueryClient> }) {
  const [showMaintenance, setShowMaintenance] = useState(false)

  const { data: asset, isLoading } = useQuery({
    queryKey: ["asset-detail", id],
    queryFn: () => getAsset(id),
  })

  const verifyMut = useMutation({
    mutationFn: () => verifyAsset(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["asset-detail", id] })
      qc.invalidateQueries({ queryKey: ["assets"] })
    },
  })

  if (isLoading || !asset) {
    return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-orange-500" /></div>
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-1" /> वापस
        </Button>
        <h1 className="text-xl font-bold text-orange-700">{asset.name}</h1>
        <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLORS[asset.status]}`}>
          {config.statuses[asset.status]}
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="p-4 space-y-2 text-sm">
            <h3 className="font-semibold text-orange-600 mb-3">मूल जानकारी</h3>
            <InfoRow label="कोड" value={asset.assetCode} />
            <InfoRow label="श्रेणी" value={config.categories[asset.category] || asset.category} />
            <InfoRow label="विवरण" value={asset.description} />
            <InfoRow label="कंडीशन" value={asset.condition} />
            <InfoRow label="जिम्मेदार" value={asset.custodian} />
            <InfoRow label="नोट" value={asset.note} />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-2 text-sm">
            <h3 className="font-semibold text-orange-600 mb-3">वित्तीय / खरीद</h3>
            <InfoRow label="खरीद मूल्य" value={asset.purchaseValue ? `₹${asset.purchaseValue.toLocaleString()}` : null} />
            <InfoRow label="वर्तमान मूल्य" value={asset.currentValue ? `₹${asset.currentValue.toLocaleString()}` : null} />
            <InfoRow label="विक्रेता" value={asset.vendorName} />
            <InfoRow label="इनवॉइस" value={asset.invoiceNumber} />
            <InfoRow label="वारंटी समाप्ति" value={asset.warrantyExpiry ? format(new Date(asset.warrantyExpiry), "dd/MM/yyyy") : null} />
            <InfoRow label="खरीद तिथि" value={asset.purchaseDate ? format(new Date(asset.purchaseDate), "dd/MM/yyyy") : null} />
          </CardContent>
        </Card>
      </div>

      <div className="flex gap-2">
        <Button onClick={() => verifyMut.mutate()} disabled={verifyMut.isPending} className="bg-green-600 hover:bg-green-700">
          {verifyMut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><ShieldCheck className="w-4 h-4 mr-1" /> सत्यापित करें</>}
        </Button>
        <Button onClick={() => setShowMaintenance(true)} variant="outline" className="border-orange-300 text-orange-600 hover:bg-orange-50">
          <Wrench className="w-4 h-4 mr-1" /> रखरखाव जोड़ें
        </Button>
      </div>

      {asset.lastVerifiedAt && (
        <p className="text-xs text-gray-500">
          अंतिम सत्यापन: {format(new Date(asset.lastVerifiedAt), "dd/MM/yyyy HH:mm")}
          {asset.lastVerifiedBy && ` — ${asset.lastVerifiedBy}`}
        </p>
      )}

      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1">
          <Wrench className="w-4 h-4" /> रखरखाव लॉग ({asset.maintenanceLogs?.length || 0})
        </h3>
        {asset.maintenanceLogs?.length ? (
          <div className="border rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-orange-50">
                <tr>
                  <th className="text-left px-3 py-2 font-medium">तिथि</th>
                  <th className="text-left px-3 py-2 font-medium">प्रकार</th>
                  <th className="text-left px-3 py-2 font-medium">विवरण</th>
                  <th className="text-right px-3 py-2 font-medium">लागत</th>
                  <th className="text-left px-3 py-2 font-medium">विक्रेता</th>
                  <th className="text-left px-3 py-2 font-medium">अगली तिथि</th>
                </tr>
              </thead>
              <tbody>
                {asset.maintenanceLogs.map((log) => (
                  <tr key={log.id} className="border-t hover:bg-gray-50">
                    <td className="px-3 py-2 text-gray-600">{format(new Date(log.maintenanceDate), "dd/MM/yyyy")}</td>
                    <td className="px-3 py-2">
                      <span className="text-xs px-2 py-0.5 rounded-full bg-orange-100 text-orange-700">
                        {config.maintenanceTypes[log.type] || log.type}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-gray-600">{log.description || "—"}</td>
                    <td className="px-3 py-2 text-right">{log.cost ? `₹${log.cost.toLocaleString()}` : "—"}</td>
                    <td className="px-3 py-2 text-gray-600">{log.vendorName || "—"}</td>
                    <td className="px-3 py-2 text-gray-600">{log.nextDueDate ? format(new Date(log.nextDueDate), "dd/MM/yyyy") : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-gray-400 py-4 text-center">कोई रखरखाव रिकॉर्ड नहीं</p>
        )}
      </div>

      {showMaintenance && (
        <AddMaintenanceDialog
          assetId={id}
          config={config}
          onClose={() => setShowMaintenance(false)}
          qc={qc}
        />
      )}
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="flex justify-between">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-right">{value || "—"}</span>
    </div>
  )
}

// ── Add Maintenance Dialog ───────────────────────────────────────

function AddMaintenanceDialog({ assetId, config, onClose, qc }: { assetId: string; config: AssetConfig; onClose: () => void; qc: ReturnType<typeof useQueryClient> }) {
  const [form, setForm] = useState({
    type: "repair", description: "", cost: "", vendorName: "", nextDueDate: "",
  })

  const mut = useMutation({
    mutationFn: (payload: { type: string; description?: string; cost?: number; vendorName?: string; nextDueDate?: string }) => addMaintenance(assetId, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["asset-detail", assetId] })
      onClose()
    },
  })

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>रखरखाव जोड़ें</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>प्रकार *</Label>
            <Select value={form.type} onValueChange={(v) => setForm((p) => ({ ...p, type: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(config.maintenanceTypes).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>विवरण</Label>
            <Input value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
          </div>
          <div>
            <Label>लागत (₹)</Label>
            <Input type="number" min={0} value={form.cost} onChange={(e) => setForm((p) => ({ ...p, cost: e.target.value }))} />
          </div>
          <div>
            <Label>विक्रेता</Label>
            <Input value={form.vendorName} onChange={(e) => setForm((p) => ({ ...p, vendorName: e.target.value }))} />
          </div>
          <div>
            <Label>अगली रखरखाव तिथि</Label>
            <Input type="date" value={form.nextDueDate} onChange={(e) => setForm((p) => ({ ...p, nextDueDate: e.target.value }))} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>रद्द करें</Button>
          <Button
            onClick={() => mut.mutate({
              type: form.type,
              description: form.description || undefined,
              cost: form.cost ? Number(form.cost) : undefined,
              vendorName: form.vendorName || undefined,
              nextDueDate: form.nextDueDate || undefined,
            })}
            disabled={mut.isPending}
            className="bg-orange-500 hover:bg-orange-600"
          >
            {mut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "सेव करें"}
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
