"use client"

import { useState } from "react"
import {
  Landmark, Plus, TrendingUp, TrendingDown, IndianRupee, ArrowUpRight,
  ArrowDownLeft, Trash2, Eye, ChevronLeft, ChevronRight, Building2, Wallet, CalendarDays, X,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  useBankDashboard, useBankAccounts, useBankTransactions,
  useCreateAccount, useUpdateAccount, useDeleteAccount,
  useAddTransaction, useDeleteTransaction,
} from "@/data-hooks/mutation-query/useBank"
import type { BankAccount, BankTransaction } from "@/data-hooks/requests/bank"

const fmt = (n: number) => new Intl.NumberFormat("hi-IN").format(Math.round(n))
const MONTHS_HI = ["जनवरी","फ़रवरी","मार्च","अप्रैल","मई","जून","जुलाई","अगस्त","सितंबर","अक्टूबर","नवंबर","दिसंबर"]

const ACCOUNT_TYPE_LABELS: Record<string, string> = {
  SAVINGS: "बचत खाता", CURRENT: "चालू खाता", FD: "सावधि जमा", OTHER: "अन्य",
}

const TX_CATEGORIES = [
  { value: "CASH_DEPOSIT", label: "नकद जमा" },
  { value: "CHEQUE_DEPOSIT", label: "चेक जमा" },
  { value: "ONLINE_TRANSFER", label: "ऑनलाइन ट्रांसफर" },
  { value: "DONATION_DEPOSIT", label: "दान जमा" },
  { value: "INTEREST", label: "ब्याज" },
  { value: "EXPENSE_PAYMENT", label: "खर्च भुगतान" },
  { value: "VENDOR_PAYMENT", label: "विक्रेता भुगतान" },
  { value: "OTHER", label: "अन्य" },
]

