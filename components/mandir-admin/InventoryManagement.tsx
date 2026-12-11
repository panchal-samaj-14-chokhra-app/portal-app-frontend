"use client"

import { useState, useCallback } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import {
  Plus, Search, Package, MapPin, ArrowDownToLine, ArrowUpFromLine,
  Loader2, Trash2, Pencil, X, ChevronLeft, ChevronRight, Camera, ImageIcon,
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
  getInventoryConfig, listItems, createItem, deleteItem,
  listLocations, createLocation, deleteLocation,
  listLocationsWithSummary, getLocationDetail,
  listInward, createInward, deleteInward, uploadInwardPhoto,
  listOutward, createOutward, deleteOutward,
  type ItemMaster, type InventoryConfig, type StorageLocation,
  type LocationWithSummary, type LocationDetail,
  type ItemCategory, type SourceType,
} from "@/data-hooks/requests/inventory"

type Tab = "items" | "inward" | "outward" | "locations"

const TAB_LABELS: Record<Tab, { label: string; icon: typeof Package }> = {
  items: { label: "आइटम मास्टर", icon: Package },
  inward: { label: "स्टॉक इन", icon: ArrowDownToLine },
  outward: { label: "स्टॉक आउट", icon: ArrowUpFromLine },
  locations: { label: "स्टोरेज", icon: MapPin },
}

export default function InventoryManagement() {
  const [tab, setTab] = useState<Tab>("items")
  const qc = useQueryClient()

  const { data: config } = useQuery({ queryKey: ["inv-config"], queryFn: getInventoryConfig })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-orange-700">Inventory Management</h1>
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

      {tab === "items" && config && <ItemMasterTab config={config} qc={qc} />}
      {tab === "inward" && config && <InwardTab config={config} qc={qc} />}
      {tab === "outward" && config && <OutwardTab config={config} qc={qc} />}
      {tab === "locations" && <LocationsTab qc={qc} />}
    </div>
  )
}

// ── Item Master Tab ──────────────────────────────────────────────

function ItemMasterTab({ config, qc }: { config: InventoryConfig; qc: ReturnType<typeof useQueryClient> }) {
  const [search, setSearch] = useState("")
  const [catFilter, setCatFilter] = useState("")
  const [page, setPage] = useState(1)
  const [showAdd, setShowAdd] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ["inv-items", search, catFilter, page],
    queryFn: () => listItems({ search: search || undefined, category: catFilter || undefined, page, limit: 20 }),
  })

  const delMut = useMutation({
    mutationFn: deleteItem,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["inv-items"] }),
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
          <SelectTrigger className="w-[180px]"><SelectValue placeholder="सभी श्रेणी" /></SelectTrigger>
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
                      <Button size="sm" variant="ghost" className="text-red-500 h-7" onClick={() => delMut.mutate(item.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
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
    </>
  )
}

