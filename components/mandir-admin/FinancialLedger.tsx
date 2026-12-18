"use client"

import { useState } from "react"
import { format } from "date-fns"
import { toast } from "sonner"
import {
  Search, ChevronLeft, ChevronRight, Loader2, TrendingUp, TrendingDown,
  ArrowUpRight, ArrowDownRight, IndianRupee, BookOpen, Calendar, Download,
  RefreshCw, Filter,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  useLedgerTransactions,
  useLedgerSummary,
  useDailySummary,
  useBackfill,
} from "@/data-hooks/mutation-query/useFinancialLedger"

const CATEGORY_LABELS: Record<string, string> = {
  CASH_DONATION: "नकद दान",
  DONATION_BOX: "दान पेटी",
  ONLINE_DONATION: "ऑनलाइन दान",
  SEVA_BOOKING: "पूजा बुकिंग (काउंटर)",
  SHRINGAR_BOOKING: "श्रृंगार बुकिंग",
  ESTORE_SALE: "पूजा बुकिंग (वेबसाइट)",
  EXPENSE: "व्यय",
  BANK_DEPOSIT: "बैंक जमा",
  BANK_WITHDRAWAL: "बैंक निकासी",
}

const CATEGORY_COLORS: Record<string, string> = {
  CASH_DONATION: "bg-green-100 text-green-700",
  DONATION_BOX: "bg-amber-100 text-amber-700",
  ONLINE_DONATION: "bg-blue-100 text-blue-700",
  SEVA_BOOKING: "bg-purple-100 text-purple-700",
  SHRINGAR_BOOKING: "bg-pink-100 text-pink-700",
  ESTORE_SALE: "bg-cyan-100 text-cyan-700",
  EXPENSE: "bg-red-100 text-red-700",
  BANK_DEPOSIT: "bg-indigo-100 text-indigo-700",
  BANK_WITHDRAWAL: "bg-red-100 text-red-700",
}

const PAYMENT_LABELS: Record<string, string> = {
  CASH: "नकद", UPI: "UPI", BANK_TRANSFER: "बैंक", CHEQUE: "चेक",
  DD: "DD", POS_CARD: "कार्ड", POS: "POS", ONLINE: "ऑनलाइन",
}

const fmt = (n: number) => `₹${n.toLocaleString("hi-IN")}`

type TabType = "ledger" | "summary" | "daily"

