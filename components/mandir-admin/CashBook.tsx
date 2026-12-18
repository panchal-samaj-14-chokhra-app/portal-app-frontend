"use client"

import { useState } from "react"
import { format } from "date-fns"
import { hi } from "date-fns/locale"
import { toast } from "sonner"
import {
  Loader2, ChevronDown, ChevronUp, ArrowUpRight, ArrowDownRight,
  Wallet, TrendingUp, TrendingDown, IndianRupee, Printer, Settings2,
  Landmark, Banknote,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import { useCashBook, useSetOpeningBalance } from "@/data-hooks/mutation-query/useFinancialLedger"
import type { CashBookDay } from "@/data-hooks/requests/financial-ledger"

const CATEGORY_LABELS: Record<string, string> = {
  CASH_DONATION: "नकद दान",
  DONATION_BOX: "दान पेटी",
  ONLINE_DONATION: "ऑनलाइन दान",
  SEVA_BOOKING: "पूजा बुकिंग (काउंटर)",
  SHRINGAR_BOOKING: "श्रृंगार बुकिंग",
  ESTORE_SALE: "पूजा बुकिंग (वेबसाइट)",
  EXPENSE: "व्यय",
  OPENING_BALANCE: "प्रारंभिक शेष",
  BANK_DEPOSIT: "बैंक जमा",
  BANK_WITHDRAWAL: "बैंक निकासी",
}

const fmt = (n: number) => `₹${Math.abs(n).toLocaleString("hi-IN")}`

function getDefaultDates() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, "0")
  return { from: `${y}-${m}-01`, to: `${y}-${m}-${String(now.getDate()).padStart(2, "0")}` }
}

