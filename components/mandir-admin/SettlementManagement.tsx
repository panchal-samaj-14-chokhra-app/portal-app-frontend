"use client"

import { useState } from "react"
import {
  Landmark, TrendingUp, AlertTriangle, CheckCircle, Clock, X, ChevronLeft, ChevronRight,
  CalendarDays, ArrowDownLeft, Eye, Banknote, Percent, FileText,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  useSettlementDashboard, useSettlementList, useSettlementDetail,
  useGenerateSettlements, useMarkSettled,
} from "@/data-hooks/mutation-query/useSettlements"

const fmt = (n: number) => new Intl.NumberFormat("hi-IN").format(Math.round(n))
const fmtDate = (d: string) => new Date(d).toLocaleDateString("hi-IN", { day: "2-digit", month: "short", year: "2-digit" })

const CHANNEL_LABELS: Record<string, string> = { POS: "POS (कार्ड/UPI)", CASHFREE: "Cashfree (ऑनलाइन)" }
const STATUS_CONFIG: Record<string, { label: string; cls: string }> = {
  PENDING: { label: "लंबित", cls: "bg-orange-100 text-orange-700" },
  SETTLED: { label: "सेटल्ड", cls: "bg-green-100 text-green-700" },
  MISMATCH: { label: "विसंगति", cls: "bg-red-100 text-red-700" },
}
const CATEGORY_LABELS: Record<string, string> = {
  CASH_DONATION: "नकद दान", SEVA_BOOKING: "पूजा बुकिंग (काउंटर)", SHRINGAR_BOOKING: "श्रृंगार बुकिंग",
  ESTORE_SALE: "पूजा बुकिंग (वेबसाइट)", DONATION_BOX: "दान पेटी", EXPENSE: "खर्च", ONLINE_DONATION: "ऑनलाइन दान",
}

