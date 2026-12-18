"use client"

import { useState, useRef } from "react"
import { toast } from "sonner"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import {
  Plus, Box, Loader2, Trash2, ChevronLeft, ChevronRight,
  Printer, Upload, FileCheck, MapPin, IndianRupee, CalendarDays,
  ClipboardList, Eye,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  getDashboard, createBox, listBoxes, deleteBox,
  createOpening, listOpenings, uploadSignedDoc,
  type DonationBox, type BoxOpening, type BoxDashboard,
} from "@/data-hooks/requests/donationBox"

type Tab = "boxes" | "records"

const DENOMINATIONS = [
  { value: 500, label: "₹500" },
  { value: 200, label: "₹200" },
  { value: 100, label: "₹100" },
  { value: 50, label: "₹50" },
  { value: 20, label: "₹20" },
  { value: 10, label: "₹10" },
  { value: 5, label: "₹5" },
  { value: 2, label: "₹2" },
  { value: 1, label: "₹1" },
]

const COIN_DENOMINATIONS = [
  { value: 20, label: "₹20" },
  { value: 10, label: "₹10" },
  { value: 5, label: "₹5" },
  { value: 2, label: "₹2" },
  { value: 1, label: "₹1" },
]

export default function DonationBoxManagement() {
  const [tab, setTab] = useState<Tab>("boxes")
  const qc = useQueryClient()

  return (
    <div className="space-y-4">
      <div className="flex gap-1 border-b border-orange-200">
        {([
          { key: "boxes" as Tab, label: "दान पेटियां", icon: Box },
          { key: "records" as Tab, label: "गिनती रिकॉर्ड", icon: ClipboardList },
        ]).map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              tab === t.key
                ? "border-orange-500 text-orange-700"
                : "border-transparent text-gray-500 hover:text-orange-600"
            }`}
          >
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>

      {tab === "boxes" && <BoxesTab qc={qc} />}
      {tab === "records" && <RecordsTab qc={qc} />}
    </div>
  )
}

// ── Boxes Tab ───────────────────────────────────────────────────
function BoxesTab({ qc }: { qc: ReturnType<typeof useQueryClient> }) {
  const [showAdd, setShowAdd] = useState(false)
  const [name, setName] = useState("")
  const [location, setLocation] = useState("")

  const { data: boxes, isLoading } = useQuery({
    queryKey: ["donation-boxes"],
    queryFn: listBoxes,
  })

  const createMut = useMutation({
    mutationFn: createBox,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["donation-boxes"] }); setShowAdd(false); setName(""); setLocation(""); toast.success("पेटी जोड़ दी गई") },
    onError: (e: any) => toast.error(e?.response?.data?.message || "पेटी नहीं बनी"),
  })

  const delMut = useMutation({
    mutationFn: deleteBox,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["donation-boxes"] }); toast.success("पेटी हटा दी गई") },
  })

  return (
    <>
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-medium text-gray-600">
          {boxes?.length || 0} दान पेटियां
        </h3>
        <Button onClick={() => setShowAdd(true)} className="bg-orange-500 hover:bg-orange-600">
          <Plus className="w-4 h-4 mr-1" /> नई पेटी
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-gray-400"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {boxes?.map((box) => (
            <Card key={box.id} className="border-orange-200">
              <CardContent className="p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-semibold text-gray-800 flex items-center gap-1.5">
                      <Box className="h-4 w-4 text-orange-500" /> {box.name}
                    </h4>
                    {box.location && (
                      <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                        <MapPin className="h-3 w-3" /> {box.location}
                      </p>
                    )}
                  </div>
                  <Button size="sm" variant="ghost" className="text-red-500 h-7" onClick={() => delMut.mutate(box.id)}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
                {box.lastOpening ? (
                  <div className="mt-3 pt-3 border-t border-orange-100 text-xs text-gray-600">
                    <div className="flex justify-between">
                      <span>अंतिम गिनती:</span>
                      <span className="font-medium">{format(new Date(box.lastOpening.openingDate), "dd/MM/yyyy")}</span>
                    </div>
                    <div className="flex justify-between mt-1">
                      <span>राशि:</span>
                      <span className="font-semibold text-orange-700">₹{box.lastOpening.totalAmount.toLocaleString("en-IN")}</span>
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 pt-3 border-t border-orange-100 text-xs text-gray-400">अभी तक कोई गिनती नहीं</p>
                )}
              </CardContent>
            </Card>
          ))}
          {!boxes?.length && (
            <p className="text-gray-400 text-sm col-span-full text-center py-8">कोई पेटी नहीं — "नई पेटी" से जोड़ें</p>
          )}
        </div>
      )}

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>नई दान पेटी</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs text-gray-600">पेटी का नाम *</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="जैसे: मुख्य दान पेटी" />
            </div>
            <div>
              <Label className="text-xs text-gray-600">स्थान</Label>
              <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="जैसे: मंदिर हॉल" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>रद्द</Button>
            <Button className="bg-orange-500 hover:bg-orange-600" disabled={!name.trim() || createMut.isPending} onClick={() => createMut.mutate({ name: name.trim(), location: location.trim() || undefined })}>
              {createMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "जोड़ें"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

// ── Records Tab ─────────────────────────────────────────────────
function RecordsTab({ qc }: { qc: ReturnType<typeof useQueryClient> }) {
  const [showAdd, setShowAdd] = useState(false)
  const [boxFilter, setBoxFilter] = useState("")
  const [page, setPage] = useState(1)
  const [printData, setPrintData] = useState<BoxOpening | null>(null)

  const { data: dashboard } = useQuery({ queryKey: ["box-dashboard"], queryFn: getDashboard })
  const { data: boxes } = useQuery({ queryKey: ["donation-boxes"], queryFn: listBoxes })
  const { data, isLoading } = useQuery({
    queryKey: ["box-openings", boxFilter, page],
    queryFn: () => listOpenings({ boxId: boxFilter || undefined, page, limit: 15 }),
  })

  const totalPages = data ? Math.ceil(data.total / data.limit) : 0

  return (
    <>
      {/* Dashboard Cards */}
      {dashboard && (
        <div className="grid grid-cols-3 gap-3">
          <Card className="border-orange-200">
            <CardContent className="p-3 text-center">
              <Box className="h-5 w-5 text-orange-500 mx-auto" />
              <p className="text-2xl font-bold text-orange-700 mt-1">{dashboard.totalBoxes}</p>
              <p className="text-xs text-gray-500">दान पेटियां</p>
            </CardContent>
          </Card>
          <Card className="border-blue-200">
            <CardContent className="p-3 text-center">
              <ClipboardList className="h-5 w-5 text-blue-500 mx-auto" />
              <p className="text-2xl font-bold text-blue-700 mt-1">{dashboard.totalOpenings}</p>
              <p className="text-xs text-gray-500">कुल गिनतियां</p>
            </CardContent>
          </Card>
          <Card className="border-green-200">
            <CardContent className="p-3 text-center">
              <IndianRupee className="h-5 w-5 text-green-500 mx-auto" />
              <p className="text-2xl font-bold text-green-700 mt-1">₹{(dashboard.totalCollected || 0).toLocaleString("en-IN")}</p>
              <p className="text-xs text-gray-500">कुल संग्रह</p>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="flex flex-wrap gap-2 items-end">
        <Select value={boxFilter} onValueChange={(v) => { setBoxFilter(v === "all" ? "" : v); setPage(1) }}>
          <SelectTrigger className="w-[200px]"><SelectValue placeholder="सभी पेटियां" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">सभी पेटियां</SelectItem>
            {boxes?.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button onClick={() => setShowAdd(true)} className="bg-orange-500 hover:bg-orange-600">
          <Plus className="w-4 h-4 mr-1" /> नई गिनती
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-12"><Loader2 className="h-6 w-6 animate-spin mx-auto text-gray-400" /></div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-orange-50 text-orange-800">
                <th className="px-3 py-2 text-left">गिनती क्रमांक</th>
                <th className="px-3 py-2 text-left">पेटी</th>
                <th className="px-3 py-2 text-left">दिनांक</th>
                <th className="px-3 py-2 text-right">राशि</th>
                <th className="px-3 py-2 text-left">गिनने वाला</th>
                <th className="px-3 py-2 text-left">सत्यापनकर्ता</th>
                <th className="px-3 py-2 text-center">हस्ताक्षरित प्रति</th>
                <th className="px-3 py-2 text-right">कार्रवाई</th>
              </tr>
            </thead>
            <tbody>
              {data?.items.map((op) => (
                <OpeningRow key={op.id} opening={op} qc={qc} onPrint={() => setPrintData(op)} />
              ))}
              {!data?.items.length && (
                <tr><td colSpan={8} className="text-center py-8 text-gray-400">कोई गिनती रिकॉर्ड नहीं</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-gray-600">
          <span>पृष्ठ {page} / {totalPages}</span>
          <div className="flex gap-1">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft className="h-4 w-4" /></Button>
            <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(page + 1)}><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
      )}

      {showAdd && <AddOpeningDialog boxes={boxes || []} onClose={() => setShowAdd(false)} qc={qc} />}
      {printData && <PrintableDocument opening={printData} onClose={() => setPrintData(null)} />}
    </>
  )
}

// ── Opening Row ─────────────────────────────────────────────────
function OpeningRow({ opening: op, qc, onPrint }: { opening: BoxOpening; qc: ReturnType<typeof useQueryClient>; onPrint: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null)

  const uploadMut = useMutation({
    mutationFn: (file: File) => uploadSignedDoc(op.id, file),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["box-openings"] }); toast.success("हस्ताक्षरित प्रति अपलोड हो गई") },
    onError: (e: any) => toast.error(e?.response?.data?.message || "अपलोड नहीं हो पाया"),
  })

  return (
    <tr className="border-t hover:bg-gray-50">
      <td className="px-3 py-2 font-mono text-xs text-gray-700">{op.openingNumber}</td>
      <td className="px-3 py-2 text-gray-700">{op.box?.name || "—"}</td>
      <td className="px-3 py-2 text-gray-600">{format(new Date(op.openingDate), "dd/MM/yyyy")}</td>
      <td className="px-3 py-2 text-right font-semibold text-orange-700">₹{op.totalAmount.toLocaleString("en-IN")}</td>
      <td className="px-3 py-2 text-gray-600">{op.countedBy || "—"}</td>
      <td className="px-3 py-2 text-gray-600">{op.verifiedBy || "—"}</td>
      <td className="px-3 py-2 text-center">
        {op.signedDocUrl ? (
          <a href={op.signedDocUrl} target="_blank" rel="noopener noreferrer">
            <Badge className="bg-green-100 text-green-700 hover:bg-green-200 cursor-pointer">
              <FileCheck className="h-3 w-3 mr-1" /> अपलोडेड
            </Badge>
          </a>
        ) : (
          <>
            <input ref={fileRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadMut.mutate(f) }} />
            <Button size="sm" variant="outline" className="h-7 text-xs border-orange-300 text-orange-600" disabled={uploadMut.isPending} onClick={() => fileRef.current?.click()}>
              {uploadMut.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <><Upload className="h-3 w-3 mr-1" /> अपलोड</>}
            </Button>
          </>
        )}
      </td>
      <td className="px-3 py-2 text-right">
        <Button size="sm" variant="ghost" className="text-blue-600 h-7 text-xs" onClick={onPrint}>
          <Printer className="h-3.5 w-3.5 mr-1" /> प्रिंट
        </Button>
      </td>
    </tr>
  )
}

// ── Add Opening Dialog ──────────────────────────────────────────
function AddOpeningDialog({ boxes, onClose, qc }: { boxes: DonationBox[]; onClose: () => void; qc: ReturnType<typeof useQueryClient> }) {
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [boxId, setBoxId] = useState("")
  const [openingDate, setOpeningDate] = useState(new Date().toISOString().split("T")[0])
  const [countedBy, setCountedBy] = useState("")
  const [verifiedBy, setVerifiedBy] = useState("")
  const [counts, setCounts] = useState<Record<number, number>>({ 500: 0, 200: 0, 100: 0, 50: 0, 20: 0, 10: 0, 5: 0, 2: 0, 1: 0 })
  const [coinCounts, setCoinCounts] = useState<Record<number, number>>({ 20: 0, 10: 0, 5: 0, 2: 0, 1: 0 })
  const [mixCoins, setMixCoins] = useState(0)
  const [committeeNote, setCommitteeNote] = useState("")
  const [foreignCurrency, setForeignCurrency] = useState("")
  const [otherItems, setOtherItems] = useState("")

  const setCount = (denom: number, val: string) => {
    const n = parseInt(val, 10)
    setCounts((p) => ({ ...p, [denom]: isNaN(n) ? 0 : n }))
  }
  const setCoinCount = (denom: number, val: string) => {
    const n = parseInt(val, 10)
    setCoinCounts((p) => ({ ...p, [denom]: isNaN(n) ? 0 : n }))
  }

  const totalNotes = Object.values(counts).reduce((s, n) => s + n, 0)
  const noteAmount = DENOMINATIONS.reduce((s, d) => s + d.value * (counts[d.value] || 0), 0)
  const coinAmount = COIN_DENOMINATIONS.reduce((s, d) => s + d.value * (coinCounts[d.value] || 0), 0) + mixCoins
  const totalAmount = noteAmount + coinAmount

  const selectedBox = boxes.find((b) => b.id === boxId)

  const createMut = useMutation({
    mutationFn: createOpening,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["box-openings"] })
      qc.invalidateQueries({ queryKey: ["box-dashboard"] })
      qc.invalidateQueries({ queryKey: ["donation-boxes"] })
      toast.success("गिनती दर्ज हो गई")
      onClose()
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || "गिनती दर्ज नहीं हो पाई"),
  })

  const handleSubmit = () => {
    const denominations: Record<string, number> = {}
    for (const d of DENOMINATIONS) {
      if (counts[d.value]) denominations[String(d.value)] = counts[d.value]
    }
    const coinDenominations: Record<string, number> = {}
    for (const d of COIN_DENOMINATIONS) {
      if (coinCounts[d.value]) coinDenominations[String(d.value)] = coinCounts[d.value]
    }
    if (mixCoins > 0) coinDenominations["mix"] = mixCoins
    createMut.mutate({
      boxId,
      openingDate,
      denominations,
      coinDenominations,
      totalNotes,
      totalCoins: coinAmount,
      totalAmount,
      countedBy: countedBy.trim() || undefined,
      verifiedBy: verifiedBy.trim() || undefined,
      committeeNote: committeeNote.trim() || undefined,
      foreignCurrency: foreignCurrency.trim() || undefined,
      otherItems: otherItems.trim() || undefined,
    })
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>नई गिनती — चरण {step}/3</DialogTitle>
        </DialogHeader>

        {step === 1 && (
          <div className="space-y-3">
            <div>
              <Label className="text-xs text-gray-600">पेटी चुनें *</Label>
              <Select value={boxId} onValueChange={setBoxId}>
                <SelectTrigger><SelectValue placeholder="दान पेटी चुनें..." /></SelectTrigger>
                <SelectContent>
                  {boxes.map((b) => <SelectItem key={b.id} value={b.id}>{b.name} {b.location ? `(${b.location})` : ""}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-gray-600">दिनांक</Label>
              <Input type="date" value={openingDate} onChange={(e) => setOpeningDate(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs text-gray-600">गिनने वाला</Label>
              <Input value={countedBy} onChange={(e) => setCountedBy(e.target.value)} placeholder="नाम" />
            </div>
            <div>
              <Label className="text-xs text-gray-600">सत्यापनकर्ता</Label>
              <Input value={verifiedBy} onChange={(e) => setVerifiedBy(e.target.value)} placeholder="नाम" />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={onClose}>रद्द</Button>
              <Button className="bg-orange-500 hover:bg-orange-600" disabled={!boxId} onClick={() => setStep(2)}>आगे →</Button>
            </DialogFooter>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <p className="text-sm text-gray-600 font-medium">मुद्रा गिनती</p>
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-orange-50 text-orange-800">
                    <th className="px-3 py-1.5 text-left">मुद्रा</th>
                    <th className="px-3 py-1.5 text-center">×</th>
                    <th className="px-3 py-1.5 text-center w-24">संख्या</th>
                    <th className="px-3 py-1.5 text-right">=</th>
                    <th className="px-3 py-1.5 text-right">राशि</th>
                  </tr>
                </thead>
                <tbody>
                  {DENOMINATIONS.map((d) => (
                    <tr key={d.value} className="border-t">
                      <td className="px-3 py-1.5 font-medium">{d.label}</td>
                      <td className="px-3 py-1.5 text-center text-gray-400">×</td>
                      <td className="px-3 py-1.5 text-center">
                        <Input
                          type="number"
                          min={0}
                          value={counts[d.value] || ""}
                          onChange={(e) => setCount(d.value, e.target.value)}
                          className="h-7 text-center w-20 mx-auto"
                          placeholder="0"
                        />
                      </td>
                      <td className="px-3 py-1.5 text-right text-gray-400">=</td>
                      <td className="px-3 py-1.5 text-right font-medium">
                        ₹{(d.value * (counts[d.value] || 0)).toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-orange-300 bg-orange-50">
                    <td className="px-3 py-2 font-semibold text-orange-800" colSpan={2}>कुल नोट: {totalNotes}</td>
                    <td className="px-3 py-2" colSpan={2}></td>
                    <td className="px-3 py-2 text-right font-bold text-orange-700">₹{noteAmount.toLocaleString("en-IN")}</td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <p className="text-sm text-gray-600 font-medium mt-3">सिक्का गिनती</p>
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-blue-50 text-blue-800">
                    <th className="px-3 py-1.5 text-left">सिक्का</th>
                    <th className="px-3 py-1.5 text-center">×</th>
                    <th className="px-3 py-1.5 text-center w-24">नग</th>
                    <th className="px-3 py-1.5 text-right">=</th>
                    <th className="px-3 py-1.5 text-right">राशि</th>
                  </tr>
                </thead>
                <tbody>
                  {COIN_DENOMINATIONS.map((d) => (
                    <tr key={d.value} className="border-t">
                      <td className="px-3 py-1.5 font-medium">{d.label}</td>
                      <td className="px-3 py-1.5 text-center text-gray-400">×</td>
                      <td className="px-3 py-1.5 text-center">
                        <Input type="number" min={0} value={coinCounts[d.value] || ""} onChange={(e) => setCoinCount(d.value, e.target.value)} className="h-7 text-center w-20 mx-auto" placeholder="0" />
                      </td>
                      <td className="px-3 py-1.5 text-right text-gray-400">=</td>
                      <td className="px-3 py-1.5 text-right font-medium">₹{(d.value * (coinCounts[d.value] || 0)).toLocaleString("en-IN")}</td>
                    </tr>
                  ))}
                  <tr className="border-t bg-gray-50">
                    <td className="px-3 py-1.5 font-medium" colSpan={2}>मिक्स</td>
                    <td className="px-3 py-1.5 text-center" colSpan={2}>
                      <Input type="number" min={0} value={mixCoins || ""} onChange={(e) => setMixCoins(parseInt(e.target.value, 10) || 0)} className="h-7 text-center w-24 mx-auto" placeholder="₹ राशि" />
                    </td>
                    <td className="px-3 py-1.5 text-right font-medium">₹{mixCoins.toLocaleString("en-IN")}</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-blue-300 bg-blue-50">
                    <td className="px-3 py-2 font-semibold text-blue-800" colSpan={4}>कुल सिक्के</td>
                    <td className="px-3 py-2 text-right font-bold text-blue-700">₹{coinAmount.toLocaleString("en-IN")}</td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="border rounded-lg bg-orange-50 p-3 flex justify-between items-center">
              <span className="font-semibold text-orange-800">कुल राशि (नोट + सिक्के)</span>
              <span className="font-bold text-lg text-orange-700">₹{totalAmount.toLocaleString("en-IN")}</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-gray-600">अन्य विदेशी मुद्रा</Label>
                <Input value={foreignCurrency} onChange={(e) => setForeignCurrency(e.target.value)} placeholder="विवरण..." />
              </div>
              <div>
                <Label className="text-xs text-gray-600">अन्य सामान</Label>
                <Input value={otherItems} onChange={(e) => setOtherItems(e.target.value)} placeholder="विवरण..." />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setStep(1)}>← पीछे</Button>
              <Button className="bg-orange-500 hover:bg-orange-600" disabled={totalAmount < 1} onClick={() => setStep(3)}>आगे →</Button>
            </DialogFooter>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <p className="text-sm text-gray-600 font-medium">समीक्षा करें</p>
            <div className="bg-orange-50 rounded-lg p-3 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-600">पेटी:</span><span className="font-medium">{selectedBox?.name}</span></div>
              <div className="flex justify-between"><span className="text-gray-600">दिनांक:</span><span className="font-medium">{format(new Date(openingDate), "dd/MM/yyyy")}</span></div>
              <div className="flex justify-between"><span className="text-gray-600">कुल नोट:</span><span className="font-medium">{totalNotes}</span></div>
              <div className="flex justify-between"><span className="text-gray-600">नोट राशि:</span><span className="font-medium">₹{noteAmount.toLocaleString("en-IN")}</span></div>
              <div className="flex justify-between"><span className="text-gray-600">सिक्के राशि:</span><span className="font-medium">₹{coinAmount.toLocaleString("en-IN")}</span></div>
              {foreignCurrency.trim() && <div className="flex justify-between"><span className="text-gray-600">विदेशी मुद्रा:</span><span className="font-medium">{foreignCurrency}</span></div>}
              {otherItems.trim() && <div className="flex justify-between"><span className="text-gray-600">अन्य सामान:</span><span className="font-medium">{otherItems}</span></div>}
              <div className="flex justify-between pt-2 border-t border-orange-200">
                <span className="text-gray-800 font-semibold">कुल राशि:</span>
                <span className="font-bold text-lg text-orange-700">₹{totalAmount.toLocaleString("en-IN")}</span>
              </div>
              {countedBy && <div className="flex justify-between"><span className="text-gray-600">गिनने वाला:</span><span className="font-medium">{countedBy}</span></div>}
              {verifiedBy && <div className="flex justify-between"><span className="text-gray-600">सत्यापनकर्ता:</span><span className="font-medium">{verifiedBy}</span></div>}
            </div>
            <div>
              <Label className="text-xs text-gray-600">समिति नोट (वैकल्पिक)</Label>
              <Textarea value={committeeNote} onChange={(e) => setCommitteeNote(e.target.value)} placeholder="कोई विशेष टिप्पणी..." rows={2} />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setStep(2)}>← पीछे</Button>
              <Button className="bg-orange-500 hover:bg-orange-600" disabled={createMut.isPending} onClick={handleSubmit}>
                {createMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "दर्ज करें"}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

// ── Printable Document ──────────────────────────────────────────
function PrintableDocument({ opening: op, onClose }: { opening: BoxOpening; onClose: () => void }) {
  const handlePrint = () => {
    const el = document.getElementById("print-peti-form")
    if (el) el.style.display = "block"
    window.print()
    setTimeout(() => { if (el) el.style.display = "none" }, 500)
  }

  const denominations = op.denominations || {}
  const coinDenominations = op.coinDenominations || {}
  const noteAmount = DENOMINATIONS.reduce((s, d) => s + d.value * (Number(denominations[String(d.value)]) || 0), 0)
  const coinAmount = COIN_DENOMINATIONS.reduce((s, d) => s + d.value * (Number(coinDenominations[String(d.value)]) || 0), 0) + (Number(coinDenominations["mix"]) || 0)

  const tbl: React.CSSProperties = { width: "100%", borderCollapse: "collapse" }
  const cell: React.CSSProperties = { border: "1px solid #333", padding: "4px 8px" }
  const hdr: React.CSSProperties = { ...cell, background: "#f5e6d0", fontWeight: "bold", textAlign: "center" }

  return (
    <>
      <Dialog open onOpenChange={onClose}>
        <DialogContent className="max-w-lg print:hidden">
          <DialogHeader><DialogTitle>गिनती प्रपत्र — {op.openingNumber}</DialogTitle></DialogHeader>
          <p className="text-sm text-gray-600">
            प्रिंट बटन दबाएं, छपने के बाद अध्यक्ष व कोषाध्यक्ष के हस्ताक्षर लें, फिर स्कैन/फोटो करके अपलोड करें।
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>बंद करें</Button>
            <Button className="bg-orange-500 hover:bg-orange-600" onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-1" /> प्रिंट करें
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div id="print-peti-form" style={{ display: "none", fontFamily: "serif", padding: "10mm", fontSize: "13px", lineHeight: 1.6 }}>
        <style>{`
          @media print {
            body > * { display: none !important; }
            #print-peti-form { display: block !important; position: absolute; top: 0; left: 0; width: 100%; background: white; }
            @page { margin: 10mm; size: A4; }
          }
        `}</style>

        {/* Header — matching physical form */}
        <div style={{ textAlign: "center", background: "#8b4513", color: "white", padding: "10px 16px", marginBottom: "12px", fontSize: "16px", fontWeight: "bold" }}>
          मंदिर श्री त्रिपुरासुंदरी व्यवस्थापक मंडल पंचाल समाज चौदह चोखरा
        </div>

        <table style={{ width: "100%", marginBottom: "12px", fontSize: "13px" }}>
          <tbody>
            <tr>
              <td style={{ background: "#f5e6d0", padding: "4px 12px", fontWeight: "bold", border: "1px solid #333" }}>मासिक बैठक नोट सिक्का पर्ची</td>
              <td style={{ border: "1px solid #333", padding: "4px 12px", textAlign: "right" }}>
                <strong>दिनांक :</strong> {format(new Date(op.openingDate), "dd / MM / yyyy")}
              </td>
            </tr>
          </tbody>
        </table>

        <div style={{ marginBottom: "4px", fontSize: "12px" }}>
          <strong>पेटी:</strong> {op.box?.name || "—"} {op.box?.location ? `(${op.box.location})` : ""} &nbsp;&nbsp; <strong>क्रमांक:</strong> {op.openingNumber}
        </div>

        {/* नोट विवरण */}
        <div style={{ background: "#f5e6d0", padding: "2px 8px", fontWeight: "bold", border: "1px solid #333", borderBottom: "none", fontSize: "12px" }}>नोट विवरण</div>
        <table style={tbl}>
          <thead>
            <tr>
              <th style={{ ...hdr, width: "10%" }}>क्रम स</th>
              <th style={{ ...hdr, width: "25%" }}>नोट प्रकार</th>
              <th style={{ ...hdr, width: "30%" }}>नग</th>
              <th style={{ ...hdr, width: "35%" }}>टोटल राशि</th>
            </tr>
          </thead>
          <tbody>
            {DENOMINATIONS.map((d, i) => {
              const count = Number(denominations[String(d.value)]) || 0
              return (
                <tr key={d.value}>
                  <td style={{ ...cell, textAlign: "center" }}>{i + 1}</td>
                  <td style={{ ...cell, fontWeight: "bold" }}>{d.value}</td>
                  <td style={{ ...cell, textAlign: "center" }}>{count || ""}</td>
                  <td style={{ ...cell, textAlign: "right" }}>{count ? `₹${(d.value * count).toLocaleString("en-IN")}` : ""}</td>
                </tr>
              )
            })}
            <tr>
              <td colSpan={2} style={{ ...cell, textAlign: "center", fontWeight: "bold" }}>योग</td>
              <td style={{ ...cell, textAlign: "center", fontWeight: "bold" }}>{op.totalNotes || ""}</td>
              <td style={{ ...cell, textAlign: "right", fontWeight: "bold" }}>₹{noteAmount.toLocaleString("en-IN")}</td>
            </tr>
          </tbody>
        </table>

        {/* सिक्का विवरण */}
        <div style={{ background: "#f5e6d0", padding: "2px 8px", fontWeight: "bold", border: "1px solid #333", borderBottom: "none", borderTop: "none", fontSize: "12px", marginTop: "8px" }}>सिक्का विवरण</div>
        <table style={tbl}>
          <thead>
            <tr>
              <th style={{ ...hdr, width: "20%" }}>सिक्का</th>
              <th style={{ ...hdr, width: "30%" }}>नग</th>
              <th style={{ ...hdr, width: "50%" }}>राशी</th>
            </tr>
          </thead>
          <tbody>
            {COIN_DENOMINATIONS.map((d) => {
              const count = Number(coinDenominations[String(d.value)]) || 0
              return (
                <tr key={d.value}>
                  <td style={{ ...cell, fontWeight: "bold" }}>{d.value}</td>
                  <td style={{ ...cell, textAlign: "center" }}>{count || ""}</td>
                  <td style={{ ...cell, textAlign: "right" }}>{count ? `₹${(d.value * count).toLocaleString("en-IN")}` : ""}</td>
                </tr>
              )
            })}
            <tr>
              <td style={{ ...cell, fontWeight: "bold" }}>मिक्स</td>
              <td style={{ ...cell, textAlign: "center" }}></td>
              <td style={{ ...cell, textAlign: "right" }}>{(Number(coinDenominations["mix"]) || 0) > 0 ? `₹${Number(coinDenominations["mix"]).toLocaleString("en-IN")}` : ""}</td>
            </tr>
            <tr>
              <td style={{ ...cell, textAlign: "center", fontWeight: "bold" }}>योग</td>
              <td style={{ ...cell, textAlign: "center" }}></td>
              <td style={{ ...cell, textAlign: "right", fontWeight: "bold" }}>₹{coinAmount.toLocaleString("en-IN")}</td>
            </tr>
          </tbody>
        </table>

        {/* कुल राशि */}
        <table style={{ ...tbl, marginTop: "8px" }}>
          <tbody>
            <tr>
              <td style={{ ...cell, fontWeight: "bold", fontSize: "14px" }}>कुल राशि (नोट + सिक्के)</td>
              <td style={{ ...cell, textAlign: "right", fontWeight: "bold", fontSize: "16px" }}>₹{op.totalAmount.toLocaleString("en-IN")}</td>
            </tr>
          </tbody>
        </table>

        {/* अन्य विदेशी मुद्रा / अन्य सामान */}
        <div style={{ marginTop: "12px", fontSize: "12px" }}>
          <div style={{ border: "1px solid #333", padding: "4px 8px", marginBottom: "4px" }}>
            <strong>अन्य विदेशी मुद्रा :</strong> {op.foreignCurrency || "_______________________________________________"}
          </div>
          <div style={{ border: "1px solid #333", padding: "4px 8px" }}>
            <strong>अन्य सामान :</strong> {op.otherItems || "_______________________________________________"}
          </div>
        </div>

        {/* गिनने वाला / सत्यापनकर्ता */}
        {(op.countedBy || op.verifiedBy) && (
          <div style={{ marginTop: "10px", fontSize: "12px" }}>
            {op.countedBy && <div><strong>गिनने वाला:</strong> {op.countedBy}</div>}
            {op.verifiedBy && <div><strong>सत्यापनकर्ता:</strong> {op.verifiedBy}</div>}
          </div>
        )}

        {/* Signatures — matching physical form: अध्यक्ष and कोषाध्यक्ष */}
        <table style={{ width: "100%", marginTop: "40px", fontSize: "13px" }}>
          <tbody>
            <tr>
              <td style={{ textAlign: "center", width: "50%" }}>
                <div style={{ borderTop: "1px solid #333", width: "180px", paddingTop: "4px", margin: "0 auto" }}>हस्ताक्षर अध्यक्ष</div>
              </td>
              <td style={{ textAlign: "center", width: "50%" }}>
                <div style={{ borderTop: "1px solid #333", width: "180px", paddingTop: "4px", margin: "0 auto" }}>हस्ताक्षर कोषाध्यक्ष</div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  )
}
