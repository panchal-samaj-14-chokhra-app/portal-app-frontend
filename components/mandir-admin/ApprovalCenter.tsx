"use client"

import { useState } from "react"
import { format } from "date-fns"
import { toast } from "sonner"
import {
  Search, ChevronLeft, ChevronRight, Loader2, CheckCircle2, XCircle,
  Clock, FileText, Eye, AlertTriangle,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useExpenses, useUpdateExpenseStatus } from "@/data-hooks/mutation-query/useExpense"
import type { Expense } from "@/data-hooks/requests/expense"

const CATEGORY_LABELS: Record<string, string> = {
  pooja_samagri: "पूजा सामग्री", maintenance: "रखरखाव", utilities: "बिजली/पानी",
  salary: "वेतन", food: "भोग/प्रसाद", construction: "निर्माण",
  decoration: "सजावट", transport: "परिवहन", office: "कार्यालय", other: "अन्य",
}

const STATUS_CONFIG: Record<string, { label: string; className: string; icon: typeof Clock }> = {
  PENDING: { label: "लंबित", className: "bg-yellow-100 text-yellow-800 border-yellow-300", icon: Clock },
  APPROVED: { label: "स्वीकृत", className: "bg-green-100 text-green-800 border-green-300", icon: CheckCircle2 },
  REJECTED: { label: "अस्वीकृत", className: "bg-red-100 text-red-800 border-red-300", icon: XCircle },
  PAID: { label: "भुगतान", className: "bg-blue-100 text-blue-800 border-blue-300", icon: CheckCircle2 },
}

const PAYMENT_LABELS: Record<string, string> = {
  CASH: "नकद", UPI: "UPI", BANK_TRANSFER: "बैंक ट्रांसफर",
  CHEQUE: "चेक", DD: "डिमांड ड्राफ्ट", POS_CARD: "कार्ड",
}

const TYPE_LABELS: Record<string, string> = {
  PURCHASE: "खरीद", SERVICE: "सेवा", MAINTENANCE: "रखरखाव",
}

const fmt = (n: number) => `₹${n.toLocaleString("hi-IN")}`

type ActionType = "APPROVED" | "REJECTED" | null