function StatCard({ label, value, sub, icon: Icon, gradient }: { label: string; value: string; sub?: string; icon: typeof Landmark; gradient: string }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl ${gradient} p-4 text-white shadow-lg`}>
      <div className="absolute -right-3 -top-3 h-16 w-16 rounded-full bg-white/10" />
      <Icon className="absolute right-3 bottom-3 h-8 w-8 text-white/15" />
      <p className="text-white/80 text-[10px] font-semibold uppercase tracking-widest">{label}</p>
      <p className="text-xl font-extrabold mt-1">{value}</p>
      {sub && <p className="text-xs text-white/60 mt-0.5">{sub}</p>}
    </div>
  )
}

export default function SettlementManagement() {
  const { data: dashboard, isLoading: dashLoading } = useSettlementDashboard()
  const [page, setPage] = useState(1)
  const [channelFilter, setChannelFilter] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [showGenerate, setShowGenerate] = useState(false)
  const [generateDate, setGenerateDate] = useState(new Date().toISOString().slice(0, 10))
  const [detailId, setDetailId] = useState<string | null>(null)
  const [settleId, setSettleId] = useState<string | null>(null)
  const [settleForm, setSettleForm] = useState({ actualAmount: "", utrNumber: "", remarks: "", settledAt: new Date().toISOString().slice(0, 10) })

  const { data: listData, isLoading: listLoading } = useSettlementList({
    page, limit: 15,
    channel: channelFilter || undefined, status: statusFilter || undefined,
    from: dateFrom || undefined, to: dateTo || undefined,
  })
  const { data: detail, isLoading: detailLoading } = useSettlementDetail(detailId)
  const generateMut = useGenerateSettlements()
  const settleMut = useMarkSettled()

  const hasFilter = channelFilter || statusFilter || dateFrom || dateTo
  const clearFilters = () => { setChannelFilter(""); setStatusFilter(""); setDateFrom(""); setDateTo(""); setPage(1) }

  const handleGenerate = async () => {
    await generateMut.mutateAsync(generateDate)
    setShowGenerate(false)
  }

  const handleSettle = async () => {
    if (!settleId || !settleForm.actualAmount) return
    await settleMut.mutateAsync({
      id: settleId,
      actualAmount: Number(settleForm.actualAmount),
      utrNumber: settleForm.utrNumber || undefined,
      remarks: settleForm.remarks || undefined,
      settledAt: settleForm.settledAt || undefined,
    })
    setSettleId(null)
    setSettleForm({ actualAmount: "", utrNumber: "", remarks: "", settledAt: new Date().toISOString().slice(0, 10) })
  }

  const openSettle = (s: { id: string; expectedAmount: number }) => {
    setSettleId(s.id)
    setSettleForm({ actualAmount: String(s.expectedAmount), utrNumber: "", remarks: "", settledAt: new Date().toISOString().slice(0, 10) })
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-lg sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Landmark className="h-6 w-6 text-indigo-600" /> सेटलमेंट रिकंसिलिएशन
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">POS एवं ऑनलाइन भुगतान सेटलमेंट ट्रैकिंग</p>
        </div>
        <Button onClick={() => setShowGenerate(true)} className="bg-indigo-600 hover:bg-indigo-700 gap-1">
          <CalendarDays className="h-4 w-4" /> सेटलमेंट जनरेट करें
        </Button>
      </div>

      {/* Dashboard Stats */}
      {dashLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
      ) : dashboard ? (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard label="लंबित सेटलमेंट" value={`₹${fmt(dashboard.pending.amount)}`} sub={`${dashboard.pending.count} लंबित`} icon={Clock} gradient="bg-gradient-to-br from-orange-400 to-orange-500" />
            <StatCard label="इस सप्ताह सेटल्ड" value={`₹${fmt(dashboard.settledThisWeek.amount)}`} sub={`${dashboard.settledThisWeek.count} सेटल्ड`} icon={CheckCircle} gradient="bg-gradient-to-br from-green-500 to-green-600" />
            <StatCard label="औसत शुल्क %" value={`${dashboard.avgFeePercent.toFixed(2)}%`} sub="शुल्क प्रतिशत" icon={Percent} gradient="bg-gradient-to-br from-blue-500 to-blue-600" />
            <StatCard label="विसंगति" value={`${dashboard.mismatchCount}`} sub="मिसमैच सेटलमेंट" icon={AlertTriangle} gradient={`bg-gradient-to-br ${dashboard.mismatchCount > 0 ? "from-red-500 to-red-600" : "from-gray-400 to-gray-500"}`} />
          </div>

          {/* Recent Pending */}
          {dashboard.recentPending.length > 0 && (
            <Card className="border-orange-100">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold text-orange-700 flex items-center gap-2">
                  <Clock className="h-4 w-4" /> हाल के लंबित सेटलमेंट
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y">
                  {dashboard.recentPending.slice(0, 5).map(s => (
                    <div key={s.id} className="flex items-center justify-between px-4 py-2.5 hover:bg-orange-50/50">
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="text-[10px]">{CHANNEL_LABELS[s.channel] || s.channel}</Badge>
                        <span className="text-sm text-gray-700">{fmtDate(s.settlementDate)}</span>
                        <span className="text-xs text-gray-400">{s.transactionCount} ट्रांजेक्शन</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-bold text-orange-600">₹{fmt(s.expectedAmount)}</span>
                        <Button variant="ghost" size="sm" className="h-7 text-xs text-green-600 hover:bg-green-50" onClick={() => openSettle(s)}>सेटल करें</Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      ) : null}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <Select value={channelFilter || "ALL"} onValueChange={v => { setChannelFilter(v === "ALL" ? "" : v); setPage(1) }}>
          <SelectTrigger className="w-full sm:w-[160px] h-8 text-xs"><SelectValue placeholder="सभी चैनल" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">सभी चैनल</SelectItem>
            <SelectItem value="POS">POS (कार्ड/UPI)</SelectItem>
            <SelectItem value="CASHFREE">Cashfree (ऑनलाइन)</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter || "ALL"} onValueChange={v => { setStatusFilter(v === "ALL" ? "" : v); setPage(1) }}>
          <SelectTrigger className="w-full sm:w-[130px] h-8 text-xs"><SelectValue placeholder="सभी स्थिति" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">सभी स्थिति</SelectItem>
            <SelectItem value="PENDING">लंबित</SelectItem>
            <SelectItem value="SETTLED">सेटल्ड</SelectItem>
            <SelectItem value="MISMATCH">विसंगति</SelectItem>
          </SelectContent>
        </Select>
        <Input type="date" value={dateFrom} onChange={e => { setDateFrom(e.target.value); setPage(1) }} className="w-full sm:w-[130px] text-xs h-8" />
        <span className="text-xs text-gray-400">से</span>
        <Input type="date" value={dateTo} onChange={e => { setDateTo(e.target.value); setPage(1) }} className="w-full sm:w-[130px] text-xs h-8" />
        {hasFilter && <Button variant="ghost" size="sm" className="h-8 text-xs text-gray-500" onClick={clearFilters}><X className="h-3.5 w-3.5 mr-1" /> हटाएं</Button>}
      </div>

      {/* Settlement Table */}
      {listLoading ? (
        <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
      ) : (
        <>
          <div className="rounded-xl border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50/80">
                  <TableHead className="text-xs font-semibold">दिनांक</TableHead>
                  <TableHead className="text-xs font-semibold">चैनल</TableHead>
                  <TableHead className="text-xs font-semibold text-center">ट्रांजेक्शन</TableHead>
                  <TableHead className="text-xs font-semibold text-right">अपेक्षित राशि</TableHead>
                  <TableHead className="text-xs font-semibold text-right">वास्तविक राशि</TableHead>
                  <TableHead className="text-xs font-semibold text-right">शुल्क</TableHead>
                  <TableHead className="text-xs font-semibold">UTR</TableHead>
                  <TableHead className="text-xs font-semibold">स्थिति</TableHead>
                  <TableHead className="text-xs font-semibold w-24"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(listData?.settlements || []).length === 0 ? (
                  <TableRow><TableCell colSpan={9} className="text-center text-gray-400 py-8">कोई सेटलमेंट नहीं मिला</TableCell></TableRow>
                ) : (listData?.settlements || []).map(s => {
                  const sc = STATUS_CONFIG[s.status] || STATUS_CONFIG.PENDING
                  return (
                    <TableRow key={s.id} className="hover:bg-indigo-50/30">
                      <TableCell className="text-xs text-gray-600">{fmtDate(s.settlementDate)}</TableCell>
                      <TableCell><Badge variant="outline" className="text-[10px]">{CHANNEL_LABELS[s.channel] || s.channel}</Badge></TableCell>
                      <TableCell className="text-center text-xs font-medium text-gray-700">{s.transactionCount}</TableCell>
                      <TableCell className="text-right font-bold text-gray-800">₹{fmt(s.expectedAmount)}</TableCell>
                      <TableCell className="text-right font-bold text-green-700">{s.actualAmount != null ? `₹${fmt(s.actualAmount)}` : "—"}</TableCell>
                      <TableCell className="text-right text-xs text-gray-500">
                        {s.fees != null ? `₹${fmt(s.fees)}` : "—"}
                        {s.feePercent != null && <span className="text-[10px] text-gray-400 ml-1">({s.feePercent.toFixed(1)}%)</span>}
                      </TableCell>
                      <TableCell className="text-xs font-mono text-gray-500 max-w-[100px] truncate">{s.utrNumber || "—"}</TableCell>
                      <TableCell><Badge className={`text-[10px] ${sc.cls}`}>{sc.label}</Badge></TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-indigo-600 hover:bg-indigo-50" onClick={() => setDetailId(s.id)}>
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          {s.status === "PENDING" && (
                            <Button variant="ghost" size="sm" className="h-7 text-xs text-green-600 hover:bg-green-50" onClick={() => openSettle(s)}>
                              सेटल
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          {(listData?.totalPages || 1) > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft className="h-4 w-4" /></Button>
              <span className="text-sm text-gray-500">पृष्ठ {page} / {listData?.totalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= (listData?.totalPages || 1)} onClick={() => setPage(p => p + 1)}><ChevronRight className="h-4 w-4" /></Button>
            </div>
          )}
        </>
      )}

      {/* Generate Settlements Dialog */}
      <Dialog open={showGenerate} onOpenChange={setShowGenerate}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-indigo-700">
              <CalendarDays className="h-5 w-5" /> सेटलमेंट जनरेट करें
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <div>
              <Label className="text-xs">दिनांक चुनें</Label>
              <Input type="date" value={generateDate} onChange={e => setGenerateDate(e.target.value)} />
            </div>
            <p className="text-xs text-gray-500">
              चुनी हुई तारीख के सभी POS और Cashfree ट्रांजेक्शन को ग्रुप करके लंबित सेटलमेंट बनाया जाएगा।
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowGenerate(false)}>रद्द करें</Button>
            <Button className="bg-indigo-600 hover:bg-indigo-700" disabled={!generateDate || generateMut.isPending} onClick={handleGenerate}>
              {generateMut.isPending ? "जनरेट हो रहा..." : "जनरेट करें"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Settle Dialog */}
      <Dialog open={!!settleId} onOpenChange={() => setSettleId(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-green-700">
              <CheckCircle className="h-5 w-5" /> सेटलमेंट दर्ज करें
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <div>
              <Label className="text-xs">वास्तविक राशि (₹) *</Label>
              <Input type="number" value={settleForm.actualAmount} onChange={e => setSettleForm(p => ({ ...p, actualAmount: e.target.value }))} placeholder="बैंक में प्राप्त राशि" />
            </div>
            <div>
              <Label className="text-xs">UTR / संदर्भ नंबर</Label>
              <Input value={settleForm.utrNumber} onChange={e => setSettleForm(p => ({ ...p, utrNumber: e.target.value }))} placeholder="UTR नंबर" />
            </div>
            <div>
              <Label className="text-xs">सेटलमेंट दिनांक</Label>
              <Input type="date" value={settleForm.settledAt} onChange={e => setSettleForm(p => ({ ...p, settledAt: e.target.value }))} />
            </div>
            <div>
              <Label className="text-xs">टिप्पणी</Label>
              <Textarea value={settleForm.remarks} onChange={e => setSettleForm(p => ({ ...p, remarks: e.target.value }))} placeholder="वैकल्पिक टिप्पणी" rows={2} />
            </div>
            <p className="text-[11px] text-gray-400">
              यदि वास्तविक राशि और अपेक्षित राशि में 5% से अधिक अंतर होगा तो &quot;विसंगति&quot; चिह्नित होगा।
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSettleId(null)}>रद्द करें</Button>
            <Button className="bg-green-600 hover:bg-green-700" disabled={!settleForm.actualAmount || settleMut.isPending} onClick={handleSettle}>
              {settleMut.isPending ? "सेटल हो रहा..." : "सेटल करें"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog open={!!detailId} onOpenChange={() => setDetailId(null)}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-indigo-700">
              <FileText className="h-5 w-5" /> सेटलमेंट विवरण
            </DialogTitle>
          </DialogHeader>
          {detailLoading ? (
            <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-8 rounded" />)}</div>
          ) : detail ? (
            <div className="space-y-4">
              {/* Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-[10px] text-gray-500 uppercase font-semibold">चैनल</p>
                  <p className="text-sm font-bold text-gray-800">{CHANNEL_LABELS[detail.channel] || detail.channel}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-[10px] text-gray-500 uppercase font-semibold">दिनांक</p>
                  <p className="text-sm font-bold text-gray-800">{fmtDate(detail.settlementDate)}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-[10px] text-gray-500 uppercase font-semibold">अपेक्षित राशि</p>
                  <p className="text-sm font-bold text-gray-800">₹{fmt(detail.expectedAmount)}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-[10px] text-gray-500 uppercase font-semibold">वास्तविक राशि</p>
                  <p className="text-sm font-bold text-green-700">{detail.actualAmount != null ? `₹${fmt(detail.actualAmount)}` : "—"}</p>
                </div>
                {detail.fees != null && (
                  <div className="bg-gray-50 rounded-lg p-3">
                    <p className="text-[10px] text-gray-500 uppercase font-semibold">शुल्क</p>
                    <p className="text-sm font-bold text-blue-700">₹{fmt(detail.fees)} ({detail.feePercent?.toFixed(2)}%)</p>
                  </div>
                )}
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-[10px] text-gray-500 uppercase font-semibold">स्थिति</p>
                  <Badge className={`text-xs ${(STATUS_CONFIG[detail.status] || STATUS_CONFIG.PENDING).cls}`}>
                    {(STATUS_CONFIG[detail.status] || STATUS_CONFIG.PENDING).label}
                  </Badge>
                </div>
                {detail.utrNumber && (
                  <div className="bg-gray-50 rounded-lg p-3 col-span-2">
                    <p className="text-[10px] text-gray-500 uppercase font-semibold">UTR नंबर</p>
                    <p className="text-sm font-mono text-gray-800">{detail.utrNumber}</p>
                  </div>
                )}
                {detail.remarks && (
                  <div className="bg-gray-50 rounded-lg p-3 col-span-2">
                    <p className="text-[10px] text-gray-500 uppercase font-semibold">टिप्पणी</p>
                    <p className="text-sm text-gray-700">{detail.remarks}</p>
                  </div>
                )}
              </div>

              {/* Transactions */}
              <div>
                <h3 className="text-sm font-bold text-gray-700 mb-2">ट्रांजेक्शन ({detail.transactions.length})</h3>
                <div className="rounded-lg border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-gray-50/80">
                        <TableHead className="text-[11px] font-semibold">श्रेणी</TableHead>
                        <TableHead className="text-[11px] font-semibold">विवरण</TableHead>
                        <TableHead className="text-[11px] font-semibold">दाता</TableHead>
                        <TableHead className="text-[11px] font-semibold">भुगतान</TableHead>
                        <TableHead className="text-[11px] font-semibold text-right">राशि</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {detail.transactions.map(tx => (
                        <TableRow key={tx.id} className="hover:bg-indigo-50/30">
                          <TableCell className="text-xs">
                            <Badge variant="outline" className="text-[10px]">
                              {(tx.ledger && CATEGORY_LABELS[tx.ledger.category]) || tx.source || "—"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-gray-600 max-w-[150px] truncate">{tx.ledger?.description || "—"}</TableCell>
                          <TableCell className="text-xs text-gray-600">{tx.ledger?.donorName || "—"}</TableCell>
                          <TableCell className="text-xs text-gray-500">{tx.ledger?.paymentMode || "—"}</TableCell>
                          <TableCell className="text-right text-xs font-bold text-indigo-700">₹{fmt(tx.amount)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
