"use client"

import { useState } from "react"
import {
  Landmark, Plus, TrendingUp, TrendingDown, IndianRupee, ArrowUpRight,
  ArrowDownLeft, Trash2, Eye, ChevronLeft, ChevronRight, Building2, Wallet,
  CalendarDays, X, ArrowRightLeft, FileCheck, BarChart3, CreditCard,
  RefreshCcw, Ban, Check, Clock, AlertTriangle, Download, Filter,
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
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  useBankDashboard, useBankAccounts, useBankTransactions, useAllBankTransactions,
  useCreateAccount, useUpdateAccount, useDeleteAccount,
  useAddTransaction, useDeleteTransaction, useReverseTransaction,
  useBankTransfers, useCreateTransfer,
  useBankCheques, useCreateCheque, useUpdateChequeStatus,
  useAccountReport,
} from "@/data-hooks/mutation-query/useBank"
import type { BankAccount, BankTransaction, BankCheque, BankTransfer } from "@/data-hooks/requests/bank"

const fmt = (n: number) => new Intl.NumberFormat("hi-IN").format(Math.round(n))
const MONTHS_HI = ["जनवरी","फ़रवरी","मार्च","अप्रैल","मई","जून","जुलाई","अगस्त","सितंबर","अक्टूबर","नवंबर","दिसंबर"]
const fmtDate = (d: string) => new Date(d).toLocaleDateString("hi-IN", { day: "2-digit", month: "short", year: "2-digit" })

const ACCOUNT_TYPE_LABELS: Record<string, string> = {
  SAVINGS: "बचत खाता", CURRENT: "चालू खाता", FD: "सावधि जमा", OTHER: "अन्य",
}

const DEPOSIT_CATEGORIES = [
  { value: "ONLINE_DONATION_SETTLEMENT", label: "ऑनलाइन दान सेटलमेंट" },
  { value: "SEVA_BOOKING_COLLECTION", label: "सेवा बुकिंग संग्रह" },
  { value: "CASH_DEPOSIT", label: "नकद जमा" },
  { value: "BANK_TRANSFER_RECEIVED", label: "बैंक ट्रांसफर प्राप्त" },
  { value: "INTEREST", label: "ब्याज प्राप्ति" },
  { value: "CHEQUE_DEPOSIT", label: "चेक जमा" },
  { value: "OTHER_RECEIPT", label: "अन्य प्राप्ति" },
]

const WITHDRAWAL_CATEGORIES = [
  { value: "VENDOR_PAYMENT", label: "विक्रेता भुगतान" },
  { value: "EMPLOYEE_PAYMENT", label: "कर्मचारी भुगतान" },
  { value: "APPROVED_EXPENSE", label: "स्वीकृत खर्च" },
  { value: "UTILITY_BILL", label: "बिल भुगतान" },
  { value: "BANK_TRANSFER_OUT", label: "बैंक ट्रांसफर" },
  { value: "REFUND", label: "वापसी" },
  { value: "BANK_CHARGES", label: "बैंक शुल्क" },
  { value: "OTHER_PAYMENT", label: "अन्य भुगतान" },
]

const ALL_CATEGORIES = [...DEPOSIT_CATEGORIES, ...WITHDRAWAL_CATEGORIES, { value: "FUND_TRANSFER", label: "फंड ट्रांसफर" }, { value: "CHEQUE", label: "चेक" }, { value: "REVERSAL", label: "रिवर्सल" }]
const getCatLabel = (cat: string | null) => ALL_CATEGORIES.find(c => c.value === cat)?.label || cat || "—"

const CHEQUE_STATUS_MAP: Record<string, { label: string; color: string; icon: any }> = {
  PENDING: { label: "लंबित", color: "bg-yellow-100 text-yellow-700", icon: Clock },
  CLEARED: { label: "क्लियर", color: "bg-green-100 text-green-700", icon: Check },
  BOUNCED: { label: "बाउंस", color: "bg-red-100 text-red-700", icon: AlertTriangle },
  CANCELLED: { label: "रद्द", color: "bg-gray-100 text-gray-500", icon: Ban },
}

type Tab = "dashboard" | "accounts" | "transactions" | "deposits" | "withdrawals" | "transfers" | "cheques" | "reports"

const TABS: { key: Tab; label: string; icon: any }[] = [
  { key: "dashboard", label: "डैशबोर्ड", icon: BarChart3 },
  { key: "accounts", label: "खाते", icon: Landmark },
  { key: "transactions", label: "लेन-देन", icon: ArrowRightLeft },
  { key: "deposits", label: "जमा", icon: ArrowDownLeft },
  { key: "withdrawals", label: "निकासी", icon: ArrowUpRight },
  { key: "transfers", label: "फंड ट्रांसफर", icon: RefreshCcw },
  { key: "cheques", label: "चेक प्रबंधन", icon: FileCheck },
  { key: "reports", label: "रिपोर्ट", icon: BarChart3 },
]

// ══════════════════════════════════════════
// ── Dialogs ──
// ══════════════════════════════════════════

function AddAccountDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const create = useCreateAccount()
  const [form, setForm] = useState({ accountName: "", bankName: "", accountNumber: "", ifscCode: "", branchName: "", accountType: "SAVINGS", openingBalance: "", note: "", openingDate: new Date().toISOString().slice(0, 10), signatories: "" })
  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))

  const handleSubmit = async () => {
    await create.mutateAsync({ ...form, openingBalance: Number(form.openingBalance || 0) } as any)
    setForm({ accountName: "", bankName: "", accountNumber: "", ifscCode: "", branchName: "", accountType: "SAVINGS", openingBalance: "", note: "", openingDate: new Date().toISOString().slice(0, 10), signatories: "" })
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
            <div><Label className="text-xs">खाता खोलने की तारीख</Label><Input type="date" value={form.openingDate} onChange={e => set("openingDate", e.target.value)} /></div>
          </div>
          <div><Label className="text-xs">हस्ताक्षरकर्ता (Signatories)</Label><Input value={form.signatories} onChange={e => set("signatories", e.target.value)} placeholder="नाम, नाम (अल्पविराम से अलग)" /></div>
          <div><Label className="text-xs">नोट</Label><Input value={form.note} onChange={e => set("note", e.target.value)} placeholder="वैकल्पिक" /></div>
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

function AddTransactionDialog({ accountId, defaultType, open, onOpenChange }: { accountId: string; defaultType?: "DEPOSIT" | "WITHDRAWAL"; open: boolean; onOpenChange: (v: boolean) => void }) {
  const addTx = useAddTransaction()
  const today = new Date().toISOString().slice(0, 10)
  const [form, setForm] = useState({ type: (defaultType || "DEPOSIT") as "DEPOSIT" | "WITHDRAWAL", amount: "", description: "", referenceNumber: "", category: "", transactionDate: today, note: "", paymentMode: "" })
  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))
  const categories = form.type === "DEPOSIT" ? DEPOSIT_CATEGORIES : WITHDRAWAL_CATEGORIES

  const handleSubmit = async () => {
    await addTx.mutateAsync({ accountId, ...form, amount: Number(form.amount) })
    setForm({ type: defaultType || "DEPOSIT", amount: "", description: "", referenceNumber: "", category: "", transactionDate: today, note: "", paymentMode: "" })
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
          {!defaultType && (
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
          )}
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
                  {categories.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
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

function TransferDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { data: accounts } = useBankAccounts()
  const transfer = useCreateTransfer()
  const today = new Date().toISOString().slice(0, 10)
  const [form, setForm] = useState({ fromAccountId: "", toAccountId: "", amount: "", transferDate: today, referenceNumber: "", description: "", note: "" })
  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))

  const handleSubmit = async () => {
    await transfer.mutateAsync({ ...form, amount: Number(form.amount) })
    setForm({ fromAccountId: "", toAccountId: "", amount: "", transferDate: today, referenceNumber: "", description: "", note: "" })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-purple-700">
            <RefreshCcw className="h-5 w-5" /> फंड ट्रांसफर
          </DialogTitle>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">स्रोत खाता *</Label>
              <Select value={form.fromAccountId} onValueChange={v => set("fromAccountId", v)}>
                <SelectTrigger><SelectValue placeholder="खाता चुनें" /></SelectTrigger>
                <SelectContent>
                  {(accounts || []).map(a => <SelectItem key={a.id} value={a.id}>{a.accountName} ({a.bankName})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">गंतव्य खाता *</Label>
              <Select value={form.toAccountId} onValueChange={v => set("toAccountId", v)}>
                <SelectTrigger><SelectValue placeholder="खाता चुनें" /></SelectTrigger>
                <SelectContent>
                  {(accounts || []).filter(a => a.id !== form.fromAccountId).map(a => <SelectItem key={a.id} value={a.id}>{a.accountName} ({a.bankName})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">राशि (₹) *</Label><Input type="number" value={form.amount} onChange={e => set("amount", e.target.value)} placeholder="0" /></div>
            <div><Label className="text-xs">दिनांक</Label><Input type="date" value={form.transferDate} onChange={e => set("transferDate", e.target.value)} /></div>
          </div>
          <div><Label className="text-xs">विवरण</Label><Input value={form.description} onChange={e => set("description", e.target.value)} placeholder="ट्रांसफर का कारण" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">संदर्भ संख्या</Label><Input value={form.referenceNumber} onChange={e => set("referenceNumber", e.target.value)} placeholder="UTR / Ref" /></div>
            <div><Label className="text-xs">नोट</Label><Input value={form.note} onChange={e => set("note", e.target.value)} placeholder="वैकल्पिक" /></div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>रद्द करें</Button>
          <Button onClick={handleSubmit} disabled={!form.fromAccountId || !form.toAccountId || !form.amount || transfer.isPending}
            className="bg-purple-600 hover:bg-purple-700">
            {transfer.isPending ? "ट्रांसफर हो रहा..." : "ट्रांसफर करें"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function AddChequeDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { data: accounts } = useBankAccounts()
  const create = useCreateCheque()
  const today = new Date().toISOString().slice(0, 10)
  const [form, setForm] = useState({ accountId: "", chequeNumber: "", amount: "", chequeDate: today, direction: "ISSUED" as "ISSUED" | "RECEIVED", partyName: "", purpose: "", note: "" })
  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))

  const handleSubmit = async () => {
    await create.mutateAsync({ ...form, amount: Number(form.amount) })
    setForm({ accountId: "", chequeNumber: "", amount: "", chequeDate: today, direction: "ISSUED", partyName: "", purpose: "", note: "" })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-amber-700">
            <FileCheck className="h-5 w-5" /> नया चेक दर्ज करें
          </DialogTitle>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-2">
            <Button variant={form.direction === "ISSUED" ? "default" : "outline"}
              className={form.direction === "ISSUED" ? "bg-red-600 hover:bg-red-700" : ""}
              onClick={() => set("direction", "ISSUED")}>
              <ArrowUpRight className="h-4 w-4 mr-1" /> जारी किया (Issued)
            </Button>
            <Button variant={form.direction === "RECEIVED" ? "default" : "outline"}
              className={form.direction === "RECEIVED" ? "bg-emerald-600 hover:bg-emerald-700" : ""}
              onClick={() => set("direction", "RECEIVED")}>
              <ArrowDownLeft className="h-4 w-4 mr-1" /> प्राप्त (Received)
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">बैंक खाता *</Label>
              <Select value={form.accountId} onValueChange={v => set("accountId", v)}>
                <SelectTrigger><SelectValue placeholder="खाता चुनें" /></SelectTrigger>
                <SelectContent>
                  {(accounts || []).map(a => <SelectItem key={a.id} value={a.id}>{a.accountName} ({a.bankName})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label className="text-xs">चेक नंबर *</Label><Input value={form.chequeNumber} onChange={e => set("chequeNumber", e.target.value)} placeholder="123456" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">राशि (₹) *</Label><Input type="number" value={form.amount} onChange={e => set("amount", e.target.value)} placeholder="0" /></div>
            <div><Label className="text-xs">चेक दिनांक</Label><Input type="date" value={form.chequeDate} onChange={e => set("chequeDate", e.target.value)} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="text-xs">पार्टी नाम</Label><Input value={form.partyName} onChange={e => set("partyName", e.target.value)} placeholder="व्यक्ति / संस्था" /></div>
            <div><Label className="text-xs">उद्देश्य</Label><Input value={form.purpose} onChange={e => set("purpose", e.target.value)} placeholder="भुगतान कारण" /></div>
          </div>
          <div><Label className="text-xs">नोट</Label><Input value={form.note} onChange={e => set("note", e.target.value)} placeholder="वैकल्पिक" /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>रद्द करें</Button>
          <Button onClick={handleSubmit} disabled={!form.accountId || !form.chequeNumber || !form.amount || create.isPending}
            className="bg-amber-600 hover:bg-amber-700">
            {create.isPending ? "सहेज रहे..." : "चेक दर्ज करें"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ══════════════════════════════════════════
// ── Shared Components ──
// ══════════════════════════════════════════

function StatCard({ label, value, sub, gradient, icon: Icon }: { label: string; value: string; sub?: string; gradient: string; icon: any }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl ${gradient} p-5 text-white shadow-lg`}>
      <div className="absolute -right-3 -top-3 h-20 w-20 rounded-full bg-white/10" />
      <p className="text-white/80 text-[11px] font-semibold uppercase tracking-widest">{label}</p>
      <p className="text-2xl font-extrabold mt-1">{value}</p>
      {sub && <div className="mt-1 flex items-center gap-1"><Icon className="h-3.5 w-3.5 text-white/60" /><span className="text-xs text-white/60">{sub}</span></div>}
    </div>
  )
}

function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) {
  if (totalPages <= 1) return null
  return (
    <div className="flex items-center justify-center gap-2 mt-3">
      <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronLeft className="h-4 w-4" /></Button>
      <span className="text-sm text-gray-500">पृष्ठ {page} / {totalPages}</span>
      <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}><ChevronRight className="h-4 w-4" /></Button>
    </div>
  )
}

function TransactionTable({ transactions, showAccount, onReverse, onDelete }: {
  transactions: BankTransaction[]; showAccount?: boolean
  onReverse?: (id: string) => void; onDelete?: (id: string) => void
}) {
  return (
    <div className="rounded-xl border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-gray-50/80">
            <TableHead className="text-xs font-semibold">दिनांक</TableHead>
            {showAccount && <TableHead className="text-xs font-semibold">खाता</TableHead>}
            <TableHead className="text-xs font-semibold">विवरण</TableHead>
            <TableHead className="text-xs font-semibold">श्रेणी</TableHead>
            <TableHead className="text-xs font-semibold text-right">जमा</TableHead>
            <TableHead className="text-xs font-semibold text-right">निकासी</TableHead>
            <TableHead className="text-xs font-semibold text-right">शेष</TableHead>
            {(onReverse || onDelete) && <TableHead className="text-xs font-semibold w-20"></TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {transactions.length === 0 ? (
            <TableRow><TableCell colSpan={showAccount ? 8 : 7} className="text-center text-gray-400 py-8">कोई लेन-देन नहीं</TableCell></TableRow>
          ) : transactions.map(tx => (
            <TableRow key={tx.id} className={`hover:bg-blue-50/30 ${tx.isReversed ? "opacity-50 line-through" : ""}`}>
              <TableCell className="text-xs text-gray-600">{fmtDate(tx.transactionDate)}</TableCell>
              {showAccount && <TableCell className="text-xs text-gray-500">{tx.accountName || "—"}</TableCell>}
              <TableCell>
                <p className="text-sm text-gray-800">{tx.description || "—"}</p>
                {tx.referenceNumber && <p className="text-[10px] text-gray-400">Ref: {tx.referenceNumber}</p>}
                {tx.transferId && <Badge variant="outline" className="text-[9px] mt-0.5">ट्रांसफर</Badge>}
              </TableCell>
              <TableCell className="text-xs text-gray-500">{getCatLabel(tx.category)}</TableCell>
              <TableCell className="text-right font-semibold text-emerald-600">{tx.type === "DEPOSIT" ? `₹${fmt(tx.amount)}` : ""}</TableCell>
              <TableCell className="text-right font-semibold text-red-500">{tx.type === "WITHDRAWAL" ? `₹${fmt(tx.amount)}` : ""}</TableCell>
              <TableCell className="text-right text-sm font-bold text-gray-700">₹{fmt(tx.balanceAfter)}</TableCell>
              {(onReverse || onDelete) && (
                <TableCell className="flex gap-0.5">
                  {onReverse && !tx.isReversed && !tx.transferId && (
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-amber-500 hover:text-amber-700 hover:bg-amber-50"
                      onClick={() => onReverse(tx.id)} title="रिवर्सल">
                      <RefreshCcw className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  {onDelete && !tx.isReversed && (
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-red-400 hover:text-red-600 hover:bg-red-50"
                      onClick={() => onDelete(tx.id)} title="हटाएं">
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

// ══════════════════════════════════════════
// ── Tab: Dashboard ──
// ══════════════════════════════════════════

function DashboardTab() {
  const { data, isLoading } = useBankDashboard()

  if (isLoading) return <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>
  if (!data) return null

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="कुल बैंक शेष" value={`₹${fmt(data.totalBalance)}`} sub={`${data.accounts.length} खाते`} gradient="bg-gradient-to-br from-blue-500 to-blue-600" icon={Landmark} />
        <StatCard label="आज जमा" value={`₹${fmt(data.todayDeposits)}`} sub="आज" gradient="bg-gradient-to-br from-emerald-500 to-emerald-600" icon={TrendingUp} />
        <StatCard label="आज निकासी" value={`₹${fmt(data.todayWithdrawals)}`} sub="आज" gradient="bg-gradient-to-br from-red-400 to-red-500" icon={TrendingDown} />
        <StatCard label="लंबित चेक" value={`${data.pendingChequeCount}`} sub={`₹${fmt(data.pendingChequeAmount)}`} gradient="bg-gradient-to-br from-amber-400 to-amber-500" icon={FileCheck} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Card className="border-gray-100">
          <CardHeader className="pb-2"><CardTitle className="text-sm font-bold text-gray-700 flex items-center gap-1.5"><TrendingUp className="h-4 w-4 text-emerald-500" /> {MONTHS_HI[new Date().getMonth()]} जमा</CardTitle></CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-emerald-600">₹{fmt(data.monthDeposits)}</p>
            <p className="text-xs text-gray-400 mt-1">{data.monthDepositCount} लेन-देन</p>
          </CardContent>
        </Card>
        <Card className="border-gray-100">
          <CardHeader className="pb-2"><CardTitle className="text-sm font-bold text-gray-700 flex items-center gap-1.5"><TrendingDown className="h-4 w-4 text-red-500" /> {MONTHS_HI[new Date().getMonth()]} निकासी</CardTitle></CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-red-500">₹{fmt(data.monthWithdrawals)}</p>
            <p className="text-xs text-gray-400 mt-1">{data.monthWithdrawalCount} लेन-देन</p>
          </CardContent>
        </Card>
      </div>

      {/* Account Balances */}
      <Card className="border-gray-100">
        <CardHeader className="pb-2"><CardTitle className="text-sm font-bold text-gray-700">खातों का शेष</CardTitle></CardHeader>
        <CardContent className="p-0">
          <div className="divide-y">
            {data.accounts.map(acc => (
              <div key={acc.id} className="flex items-center gap-3 px-4 py-2.5">
                <div className="rounded-xl bg-blue-50 p-2"><Landmark className="h-4 w-4 text-blue-600" /></div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800">{acc.accountName}</p>
                  <p className="text-[10px] text-gray-400">{acc.bankName} • {ACCOUNT_TYPE_LABELS[acc.accountType] || acc.accountType}</p>
                </div>
                <span className="text-sm font-bold text-blue-700">₹{fmt(acc.currentBalance)}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Recent Transactions */}
      {data.recentTransactions.length > 0 && (
        <Card className="border-gray-100">
          <CardHeader className="pb-2"><CardTitle className="text-sm font-bold text-gray-700">हाल के लेन-देन</CardTitle></CardHeader>
          <CardContent className="p-0">
            <div className="divide-y">
              {data.recentTransactions.map(tx => (
                <div key={tx.id} className="flex items-center gap-3 px-4 py-2.5">
                  <div className={`rounded-full p-1.5 ${tx.type === "DEPOSIT" ? "bg-emerald-50" : "bg-red-50"}`}>
                    {tx.type === "DEPOSIT" ? <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-500" /> : <ArrowUpRight className="h-3.5 w-3.5 text-red-500" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-800 truncate">{tx.description || (tx.type === "DEPOSIT" ? "जमा" : "निकासी")}</p>
                    <p className="text-[10px] text-gray-400">{tx.accountName || ""} • {fmtDate(tx.transactionDate)}</p>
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
    </div>
  )
}

// ══════════════════════════════════════════
// ── Tab: Accounts ──
// ══════════════════════════════════════════

function AccountsTab({ onSelectAccount }: { onSelectAccount: (a: BankAccount) => void }) {
  const { data: dashboard, isLoading } = useBankDashboard()
  const [showAddAccount, setShowAddAccount] = useState(false)
  const deleteAccount = useDeleteAccount()
  const [deleteId, setDeleteId] = useState<string | null>(null)

  if (isLoading) return <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}</div>

  const accounts = dashboard?.accounts || []

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-bold text-gray-700 flex items-center gap-1.5"><Wallet className="h-4 w-4 text-blue-500" /> बैंक खाते ({accounts.length})</h3>
        <Button size="sm" onClick={() => setShowAddAccount(true)} className="bg-blue-600 hover:bg-blue-700 gap-1"><Plus className="h-3.5 w-3.5" /> नया खाता</Button>
      </div>

      {accounts.length === 0 ? (
        <Card className="border-dashed border-2 border-gray-200">
          <CardContent className="flex flex-col items-center justify-center py-12 text-gray-400">
            <Landmark className="h-10 w-10 mb-3 text-gray-300" />
            <p className="text-sm font-medium">कोई बैंक खाता नहीं जोड़ा गया</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {accounts.map(acc => (
            <Card key={acc.id} className="border-gray-100 hover:shadow-md transition-all cursor-pointer group" onClick={() => onSelectAccount(acc)}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="rounded-xl bg-blue-50 p-2.5"><Landmark className="h-5 w-5 text-blue-600" /></div>
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">{acc.accountName}</p>
                      <p className="text-xs text-gray-500">{acc.bankName}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Badge variant="outline" className="text-[10px] border-gray-200 text-gray-500">
                      {ACCOUNT_TYPE_LABELS[acc.accountType] || acc.accountType}
                    </Badge>
                  </div>
                </div>
                {acc.accountNumber && (
                  <p className="text-xs text-gray-400 font-mono mb-1">****{acc.accountNumber.slice(-4)}{acc.ifscCode ? ` • ${acc.ifscCode}` : ""}</p>
                )}
                {acc.signatories && <p className="text-[10px] text-gray-400 mb-1">हस्ताक्षरकर्ता: {acc.signatories}</p>}
                <div className="flex items-end justify-between mt-2">
                  <div>
                    <p className="text-[10px] text-gray-400 uppercase tracking-wide font-medium">वर्तमान शेष</p>
                    <p className="text-xl font-bold text-gray-900">₹{fmt(acc.currentBalance)}</p>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-700 hover:bg-red-50 h-7 w-7 p-0"
                      onClick={(e) => { e.stopPropagation(); setDeleteId(acc.id) }}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                      onClick={(e) => { e.stopPropagation(); onSelectAccount(acc) }}>
                      विवरण →
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <AddAccountDialog open={showAddAccount} onOpenChange={setShowAddAccount} />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>खाता निष्क्रिय करें?</AlertDialogTitle>
            <AlertDialogDescription>यह खाता निष्क्रिय हो जाएगा। लेन-देन सुरक्षित रहेंगे।</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>रद्द करें</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={async () => {
              if (deleteId) { await deleteAccount.mutateAsync(deleteId); setDeleteId(null) }
            }}>निष्क्रिय करें</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

// ══════════════════════════════════════════
// ── Tab: Transactions (All / Deposits / Withdrawals) ──
// ══════════════════════════════════════════

function TransactionsTab({ typeFilter }: { typeFilter?: "DEPOSIT" | "WITHDRAWAL" }) {
  const { data: accounts } = useBankAccounts()
  const [page, setPage] = useState(1)
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [catFilter, setCatFilter] = useState("")
  const [selectedAccountId, setSelectedAccountId] = useState("")
  const [showAddTx, setShowAddTx] = useState(false)
  const [deleteTxId, setDeleteTxId] = useState<string | null>(null)
  const [reverseTxId, setReverseTxId] = useState<string | null>(null)
  const [reverseReason, setReverseReason] = useState("")
  const deleteTx = useDeleteTransaction()
  const reverseTx = useReverseTransaction()

  const { data: txData, isLoading } = useAllBankTransactions(page, {
    from: dateFrom || undefined, to: dateTo || undefined,
    type: typeFilter, category: catFilter || undefined,
  })

  const hasFilter = dateFrom || dateTo || catFilter
  const categories = typeFilter === "DEPOSIT" ? DEPOSIT_CATEGORIES : typeFilter === "WITHDRAWAL" ? WITHDRAWAL_CATEGORIES : ALL_CATEGORIES
  const title = typeFilter === "DEPOSIT" ? "जमा (Deposits)" : typeFilter === "WITHDRAWAL" ? "निकासी (Withdrawals)" : "सभी लेन-देन"
  const TitleIcon = typeFilter === "DEPOSIT" ? ArrowDownLeft : typeFilter === "WITHDRAWAL" ? ArrowUpRight : ArrowRightLeft

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <h3 className="text-sm font-bold text-gray-700 flex items-center gap-1.5"><TitleIcon className="h-4 w-4" /> {title}</h3>
        <Button size="sm" onClick={() => setShowAddTx(true)}
          className={`gap-1 ${typeFilter === "DEPOSIT" ? "bg-emerald-600 hover:bg-emerald-700" : typeFilter === "WITHDRAWAL" ? "bg-red-600 hover:bg-red-700" : "bg-blue-600 hover:bg-blue-700"}`}>
          <Plus className="h-3.5 w-3.5" /> नया {typeFilter === "DEPOSIT" ? "जमा" : typeFilter === "WITHDRAWAL" ? "निकासी" : "लेन-देन"}
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Input type="date" value={dateFrom} onChange={e => { setDateFrom(e.target.value); setPage(1) }} className="w-[140px] text-xs h-8" />
        <span className="text-xs text-gray-400">से</span>
        <Input type="date" value={dateTo} onChange={e => { setDateTo(e.target.value); setPage(1) }} className="w-[140px] text-xs h-8" />
        <Select value={catFilter} onValueChange={v => { setCatFilter(v === "ALL" ? "" : v); setPage(1) }}>
          <SelectTrigger className="w-[160px] h-8 text-xs"><SelectValue placeholder="सभी श्रेणी" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">सभी श्रेणी</SelectItem>
            {categories.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
          </SelectContent>
        </Select>
        {hasFilter && (
          <Button variant="ghost" size="sm" className="h-8 text-xs text-gray-500" onClick={() => { setDateFrom(""); setDateTo(""); setCatFilter(""); setPage(1) }}>
            <X className="h-3.5 w-3.5 mr-1" /> फ़िल्टर हटाएं
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
      ) : (
        <>
          <TransactionTable
            transactions={txData?.transactions || []}
            showAccount
            onReverse={id => setReverseTxId(id)}
            onDelete={id => setDeleteTxId(id)}
          />
          <Pagination page={page} totalPages={txData?.totalPages || 1} onChange={setPage} />
        </>
      )}

      {showAddTx && selectedAccountId ? (
        <AddTransactionDialog accountId={selectedAccountId} defaultType={typeFilter} open={showAddTx} onOpenChange={v => { setShowAddTx(v); if (!v) setSelectedAccountId("") }} />
      ) : showAddTx ? (
        <Dialog open={showAddTx} onOpenChange={v => { setShowAddTx(v); if (!v) setSelectedAccountId("") }}>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader><DialogTitle>खाता चुनें</DialogTitle></DialogHeader>
            <div className="grid gap-2">
              {(accounts || []).map(a => (
                <Button key={a.id} variant="outline" className="justify-start gap-2" onClick={() => setSelectedAccountId(a.id)}>
                  <Landmark className="h-4 w-4 text-blue-500" /> {a.accountName} <span className="text-gray-400 text-xs ml-auto">{a.bankName}</span>
                </Button>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      ) : null}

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

      <Dialog open={!!reverseTxId} onOpenChange={() => { setReverseTxId(null); setReverseReason("") }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle className="flex items-center gap-2 text-amber-700"><RefreshCcw className="h-5 w-5" /> लेन-देन रिवर्सल</DialogTitle></DialogHeader>
          <div>
            <Label className="text-xs">रिवर्सल कारण</Label>
            <Input value={reverseReason} onChange={e => setReverseReason(e.target.value)} placeholder="कारण बताएं" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setReverseTxId(null); setReverseReason("") }}>रद्द करें</Button>
            <Button className="bg-amber-600 hover:bg-amber-700" disabled={reverseTx.isPending} onClick={async () => {
              if (reverseTxId) { await reverseTx.mutateAsync({ id: reverseTxId, reason: reverseReason }); setReverseTxId(null); setReverseReason("") }
            }}>{reverseTx.isPending ? "रिवर्स हो रहा..." : "रिवर्स करें"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ══════════════════════════════════════════
// ── Tab: Account Detail (sub-view of Accounts) ──
// ══════════════════════════════════════════

function AccountDetail({ account, onBack }: { account: BankAccount; onBack: () => void }) {
  const [page, setPage] = useState(1)
  const [showAddTx, setShowAddTx] = useState(false)
  const [deleteTxId, setDeleteTxId] = useState<string | null>(null)
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const { data: txData, isLoading } = useBankTransactions(account.id, page, dateFrom || undefined, dateTo || undefined)
  const deleteTx = useDeleteTransaction()

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" onClick={onBack} className="h-9 w-9 rounded-lg"><ChevronLeft className="h-4 w-4" /></Button>
        <div className="flex-1">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2"><Landmark className="h-5 w-5 text-blue-600" />{account.accountName}</h2>
          <p className="text-xs text-gray-500">{account.bankName} {account.branchName ? `• ${account.branchName}` : ""} {account.accountNumber ? `• ****${account.accountNumber.slice(-4)}` : ""}</p>
          {account.signatories && <p className="text-[10px] text-gray-400">हस्ताक्षरकर्ता: {account.signatories}</p>}
        </div>
        <div className="text-right">
          <p className="text-[10px] text-gray-400 uppercase font-medium">वर्तमान शेष</p>
          <p className="text-2xl font-bold text-blue-700">₹{fmt(account.currentBalance)}</p>
        </div>
      </div>

      <div className="flex flex-wrap justify-between items-center gap-2">
        <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-gray-400" /> लेन-देन इतिहास</h3>
        <Button size="sm" onClick={() => setShowAddTx(true)} className="bg-blue-600 hover:bg-blue-700 gap-1"><Plus className="h-3.5 w-3.5" /> नया लेन-देन</Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Input type="date" value={dateFrom} onChange={e => { setDateFrom(e.target.value); setPage(1) }} className="w-[150px] text-xs h-8" />
        <span className="text-xs text-gray-400">से</span>
        <Input type="date" value={dateTo} onChange={e => { setDateTo(e.target.value); setPage(1) }} className="w-[150px] text-xs h-8" />
        {(dateFrom || dateTo) && (
          <Button variant="ghost" size="sm" className="h-8 text-xs text-gray-500" onClick={() => { setDateFrom(""); setDateTo(""); setPage(1) }}>
            <X className="h-3.5 w-3.5 mr-1" /> फ़िल्टर हटाएं
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div>
      ) : (
        <>
          <TransactionTable
            transactions={txData?.transactions || []}
            onDelete={id => setDeleteTxId(id)}
          />
          <Pagination page={page} totalPages={txData?.totalPages || 1} onChange={setPage} />
        </>
      )}

      <AddTransactionDialog accountId={account.id} open={showAddTx} onOpenChange={setShowAddTx} />

      <AlertDialog open={!!deleteTxId} onOpenChange={() => setDeleteTxId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>लेन-देन हटाएं?</AlertDialogTitle>
            <AlertDialogDescription>यह लेन-देन हटाने पर बैंक शेष अपडेट हो जाएगा।</AlertDialogDescription>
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

// ══════════════════════════════════════════
// ── Tab: Fund Transfers ──
// ══════════════════════════════════════════

function TransfersTab() {
  const [page, setPage] = useState(1)
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [showAdd, setShowAdd] = useState(false)
  const { data, isLoading } = useBankTransfers(page, dateFrom || undefined, dateTo || undefined)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <h3 className="text-sm font-bold text-gray-700 flex items-center gap-1.5"><RefreshCcw className="h-4 w-4 text-purple-500" /> फंड ट्रांसफर</h3>
        <Button size="sm" onClick={() => setShowAdd(true)} className="bg-purple-600 hover:bg-purple-700 gap-1"><Plus className="h-3.5 w-3.5" /> नया ट्रांसफर</Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Input type="date" value={dateFrom} onChange={e => { setDateFrom(e.target.value); setPage(1) }} className="w-[140px] text-xs h-8" />
        <span className="text-xs text-gray-400">से</span>
        <Input type="date" value={dateTo} onChange={e => { setDateTo(e.target.value); setPage(1) }} className="w-[140px] text-xs h-8" />
        {(dateFrom || dateTo) && (
          <Button variant="ghost" size="sm" className="h-8 text-xs text-gray-500" onClick={() => { setDateFrom(""); setDateTo(""); setPage(1) }}>
            <X className="h-3.5 w-3.5 mr-1" /> फ़िल्टर हटाएं
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-lg" />)}</div>
      ) : (
        <>
          <div className="rounded-xl border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50/80">
                  <TableHead className="text-xs font-semibold">दिनांक</TableHead>
                  <TableHead className="text-xs font-semibold">स्रोत खाता</TableHead>
                  <TableHead className="text-xs font-semibold text-center">→</TableHead>
                  <TableHead className="text-xs font-semibold">गंतव्य खाता</TableHead>
                  <TableHead className="text-xs font-semibold text-right">राशि</TableHead>
                  <TableHead className="text-xs font-semibold">संदर्भ</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data?.transfers || []).length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="text-center text-gray-400 py-8">कोई ट्रांसफर नहीं</TableCell></TableRow>
                ) : (data?.transfers || []).map(t => (
                  <TableRow key={t.id} className="hover:bg-purple-50/30">
                    <TableCell className="text-xs text-gray-600">{fmtDate(t.transferDate)}</TableCell>
                    <TableCell>
                      <p className="text-sm text-gray-800">{t.fromAccountName}</p>
                      <p className="text-[10px] text-gray-400">{t.fromBankName}</p>
                    </TableCell>
                    <TableCell className="text-center"><ArrowRightLeft className="h-4 w-4 text-purple-400 mx-auto" /></TableCell>
                    <TableCell>
                      <p className="text-sm text-gray-800">{t.toAccountName}</p>
                      <p className="text-[10px] text-gray-400">{t.toBankName}</p>
                    </TableCell>
                    <TableCell className="text-right font-bold text-purple-700">₹{fmt(t.amount)}</TableCell>
                    <TableCell className="text-xs text-gray-500">{t.referenceNumber || t.description || "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Pagination page={page} totalPages={data?.totalPages || 1} onChange={setPage} />
        </>
      )}

      <TransferDialog open={showAdd} onOpenChange={setShowAdd} />
    </div>
  )
}

// ══════════════════════════════════════════
// ── Tab: Cheques ──
// ══════════════════════════════════════════

function ChequesTab() {
  const [statusFilter, setStatusFilter] = useState("")
  const [dirFilter, setDirFilter] = useState("")
  const [page, setPage] = useState(1)
  const [showAdd, setShowAdd] = useState(false)
  const [updateCheque, setUpdateCheque] = useState<BankCheque | null>(null)
  const [updateStatus, setUpdateStatus] = useState("")
  const [clearanceDate, setClearanceDate] = useState(new Date().toISOString().slice(0, 10))
  const [bounceReason, setBounceReason] = useState("")

  const { data, isLoading } = useBankCheques({
    status: statusFilter || undefined,
    direction: dirFilter || undefined,
    page,
  })
  const updateStatusMut = useUpdateChequeStatus()

  const handleStatusUpdate = async () => {
    if (!updateCheque || !updateStatus) return
    await updateStatusMut.mutateAsync({
      id: updateCheque.id, status: updateStatus,
      clearanceDate: updateStatus === "CLEARED" ? clearanceDate : undefined,
      bounceDate: updateStatus === "BOUNCED" ? clearanceDate : undefined,
      bounceReason: updateStatus === "BOUNCED" ? bounceReason : undefined,
    })
    setUpdateCheque(null); setUpdateStatus(""); setBounceReason("")
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <h3 className="text-sm font-bold text-gray-700 flex items-center gap-1.5"><FileCheck className="h-4 w-4 text-amber-500" /> चेक प्रबंधन</h3>
        <Button size="sm" onClick={() => setShowAdd(true)} className="bg-amber-600 hover:bg-amber-700 gap-1"><Plus className="h-3.5 w-3.5" /> नया चेक</Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select value={statusFilter || "ALL"} onValueChange={v => { setStatusFilter(v === "ALL" ? "" : v); setPage(1) }}>
          <SelectTrigger className="w-[130px] h-8 text-xs"><SelectValue placeholder="सभी स्थिति" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">सभी स्थिति</SelectItem>
            <SelectItem value="PENDING">लंबित</SelectItem>
            <SelectItem value="CLEARED">क्लियर</SelectItem>
            <SelectItem value="BOUNCED">बाउंस</SelectItem>
            <SelectItem value="CANCELLED">रद्द</SelectItem>
          </SelectContent>
        </Select>
        <Select value={dirFilter || "ALL"} onValueChange={v => { setDirFilter(v === "ALL" ? "" : v); setPage(1) }}>
          <SelectTrigger className="w-[130px] h-8 text-xs"><SelectValue placeholder="सभी प्रकार" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">सभी प्रकार</SelectItem>
            <SelectItem value="ISSUED">जारी किया</SelectItem>
            <SelectItem value="RECEIVED">प्राप्त</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-lg" />)}</div>
      ) : (
        <>
          <div className="rounded-xl border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50/80">
                  <TableHead className="text-xs font-semibold">चेक नं.</TableHead>
                  <TableHead className="text-xs font-semibold">खाता</TableHead>
                  <TableHead className="text-xs font-semibold">पार्टी</TableHead>
                  <TableHead className="text-xs font-semibold">दिनांक</TableHead>
                  <TableHead className="text-xs font-semibold text-right">राशि</TableHead>
                  <TableHead className="text-xs font-semibold">प्रकार</TableHead>
                  <TableHead className="text-xs font-semibold">स्थिति</TableHead>
                  <TableHead className="text-xs font-semibold w-20"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data?.cheques || []).length === 0 ? (
                  <TableRow><TableCell colSpan={8} className="text-center text-gray-400 py-8">कोई चेक नहीं</TableCell></TableRow>
                ) : (data?.cheques || []).map(ch => {
                  const st = CHEQUE_STATUS_MAP[ch.status] || CHEQUE_STATUS_MAP.PENDING
                  const StIcon = st.icon
                  return (
                    <TableRow key={ch.id} className="hover:bg-amber-50/30">
                      <TableCell className="font-mono text-sm">{ch.chequeNumber}</TableCell>
                      <TableCell>
                        <p className="text-sm text-gray-800">{ch.accountName}</p>
                        <p className="text-[10px] text-gray-400">{ch.bankName}</p>
                      </TableCell>
                      <TableCell className="text-sm text-gray-700">{ch.partyName || "—"}</TableCell>
                      <TableCell className="text-xs text-gray-600">{fmtDate(ch.chequeDate)}</TableCell>
                      <TableCell className={`text-right font-bold ${ch.direction === "ISSUED" ? "text-red-600" : "text-emerald-600"}`}>₹{fmt(ch.amount)}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-[10px] ${ch.direction === "ISSUED" ? "border-red-200 text-red-600" : "border-emerald-200 text-emerald-600"}`}>
                          {ch.direction === "ISSUED" ? "जारी" : "प्राप्त"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={`text-[10px] gap-1 ${st.color}`}>
                          <StIcon className="h-3 w-3" /> {st.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {ch.status === "PENDING" && (
                          <div className="flex gap-0.5">
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-green-600 hover:bg-green-50" title="क्लियर करें"
                              onClick={() => { setUpdateCheque(ch); setUpdateStatus("CLEARED") }}>
                              <Check className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500 hover:bg-red-50" title="बाउंस"
                              onClick={() => { setUpdateCheque(ch); setUpdateStatus("BOUNCED") }}>
                              <AlertTriangle className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-gray-400 hover:bg-gray-100" title="रद्द करें"
                              onClick={() => { setUpdateCheque(ch); setUpdateStatus("CANCELLED") }}>
                              <Ban className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
          <Pagination page={page} totalPages={data?.totalPages || 1} onChange={setPage} />
        </>
      )}

      <AddChequeDialog open={showAdd} onOpenChange={setShowAdd} />

      <Dialog open={!!updateCheque && !!updateStatus} onOpenChange={() => { setUpdateCheque(null); setUpdateStatus(""); setBounceReason("") }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>
              चेक #{updateCheque?.chequeNumber} —{" "}
              {updateStatus === "CLEARED" ? "क्लियर करें" : updateStatus === "BOUNCED" ? "बाउंस करें" : "रद्द करें"}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            {(updateStatus === "CLEARED" || updateStatus === "BOUNCED") && (
              <div>
                <Label className="text-xs">{updateStatus === "CLEARED" ? "क्लियरेंस दिनांक" : "बाउंस दिनांक"}</Label>
                <Input type="date" value={clearanceDate} onChange={e => setClearanceDate(e.target.value)} />
              </div>
            )}
            {updateStatus === "BOUNCED" && (
              <div>
                <Label className="text-xs">बाउंस कारण</Label>
                <Input value={bounceReason} onChange={e => setBounceReason(e.target.value)} placeholder="कारण बताएं" />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setUpdateCheque(null); setUpdateStatus("") }}>रद्द करें</Button>
            <Button
              className={updateStatus === "CLEARED" ? "bg-green-600 hover:bg-green-700" : updateStatus === "BOUNCED" ? "bg-red-600 hover:bg-red-700" : "bg-gray-600 hover:bg-gray-700"}
              disabled={updateStatusMut.isPending}
              onClick={handleStatusUpdate}>
              {updateStatusMut.isPending ? "अपडेट हो रहा..." : "अपडेट करें"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ══════════════════════════════════════════
// ── Tab: Reports ──
// ══════════════════════════════════════════

function ReportsTab() {
  const { data: accounts } = useBankAccounts()
  const [selectedAccountId, setSelectedAccountId] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const { data: report, isLoading } = useAccountReport(selectedAccountId, dateFrom || undefined, dateTo || undefined)

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-bold text-gray-700 flex items-center gap-1.5"><BarChart3 className="h-4 w-4 text-indigo-500" /> बैंक रिपोर्ट</h3>

      <div className="flex flex-wrap items-center gap-2">
        <Select value={selectedAccountId || "NONE"} onValueChange={v => setSelectedAccountId(v === "NONE" ? "" : v)}>
          <SelectTrigger className="w-[200px] h-8 text-xs"><SelectValue placeholder="खाता चुनें" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="NONE">खाता चुनें</SelectItem>
            {(accounts || []).map(a => <SelectItem key={a.id} value={a.id}>{a.accountName} ({a.bankName})</SelectItem>)}
          </SelectContent>
        </Select>
        <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="w-[140px] text-xs h-8" />
        <span className="text-xs text-gray-400">से</span>
        <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="w-[140px] text-xs h-8" />
      </div>

      {!selectedAccountId ? (
        <Card className="border-dashed border-2 border-gray-200">
          <CardContent className="flex flex-col items-center justify-center py-12 text-gray-400">
            <BarChart3 className="h-10 w-10 mb-3 text-gray-300" />
            <p className="text-sm">रिपोर्ट देखने के लिए एक खाता चुनें</p>
          </CardContent>
        </Card>
      ) : isLoading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}</div>
      ) : report ? (
        <div className="space-y-4">
          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard label="कुल जमा" value={`₹${fmt(report.totalDeposits)}`} gradient="bg-gradient-to-br from-emerald-500 to-emerald-600" icon={TrendingUp} />
            <StatCard label="कुल निकासी" value={`₹${fmt(report.totalWithdrawals)}`} gradient="bg-gradient-to-br from-red-400 to-red-500" icon={TrendingDown} />
            <StatCard label="शुद्ध परिवर्तन" value={`₹${fmt(report.netChange)}`} gradient={`bg-gradient-to-br ${report.netChange >= 0 ? "from-blue-500 to-blue-600" : "from-orange-500 to-orange-600"}`} icon={ArrowRightLeft} />
            <StatCard label="कुल लेन-देन" value={`${report.transactionCount}`} gradient="bg-gradient-to-br from-purple-500 to-purple-600" icon={BarChart3} />
          </div>

          {/* Category Breakdown */}
          {report.summary.length > 0 && (
            <Card className="border-gray-100">
              <CardHeader className="pb-2"><CardTitle className="text-sm font-bold text-gray-700">श्रेणी-वार सारांश</CardTitle></CardHeader>
              <CardContent className="p-0">
                <div className="divide-y">
                  {report.summary.map((s, i) => (
                    <div key={i} className="flex items-center justify-between px-4 py-2">
                      <div className="flex items-center gap-2">
                        <div className={`rounded-full p-1 ${s.type === "DEPOSIT" ? "bg-emerald-50" : "bg-red-50"}`}>
                          {s.type === "DEPOSIT" ? <ArrowDownLeft className="h-3 w-3 text-emerald-500" /> : <ArrowUpRight className="h-3 w-3 text-red-500" />}
                        </div>
                        <span className="text-sm text-gray-700">{getCatLabel(s.category)}</span>
                      </div>
                      <div className="text-right">
                        <span className={`text-sm font-bold ${s.type === "DEPOSIT" ? "text-emerald-600" : "text-red-500"}`}>₹{fmt(s.total)}</span>
                        <span className="text-[10px] text-gray-400 ml-2">({s.count})</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Transaction List */}
          <Card className="border-gray-100">
            <CardHeader className="pb-2"><CardTitle className="text-sm font-bold text-gray-700">लेन-देन विवरण ({report.transactionCount})</CardTitle></CardHeader>
            <CardContent className="p-0">
              <TransactionTable transactions={report.transactions} />
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  )
}

// ══════════════════════════════════════════
// ── Main Component ──
// ══════════════════════════════════════════

export default function BankManagement() {
  const [activeTab, setActiveTab] = useState<Tab>("dashboard")
  const [selectedAccount, setSelectedAccount] = useState<BankAccount | null>(null)

  if (selectedAccount) {
    return (
      <div className="mx-auto max-w-5xl">
        <AccountDetail account={selectedAccount} onBack={() => setSelectedAccount(null)} />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Building2 className="h-6 w-6 text-blue-600" />
          बैंक प्रबंधन
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">बैंक खाते, लेन-देन, ट्रांसफर, चेक, रिपोर्ट</p>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-1 bg-gray-50 p-1 rounded-xl border">
        {TABS.map(tab => {
          const Icon = tab.icon
          const active = activeTab === tab.key
          return (
            <button key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all
                ${active ? "bg-white text-blue-700 shadow-sm" : "text-gray-500 hover:text-gray-700 hover:bg-white/50"}`}>
              <Icon className="h-3.5 w-3.5" /> {tab.label}
            </button>
          )
        })}
      </div>

      {/* Tab Content */}
      {activeTab === "dashboard" && <DashboardTab />}
      {activeTab === "accounts" && <AccountsTab onSelectAccount={setSelectedAccount} />}
      {activeTab === "transactions" && <TransactionsTab />}
      {activeTab === "deposits" && <TransactionsTab typeFilter="DEPOSIT" />}
      {activeTab === "withdrawals" && <TransactionsTab typeFilter="WITHDRAWAL" />}
      {activeTab === "transfers" && <TransfersTab />}
      {activeTab === "cheques" && <ChequesTab />}
      {activeTab === "reports" && <ReportsTab />}
    </div>
  )
}