function AccountCard({ account, onView, onEdit }: { account: BankAccount; onView: () => void; onEdit: () => void }) {
  return (
    <Card className="border-gray-100 hover:shadow-md transition-all cursor-pointer group" onClick={onView}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-blue-50 p-2.5">
              <Landmark className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="font-semibold text-gray-900 text-sm">{account.accountName}</p>
              <p className="text-xs text-gray-500">{account.bankName}</p>
            </div>
          </div>
          <Badge variant="outline" className="text-[10px] border-gray-200 text-gray-500">
            {ACCOUNT_TYPE_LABELS[account.accountType] || account.accountType}
          </Badge>
        </div>
        {account.accountNumber && (
          <p className="text-xs text-gray-400 font-mono mb-2">
            ****{account.accountNumber.slice(-4)}
            {account.ifscCode ? ` • ${account.ifscCode}` : ""}
          </p>
        )}
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[10px] text-gray-400 uppercase tracking-wide font-medium">वर्तमान शेष</p>
            <p className="text-xl font-bold text-gray-900">₹{fmt(account.currentBalance)}</p>
          </div>
          <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100 transition-opacity text-blue-600 hover:text-blue-700 hover:bg-blue-50"
            onClick={(e) => { e.stopPropagation(); onEdit() }}>
            विवरण
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

function AddAccountDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const create = useCreateAccount()
  const [form, setForm] = useState({ accountName: "", bankName: "", accountNumber: "", ifscCode: "", branchName: "", accountType: "SAVINGS", openingBalance: "", note: "" })
  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))

  const handleSubmit = async () => {
    await create.mutateAsync({ ...form, openingBalance: Number(form.openingBalance || 0) } as any)
    setForm({ accountName: "", bankName: "", accountNumber: "", ifscCode: "", branchName: "", accountType: "SAVINGS", openingBalance: "", note: "" })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-blue-700">
            <Landmark className="h-5 w-5" /> नया बैंक खाता जोड़ें
          </DialogTitle>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">खाता नाम *</Label><Input value={form.accountName} onChange={e => set("accountName", e.target.value)} placeholder="मंदिर मुख्य खाता" /></div>
            <div><Label className="text-xs">बैंक नाम *</Label><Input value={form.bankName} onChange={e => set("bankName", e.target.value)} placeholder="State Bank of India" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">खाता संख्या</Label><Input value={form.accountNumber} onChange={e => set("accountNumber", e.target.value)} placeholder="1234567890" /></div>
            <div><Label className="text-xs">IFSC कोड</Label><Input value={form.ifscCode} onChange={e => set("ifscCode", e.target.value)} placeholder="SBIN0001234" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">शाखा</Label><Input value={form.branchName} onChange={e => set("branchName", e.target.value)} placeholder="बांसवाड़ा" /></div>
            <div>
              <Label className="text-xs">खाता प्रकार</Label>
              <Select value={form.accountType} onValueChange={v => set("accountType", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="SAVINGS">बचत खाता</SelectItem>
                  <SelectItem value="CURRENT">चालू खाता</SelectItem>
                  <SelectItem value="FD">सावधि जमा</SelectItem>
                  <SelectItem value="OTHER">अन्य</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">शुरुआती शेष (₹)</Label><Input type="number" value={form.openingBalance} onChange={e => set("openingBalance", e.target.value)} placeholder="0" /></div>
            <div><Label className="text-xs">नोट</Label><Input value={form.note} onChange={e => set("note", e.target.value)} placeholder="वैकल्पिक" /></div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>रद्द करें</Button>
          <Button onClick={handleSubmit} disabled={!form.accountName || !form.bankName || create.isPending}
            className="bg-blue-600 hover:bg-blue-700">
            {create.isPending ? "सहेज रहे..." : "खाता बनाएं"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function AddTransactionDialog({ accountId, open, onOpenChange }: { accountId: string; open: boolean; onOpenChange: (v: boolean) => void }) {
  const addTx = useAddTransaction()
  const today = new Date().toISOString().slice(0, 10)
  const [form, setForm] = useState({ type: "DEPOSIT" as "DEPOSIT" | "WITHDRAWAL", amount: "", description: "", referenceNumber: "", category: "", transactionDate: today, note: "" })
  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))

  const handleSubmit = async () => {
    await addTx.mutateAsync({ accountId, ...form, amount: Number(form.amount) })
    setForm({ type: "DEPOSIT", amount: "", description: "", referenceNumber: "", category: "", transactionDate: today, note: "" })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {form.type === "DEPOSIT"
              ? <><ArrowDownLeft className="h-5 w-5 text-emerald-600" /> जमा (Deposit)</>
              : <><ArrowUpRight className="h-5 w-5 text-red-600" /> निकासी (Withdrawal)</>}
          </DialogTitle>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-2">
            <Button variant={form.type === "DEPOSIT" ? "default" : "outline"}
              className={form.type === "DEPOSIT" ? "bg-emerald-600 hover:bg-emerald-700" : ""}
              onClick={() => set("type", "DEPOSIT")}>
              <ArrowDownLeft className="h-4 w-4 mr-1" /> जमा
            </Button>
            <Button variant={form.type === "WITHDRAWAL" ? "default" : "outline"}
              className={form.type === "WITHDRAWAL" ? "bg-red-600 hover:bg-red-700" : ""}
              onClick={() => set("type", "WITHDRAWAL")}>
              <ArrowUpRight className="h-4 w-4 mr-1" /> निकासी
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">राशि (₹) *</Label><Input type="number" value={form.amount} onChange={e => set("amount", e.target.value)} placeholder="0" /></div>
            <div><Label className="text-xs">दिनांक</Label><Input type="date" value={form.transactionDate} onChange={e => set("transactionDate", e.target.value)} /></div>
          </div>
          <div><Label className="text-xs">विवरण</Label><Input value={form.description} onChange={e => set("description", e.target.value)} placeholder="लेन-देन का विवरण" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">श्रेणी</Label>
              <Select value={form.category} onValueChange={v => set("category", v)}>
                <SelectTrigger><SelectValue placeholder="चुनें" /></SelectTrigger>
                <SelectContent>
                  {TX_CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label className="text-xs">संदर्भ संख्या</Label><Input value={form.referenceNumber} onChange={e => set("referenceNumber", e.target.value)} placeholder="चेक नं. / UTR" /></div>
          </div>
          <div><Label className="text-xs">नोट</Label><Input value={form.note} onChange={e => set("note", e.target.value)} placeholder="वैकल्पिक" /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>रद्द करें</Button>
          <Button onClick={handleSubmit} disabled={!form.amount || addTx.isPending}
            className={form.type === "DEPOSIT" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-red-600 hover:bg-red-700"}>
            {addTx.isPending ? "सहेज रहे..." : (form.type === "DEPOSIT" ? "जमा करें" : "निकासी करें")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function AccountDetail({ account, onBack }: { account: BankAccount; onBack: () => void }) {
  const [page, setPage] = useState(1)
  const [showAddTx, setShowAddTx] = useState(false)
  const [deleteTxId, setDeleteTxId] = useState<string | null>(null)
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const { data: txData, isLoading } = useBankTransactions(account.id, page, dateFrom || undefined, dateTo || undefined)
  const deleteTx = useDeleteTransaction()
  const hasDateFilter = dateFrom || dateTo

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" onClick={onBack} className="h-9 w-9 rounded-lg">
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <Landmark className="h-5 w-5 text-blue-600" />
            {account.accountName}
          </h2>
          <p className="text-xs text-gray-500">{account.bankName} {account.branchName ? `• ${account.branchName}` : ""} {account.accountNumber ? `• ****${account.accountNumber.slice(-4)}` : ""}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] text-gray-400 uppercase font-medium">वर्तमान शेष</p>
          <p className="text-2xl font-bold text-blue-700">₹{fmt(account.currentBalance)}</p>
        </div>
      </div>

      <div className="flex flex-wrap justify-between items-center gap-2">
        <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-1.5">
          <CalendarDays className="h-4 w-4 text-gray-400" /> लेन-देन इतिहास
        </h3>
        <Button size="sm" onClick={() => setShowAddTx(true)} className="bg-blue-600 hover:bg-blue-700 gap-1">
          <Plus className="h-3.5 w-3.5" /> नया लेन-देन
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Input type="date" value={dateFrom} onChange={e => { setDateFrom(e.target.value); setPage(1) }} className="w-[150px] text-xs h-8" />
        <span className="text-xs text-gray-400">से</span>
        <Input type="date" value={dateTo} onChange={e => { setDateTo(e.target.value); setPage(1) }} className="w-[150px] text-xs h-8" />
        {hasDateFilter && (
          <Button variant="ghost" size="sm" className="h-8 text-xs text-gray-500" onClick={() => { setDateFrom(""); setDateTo(""); setPage(1) }}>
            <X className="h-3.5 w-3.5 mr-1" /> फ़िल्टर हटाएं
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2">{Array.from({length: 5}).map((_,i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
      ) : (
        <>
          <div className="rounded-xl border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50/80">
                  <TableHead className="text-xs font-semibold">दिनांक</TableHead>
                  <TableHead className="text-xs font-semibold">विवरण</TableHead>
                  <TableHead className="text-xs font-semibold">श्रेणी</TableHead>
                  <TableHead className="text-xs font-semibold text-right">जमा</TableHead>
                  <TableHead className="text-xs font-semibold text-right">निकासी</TableHead>
                  <TableHead className="text-xs font-semibold text-right">शेष</TableHead>
                  <TableHead className="text-xs font-semibold w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(txData?.transactions || []).length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center text-gray-400 py-8">कोई लेन-देन नहीं</TableCell></TableRow>
                ) : (txData?.transactions || []).map(tx => (
                  <TableRow key={tx.id} className="hover:bg-blue-50/30">
                    <TableCell className="text-xs text-gray-600">{new Date(tx.transactionDate).toLocaleDateString("hi-IN", { day: "2-digit", month: "short", year: "2-digit" })}</TableCell>
                    <TableCell>
                      <p className="text-sm text-gray-800">{tx.description || "—"}</p>
                      {tx.referenceNumber && <p className="text-[10px] text-gray-400">Ref: {tx.referenceNumber}</p>}
                    </TableCell>
                    <TableCell className="text-xs text-gray-500">{TX_CATEGORIES.find(c => c.value === tx.category)?.label || tx.category || "—"}</TableCell>
                    <TableCell className="text-right font-semibold text-emerald-600">{tx.type === "DEPOSIT" ? `₹${fmt(tx.amount)}` : ""}</TableCell>
                    <TableCell className="text-right font-semibold text-red-500">{tx.type === "WITHDRAWAL" ? `₹${fmt(tx.amount)}` : ""}</TableCell>
                    <TableCell className="text-right text-sm font-bold text-gray-700">₹{fmt(tx.balanceAfter)}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-red-400 hover:text-red-600 hover:bg-red-50"
                        onClick={() => setDeleteTxId(tx.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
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

      <AddTransactionDialog accountId={account.id} open={showAddTx} onOpenChange={setShowAddTx} />

      <AlertDialog open={!!deleteTxId} onOpenChange={() => setDeleteTxId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>लेन-देन हटाएं?</AlertDialogTitle>
            <AlertDialogDescription>यह लेन-देन हटाने पर बैंक शेष अपडेट हो जाएगा। यह कार्य पूर्ववत नहीं किया जा सकता।</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>रद्द करें</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={async () => {
              if (deleteTxId) { await deleteTx.mutateAsync(deleteTxId); setDeleteTxId(null) }
            }}>हटाएं</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default function BankManagement() {
  const { data, isLoading } = useBankDashboard()
  const [showAddAccount, setShowAddAccount] = useState(false)
  const [selectedAccount, setSelectedAccount] = useState<BankAccount | null>(null)

  if (selectedAccount) {
    return (
      <div className="mx-auto max-w-5xl">
        <AccountDetail account={selectedAccount} onBack={() => setSelectedAccount(null)} />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Building2 className="h-6 w-6 text-blue-600" />
            बैंक खाता प्रबंधन
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">बैंक खाते, जमा, निकासी</p>
        </div>
        <Button onClick={() => setShowAddAccount(true)} className="bg-blue-600 hover:bg-blue-700 gap-1.5">
          <Plus className="h-4 w-4" /> नया खाता
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {Array.from({length: 3}).map((_,i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
      ) : data ? (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 p-5 text-white shadow-lg">
              <div className="absolute -right-3 -top-3 h-20 w-20 rounded-full bg-white/10" />
              <p className="text-blue-100 text-[11px] font-semibold uppercase tracking-widest">कुल बैंक शेष</p>
              <p className="text-3xl font-extrabold mt-1.5">₹{fmt(data.totalBalance)}</p>
              <p className="text-blue-200 text-xs mt-1">{data.accounts.length} खाते</p>
            </div>
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 p-5 text-white shadow-lg">
              <div className="absolute -right-3 -top-3 h-20 w-20 rounded-full bg-white/10" />
              <p className="text-emerald-100 text-[11px] font-semibold uppercase tracking-widest">{MONTHS_HI[new Date().getMonth()]} जमा</p>
              <p className="text-3xl font-extrabold mt-1.5">₹{fmt(data.monthDeposits)}</p>
              <div className="mt-1 flex items-center gap-1"><TrendingUp className="h-3.5 w-3.5 text-emerald-200" /><span className="text-xs text-emerald-200">इस माह</span></div>
            </div>
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-red-400 to-red-500 p-5 text-white shadow-lg">
              <div className="absolute -right-3 -top-3 h-20 w-20 rounded-full bg-white/10" />
              <p className="text-red-100 text-[11px] font-semibold uppercase tracking-widest">{MONTHS_HI[new Date().getMonth()]} निकासी</p>
              <p className="text-3xl font-extrabold mt-1.5">₹{fmt(data.monthWithdrawals)}</p>
              <div className="mt-1 flex items-center gap-1"><TrendingDown className="h-3.5 w-3.5 text-red-200" /><span className="text-xs text-red-200">इस माह</span></div>
            </div>
          </div>

          {/* Account Cards */}
          <div>
            <h2 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-1.5">
              <Wallet className="h-4 w-4 text-blue-500" /> बैंक खाते
            </h2>
            {data.accounts.length === 0 ? (
              <Card className="border-dashed border-2 border-gray-200">
                <CardContent className="flex flex-col items-center justify-center py-12 text-gray-400">
                  <Landmark className="h-10 w-10 mb-3 text-gray-300" />
                  <p className="text-sm font-medium">कोई बैंक खाता नहीं जोड़ा गया</p>
                  <p className="text-xs mt-1">ऊपर &quot;नया खाता&quot; बटन से खाता जोड़ें</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {data.accounts.map(acc => (
                  <AccountCard key={acc.id} account={acc}
                    onView={() => setSelectedAccount(acc)}
                    onEdit={() => setSelectedAccount(acc)} />
                ))}
              </div>
            )}
          </div>

          {/* Recent Transactions */}
          {data.recentTransactions.length > 0 && (
            <Card className="border-gray-100">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-bold text-gray-700">हाल के बैंक लेन-देन</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y">
                  {data.recentTransactions.map(tx => (
                    <div key={tx.id} className="flex items-center gap-3 px-4 py-2.5">
                      <div className={`rounded-full p-1.5 ${tx.type === "DEPOSIT" ? "bg-emerald-50" : "bg-red-50"}`}>
                        {tx.type === "DEPOSIT" ? <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-500" /> : <ArrowUpRight className="h-3.5 w-3.5 text-red-500" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-800 truncate">{tx.description || (tx.type === "DEPOSIT" ? "जमा" : "निकासी")}</p>
                        <p className="text-[10px] text-gray-400">{tx.accountName || ""} • {new Date(tx.transactionDate).toLocaleDateString("hi-IN", { day: "2-digit", month: "short" })}</p>
                      </div>
                      <span className={`text-sm font-bold ${tx.type === "DEPOSIT" ? "text-emerald-600" : "text-red-500"}`}>
                        {tx.type === "DEPOSIT" ? "+" : "-"}₹{fmt(tx.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      ) : null}

      <AddAccountDialog open={showAddAccount} onOpenChange={setShowAddAccount} />
    </div>
  )
}
