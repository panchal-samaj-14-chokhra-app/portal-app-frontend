"use client"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { format, isPast, differenceInDays } from "date-fns"
import {
  Plus, Search, FileText, AlertTriangle, Clock,
  Loader2, Trash2, ChevronLeft, ChevronRight, Upload, Paperclip,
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
  getDocConfig, listDocuments, createDocument, deleteDocument, getExpiringSoon, uploadDocumentFile,
  type Document, type DocConfig,
} from "@/data-hooks/requests/document"

export default function DocumentManagement() {
  const qc = useQueryClient()
  const [search, setSearch] = useState("")
  const [catFilter, setCatFilter] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [page, setPage] = useState(1)
  const [showAdd, setShowAdd] = useState(false)

  const { data: config } = useQuery({ queryKey: ["doc-config"], queryFn: getDocConfig })
  const { data: expiring } = useQuery({ queryKey: ["doc-expiring"], queryFn: () => getExpiringSoon(30) })

  const { data, isLoading } = useQuery({
    queryKey: ["doc-list", search, catFilter, statusFilter, page],
    queryFn: () => listDocuments({
      search: search || undefined,
      category: catFilter || undefined,
      status: statusFilter || undefined,
      page,
      limit: 20,
    }),
  })

  const delMut = useMutation({
    mutationFn: deleteDocument,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["doc-list"] })
      qc.invalidateQueries({ queryKey: ["doc-expiring"] })
    },
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-orange-700">दस्तावेज़ रजिस्टर</h1>
      </div>

      {expiring && expiring.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-red-600 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" />
            समाप्ति निकट ({expiring.length} दस्तावेज़)
          </h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {expiring.slice(0, 6).map((doc) => (
              <ExpiryCard key={doc.id} doc={doc} config={config} />
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 items-end">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="दस्तावेज़ खोजें..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="pl-9"
          />
        </div>
        {config && (
          <>
            <Select value={catFilter} onValueChange={(v) => { setCatFilter(v === "all" ? "" : v); setPage(1) }}>
              <SelectTrigger className="w-full sm:w-[180px]"><SelectValue placeholder="सभी श्रेणी" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">सभी श्रेणी</SelectItem>
                {Object.entries(config.categories).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v === "all" ? "" : v); setPage(1) }}>
              <SelectTrigger className="w-full sm:w-[160px]"><SelectValue placeholder="सभी स्थिति" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">सभी स्थिति</SelectItem>
                {Object.entries(config.statuses).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        )}
        <Button onClick={() => setShowAdd(true)} className="bg-orange-500 hover:bg-orange-600">
          <Plus className="w-4 h-4 mr-1" /> नया दस्तावेज़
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
                  <th className="text-left px-3 py-2 font-medium">दस्तावेज़ नं.</th>
                  <th className="text-left px-3 py-2 font-medium">शीर्षक</th>
                  <th className="text-left px-3 py-2 font-medium">श्रेणी</th>
                  <th className="text-left px-3 py-2 font-medium">स्थिति</th>
                  <th className="text-left px-3 py-2 font-medium">जारीकर्ता</th>
                  <th className="text-left px-3 py-2 font-medium">जारी तिथि</th>
                  <th className="text-left px-3 py-2 font-medium">समाप्ति तिथि</th>
                  <th className="text-left px-3 py-2 font-medium">जिम्मेदार</th>
                  <th className="text-center px-3 py-2 font-medium">फाइल</th>
                  <th className="text-right px-3 py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {data?.docs.map((doc) => (
                  <tr key={doc.id} className="border-t hover:bg-gray-50">
                    <td className="px-3 py-2 font-mono text-xs">{doc.docNumber}</td>
                    <td className="px-3 py-2 font-medium">{doc.title}</td>
                    <td className="px-3 py-2 text-gray-600">{config?.categories[doc.category] || doc.category}</td>
                    <td className="px-3 py-2">
                      <StatusBadge status={doc.status} config={config} />
                    </td>
                    <td className="px-3 py-2 text-gray-600">{doc.issuedBy || "—"}</td>
                    <td className="px-3 py-2 text-gray-600">
                      {doc.issuedDate ? format(new Date(doc.issuedDate), "dd/MM/yyyy") : "—"}
                    </td>
                    <td className="px-3 py-2">
                      <ExpiryLabel date={doc.expiryDate} />
                    </td>
                    <td className="px-3 py-2 text-gray-600">{doc.owner || "—"}</td>
                    <td className="px-3 py-2 text-center">
                      {doc.fileUrl ? (
                        <a href={doc.fileUrl} target="_blank" rel="noopener noreferrer" title="फाइल देखें">
                          <Paperclip className="w-4 h-4 text-orange-500 mx-auto" />
                        </a>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <Button size="sm" variant="ghost" className="text-red-500 h-7" onClick={() => delMut.mutate(doc.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
                {!data?.docs.length && (
                  <tr><td colSpan={10} className="text-center py-8 text-gray-400">कोई दस्तावेज़ नहीं मिला</td></tr>
                )}
              </tbody>
            </table>
          </div>
          {data && data.total > 20 && (
            <Pagination page={page} total={data.total} limit={20} onPageChange={setPage} />
          )}
        </>
      )}

      {showAdd && config && (
        <AddDocumentDialog config={config} onClose={() => setShowAdd(false)} qc={qc} />
      )}
    </div>
  )
}

function ExpiryCard({ doc, config }: { doc: Document; config?: DocConfig }) {
  const expiry = doc.expiryDate ? new Date(doc.expiryDate) : null
  const daysLeft = expiry ? differenceInDays(expiry, new Date()) : null
  const isExpired = expiry ? isPast(expiry) : false

  return (
    <Card className={`border-l-4 ${isExpired ? "border-l-red-500 bg-red-50/50" : "border-l-amber-500 bg-amber-50/50"}`}>
      <CardContent className="p-3">
        <div className="flex items-start justify-between">
          <div className="min-w-0">
            <p className="font-medium text-sm truncate">{doc.title}</p>
            <p className="text-xs text-gray-500">{doc.docNumber}</p>
            <p className="text-xs text-gray-500 mt-0.5">{config?.categories[doc.category] || doc.category}</p>
          </div>
          <div className={`text-xs font-semibold px-2 py-1 rounded-full whitespace-nowrap ${
            isExpired ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"
          }`}>
            <Clock className="w-3 h-3 inline mr-1" />
            {isExpired ? "समाप्त" : `${daysLeft} दिन शेष`}
          </div>
        </div>
        {expiry && (
          <p className="text-xs text-gray-500 mt-1">
            समाप्ति: {format(expiry, "dd/MM/yyyy")}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

function StatusBadge({ status, config }: { status: string; config?: DocConfig }) {
  const colorMap: Record<string, string> = {
    ACTIVE: "bg-green-100 text-green-700",
    EXPIRED: "bg-red-100 text-red-700",
    REVOKED: "bg-gray-100 text-gray-700",
    PENDING_RENEWAL: "bg-amber-100 text-amber-700",
    ARCHIVED: "bg-blue-100 text-blue-700",
  }
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full ${colorMap[status] || "bg-gray-100 text-gray-700"}`}>
      {config?.statuses[status] || status}
    </span>
  )
}

function ExpiryLabel({ date }: { date: string | null }) {
  if (!date) return <span className="text-gray-400">—</span>
  const expiry = new Date(date)
  const isExpired = isPast(expiry)
  const daysLeft = differenceInDays(expiry, new Date())
  const isExpiringSoon = !isExpired && daysLeft <= 30

  return (
    <span className={`text-sm ${
      isExpired ? "text-red-600 font-semibold" :
      isExpiringSoon ? "text-amber-600 font-medium" :
      "text-gray-600"
    }`}>
      {format(expiry, "dd/MM/yyyy")}
      {isExpired && <span className="text-xs ml-1">(समाप्त)</span>}
      {isExpiringSoon && <span className="text-xs ml-1">({daysLeft}d)</span>}
    </span>
  )
}

function AddDocumentDialog({ config, onClose, qc }: { config: DocConfig; onClose: () => void; qc: ReturnType<typeof useQueryClient> }) {
  const [form, setForm] = useState({
    title: "",
    category: "",
    description: "",
    issuedBy: "",
    issuedDate: "",
    expiryDate: "",
    renewalDate: "",
    owner: "",
    note: "",
  })

  const [docFile, setDocFile] = useState<File | null>(null)

  const mut = useMutation({
    mutationFn: createDocument,
    onSuccess: async (data) => {
      if (docFile && data?.id) {
        try { await uploadDocumentFile(data.id, docFile) } catch {}
      }
      qc.invalidateQueries({ queryKey: ["doc-list"] })
      qc.invalidateQueries({ queryKey: ["doc-expiring"] })
      onClose()
    },
  })

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>नया दस्तावेज़ जोड़ें</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>शीर्षक *</Label>
            <Input
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="जैसे: ट्रस्ट पंजीकरण प्रमाणपत्र"
            />
          </div>
          <div>
            <Label>श्रेणी *</Label>
            <Select value={form.category} onValueChange={(v) => setForm((p) => ({ ...p, category: v }))}>
              <SelectTrigger><SelectValue placeholder="श्रेणी चुनें" /></SelectTrigger>
              <SelectContent>
                {Object.entries(config.categories).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>विवरण</Label>
            <Input
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>जारीकर्ता</Label>
              <Input
                value={form.issuedBy}
                onChange={(e) => setForm((p) => ({ ...p, issuedBy: e.target.value }))}
                placeholder="जैसे: चैरिटी कमिश्नर"
              />
            </div>
            <div>
              <Label>जिम्मेदार</Label>
              <Input
                value={form.owner}
                onChange={(e) => setForm((p) => ({ ...p, owner: e.target.value }))}
                placeholder="जैसे: ट्रस्ट सचिव"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label>जारी तिथि</Label>
              <Input
                type="date"
                value={form.issuedDate}
                onChange={(e) => setForm((p) => ({ ...p, issuedDate: e.target.value }))}
              />
            </div>
            <div>
              <Label>समाप्ति तिथि</Label>
              <Input
                type="date"
                value={form.expiryDate}
                onChange={(e) => setForm((p) => ({ ...p, expiryDate: e.target.value }))}
              />
            </div>
            <div>
              <Label>नवीनीकरण तिथि</Label>
              <Input
                type="date"
                value={form.renewalDate}
                onChange={(e) => setForm((p) => ({ ...p, renewalDate: e.target.value }))}
              />
            </div>
          </div>
          <div>
            <Label>दस्तावेज़ फाइल (PDF / फोटो)</Label>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 px-3 py-2 border rounded-md cursor-pointer hover:bg-gray-50 text-sm">
                <Upload className="w-4 h-4" />
                {docFile ? docFile.name.slice(0, 25) : "फाइल चुनें"}
                <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setDocFile(e.target.files?.[0] || null)} />
              </label>
              {docFile && (
                <button type="button" onClick={() => setDocFile(null)} className="text-red-500 text-xs hover:underline">हटाएं</button>
              )}
            </div>
          </div>
          <div>
            <Label>नोट</Label>
            <Input
              value={form.note}
              onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>रद्द करें</Button>
          <Button
            onClick={() => mut.mutate({
              title: form.title,
              category: form.category,
              description: form.description || undefined,
              issuedBy: form.issuedBy || undefined,
              issuedDate: form.issuedDate || undefined,
              expiryDate: form.expiryDate || undefined,
              renewalDate: form.renewalDate || undefined,
              owner: form.owner || undefined,
              note: form.note || undefined,
            })}
            disabled={!form.title.trim() || !form.category || mut.isPending}
            className="bg-orange-500 hover:bg-orange-600"
          >
            {mut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "सेव करें"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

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