export default function ApprovalCenter() {
  const [tab, setTab] = useState<"PENDING" | "ALL">("PENDING")
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [detail, setDetail] = useState<Expense | null>(null)
  const [confirmAction, setConfirmAction] = useState<ActionType>(null)
  const [actionTarget, setActionTarget] = useState<Expense | null>(null)

  const statusFilter = tab === "PENDING" ? "PENDING" : undefined

  const { data, isLoading } = useExpenses({
    page, limit: 20,
    search: search || undefined,
    status: statusFilter,
    from: dateFrom || undefined,
    to: dateTo || undefined,
  })

  const statusMut = useUpdateExpenseStatus()

  const handleAction = (expense: Expense, action: ActionType) => {
    setActionTarget(expense)
    setConfirmAction(action)
  }

  const executeAction = () => {
    if (!actionTarget || !confirmAction) return
    statusMut.mutate(
      { id: actionTarget.id, status: confirmAction },
      {
        onSuccess: () => {
          toast.success(confirmAction === "APPROVED" ? "व्यय स्वीकृत किया गया" : "व्यय अस्वीकृत किया गया")
          setConfirmAction(null)
          setActionTarget(null)
          setDetail(null)
        },
        onError: () => toast.error("कार्रवाई विफल"),
      }
    )
  }

  const pendingCount = tab === "ALL" ? data?.expenses?.filter(e => e.status === "PENDING").length || 0 : data?.total || 0

  return (
    <>
      <div className="space-y-4">
        {/* Tab Buttons */}
        <div className="flex gap-2">
          <button
            onClick={() => { setTab("PENDING"); setPage(1) }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
              tab === "PENDING"
                ? "bg-gradient-to-r from-orange-500 to-orange-600 text-white border-orange-500 shadow-md"
                : "bg-white text-gray-600 border-gray-200 hover:bg-orange-50"
            }`}
          >
            <Clock className="h-4 w-4" />
            लंबित अनुरोध
            {pendingCount > 0 && tab === "PENDING" && (
              <span className="bg-white/20 text-white px-2 py-0.5 rounded-full text-xs">{data?.total}</span>
            )}
          </button>
          <button
            onClick={() => { setTab("ALL"); setPage(1) }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
              tab === "ALL"
                ? "bg-gradient-to-r from-orange-500 to-orange-600 text-white border-orange-500 shadow-md"
                : "bg-white text-gray-600 border-gray-200 hover:bg-orange-50"
            }`}
          >
            <FileText className="h-4 w-4" />
            सभी इतिहास
          </button>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="relative lg:col-span-2">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input placeholder="वाउचर नं., विवरण खोजें" className="pl-10" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
              </div>
              <Input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1) }} />
              <Input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1) }} />
            </div>
          </CardContent>
        </Card>

        {/* List */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-orange-500" /></div>
            ) : !data?.expenses?.length ? (
              <div className="py-12 text-center text-muted-foreground">
                <CheckCircle2 className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>{tab === "PENDING" ? "कोई लंबित अनुरोध नहीं" : "कोई रिकॉर्ड नहीं मिला"}</p>
              </div>
            ) : (
              <div className="divide-y">
                {data.expenses.map((e) => {
                  const st = STATUS_CONFIG[e.status] || STATUS_CONFIG.PENDING
                  const StIcon = st.icon
                  return (
                    <div key={e.id} className="p-4 hover:bg-gray-50/50 transition-colors">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs text-orange-700">{e.voucherNumber}</span>
                            <Badge variant="outline" className="text-xs">{CATEGORY_LABELS[e.category] || e.category}</Badge>
                            {e.purchaseType && (
                              <Badge variant="secondary" className="text-xs">{TYPE_LABELS[e.purchaseType] || e.purchaseType}</Badge>
                            )}
                            <Badge className={`text-xs ${st.className}`}>
                              <StIcon className="h-3 w-3 mr-1" />{st.label}
                            </Badge>
                          </div>
                          <p className="mt-1 text-sm font-medium text-gray-900 truncate">
                            {e.description || CATEGORY_LABELS[e.category] || e.category}
                          </p>
                          <div className="mt-1 flex items-center gap-3 text-xs text-gray-500">
                            <span>{format(new Date(e.expenseDate), "dd/MM/yyyy")}</span>
                            {e.vendorName && <span>विक्रेता: {e.vendorName}</span>}
                            <span>{PAYMENT_LABELS[e.paymentMode] || e.paymentMode}</span>
                            <span>by {e.staffName || "—"}</span>
                          </div>
                          {e.approvedBy && (
                            <p className="mt-1 text-xs text-gray-400">
                              {e.status === "APPROVED" ? "स्वीकृत" : "अस्वीकृत"}: {e.approvedBy}
                              {e.approvedAt && ` (${format(new Date(e.approvedAt), "dd/MM/yy")})`}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
                          <p className="text-base sm:text-lg font-bold text-orange-700">{fmt(e.amount)}</p>
                          <Button size="sm" variant="ghost" onClick={() => setDetail(e)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          {e.status === "PENDING" && (
                            <>
                              <Button
                                size="sm"
                                className="bg-green-600 hover:bg-green-700 text-white h-8"
                                onClick={() => handleAction(e, "APPROVED")}
                              >
                                <CheckCircle2 className="h-4 w-4 mr-1" /> स्वीकृत
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-red-300 text-red-600 hover:bg-red-50 h-8"
                                onClick={() => handleAction(e, "REJECTED")}
                              >
                                <XCircle className="h-4 w-4 mr-1" /> अस्वीकृत
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pagination */}
        {(data?.totalPages || 0) > 1 && (
          <div className="flex justify-center items-center gap-3">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm">{page} / {data?.totalPages}</span>
            <Button size="sm" variant="outline" disabled={page >= (data?.totalPages || 1)} onClick={() => setPage(page + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      {/* Detail Dialog */}
      <Dialog open={!!detail} onOpenChange={(o) => { if (!o) setDetail(null) }}>
        <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-orange-700 flex items-center gap-2">
              <FileText className="h-5 w-5" /> व्यय विवरण
            </DialogTitle>
          </DialogHeader>
          {detail && (
            <div className="space-y-4">
              <div className="border rounded-lg p-5 bg-white text-sm space-y-3">
                <div className="text-center border-b border-dashed pb-3">
                  <p className="font-semibold text-orange-700">व्यय वाउचर</p>
                  <p className="text-xs text-gray-500">{detail.voucherNumber}</p>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between"><span className="text-gray-500">दिनांक:</span><span className="font-medium">{format(new Date(detail.expenseDate), "dd/MM/yyyy")}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">श्रेणी:</span><span className="font-medium">{CATEGORY_LABELS[detail.category] || detail.category}</span></div>
                  {detail.purchaseType && <div className="flex justify-between"><span className="text-gray-500">प्रकार:</span><span className="font-medium">{TYPE_LABELS[detail.purchaseType] || detail.purchaseType}</span></div>}
                  {detail.description && <div className="flex justify-between"><span className="text-gray-500">विवरण:</span><span className="font-medium text-right max-w-[60%]">{detail.description}</span></div>}
                  {detail.vendorName && <div className="flex justify-between"><span className="text-gray-500">विक्रेता:</span><span className="font-medium">{detail.vendorName} {detail.vendorMobile && `(${detail.vendorMobile})`}</span></div>}
                  <div className="flex justify-between"><span className="text-gray-500">भुगतान:</span><span className="font-medium">{PAYMENT_LABELS[detail.paymentMode] || detail.paymentMode}</span></div>
                  {detail.billNumber && <div className="flex justify-between"><span className="text-gray-500">बिल नं.:</span><span className="font-medium">{detail.billNumber}</span></div>}
                </div>
                <div className="border-t border-dashed pt-2">
                  <div className="flex justify-between text-lg font-bold"><span>कुल राशि</span><span className="text-orange-700">{fmt(detail.amount)}</span></div>
                </div>
                {detail.billPhotoUrl && (
                  <div className="border-t border-dashed pt-2">
                    <p className="text-xs text-gray-500 mb-2">बिल फोटो:</p>
                    <a href={detail.billPhotoUrl} target="_blank" rel="noopener noreferrer">
                      <img src={detail.billPhotoUrl} alt="Bill" className="w-full max-h-48 object-contain rounded border" />
                    </a>
                  </div>
                )}
                {detail.note && (
                  <div className="border-t border-dashed pt-2">
                    <p className="text-xs"><span className="text-gray-500">टिप्पणी:</span> {detail.note}</p>
                  </div>
                )}
                <div className="border-t border-dashed pt-2 text-xs text-gray-500">
                  <p>काउंटर: {detail.staffName || "—"}</p>
                  {detail.approvedBy && <p>{detail.status === "APPROVED" ? "स्वीकृत" : "अस्वीकृत"} by: {detail.approvedBy}</p>}
                </div>
              </div>
              {detail.status === "PENDING" && (
                <div className="flex gap-2">
                  <Button className="flex-1 bg-green-600 hover:bg-green-700 text-white" onClick={() => handleAction(detail, "APPROVED")}>
                    <CheckCircle2 className="h-4 w-4 mr-2" /> स्वीकृत करें
                  </Button>
                  <Button variant="outline" className="flex-1 border-red-300 text-red-600 hover:bg-red-50" onClick={() => handleAction(detail, "REJECTED")}>
                    <XCircle className="h-4 w-4 mr-2" /> अस्वीकृत करें
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Confirm Dialog */}
      <AlertDialog open={!!confirmAction} onOpenChange={(o) => { if (!o) { setConfirmAction(null); setActionTarget(null) } }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              {confirmAction === "APPROVED" ? (
                <><CheckCircle2 className="h-5 w-5 text-green-600" /> व्यय स्वीकृत करें?</>
              ) : (
                <><AlertTriangle className="h-5 w-5 text-red-600" /> व्यय अस्वीकृत करें?</>
              )}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {actionTarget && (
                <span className="block mt-2">
                  <span className="font-mono text-orange-700">{actionTarget.voucherNumber}</span> — {fmt(actionTarget.amount)}
                  <br />
                  {actionTarget.description || CATEGORY_LABELS[actionTarget.category] || actionTarget.category}
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>रद्द करें</AlertDialogCancel>
            <AlertDialogAction
              onClick={executeAction}
              className={confirmAction === "APPROVED" ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"}
            >
              {statusMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : confirmAction === "APPROVED" ? "हां, स्वीकृत करें" : "हां, अस्वीकृत करें"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