function AddItemDialog({ config, onClose, qc }: { config: InventoryConfig; onClose: () => void; qc: ReturnType<typeof useQueryClient> }) {
  const [form, setForm] = useState({ name: "", category: "CONSUMABLE" as ItemCategory, unit: "pcs", description: "", isDurable: false })
  const mut = useMutation({
    mutationFn: createItem,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["inv-items"] }); onClose() },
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
  const [page, setPage] = useState(1)
  const [showAdd, setShowAdd] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ["inv-inward", sourceFilter, page],
    queryFn: () => listInward({ sourceType: sourceFilter || undefined, page, limit: 20 }),
  })

  const delMut = useMutation({
    mutationFn: deleteInward,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["inv-inward"] }),
  })

  return (
    <>
      <div className="flex flex-wrap gap-2 items-end">
        <Select value={sourceFilter} onValueChange={(v) => { setSourceFilter(v === "all" ? "" : v); setPage(1) }}>
          <SelectTrigger className="w-[200px]"><SelectValue placeholder="सभी स्रोत" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">सभी स्रोत</SelectItem>
            {Object.entries(config.sourceTypes).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button onClick={() => setShowAdd(true)} className="bg-orange-500 hover:bg-orange-600">
          <Plus className="w-4 h-4 mr-1" /> नया इनवर्ड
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
                  <th className="text-left px-3 py-2 font-medium">इनवर्ड नं.</th>
                  <th className="text-center px-3 py-2 font-medium w-10">फोटो</th>
                  <th className="text-left px-3 py-2 font-medium">आइटम</th>
                  <th className="text-left px-3 py-2 font-medium">स्रोत</th>
                  <th className="text-right px-3 py-2 font-medium">मात्रा</th>
                  <th className="text-right px-3 py-2 font-medium">मूल्य</th>
                  <th className="text-left px-3 py-2 font-medium">स्थान</th>
                  <th className="text-left px-3 py-2 font-medium">तिथि</th>
                  <th className="text-right px-3 py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {data?.items.map((inv) => (
                  <tr key={inv.id} className="border-t hover:bg-gray-50">
                    <td className="px-3 py-2 font-mono text-xs">{inv.inwardNumber}</td>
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
                    <td className="px-3 py-2 text-right">{inv.totalValue ? `₹${inv.totalValue.toLocaleString()}` : "—"}</td>
                    <td className="px-3 py-2 text-gray-600">{inv.location?.name || "—"}</td>
                    <td className="px-3 py-2 text-gray-600">{format(new Date(inv.receivedDate), "dd/MM/yyyy")}</td>
                    <td className="px-3 py-2 text-right">
                      <Button size="sm" variant="ghost" className="text-red-500 h-7" onClick={() => delMut.mutate(inv.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
                {!data?.items.length && (
                  <tr><td colSpan={8} className="text-center py-8 text-gray-400">कोई इनवर्ड रिकॉर्ड नहीं</td></tr>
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
    </>
  )
}

function AddInwardDialog({ config, onClose, qc }: { config: InventoryConfig; onClose: () => void; qc: ReturnType<typeof useQueryClient> }) {
  const [form, setForm] = useState({
    itemId: "", sourceType: "OPENING_STOCK" as SourceType, quantity: 1,
    unitPrice: 0, weight: "", weightUnit: "", purity: "", locationId: "", custodian: "", note: "",
  })
  const [photo, setPhoto] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)

  const { data: items } = useQuery({ queryKey: ["inv-items-all"], queryFn: () => listItems({ limit: 500 }) })
  const { data: locations } = useQuery({ queryKey: ["inv-locations"], queryFn: listLocations })

  const mut = useMutation({
    mutationFn: createInward,
    onSuccess: async (data) => {
      if (photo && data?.id) {
        try { await uploadInwardPhoto(data.id, photo) } catch {}
      }
      qc.invalidateQueries({ queryKey: ["inv-inward"] })
      onClose()
    },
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
        <DialogHeader><DialogTitle>नया स्टॉक इनवर्ड</DialogTitle></DialogHeader>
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
          <div>
            <Label>स्रोत *</Label>
            <Select value={form.sourceType} onValueChange={(v) => setForm((p) => ({ ...p, sourceType: v as SourceType }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(config.sourceTypes).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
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
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label>वजन</Label>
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
              <Label>शुद्धता</Label>
              <Input placeholder="22K, 24K..." value={form.purity} onChange={(e) => setForm((p) => ({ ...p, purity: e.target.value }))} />
            </div>
          </div>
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
            <Label>नोट</Label>
            <Input value={form.note} onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>रद्द करें</Button>
          <Button
            onClick={() => mut.mutate({
              ...form,
              totalValue,
              weight: form.weight ? Number(form.weight) : undefined,
              weightUnit: form.weightUnit || undefined,
              purity: form.purity || undefined,
              locationId: form.locationId || undefined,
              custodian: form.custodian || undefined,
              note: form.note || undefined,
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
  const [showAdd, setShowAdd] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ["inv-outward", page],
    queryFn: () => listOutward({ page, limit: 20 }),
  })

  const delMut = useMutation({
    mutationFn: deleteOutward,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["inv-outward"] }),
  })

  return (
    <>
      <div className="flex justify-end">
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
                <th className="text-left px-3 py-2 font-medium">तिथि</th>
                <th className="text-right px-3 py-2 font-medium"></th>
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
                  <td className="px-3 py-2 text-gray-600">{format(new Date(out.outwardDate), "dd/MM/yyyy")}</td>
                  <td className="px-3 py-2 text-right">
                    <Button size="sm" variant="ghost" className="text-red-500 h-7" onClick={() => delMut.mutate(out.id)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </td>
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
  const [form, setForm] = useState({ itemId: "", quantity: 1, purpose: "consumed", issuedTo: "", note: "" })
  const { data: items } = useQuery({ queryKey: ["inv-items-all"], queryFn: () => listItems({ limit: 500 }) })

  const mut = useMutation({
    mutationFn: createOutward,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["inv-outward"] }); onClose() },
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
                {items?.items.map((i) => <SelectItem key={i.id} value={i.id}>{i.name}</SelectItem>)}
              </SelectContent>
            </Select>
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
            <Label>नोट</Label>
            <Input value={form.note} onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>रद्द करें</Button>
          <Button
            onClick={() => mut.mutate({ ...form, issuedTo: form.issuedTo || undefined, note: form.note || undefined })}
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

  const delMut = useMutation({
    mutationFn: deleteLocation,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["inv-locations-summary"] }); qc.invalidateQueries({ queryKey: ["inv-locations"] }) },
  })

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
                    {loc.description && <p className="text-xs text-gray-400 mt-0.5 ml-8">{loc.description}</p>}
                    <div className="mt-2 ml-8 flex flex-wrap gap-2">
                      <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">{loc.entryCount} एंट्री</span>
                      <span className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded-full">मात्रा: {loc.totalQty}</span>
                      {loc.totalValue > 0 && <span className="text-xs bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full">₹{loc.totalValue.toLocaleString()}</span>}
                    </div>
                    {loc.entryCount === 0 && <p className="text-xs text-gray-400 mt-2 ml-8 italic">खाली — कोई आइटम नहीं</p>}
                  </div>
                  <Button size="sm" variant="ghost" className="text-red-500 h-7" onClick={(e) => { e.stopPropagation(); delMut.mutate(loc.id) }}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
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
  const [form, setForm] = useState({ name: "", type: "", description: "" })
  const mut = useMutation({
    mutationFn: createLocation,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["inv-locations-summary"] }); qc.invalidateQueries({ queryKey: ["inv-locations"] }); onClose() },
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
          <div><Label>विवरण</Label><Input value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} placeholder="इस स्थान के बारे में जानकारी" /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>रद्द करें</Button>
          <Button onClick={() => mut.mutate(form)} disabled={!form.name.trim() || mut.isPending} className="bg-orange-500 hover:bg-orange-600">
            {mut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "जोड़ें"}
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