export default function FinancialLedger() {
  const [tab, setTab] = useState<TabType>("ledger")
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [type, setType] = useState("")
  const [category, setCategory] = useState("")
  const [paymentMode, setPaymentMode] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")

  const filters = {
    page, limit: 30,
    type: type || undefined,
    category: category || undefined,
    paymentMode: paymentMode || undefined,
    from: dateFrom || undefined,
    to: dateTo || undefined,
    search: search || undefined,
  }

  const { data: txData, isLoading: txLoading } = useLedgerTransactions(filters)
  const { data: summaryData, isLoading: sumLoading } = useLedgerSummary({
    from: dateFrom || undefined, to: dateTo || undefined,
  })
  const { data: dailyData, isLoading: dailyLoading } = useDailySummary({
    from: dateFrom || undefined, to: dateTo || undefined,
  })
  const backfill = useBackfill()

  const handleBackfill = () => {
    backfill.mutate(undefined, {
      onSuccess: (d) => toast.success(`${d.inserted} पुराने रिकॉर्ड खाता बही में जोड़े गए`),
      onError: () => toast.error("बैकफिल विफल"),
    })
  }

  const tabs: { key: TabType; label: string; icon: typeof BookOpen }[] = [
    { key: "ledger", label: "खाता बही", icon: BookOpen },
    { key: "summary", label: "आय-व्यय सारांश", icon: IndianRupee },
    { key: "daily", label: "दैनिक सारांश", icon: Calendar },
  ]

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      {summaryData && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Card className="border-green-200 bg-gradient-to-br from-green-50 to-white">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-green-600 font-medium">कुल आय</p>
                  <p className="text-2xl font-bold text-green-700">{fmt(summaryData.totalIncome)}</p>
                </div>
                <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-red-200 bg-gradient-to-br from-red-50 to-white">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-red-600 font-medium">कुल व्यय</p>
                  <p className="text-2xl font-bold text-red-700">{fmt(summaryData.totalExpense)}</p>
                </div>
                <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center">
                  <TrendingDown className="h-5 w-5 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className={`border-${summaryData.netBalance >= 0 ? "blue" : "orange"}-200 bg-gradient-to-br from-${summaryData.netBalance >= 0 ? "blue" : "orange"}-50 to-white`}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-blue-600 font-medium">शुद्ध शेष</p>
                  <p className={`text-2xl font-bold ${summaryData.netBalance >= 0 ? "text-blue-700" : "text-orange-700"}`}>
                    {fmt(summaryData.netBalance)}
                  </p>
                </div>
                <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                  <IndianRupee className="h-5 w-5 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 flex-wrap">
        {tabs.map((t) => {
          const Icon = t.icon
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                tab === t.key
                  ? "bg-gradient-to-r from-orange-500 to-orange-600 text-white border-orange-500 shadow-md"
                  : "bg-white text-gray-600 border-gray-200 hover:bg-orange-50"
              }`}
            >
              <Icon className="h-4 w-4" /> {t.label}
            </button>
          )
        })}
        <div className="w-full sm:w-auto sm:ml-auto">
          <Button
            variant="outline" size="sm"
            onClick={handleBackfill}
            disabled={backfill.isPending}
          >
            {backfill.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <RefreshCw className="h-4 w-4 mr-1" />}
            पुराना डेटा सिंक करें
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
            <div className="relative col-span-2 sm:col-span-1 lg:col-span-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input placeholder="खोजें..." className="pl-10" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
            </div>
            <Select value={type || "all"} onValueChange={(v) => { setType(v === "all" ? "" : v); setPage(1) }}>
              <SelectTrigger><SelectValue placeholder="सभी प्रकार" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">सभी प्रकार</SelectItem>
                <SelectItem value="INCOME">आय</SelectItem>
                <SelectItem value="EXPENSE">व्यय</SelectItem>
              </SelectContent>
            </Select>
            <Select value={category || "all"} onValueChange={(v) => { setCategory(v === "all" ? "" : v); setPage(1) }}>
              <SelectTrigger><SelectValue placeholder="सभी श्रेणी" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">सभी श्रेणी</SelectItem>
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={paymentMode || "all"} onValueChange={(v) => { setPaymentMode(v === "all" ? "" : v); setPage(1) }}>
              <SelectTrigger><SelectValue placeholder="भुगतान" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">सभी भुगतान</SelectItem>
                {Object.entries(PAYMENT_LABELS).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1) }} />
            <Input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1) }} />
          </div>
        </CardContent>
      </Card>

      {/* Tab Content */}
      {tab === "ledger" && (
        <Card>
          <CardContent className="p-0">
            {txLoading ? (
              <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-orange-500" /></div>
            ) : !txData?.transactions?.length ? (
              <div className="py-12 text-center text-muted-foreground">
                <BookOpen className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>कोई लेन-देन नहीं मिला</p>
                <p className="text-xs mt-1">पुराना डेटा लाने के लिए &quot;पुराना डेटा सिंक करें&quot; बटन दबाएं</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-gray-50/80 text-left">
                      <th className="px-3 py-3 font-semibold">दिनांक</th>
                      <th className="px-3 py-3 font-semibold">प्रकार</th>
                      <th className="px-3 py-3 font-semibold">श्रेणी</th>
                      <th className="px-3 py-3 font-semibold">विवरण</th>
                      <th className="px-3 py-3 font-semibold">रसीद/वाउचर</th>
                      <th className="px-3 py-3 font-semibold">भुगतान</th>
                      <th className="px-3 py-3 font-semibold">काउंटर</th>
                      <th className="px-3 py-3 font-semibold text-right">राशि</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {txData.transactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-gray-50/50">
                        <td className="px-3 py-3 text-xs text-muted-foreground whitespace-nowrap">
                          {format(new Date(tx.transactionDate), "dd/MM/yyyy")}
                        </td>
                        <td className="px-3 py-3">
                          {tx.type === "INCOME" ? (
                            <span className="inline-flex items-center gap-1 text-green-700 text-xs font-medium">
                              <ArrowUpRight className="h-3 w-3" /> आय
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-red-700 text-xs font-medium">
                              <ArrowDownRight className="h-3 w-3" /> व्यय
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <Badge className={`text-[10px] ${CATEGORY_COLORS[tx.category] || "bg-gray-100 text-gray-700"}`}>
                            {CATEGORY_LABELS[tx.category] || tx.category}
                          </Badge>
                        </td>
                        <td className="px-3 py-3 max-w-[200px]">
                          <p className="text-xs truncate">{tx.description || "—"}</p>
                          {tx.donorName && <p className="text-[10px] text-gray-500">दाता: {tx.donorName}</p>}
                          {tx.vendorName && <p className="text-[10px] text-gray-500">विक्रेता: {tx.vendorName}</p>}
                        </td>
                        <td className="px-3 py-3 font-mono text-xs text-orange-700">
                          {tx.receiptNumber || tx.voucherNumber || "—"}
                        </td>
                        <td className="px-3 py-3 text-xs">
                          {PAYMENT_LABELS[tx.paymentMode || ""] || tx.paymentMode || "—"}
                        </td>
                        <td className="px-3 py-3 text-xs text-muted-foreground">
                          {tx.staffName || "—"}
                        </td>
                        <td className={`px-3 py-3 text-right font-bold whitespace-nowrap ${tx.type === "INCOME" ? "text-green-700" : "text-red-700"}`}>
                          {tx.type === "INCOME" ? "+" : "−"}{fmt(tx.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {(txData?.totalPages || 0) > 1 && (
              <div className="flex items-center justify-between border-t px-4 py-3">
                <p className="text-xs text-muted-foreground">
                  कुल {txData?.total} — पृष्ठ {txData?.page}/{txData?.totalPages}
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" disabled={page >= (txData?.totalPages || 1)} onClick={() => setPage(page + 1)}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "summary" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Income Breakdown */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-semibold text-green-700 mb-3 flex items-center gap-2">
                <TrendingUp className="h-4 w-4" /> आय का विवरण
              </h3>
              {sumLoading ? (
                <Loader2 className="h-5 w-5 animate-spin text-orange-500 mx-auto" />
              ) : summaryData?.incomeByCategory?.length ? (
                <div className="space-y-2">
                  {summaryData.incomeByCategory.map((item) => (
                    <div key={item.category} className="flex items-center justify-between p-2 rounded-lg bg-green-50/50">
                      <div className="flex items-center gap-2">
                        <Badge className={`text-[10px] ${CATEGORY_COLORS[item.category] || "bg-gray-100"}`}>
                          {item.label}
                        </Badge>
                        <span className="text-xs text-gray-500">{item.count} लेन-देन</span>
                      </div>
                      <span className="font-bold text-green-700">{fmt(item.total)}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between pt-2 border-t border-dashed font-bold">
                    <span>कुल आय</span>
                    <span className="text-green-700">{fmt(summaryData.totalIncome)}</span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-gray-400 text-center py-4">कोई आय नहीं</p>
              )}
            </CardContent>
          </Card>

          {/* Expense Breakdown */}
          <Card>
            <CardContent className="p-4">
              <h3 className="font-semibold text-red-700 mb-3 flex items-center gap-2">
                <TrendingDown className="h-4 w-4" /> व्यय का विवरण
              </h3>
              {sumLoading ? (
                <Loader2 className="h-5 w-5 animate-spin text-orange-500 mx-auto" />
              ) : summaryData?.expenseByCategory?.length ? (
                <div className="space-y-2">
                  {summaryData.expenseByCategory.map((item) => (
                    <div key={item.category} className="flex items-center justify-between p-2 rounded-lg bg-red-50/50">
                      <div className="flex items-center gap-2">
                        <Badge className="text-[10px] bg-red-100 text-red-700">{item.label}</Badge>
                        <span className="text-xs text-gray-500">{item.count} लेन-देन</span>
                      </div>
                      <span className="font-bold text-red-700">{fmt(item.total)}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between pt-2 border-t border-dashed font-bold">
                    <span>कुल व्यय</span>
                    <span className="text-red-700">{fmt(summaryData.totalExpense)}</span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-gray-400 text-center py-4">कोई व्यय नहीं</p>
              )}
            </CardContent>
          </Card>

          {/* Payment Mode Breakdown */}
          <Card className="lg:col-span-2">
            <CardContent className="p-4">
              <h3 className="font-semibold text-orange-700 mb-3 flex items-center gap-2">
                <IndianRupee className="h-4 w-4" /> भुगतान माध्यम अनुसार
              </h3>
              {summaryData?.byPaymentMode?.length ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {summaryData.byPaymentMode.map((pm, i) => (
                    <div key={i} className="p-3 rounded-lg bg-gray-50 border">
                      <p className="text-xs text-gray-500">{PAYMENT_LABELS[pm.paymentMode] || pm.paymentMode} ({pm.type === "INCOME" ? "आय" : "व्यय"})</p>
                      <p className={`text-lg font-bold ${pm.type === "INCOME" ? "text-green-700" : "text-red-700"}`}>{fmt(pm.total)}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-400 text-center py-4">कोई डेटा नहीं</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "daily" && (
        <Card>
          <CardContent className="p-0">
            {dailyLoading ? (
              <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-orange-500" /></div>
            ) : !dailyData?.length ? (
              <div className="py-12 text-center text-muted-foreground">
                <Calendar className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>कोई दैनिक डेटा नहीं</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-gray-50/80 text-left">
                      <th className="px-4 py-3 font-semibold">दिनांक</th>
                      <th className="px-4 py-3 font-semibold text-green-700">आय</th>
                      <th className="px-4 py-3 font-semibold text-green-600">आय संख्या</th>
                      <th className="px-4 py-3 font-semibold text-red-700">व्यय</th>
                      <th className="px-4 py-3 font-semibold text-red-600">व्यय संख्या</th>
                      <th className="px-4 py-3 font-semibold text-right">शुद्ध</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {dailyData.map((day) => {
                      const net = day.income - day.expense
                      return (
                        <tr key={day.date} className="hover:bg-gray-50/50">
                          <td className="px-4 py-3 font-medium">{format(new Date(day.date + "T00:00:00"), "dd/MM/yyyy (EEE)")}</td>
                          <td className="px-4 py-3 text-green-700 font-semibold">{day.income > 0 ? fmt(day.income) : "—"}</td>
                          <td className="px-4 py-3 text-green-600 text-xs">{day.incomeCount || "—"}</td>
                          <td className="px-4 py-3 text-red-700 font-semibold">{day.expense > 0 ? fmt(day.expense) : "—"}</td>
                          <td className="px-4 py-3 text-red-600 text-xs">{day.expenseCount || "—"}</td>
                          <td className={`px-4 py-3 text-right font-bold ${net >= 0 ? "text-blue-700" : "text-orange-700"}`}>
                            {net >= 0 ? "+" : "−"}{fmt(Math.abs(net))}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 bg-gray-50 font-bold">
                      <td className="px-4 py-3">कुल</td>
                      <td className="px-4 py-3 text-green-700">{fmt(dailyData.reduce((s, d) => s + d.income, 0))}</td>
                      <td className="px-4 py-3 text-green-600 text-xs">{dailyData.reduce((s, d) => s + d.incomeCount, 0)}</td>
                      <td className="px-4 py-3 text-red-700">{fmt(dailyData.reduce((s, d) => s + d.expense, 0))}</td>
                      <td className="px-4 py-3 text-red-600 text-xs">{dailyData.reduce((s, d) => s + d.expenseCount, 0)}</td>
                      <td className="px-4 py-3 text-right text-blue-700">
                        {fmt(dailyData.reduce((s, d) => s + d.income - d.expense, 0))}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