function DayRow({ day }: { day: CashBookDay }) {
  const [open, setOpen] = useState(false)
  const dateObj = new Date(day.date + "T00:00:00")

  return (
    <div className="border-b last:border-b-0">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-orange-50/50 transition-colors text-left"
      >
        <div className="flex items-center gap-3">
          <div className="text-center min-w-[52px]">
            <p className="text-lg font-bold text-orange-700">{format(dateObj, "dd")}</p>
            <p className="text-[10px] text-gray-500 uppercase">{format(dateObj, "EEE", { locale: hi })}</p>
          </div>
          <div>
            <p className="text-sm font-medium">
              {format(dateObj, "dd MMMM yyyy", { locale: hi })}
            </p>
            <p className="text-xs text-gray-500">
              {day.transactions.length} लेन-देन
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="text-right hidden sm:block">
            <p className="text-[9px] text-gray-400 uppercase">नकद</p>
            <p className="text-xs font-bold text-orange-700">{fmt(day.closingCash || 0)}</p>
          </div>
          <div className="text-right hidden sm:block">
            <p className="text-[9px] text-gray-400 uppercase">बैंक</p>
            <p className="text-xs font-bold text-indigo-700">{fmt(day.closingBank || 0)}</p>
          </div>
          <div className="text-right min-w-[60px] sm:min-w-[80px]">
            <p className="text-[9px] text-gray-400 uppercase">कुल शेष</p>
            <p className="text-sm font-bold text-blue-700">{fmt(day.closingBalance)}</p>
          </div>
          {open ? <ChevronUp className="h-4 w-4 text-gray-400" /> : <ChevronDown className="h-4 w-4 text-gray-400" />}
        </div>
      </button>

      {open && (
        <div className="bg-gray-50/70 px-4 pb-3">
          {/* Opening Balances */}
          <div className="flex items-center justify-between py-2 text-xs border-b border-dashed">
            <span className="text-gray-500 italic">शुरुआती शेष</span>
            <div className="flex gap-4">
              <span className="text-orange-600">नकद: {fmt(day.openingCash || 0)}</span>
              <span className="text-indigo-600">बैंक: {fmt(day.openingBank || 0)}</span>
              <span className="font-semibold text-gray-700">कुल: {fmt(day.openingBalance)}</span>
            </div>
          </div>

          {/* Transactions — Double Column */}
          <table className="w-full text-xs mt-1">
            <thead>
              <tr className="text-gray-500">
                <th className="text-left py-1.5 font-medium">विवरण</th>
                <th className="text-left py-1.5 font-medium">श्रेणी</th>
                <th className="text-center py-1.5 font-medium">माध्यम</th>
                <th className="text-right py-1.5 font-medium text-green-600">नकद जमा</th>
                <th className="text-right py-1.5 font-medium text-red-600">नकद नामे</th>
                <th className="text-right py-1.5 font-medium text-green-600">बैंक जमा</th>
                <th className="text-right py-1.5 font-medium text-red-600">बैंक नामे</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200/70">
              {day.transactions.map((tx) => {
                const isCash = tx.paymentMode === "CASH"
                const isIncome = tx.type === "INCOME"
                return (
                  <tr key={tx.id} className="hover:bg-white/50">
                    <td className="py-2 max-w-[180px]">
                      <p className="truncate">{tx.description || "—"}</p>
                      {tx.donorName && <p className="text-[10px] text-gray-400">{tx.donorName}</p>}
                      {tx.vendorName && <p className="text-[10px] text-gray-400">{tx.vendorName}</p>}
                    </td>
                    <td className="py-2">
                      <Badge variant="outline" className="text-[9px] py-0">
                        {CATEGORY_LABELS[tx.category] || tx.category}
                      </Badge>
                    </td>
                    <td className="py-2 text-center">
                      <Badge variant="secondary" className="text-[9px] py-0">
                        {tx.paymentMode || "—"}
                      </Badge>
                    </td>
                    <td className="py-2 text-right text-green-700 font-semibold">
                      {isCash && isIncome ? fmt(tx.amount) : ""}
                    </td>
                    <td className="py-2 text-right text-red-700 font-semibold">
                      {isCash && !isIncome ? fmt(tx.amount) : ""}
                    </td>
                    <td className="py-2 text-right text-green-700 font-semibold">
                      {!isCash && isIncome ? fmt(tx.amount) : ""}
                    </td>
                    <td className="py-2 text-right text-red-700 font-semibold">
                      {!isCash && !isIncome ? fmt(tx.amount) : ""}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {/* Day Totals — Double Column */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-dashed mt-1 text-xs font-bold">
            <div className="flex items-center justify-between bg-orange-50 rounded px-2 py-1.5">
              <span className="text-orange-700 flex items-center gap-1"><Banknote className="h-3 w-3" /> नकद</span>
              <div className="flex gap-3">
                <span className="text-green-700">+{fmt(day.cashIncome || 0)}</span>
                <span className="text-red-700">-{fmt(day.cashExpense || 0)}</span>
              </div>
            </div>
            <div className="flex items-center justify-between bg-indigo-50 rounded px-2 py-1.5">
              <span className="text-indigo-700 flex items-center gap-1"><Landmark className="h-3 w-3" /> बैंक</span>
              <div className="flex gap-3">
                <span className="text-green-700">+{fmt(day.bankIncome || 0)}</span>
                <span className="text-red-700">-{fmt(day.bankExpense || 0)}</span>
              </div>
            </div>
          </div>

          {/* Closing Balances */}
          <div className="flex items-center justify-between pt-2 text-xs">
            <span className="text-gray-500 italic">अंतिम शेष</span>
            <div className="flex gap-4">
              <span className="font-bold text-orange-700">नकद: {fmt(day.closingCash || 0)}</span>
              <span className="font-bold text-indigo-700">बैंक: {fmt(day.closingBank || 0)}</span>
              <span className="font-bold text-blue-700">कुल: {fmt(day.closingBalance)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function CashBook() {
  const defaults = getDefaultDates()
  const [dateFrom, setDateFrom] = useState(defaults.from)
  const [dateTo, setDateTo] = useState(defaults.to)
  const [showOBDialog, setShowOBDialog] = useState(false)
  const [obAmount, setObAmount] = useState("")
  const [obDate, setObDate] = useState("2024-01-01")

  const { data, isLoading } = useCashBook({
    from: dateFrom || undefined,
    to: dateTo || undefined,
  })

  const obMut = useSetOpeningBalance()

  const handleSetOB = () => {
    const amt = parseFloat(obAmount)
    if (isNaN(amt)) { toast.error("सही राशि दें"); return }
    obMut.mutate({ amount: amt, date: obDate }, {
      onSuccess: () => { toast.success("प्रारंभिक शेष सेट किया गया"); setShowOBDialog(false) },
      onError: () => toast.error("विफल"),
    })
  }

  const handlePrint = () => window.print()

  return (
    <>
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          .cashbook-print, .cashbook-print * { visibility: visible !important; }
          .cashbook-print { position: absolute; left: 0; top: 0; width: 100%; }
          .no-print { display: none !important; }
        }
      `}</style>

      <div className="cashbook-print space-y-4">
        {/* Summary Cards — 6 cards: Cash + Bank + Total (opening/closing pairs) */}
        {data && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <Card className="border-orange-200 bg-gradient-to-br from-orange-50 to-white">
              <CardContent className="p-3">
                <div className="flex items-center gap-2">
                  <Banknote className="h-4 w-4 text-orange-500" />
                  <div>
                    <p className="text-[9px] text-orange-500 font-medium uppercase">नकद शुरुआती</p>
                    <p className="text-lg font-bold text-orange-700">{fmt(data.openingCash || 0)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-orange-200 bg-gradient-to-br from-orange-50 to-white">
              <CardContent className="p-3">
                <div className="flex items-center gap-2">
                  <Banknote className="h-4 w-4 text-orange-600" />
                  <div>
                    <p className="text-[9px] text-orange-600 font-medium uppercase">नकद अंतिम</p>
                    <p className="text-lg font-bold text-orange-700">{fmt(data.closingCash || 0)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-indigo-200 bg-gradient-to-br from-indigo-50 to-white">
              <CardContent className="p-3">
                <div className="flex items-center gap-2">
                  <Landmark className="h-4 w-4 text-indigo-500" />
                  <div>
                    <p className="text-[9px] text-indigo-500 font-medium uppercase">बैंक शुरुआती</p>
                    <p className="text-lg font-bold text-indigo-700">{fmt(data.openingBank || 0)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-indigo-200 bg-gradient-to-br from-indigo-50 to-white">
              <CardContent className="p-3">
                <div className="flex items-center gap-2">
                  <Landmark className="h-4 w-4 text-indigo-600" />
                  <div>
                    <p className="text-[9px] text-indigo-600 font-medium uppercase">बैंक अंतिम</p>
                    <p className="text-lg font-bold text-indigo-700">{fmt(data.closingBank || 0)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-green-200 bg-gradient-to-br from-green-50 to-white">
              <CardContent className="p-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-green-600" />
                  <div>
                    <p className="text-[9px] text-green-600 font-medium uppercase">कुल प्राप्ति</p>
                    <p className="text-lg font-bold text-green-700">{fmt(data.totalIncome)}</p>
                    <p className="text-[9px] text-gray-400">नकद {fmt(data.cash?.income || 0)} + बैंक {fmt(data.bank?.income || 0)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-blue-200 bg-gradient-to-br from-blue-50 to-white">
              <CardContent className="p-3">
                <div className="flex items-center gap-2">
                  <IndianRupee className="h-4 w-4 text-blue-600" />
                  <div>
                    <p className="text-[9px] text-blue-600 font-medium uppercase">कुल अंतिम शेष</p>
                    <p className="text-lg font-bold text-blue-700">{fmt(data.closingBalance)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Filters */}
        <Card className="no-print">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <label className="text-xs text-gray-500 whitespace-nowrap">से:</label>
                <Input type="date" className="w-auto" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs text-gray-500 whitespace-nowrap">तक:</label>
                <Input type="date" className="w-auto" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
              </div>
              <div className="ml-auto flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setShowOBDialog(true)}>
                  <Settings2 className="h-4 w-4 mr-1" /> प्रारंभिक शेष
                </Button>
                <Button variant="outline" size="sm" onClick={handlePrint}>
                  <Printer className="h-4 w-4 mr-1" /> प्रिंट
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Print Header */}
        <div className="hidden print:block text-center mb-4">
          <p className="text-sm text-orange-700">|| श्री त्रिपुरासुन्दरी नमः ||</p>
          <h2 className="text-lg font-bold">श्री त्रिपुरासुन्दरी मंदिर — रोकड़ बही (नकद + बैंक)</h2>
          <p className="text-xs text-gray-600">
            अवधि: {dateFrom && format(new Date(dateFrom + "T00:00:00"), "dd/MM/yyyy")} से {dateTo && format(new Date(dateTo + "T00:00:00"), "dd/MM/yyyy")} तक
          </p>
        </div>

        {/* Day-wise Cash Book */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex justify-center py-16">
                <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
              </div>
            ) : !data?.days?.length ? (
              <div className="py-16 text-center text-muted-foreground">
                <Wallet className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>इस अवधि में कोई लेन-देन नहीं</p>
              </div>
            ) : (
              <>
                {/* Opening Balance Header */}
                <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-orange-50 to-white border-b">
                  <span className="text-sm font-semibold text-orange-700">शुरुआती शेष (जमा में लाया)</span>
                  <div className="flex gap-4 text-sm">
                    <span className="text-orange-600 font-semibold">नकद: {fmt(data.openingCash || 0)}</span>
                    <span className="text-indigo-600 font-semibold">बैंक: {fmt(data.openingBank || 0)}</span>
                    <span className="text-lg font-bold text-orange-700">कुल: {fmt(data.openingBalance)}</span>
                  </div>
                </div>

                {data.days.map((day) => (
                  <DayRow key={day.date} day={day} />
                ))}

                {/* Closing Balance Footer */}
                <div className="px-4 py-3 bg-gradient-to-r from-blue-50 to-white border-t-2 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-blue-700">अंतिम शेष</span>
                    <span className="text-xl font-bold text-blue-700">{fmt(data.closingBalance)}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>
                      नकद: शुरुआती {fmt(data.openingCash || 0)} + प्राप्ति {fmt(data.cash?.income || 0)} − भुगतान {fmt(data.cash?.expense || 0)} = <span className="font-bold text-orange-700">{fmt(data.closingCash || 0)}</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>
                      बैंक: शुरुआती {fmt(data.openingBank || 0)} + प्राप्ति {fmt(data.bank?.income || 0)} − भुगतान {fmt(data.bank?.expense || 0)} = <span className="font-bold text-indigo-700">{fmt(data.closingBank || 0)}</span>
                    </span>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Opening Balance Dialog */}
      <Dialog open={showOBDialog} onOpenChange={setShowOBDialog}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-orange-700">प्रारंभिक शेष सेट करें</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="text-xs text-gray-500">दिनांक (जिस तारीख से हिसाब शुरू)</label>
              <Input type="date" value={obDate} onChange={(e) => setObDate(e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-gray-500">राशि (₹)</label>
              <Input type="number" placeholder="0" value={obAmount} onChange={(e) => setObAmount(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowOBDialog(false)}>रद्द</Button>
            <Button
              className="bg-orange-600 hover:bg-orange-700 text-white"
              onClick={handleSetOB}
              disabled={obMut.isPending}
            >
              {obMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "सेट करें"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
