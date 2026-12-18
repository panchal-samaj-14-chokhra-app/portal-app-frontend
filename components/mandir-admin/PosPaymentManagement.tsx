"use client"

import { useState } from "react"
import {
  Monitor, TrendingUp, Plus, Clock, CheckCircle, X, ChevronLeft, ChevronRight, Search, Check, CreditCard,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { Checkbox } from "@/components/ui/checkbox"
import {
  usePosDashboard, usePosPayments, useRecordPos, useSettlePos, useBulkSettlePos,
} from "@/data-hooks/mutation-query/usePayments"
import { useBankAccounts } from "@/data-hooks/mutation-query/useBank"

const fmt = (n: number) => new Intl.NumberFormat("hi-IN").format(Math.round(n))
const fmtDate = (d: string) => new Date(d).toLocaleDateString("hi-IN", { day: "2-digit", month: "short", year: "2-digit" })
const fmtTime = (d: string) => new Date(d).toLocaleString("hi-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })

const SOURCE_LABELS: Record<string, string> = {
  CASH_DONATION: "नकद दान", SEVA: "पूजा बुकिंग (काउंटर)", SHRINGAR: "श्रृंगार बुकिंग", ESTORE: "पूजा बुकिंग (वेबसाइट)", DONATION_BOX: "दान पेटी", OTHER: "अन्य",
}
const CARD_LABELS: Record<string, string> = {
  VISA: "Visa", MASTERCARD: "Mastercard", RUPAY: "RuPay", AMEX: "Amex", OTHER: "अन्य",
}

function StatCard({ label, value, sub, gradient }: { label: string; value: string; sub?: string; gradient: string }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl ${gradient} p-4 text-white shadow-lg`}>
      <div className="absolute -right-3 -top-3 h-16 w-16 rounded-full bg-white/10" />
      <p className="text-white/80 text-[10px] font-semibold uppercase tracking-widest">{label}</p>
      <p className="text-xl font-extrabold mt-1">{value}</p>
      {sub && <p className="text-xs text-white/60 mt-0.5">{sub}</p>}
    </div>
  )
}

export default function PosPaymentManagement() {
  const { data: dashboard, isLoading: dashLoading } = usePosDashboard()
  const { data: accounts } = useBankAccounts()
  const [page, setPage] = useState(1)
  const [sourceFilter, setSourceFilter] = useState("")
  const [settleFilter, setSettleFilter] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [search, setSearch] = useState("")
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [showAdd, setShowAdd] = useState(false)
  const [settleDialog, setSettleDialog] = useState<string | null>(null)
  const [bulkSettleDialog, setBulkSettleDialog] = useState(false)

  const today = new Date().toISOString().slice(0, 10)
  const [addForm, setAddForm] = useState({
    source: "OTHER", amount: "", transactionDate: today, cardType: "", cardNetwork: "",
    cardLastFour: "", terminalId: "", approvalCode: "", rrn: "", batchNumber: "",
    invoiceNumber: "", customerName: "", customerPhone: "", note: "",
  })
  const [settleForm, setSettleForm] = useState({ settlementDate: today, settlementRef: "", posCharges: "", bankAccountId: "" })

  const recordMut = useRecordPos()
  const settleMut = useSettlePos()
  const bulkSettleMut = useBulkSettlePos()

  const { data: txData, isLoading: txLoading } = usePosPayments(page, {
    source: sourceFilter || undefined, settlementStatus: settleFilter || undefined,
    from: dateFrom || undefined, to: dateTo || undefined, search: search || undefined,
  })

  const hasFilter = sourceFilter || settleFilter || dateFrom || dateTo || search
  const clearFilters = () => { setSourceFilter(""); setSettleFilter(""); setDateFrom(""); setDateTo(""); setSearch(""); setPage(1) }

  const handleAdd = async () => {
    await recordMut.mutateAsync({ ...addForm, amount: Number(addForm.amount) })
    setAddForm({ source: "OTHER", amount: "", transactionDate: today, cardType: "", cardNetwork: "", cardLastFour: "", terminalId: "", approvalCode: "", rrn: "", batchNumber: "", invoiceNumber: "", customerName: "", customerPhone: "", note: "" })
    setShowAdd(false)
  }

  const handleSettle = async (id: string) => {
    await settleMut.mutateAsync({
      id, settlementStatus: "SETTLED", settlementDate: settleForm.settlementDate,
      settlementRef: settleForm.settlementRef || undefined,
      posCharges: settleForm.posCharges ? Number(settleForm.posCharges) : undefined,
      bankAccountId: settleForm.bankAccountId || undefined,
    })
    setSettleDialog(null)
    setSettleForm({ settlementDate: today, settlementRef: "", posCharges: "", bankAccountId: "" })
  }

  const handleBulkSettle = async () => {
    await bulkSettleMut.mutateAsync({
      ids: selectedIds, settlementStatus: "SETTLED", settlementDate: settleForm.settlementDate,
      settlementRef: settleForm.settlementRef || undefined,
      posCharges: settleForm.posCharges ? Number(settleForm.posCharges) : undefined,
      bankAccountId: settleForm.bankAccountId || undefined,
    })
    setBulkSettleDialog(false); setSelectedIds([])
    setSettleForm({ settlementDate: today, settlementRef: "", posCharges: "", bankAccountId: "" })
  }

  const toggleSelect = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Monitor className="h-6 w-6 text-teal-600" /> POS भुगतान
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">POS/कार्ड भुगतान, सेटलमेंट ट्रैकिंग</p>
        </div>
        <Button onClick={() => setShowAdd(true)} className="bg-teal-600 hover:bg-teal-700 gap-1"><Plus className="h-4 w-4" /> नया POS भुगतान</Button>
      </div>

      {/* Dashboard */}
      {dashLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
      ) : dashboard ? (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard label="कुल POS संग्रह" value={`₹${fmt(dashboard.totalCollection)}`} sub={`${dashboard.totalCount} भुगतान`} gradient="bg-gradient-to-br from-teal-500 to-teal-600" />
            <StatCard label="आज का संग्रह" value={`₹${fmt(dashboard.todayCollection)}`} sub={`${dashboard.todayCount} भुगतान`} gradient="bg-gradient-to-br from-emerald-500 to-emerald-600" />
            <StatCard label="इस माह" value={`₹${fmt(dashboard.monthCollection)}`} sub={`${dashboard.monthCount} भुगतान`} gradient="bg-gradient-to-br from-blue-500 to-blue-600" />
            <StatCard label="सेटलमेंट लंबित" value={`₹${fmt(dashboard.pendingSettlementAmount)}`} sub={`${dashboard.pendingSettlementCount} लंबित`} gradient="bg-gradient-to-br from-orange-400 to-orange-500" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {dashboard.bySource.length > 0 && (
              <Card className="border-gray-100">
                <CardHeader className="pb-2"><CardTitle className="text-sm font-bold text-gray-700">स्रोत-वार</CardTitle></CardHeader>
                <CardContent className="p-0">
                  <div className="divide-y">
                    {dashboard.bySource.map(s => (
                      <div key={s.source} className="flex items-center justify-between px-4 py-2">
                        <span className="text-sm text-gray-700">{SOURCE_LABELS[s.source] || s.source}</span>
                        <span className="text-sm font-bold text-teal-600">₹{fmt(s.total)} <span className="text-[10px] text-gray-400">({s.count})</span></span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
            {dashboard.byCard.length > 0 && (
              <Card className="border-gray-100">
                <CardHeader className="pb-2"><CardTitle className="text-sm font-bold text-gray-700">कार्ड नेटवर्क</CardTitle></CardHeader>
                <CardContent className="p-0">
                  <div className="divide-y">
                    {dashboard.byCard.map(c => (
                      <div key={c.network} className="flex items-center justify-between px-4 py-2">
                        <span className="text-sm text-gray-700">{CARD_LABELS[c.network] || c.network}</span>
                        <span className="text-sm font-bold text-blue-600">₹{fmt(c.total)} <span className="text-[10px] text-gray-400">({c.count})</span></span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </>
      ) : null}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-gray-400" />
          <Input value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} placeholder="खोजें..." className="pl-8 w-full sm:w-[180px] h-8 text-xs" />
        </div>
        <Select value={sourceFilter || "ALL"} onValueChange={v => { setSourceFilter(v === "ALL" ? "" : v); setPage(1) }}>
          <SelectTrigger className="w-full sm:w-[130px] h-8 text-xs"><SelectValue placeholder="सभी स्रोत" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">सभी स्रोत</SelectItem>
            {Object.entries(SOURCE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={settleFilter || "ALL"} onValueChange={v => { setSettleFilter(v === "ALL" ? "" : v); setPage(1) }}>
          <SelectTrigger className="w-full sm:w-[140px] h-8 text-xs"><SelectValue placeholder="सेटलमेंट" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">सभी</SelectItem>
            <SelectItem value="PENDING">लंबित</SelectItem>
            <SelectItem value="SETTLED">सेटल्ड</SelectItem>
          </SelectContent>
        </Select>
        <Input type="date" value={dateFrom} onChange={e => { setDateFrom(e.target.value); setPage(1) }} className="w-full sm:w-[130px] text-xs h-8" />
        <span className="text-xs text-gray-400">से</span>
        <Input type="date" value={dateTo} onChange={e => { setDateTo(e.target.value); setPage(1) }} className="w-full sm:w-[130px] text-xs h-8" />
        {hasFilter && <Button variant="ghost" size="sm" className="h-8 text-xs text-gray-500" onClick={clearFilters}><X className="h-3.5 w-3.5 mr-1" /> हटाएं</Button>}
      </div>

      {selectedIds.length > 0 && (
        <div className="flex items-center gap-3 bg-teal-50 p-2 rounded-lg">
          <span className="text-sm text-teal-700 font-medium">{selectedIds.length} चयनित</span>
          <Button size="sm" className="bg-green-600 hover:bg-green-700 gap-1" onClick={() => setBulkSettleDialog(true)}><Check className="h-3.5 w-3.5" /> सेटल करें</Button>
          <Button variant="ghost" size="sm" className="text-xs" onClick={() => setSelectedIds([])}>रद्द</Button>
        </div>
      )}

      {/* Table */}
      {txLoading ? (
        <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
      ) : (
        <>
          <div className="rounded-xl border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50/80">
                  <TableHead className="w-10"></TableHead>
                  <TableHead className="text-xs font-semibold">दिनांक</TableHead>
                  <TableHead className="text-xs font-semibold">स्रोत</TableHead>
                  <TableHead className="text-xs font-semibold">ग्राहक</TableHead>
                  <TableHead className="text-xs font-semibold">कार्ड</TableHead>
                  <TableHead className="text-xs font-semibold">RRN / Approval</TableHead>
                  <TableHead className="text-xs font-semibold text-right">राशि</TableHead>
                  <TableHead className="text-xs font-semibold">सेटलमेंट</TableHead>
                  <TableHead className="text-xs font-semibold w-16"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(txData?.transactions || []).length === 0 ? (
                  <TableRow><TableCell colSpan={9} className="text-center text-gray-400 py-8">कोई POS भुगतान नहीं</TableCell></TableRow>
                ) : (txData?.transactions || []).map(tx => (
                  <TableRow key={tx.id} className="hover:bg-teal-50/30">
                    <TableCell>
                      {tx.settlementStatus === "PENDING" && (
                        <Checkbox checked={selectedIds.includes(tx.id)} onCheckedChange={() => toggleSelect(tx.id)} />
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-gray-600">{fmtTime(tx.transactionDate)}</TableCell>
                    <TableCell><Badge variant="outline" className="text-[10px]">{SOURCE_LABELS[tx.source] || tx.source}</Badge></TableCell>
                    <TableCell>
                      <p className="text-sm text-gray-800 truncate max-w-[100px]">{tx.customerName || "—"}</p>
                      {tx.customerPhone && <p className="text-[10px] text-gray-400">{tx.customerPhone}</p>}
                    </TableCell>
                    <TableCell className="text-xs text-gray-600">
                      {tx.cardNetwork || "—"}{tx.cardLastFour ? ` ****${tx.cardLastFour}` : ""}
                      {tx.cardType && <span className="text-[10px] text-gray-400 block">{tx.cardType}</span>}
                    </TableCell>
                    <TableCell className="text-xs font-mono text-gray-500">
                      {tx.rrn || tx.approvalCode || "—"}
                    </TableCell>
                    <TableCell className="text-right font-bold text-teal-700">₹{fmt(tx.amount)}</TableCell>
                    <TableCell>
                      <Badge className={`text-[10px] ${tx.settlementStatus === "SETTLED" ? "bg-green-100 text-green-700" : "bg-orange-100 text-orange-700"}`}>
                        {tx.settlementStatus === "SETTLED" ? "सेटल्ड" : "लंबित"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {tx.settlementStatus === "PENDING" && (
                        <Button variant="ghost" size="sm" className="h-7 text-xs text-green-600 hover:bg-green-50"
                          onClick={() => setSettleDialog(tx.id)}>सेटल</Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {(txData?.totalPages || 1) > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft className="h-4 w-4" /></Button>
              <span className="text-sm text-gray-500">पृष्ठ {page} / {txData?.totalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= (txData?.totalPages || 1)} onClick={() => setPage(p => p + 1)}><ChevronRight className="h-4 w-4" /></Button>
            </div>
          )}
        </>
      )}

      {/* Add POS Payment Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="flex items-center gap-2 text-teal-700"><CreditCard className="h-5 w-5" /> नया POS भुगतान</DialogTitle></DialogHeader>
          <div className="grid gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">स्रोत *</Label>
                <Select value={addForm.source} onValueChange={v => setAddForm(p => ({ ...p, source: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(SOURCE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">राशि (₹) *</Label><Input type="number" value={addForm.amount} onChange={e => setAddForm(p => ({ ...p, amount: e.target.value }))} placeholder="0" /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div><Label className="text-xs">दिनांक</Label><Input type="date" value={addForm.transactionDate} onChange={e => setAddForm(p => ({ ...p, transactionDate: e.target.value }))} /></div>
              <div>
                <Label className="text-xs">कार्ड प्रकार</Label>
                <Select value={addForm.cardType || "NONE"} onValueChange={v => setAddForm(p => ({ ...p, cardType: v === "NONE" ? "" : v }))}>
                  <SelectTrigger><SelectValue placeholder="चुनें" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">—</SelectItem>
                    <SelectItem value="DEBIT">Debit</SelectItem>
                    <SelectItem value="CREDIT">Credit</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">नेटवर्क</Label>
                <Select value={addForm.cardNetwork || "NONE"} onValueChange={v => setAddForm(p => ({ ...p, cardNetwork: v === "NONE" ? "" : v }))}>
                  <SelectTrigger><SelectValue placeholder="चुनें" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">—</SelectItem>
                    <SelectItem value="VISA">Visa</SelectItem>
                    <SelectItem value="MASTERCARD">Mastercard</SelectItem>
                    <SelectItem value="RUPAY">RuPay</SelectItem>
                    <SelectItem value="AMEX">Amex</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div><Label className="text-xs">अंतिम 4 अंक</Label><Input value={addForm.cardLastFour} onChange={e => setAddForm(p => ({ ...p, cardLastFour: e.target.value }))} placeholder="1234" maxLength={4} /></div>
              <div><Label className="text-xs">Approval Code</Label><Input value={addForm.approvalCode} onChange={e => setAddForm(p => ({ ...p, approvalCode: e.target.value }))} /></div>
              <div><Label className="text-xs">RRN</Label><Input value={addForm.rrn} onChange={e => setAddForm(p => ({ ...p, rrn: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">ग्राहक नाम</Label><Input value={addForm.customerName} onChange={e => setAddForm(p => ({ ...p, customerName: e.target.value }))} /></div>
              <div><Label className="text-xs">Terminal ID</Label><Input value={addForm.terminalId} onChange={e => setAddForm(p => ({ ...p, terminalId: e.target.value }))} /></div>
            </div>
            <div><Label className="text-xs">नोट</Label><Input value={addForm.note} onChange={e => setAddForm(p => ({ ...p, note: e.target.value }))} placeholder="वैकल्पिक" /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>रद्द करें</Button>
            <Button className="bg-teal-600 hover:bg-teal-700" disabled={!addForm.amount || !addForm.source || recordMut.isPending}
              onClick={handleAdd}>{recordMut.isPending ? "सहेज रहे..." : "भुगतान दर्ज करें"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Settlement Dialog */}
      <Dialog open={!!settleDialog || bulkSettleDialog} onOpenChange={() => { setSettleDialog(null); setBulkSettleDialog(false) }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-green-700">
              <CheckCircle className="h-5 w-5" /> सेटलमेंट दर्ज करें
              {bulkSettleDialog && <span className="text-xs text-gray-400 font-normal">({selectedIds.length} भुगतान)</span>}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <div><Label className="text-xs">सेटलमेंट दिनांक</Label><Input type="date" value={settleForm.settlementDate} onChange={e => setSettleForm(p => ({ ...p, settlementDate: e.target.value }))} /></div>
            <div><Label className="text-xs">संदर्भ / UTR</Label><Input value={settleForm.settlementRef} onChange={e => setSettleForm(p => ({ ...p, settlementRef: e.target.value }))} placeholder="UTR नंबर" /></div>
            <div><Label className="text-xs">POS शुल्क (₹)</Label><Input type="number" value={settleForm.posCharges} onChange={e => setSettleForm(p => ({ ...p, posCharges: e.target.value }))} placeholder="0" /></div>
            <div>
              <Label className="text-xs">बैंक खाता</Label>
              <Select value={settleForm.bankAccountId || "NONE"} onValueChange={v => setSettleForm(p => ({ ...p, bankAccountId: v === "NONE" ? "" : v }))}>
                <SelectTrigger><SelectValue placeholder="चुनें (वैकल्पिक)" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">— चुनें —</SelectItem>
                  {(accounts || []).map(a => <SelectItem key={a.id} value={a.id}>{a.accountName} ({a.bankName})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setSettleDialog(null); setBulkSettleDialog(false) }}>रद्द करें</Button>
            <Button className="bg-green-600 hover:bg-green-700" disabled={settleMut.isPending || bulkSettleMut.isPending}
              onClick={() => settleDialog ? handleSettle(settleDialog) : handleBulkSettle()}>
              {(settleMut.isPending || bulkSettleMut.isPending) ? "सेटल हो रहा..." : "सेटल करें"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
