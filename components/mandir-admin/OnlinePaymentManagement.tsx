"use client"

import { useState } from "react"
import {
  CreditCard, TrendingUp, ArrowDownLeft, Clock, CheckCircle, IndianRupee,
  Filter, X, ChevronLeft, ChevronRight, Search, Check, Building2, AlertCircle, RefreshCw,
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
  useOnlineDashboard, useOnlinePayments, useSettleOnline, useBulkSettleOnline,
} from "@/data-hooks/mutation-query/usePayments"
import { useBankAccounts } from "@/data-hooks/mutation-query/useBank"

const fmt = (n: number) => new Intl.NumberFormat("hi-IN").format(Math.round(n))
const fmtDate = (d: string | null) => d ? new Date(d).toLocaleDateString("hi-IN", { day: "2-digit", month: "short", year: "2-digit" }) : "—"
const fmtTime = (d: string | null) => d ? new Date(d).toLocaleString("hi-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—"

const SOURCE_LABELS: Record<string, string> = {
  DONATION: "ऑनलाइन दान", SHRINGAR: "श्रृंगार बुकिंग", SEVA: "पूजा बुकिंग (काउंटर)", ESTORE: "पूजा बुकिंग (वेबसाइट)",
  SEVA_COUNTER_UPI: "पूजा काउंटर UPI", SHRINGAR_COUNTER_UPI: "श्रृंगार काउंटर UPI", COUNTER_UPI: "काउंटर UPI",
}

const METHOD_LABELS: Record<string, string> = {
  upi: "UPI", net_banking: "नेट बैंकिंग", credit_card: "क्रेडिट कार्ड", debit_card: "डेबिट कार्ड",
  wallet: "वॉलेट", emi: "EMI", UPI: "UPI", CARD: "कार्ड",
}

const STATUS_BADGES: Record<string, { label: string; cls: string }> = {
  PAID: { label: "सफल", cls: "bg-green-100 text-green-700" },
  PENDING: { label: "लंबित", cls: "bg-yellow-100 text-yellow-700" },
  FAILED: { label: "विफल", cls: "bg-red-100 text-red-700" },
  REFUNDED: { label: "वापस", cls: "bg-purple-100 text-purple-700" },
  DROPPED: { label: "छोड़ा", cls: "bg-gray-100 text-gray-500" },
}

const SETTLE_BADGES: Record<string, { label: string; cls: string }> = {
  PENDING: { label: "लंबित", cls: "bg-orange-100 text-orange-700" },
  SETTLED: { label: "सेटल्ड", cls: "bg-green-100 text-green-700" },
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

export default function OnlinePaymentManagement() {
  const { data: dashboard, isLoading: dashLoading, isError: dashError, error: dashErrObj, refetch: refetchDash } = useOnlineDashboard()
  const { data: accounts } = useBankAccounts()
  const [page, setPage] = useState(1)
  const [sourceFilter, setSourceFilter] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [settleFilter, setSettleFilter] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [search, setSearch] = useState("")
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [settleDialog, setSettleDialog] = useState<string | null>(null)
  const [bulkSettleDialog, setBulkSettleDialog] = useState(false)
  const [settleForm, setSettleForm] = useState({ settlementDate: new Date().toISOString().slice(0, 10), settlementRef: "", gatewayCharges: "", bankAccountId: "" })

  const settleMut = useSettleOnline()
  const bulkSettleMut = useBulkSettleOnline()

  const { data: txData, isLoading: txLoading, isError: txError, error: txErrObj, refetch: refetchTx } = useOnlinePayments(page, {
    source: sourceFilter || undefined, paymentStatus: statusFilter || undefined,
    settlementStatus: settleFilter || undefined, from: dateFrom || undefined,
    to: dateTo || undefined, search: search || undefined,
  })

  const hasFilter = sourceFilter || statusFilter || settleFilter || dateFrom || dateTo || search
  const clearFilters = () => { setSourceFilter(""); setStatusFilter(""); setSettleFilter(""); setDateFrom(""); setDateTo(""); setSearch(""); setPage(1) }

  const handleSettle = async (id: string) => {
    await settleMut.mutateAsync({
      id, settlementStatus: "SETTLED",
      settlementDate: settleForm.settlementDate,
      settlementRef: settleForm.settlementRef || undefined,
      gatewayCharges: settleForm.gatewayCharges ? Number(settleForm.gatewayCharges) : undefined,
      bankAccountId: settleForm.bankAccountId || undefined,
    })
    setSettleDialog(null)
    setSettleForm({ settlementDate: new Date().toISOString().slice(0, 10), settlementRef: "", gatewayCharges: "", bankAccountId: "" })
  }

  const handleBulkSettle = async () => {
    await bulkSettleMut.mutateAsync({
      ids: selectedIds, settlementStatus: "SETTLED",
      settlementDate: settleForm.settlementDate,
      settlementRef: settleForm.settlementRef || undefined,
      gatewayCharges: settleForm.gatewayCharges ? Number(settleForm.gatewayCharges) : undefined,
      bankAccountId: settleForm.bankAccountId || undefined,
    })
    setBulkSettleDialog(false); setSelectedIds([])
    setSettleForm({ settlementDate: new Date().toISOString().slice(0, 10), settlementRef: "", gatewayCharges: "", bankAccountId: "" })
  }

  const toggleSelect = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <CreditCard className="h-6 w-6 text-indigo-600" /> ऑनलाइन भुगतान
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">सभी ऑनलाइन पेमेंट, सेटलमेंट ट्रैकिंग</p>
      </div>

      {/* Dashboard Stats */}
      {dashError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-center gap-3">
          <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-medium text-red-700">डैशबोर्ड लोड नहीं हो सका</p>
            <p className="text-xs text-red-500 mt-0.5">{(dashErrObj as Error)?.message || "सर्वर त्रुटि"}</p>
          </div>
          <Button variant="outline" size="sm" className="text-red-600 border-red-200 hover:bg-red-100 gap-1" onClick={() => refetchDash()}>
            <RefreshCw className="h-3.5 w-3.5" /> पुनः प्रयास
          </Button>
        </div>
      ) : dashLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
      ) : dashboard ? (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard label="कुल ऑनलाइन संग्रह" value={`₹${fmt(dashboard.totalCollection)}`} sub={`${dashboard.totalCount} भुगतान`} gradient="bg-gradient-to-br from-indigo-500 to-indigo-600" />
            <StatCard label="आज का संग्रह" value={`₹${fmt(dashboard.todayCollection)}`} sub={`${dashboard.todayCount} भुगतान`} gradient="bg-gradient-to-br from-emerald-500 to-emerald-600" />
            <StatCard label="इस माह" value={`₹${fmt(dashboard.monthCollection)}`} sub={`${dashboard.monthCount} भुगतान`} gradient="bg-gradient-to-br from-blue-500 to-blue-600" />
            <StatCard label="सेटलमेंट लंबित" value={`₹${fmt(dashboard.pendingSettlementAmount)}`} sub={`${dashboard.pendingSettlementCount} लंबित`} gradient="bg-gradient-to-br from-orange-400 to-orange-500" />
          </div>

          {/* Source & Method Breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {dashboard.bySource.length > 0 && (
              <Card className="border-gray-100">
                <CardHeader className="pb-2"><CardTitle className="text-sm font-bold text-gray-700">स्रोत-वार संग्रह</CardTitle></CardHeader>
                <CardContent className="p-0">
                  <div className="divide-y">
                    {dashboard.bySource.map(s => (
                      <div key={s.source} className="flex items-center justify-between px-4 py-2">
                        <span className="text-sm text-gray-700">{SOURCE_LABELS[s.source] || s.source}</span>
                        <div className="text-right">
                          <span className="text-sm font-bold text-indigo-600">₹{fmt(s.total)}</span>
                          <span className="text-[10px] text-gray-400 ml-1">({s.count})</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
            {dashboard.byMethod.length > 0 && (
              <Card className="border-gray-100">
                <CardHeader className="pb-2"><CardTitle className="text-sm font-bold text-gray-700">भुगतान विधि</CardTitle></CardHeader>
                <CardContent className="p-0">
                  <div className="divide-y">
                    {dashboard.byMethod.map(m => (
                      <div key={m.method} className="flex items-center justify-between px-4 py-2">
                        <span className="text-sm text-gray-700">{METHOD_LABELS[m.method] || m.method}</span>
                        <div className="text-right">
                          <span className="text-sm font-bold text-blue-600">₹{fmt(m.total)}</span>
                          <span className="text-[10px] text-gray-400 ml-1">({m.count})</span>
                        </div>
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
          <SelectTrigger className="w-full sm:w-[140px] h-8 text-xs"><SelectValue placeholder="सभी स्रोत" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">सभी स्रोत</SelectItem>
            <SelectItem value="DONATION">ऑनलाइन दान</SelectItem>
            <SelectItem value="SHRINGAR">श्रृंगार</SelectItem>
            <SelectItem value="SEVA">पूजा (काउंटर)</SelectItem>
            <SelectItem value="ESTORE">पूजा (वेबसाइट)</SelectItem>
            <SelectItem value="SEVA_COUNTER_UPI">पूजा काउंटर UPI</SelectItem>
            <SelectItem value="SHRINGAR_COUNTER_UPI">श्रृंगार काउंटर UPI</SelectItem>
            <SelectItem value="COUNTER_UPI">काउंटर UPI</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter || "ALL"} onValueChange={v => { setStatusFilter(v === "ALL" ? "" : v); setPage(1) }}>
          <SelectTrigger className="w-full sm:w-[120px] h-8 text-xs"><SelectValue placeholder="सभी स्थिति" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">सभी स्थिति</SelectItem>
            <SelectItem value="PAID">सफल</SelectItem>
            <SelectItem value="PENDING">लंबित</SelectItem>
            <SelectItem value="FAILED">विफल</SelectItem>
          </SelectContent>
        </Select>
        <Select value={settleFilter || "ALL"} onValueChange={v => { setSettleFilter(v === "ALL" ? "" : v); setPage(1) }}>
          <SelectTrigger className="w-full sm:w-[140px] h-8 text-xs"><SelectValue placeholder="सेटलमेंट" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">सभी</SelectItem>
            <SelectItem value="PENDING">सेटलमेंट लंबित</SelectItem>
            <SelectItem value="SETTLED">सेटल्ड</SelectItem>
          </SelectContent>
        </Select>
        <Input type="date" value={dateFrom} onChange={e => { setDateFrom(e.target.value); setPage(1) }} className="w-full sm:w-[130px] text-xs h-8" />
        <span className="text-xs text-gray-400">से</span>
        <Input type="date" value={dateTo} onChange={e => { setDateTo(e.target.value); setPage(1) }} className="w-full sm:w-[130px] text-xs h-8" />
        {hasFilter && (
          <Button variant="ghost" size="sm" className="h-8 text-xs text-gray-500" onClick={clearFilters}>
            <X className="h-3.5 w-3.5 mr-1" /> हटाएं
          </Button>
        )}
      </div>

      {/* Bulk Actions */}
      {selectedIds.length > 0 && (
        <div className="flex items-center gap-3 bg-indigo-50 p-2 rounded-lg">
          <span className="text-sm text-indigo-700 font-medium">{selectedIds.length} चयनित</span>
          <Button size="sm" className="bg-green-600 hover:bg-green-700 gap-1" onClick={() => setBulkSettleDialog(true)}>
            <Check className="h-3.5 w-3.5" /> सेटल करें
          </Button>
          <Button variant="ghost" size="sm" className="text-xs" onClick={() => setSelectedIds([])}>रद्द</Button>
        </div>
      )}

      {/* Transaction Table */}
      {txError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 flex flex-col items-center gap-3">
          <AlertCircle className="h-8 w-8 text-red-400" />
          <div className="text-center">
            <p className="text-sm font-medium text-red-700">भुगतान डेटा लोड नहीं हो सका</p>
            <p className="text-xs text-red-500 mt-1">{(txErrObj as Error)?.message || "सर्वर त्रुटि — कृपया पुनः प्रयास करें"}</p>
          </div>
          <Button variant="outline" size="sm" className="text-red-600 border-red-200 hover:bg-red-100 gap-1" onClick={() => refetchTx()}>
            <RefreshCw className="h-3.5 w-3.5" /> पुनः प्रयास करें
          </Button>
        </div>
      ) : txLoading ? (
        <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
      ) : (
        <>
          <div className="rounded-xl border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50/80">
                  <TableHead className="w-10"></TableHead>
                  <TableHead className="text-xs font-semibold">दिनांक</TableHead>
                  <TableHead className="text-xs font-semibold">Order ID</TableHead>
                  <TableHead className="text-xs font-semibold">स्रोत</TableHead>
                  <TableHead className="text-xs font-semibold">ग्राहक</TableHead>
                  <TableHead className="text-xs font-semibold">विधि</TableHead>
                  <TableHead className="text-xs font-semibold text-right">राशि</TableHead>
                  <TableHead className="text-xs font-semibold">भुगतान</TableHead>
                  <TableHead className="text-xs font-semibold">सेटलमेंट</TableHead>
                  <TableHead className="text-xs font-semibold w-16"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(txData?.transactions || []).length === 0 ? (
                  <TableRow><TableCell colSpan={10} className="text-center text-gray-400 py-8">कोई भुगतान नहीं</TableCell></TableRow>
                ) : (txData?.transactions || []).map(tx => {
                  const ps = STATUS_BADGES[tx.paymentStatus] || STATUS_BADGES.PENDING
                  const ss = SETTLE_BADGES[tx.settlementStatus] || SETTLE_BADGES.PENDING
                  return (
                    <TableRow key={tx.id} className="hover:bg-indigo-50/30">
                      <TableCell>
                        {tx.paymentStatus === "PAID" && tx.settlementStatus === "PENDING" && (
                          <Checkbox checked={selectedIds.includes(tx.id)} onCheckedChange={() => toggleSelect(tx.id)} />
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-gray-600">{fmtTime(tx.paidAt || tx.createdAt)}</TableCell>
                      <TableCell className="text-xs font-mono text-gray-500 max-w-[120px] truncate">{tx.orderId}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px]">{SOURCE_LABELS[tx.source] || tx.source}</Badge>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm text-gray-800 truncate max-w-[120px]">{tx.customerName || "—"}</p>
                        {tx.customerPhone && <p className="text-[10px] text-gray-400">{tx.customerPhone}</p>}
                      </TableCell>
                      <TableCell className="text-xs text-gray-600">{METHOD_LABELS[tx.paymentMethod || ""] || tx.paymentMethod || "—"}</TableCell>
                      <TableCell className="text-right font-bold text-indigo-700">₹{fmt(tx.amount)}</TableCell>
                      <TableCell><Badge className={`text-[10px] ${ps.cls}`}>{ps.label}</Badge></TableCell>
                      <TableCell><Badge className={`text-[10px] ${ss.cls}`}>{ss.label}</Badge></TableCell>
                      <TableCell>
                        {tx.paymentStatus === "PAID" && tx.settlementStatus === "PENDING" && (
                          <Button variant="ghost" size="sm" className="h-7 text-xs text-green-600 hover:bg-green-50"
                            onClick={() => setSettleDialog(tx.id)}>
                            सेटल
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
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
            <div><Label className="text-xs">गेटवे शुल्क (₹)</Label><Input type="number" value={settleForm.gatewayCharges} onChange={e => setSettleForm(p => ({ ...p, gatewayCharges: e.target.value }))} placeholder="0" /></div>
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
            <Button className="bg-green-600 hover:bg-green-700"
              disabled={settleMut.isPending || bulkSettleMut.isPending}
              onClick={() => settleDialog ? handleSettle(settleDialog) : handleBulkSettle()}>
              {(settleMut.isPending || bulkSettleMut.isPending) ? "सेटल हो रहा..." : "सेटल करें"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
