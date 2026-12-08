"use client"

import { useState, useRef } from "react"
import { format } from "date-fns"
import { Search, Eye, Printer, ChevronLeft, ChevronRight, Sparkles, ShoppingCart, Banknote, Download, Gift, Loader2, MapPin, Ticket } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import ReceiptView from "@/components/seva-counter/ReceiptView"
import { useSevaBookings } from "@/data-hooks/mutation-query/useSevaCounter"
import { useShringarBookings } from "@/data-hooks/mutation-query/useShringar"
import { useCashDonationList } from "@/data-hooks/mutation-query/useCashDonation"
import { useDonationList, useDonationDetail } from "@/data-hooks/mutation-query/usePhysicalDonation"
import { useTokenList } from "@/data-hooks/mutation-query/useToken"
import type { Token } from "@/data-hooks/requests/token"
import type { SevaBooking, BookingFilters } from "@/data-hooks/requests/seva-counter"
import type { Booking as ShringarBookingType } from "@/data-hooks/requests/shringar"
import type { CashDonation as CashDonationType } from "@/data-hooks/requests/cash-donation"
import type { PhysicalDonation } from "@/data-hooks/requests/physical-donation"

const fmtCurrency = (n: number) => new Intl.NumberFormat("hi-IN").format(n)

const PAYMENT_LABELS: Record<string, string> = {
  CASH: "नकद",
  UPI: "UPI",
  POS_CARD: "कार्ड",
  OTHER: "अन्य",
}

const SLOT_LABELS: Record<string, string> = {
  pratah: "प्रातः दर्शन श्रृंगार",
  madhyantar: "मध्यान्तर श्रृंगार",
}

const STATUS_CONFIG: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline"; className: string }> = {
  PAID: { label: "सफल", variant: "default", className: "bg-green-100 text-green-800 hover:bg-green-100" },
  confirmed: { label: "पुष्ट", variant: "default", className: "bg-green-100 text-green-800 hover:bg-green-100" },
  PENDING: { label: "लंबित", variant: "secondary", className: "bg-amber-100 text-amber-800 hover:bg-amber-100" },
  pending: { label: "लंबित", variant: "secondary", className: "bg-amber-100 text-amber-800 hover:bg-amber-100" },
  CANCELLED: { label: "रद्द", variant: "destructive", className: "bg-red-100 text-red-800 hover:bg-red-100" },
  cancelled: { label: "रद्द", variant: "destructive", className: "bg-red-100 text-red-800 hover:bg-red-100" },
  blocked: { label: "बंद", variant: "outline", className: "bg-gray-100 text-gray-800 hover:bg-gray-100" },
  FAILED: { label: "असफल", variant: "destructive", className: "bg-red-100 text-red-800 hover:bg-red-100" },
  REFUNDED: { label: "वापसी", variant: "outline", className: "bg-blue-100 text-blue-800 hover:bg-blue-100" },
}

const CASH_PURPOSE_MAP: Record<string, string> = {
  general: "सामान्य दान", construction: "मंदिर निर्माण", maintenance: "मंदिर रखरखाव",
  mata_charan: "माता रानी समर्पण", puja: "पूजा/अनुष्ठान", navratri: "नवरात्रि उत्सव",
  bhog: "भोग/प्रसाद सेवा", anna_kshetra: "अन्न क्षेत्र", gau_seva: "गौ सेवा", other: "अन्य",
}

const VASTU_CATEGORY_LABELS: Record<string, string> = {
  metal: "धातु दान", clothing: "साड़ी एवं वस्त्र दान", food: "अन्न दान",
}

const VASTU_UNIT_LABELS: Record<string, string> = {
  mg: "मिलीग्राम", gram: "ग्राम", kg: "किलोग्राम", carat: "कैरेट",
  quintal: "क्विंटल", litre: "लीटर", piece: "पीस", bag: "बोरी",
}

type Tab = "seva" | "shringar" | "cash" | "vastu" | "tokens"

export default function BookingHistory() {
  const [activeTab, setActiveTab] = useState<Tab>("seva")
  const [filters, setFilters] = useState<BookingFilters>({ page: 1, limit: 20 })
  const [searchInput, setSearchInput] = useState("")
  const [selectedBooking, setSelectedBooking] = useState<SevaBooking | null>(null)
  const [selectedShringar, setSelectedShringar] = useState<ShringarBookingType | null>(null)
  const [selectedCash, setSelectedCash] = useState<CashDonationType | null>(null)
  const [cashPage, setCashPage] = useState(1)
  const [cashSearch, setCashSearch] = useState("")
  const [vastuPage, setVastuPage] = useState(1)
  const [vastuSearch, setVastuSearch] = useState("")
  const [selectedVastuId, setSelectedVastuId] = useState<string | null>(null)
  const [tokenPage, setTokenPage] = useState(1)
  const [tokenSearch, setTokenSearch] = useState("")
  const [selectedToken, setSelectedToken] = useState<Token | null>(null)
  const receiptRef = useRef<HTMLDivElement>(null)
  const cashReceiptRef = useRef<HTMLDivElement>(null)
  const vastuReceiptRef = useRef<HTMLDivElement>(null)
  const tokenReceiptRef = useRef<HTMLDivElement>(null)

  const { data, isLoading } = useSevaBookings(filters)
  const { data: shringarData, isLoading: shringarLoading } = useShringarBookings()
  const { data: cashData, isLoading: cashLoading } = useCashDonationList({
    page: cashPage, limit: 20, search: cashSearch || undefined,
  })
  const { data: vastuData, isLoading: vastuLoading } = useDonationList({
    page: vastuPage, limit: 20, search: vastuSearch || undefined,
  })
  const { data: vastuDetail } = useDonationDetail(selectedVastuId)
  const { data: tokenData, isLoading: tokenLoading } = useTokenList({
    page: tokenPage, limit: 20, search: tokenSearch || undefined,
  })

  const shringarBookings = (shringarData?.data || []).filter((b) => {
    if (b.status === "blocked") return false
    if (searchInput) {
      const q = searchInput.toLowerCase()
      if (
        !b.name.toLowerCase().includes(q) &&
        !(b.phone || "").includes(q) &&
        !(b.email || "").toLowerCase().includes(q)
      ) return false
    }
    return true
  })

  const handleSearch = () => {
    setFilters((f) => ({ ...f, page: 1, search: searchInput || undefined }))
  }

  const handleFilterChange = (key: keyof BookingFilters, value: string) => {
    setFilters((f) => ({
      ...f,
      page: 1,
      [key]: value === "ALL" ? undefined : value || undefined,
    }))
  }

  const tabs = [
    { key: "seva" as Tab, label: "सेवा बुकिंग", icon: ShoppingCart },
    { key: "shringar" as Tab, label: "श्रृंगार बुकिंग", icon: Sparkles },
    { key: "vastu" as Tab, label: "वस्तु दान", icon: Gift },
    { key: "cash" as Tab, label: "नकद दान", icon: Banknote },
    { key: "tokens" as Tab, label: "टोकन", icon: Ticket },
  ]

  return (
    <>
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          .print-receipt-history, .print-receipt-history * { visibility: visible !important; }
          .print-receipt-history { position: absolute; left: 0; top: 0; width: 100%; }
        }
      `}</style>

      <div className="space-y-4 print:hidden">
        <h1 className="text-2xl font-bold">बुकिंग इतिहास</h1>

        {/* Tabs */}
        <div className="flex gap-2 border-b pb-2">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => { setActiveTab(tab.key); setSearchInput("") }}
                className={`flex items-center gap-2 rounded-t-lg px-4 py-2.5 text-sm font-semibold transition min-h-[44px] ${
                  active
                    ? "bg-orange-500 text-white shadow-sm"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* ── Seva Bookings Tab ── */}
        {activeTab === "seva" && (
          <>
            {/* Summary Cards */}
            {data && (
              <div className="flex flex-wrap gap-3">
                <Card className="flex-1 min-w-[180px]">
                  <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground">कुल बुकिंग</p>
                    <p className="text-2xl font-bold">{data.total}</p>
                  </CardContent>
                </Card>
                <Card className="flex-1 min-w-[180px]">
                  <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground">भुगतान प्राप्त</p>
                    <p className="text-2xl font-bold text-green-700">₹{fmtCurrency(data.paidTotal)}</p>
                    <p className="text-xs text-muted-foreground">{data.paidCount} बुकिंग</p>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Filter Bar */}
            <div className="flex flex-wrap items-end gap-2">
              <div className="flex flex-1 min-w-[200px] gap-2">
                <Input
                  placeholder="बुकिंग नंबर, नाम, या मोबाइल खोजें..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  className="min-h-[44px]"
                />
                <Button onClick={handleSearch} variant="outline" className="min-h-[44px]">
                  <Search className="h-4 w-4" />
                </Button>
              </div>

              <Input
                type="date"
                className="min-h-[44px] w-[160px]"
                placeholder="से"
                onChange={(e) => handleFilterChange("from", e.target.value)}
              />
              <Input
                type="date"
                className="min-h-[44px] w-[160px]"
                placeholder="तक"
                onChange={(e) => handleFilterChange("to", e.target.value)}
              />

              <Select onValueChange={(v) => handleFilterChange("status", v)}>
                <SelectTrigger className="min-h-[44px] w-[150px]">
                  <SelectValue placeholder="स्थिति" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">सभी स्थिति</SelectItem>
                  <SelectItem value="PAID">सफल</SelectItem>
                  <SelectItem value="PENDING">लंबित</SelectItem>
                  <SelectItem value="CANCELLED">रद्द</SelectItem>
                  <SelectItem value="FAILED">असफल</SelectItem>
                </SelectContent>
              </Select>

              <Select onValueChange={(v) => handleFilterChange("paymentMethod", v)}>
                <SelectTrigger className="min-h-[44px] w-[150px]">
                  <SelectValue placeholder="भुगतान" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">सभी भुगतान</SelectItem>
                  <SelectItem value="CASH">नकद</SelectItem>
                  <SelectItem value="UPI">UPI</SelectItem>
                  <SelectItem value="POS_CARD">कार्ड</SelectItem>
                  <SelectItem value="OTHER">अन्य</SelectItem>
                </SelectContent>
              </Select>

              <Select onValueChange={(v) => handleFilterChange("source", v)}>
                <SelectTrigger className="min-h-[44px] w-[150px]">
                  <SelectValue placeholder="स्रोत" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">सभी स्रोत</SelectItem>
                  <SelectItem value="OFFLINE_COUNTER">काउंटर</SelectItem>
                  <SelectItem value="website">वेबसाइट</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Table */}
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>रसीद नं.</TableHead>
                    <TableHead>भक्त</TableHead>
                    <TableHead className="hidden sm:table-cell">मोबाइल</TableHead>
                    <TableHead className="hidden md:table-cell">सेवाएं</TableHead>
                    <TableHead className="text-right">राशि</TableHead>
                    <TableHead>भुगतान</TableHead>
                    <TableHead>स्थिति</TableHead>
                    <TableHead className="hidden sm:table-cell">दिनांक</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}>
                        {Array.from({ length: 9 }).map((_, j) => (
                          <TableCell key={j}>
                            <Skeleton className="h-5 w-full" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : !data?.orders?.length ? (
                    <TableRow>
                      <TableCell colSpan={9} className="py-10 text-center text-muted-foreground">
                        कोई बुकिंग नहीं मिली
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.orders.map((order) => {
                      const st = STATUS_CONFIG[order.status] || { label: order.status, variant: "outline" as const, className: "" }
                      return (
                        <TableRow key={order.id}>
                          <TableCell className="font-mono text-xs">
                            {order.bookingNumber || order.orderId.slice(0, 15)}
                          </TableCell>
                          <TableCell className="font-medium">{order.customerName}</TableCell>
                          <TableCell className="hidden sm:table-cell">{order.customerPhone}</TableCell>
                          <TableCell className="hidden md:table-cell max-w-[200px] truncate text-sm text-muted-foreground">
                            {order.items.map((i) => i.name).join(", ")}
                          </TableCell>
                          <TableCell className="text-right font-semibold">₹{fmtCurrency(order.amount)}</TableCell>
                          <TableCell className="text-sm">
                            {PAYMENT_LABELS[order.paymentMethod || ""] || order.paymentMethod || "—"}
                          </TableCell>
                          <TableCell>
                            <Badge variant={st.variant} className={st.className}>
                              {st.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">
                            {format(new Date(order.createdAt), "dd/MM/yy HH:mm")}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="min-h-[36px]"
                              onClick={() => setSelectedBooking(order)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            {data && data.totalPages > 1 && (
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  पृष्ठ {data.page} / {data.totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-[44px]"
                    disabled={data.page <= 1}
                    onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}
                  >
                    <ChevronLeft className="mr-1 h-4 w-4" /> पिछला
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-[44px]"
                    disabled={data.page >= data.totalPages}
                    onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}
                  >
                    अगला <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}

        {/* ── Shringar Bookings Tab ── */}
        {activeTab === "shringar" && (
          <>
            {/* Search */}
            <div className="flex gap-2">
              <Input
                placeholder="नाम, मोबाइल या ईमेल खोजें..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="min-h-[44px] max-w-md"
              />
            </div>

            {/* Table */}
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>तिथि</TableHead>
                    <TableHead>स्लॉट</TableHead>
                    <TableHead>भक्त</TableHead>
                    <TableHead className="hidden sm:table-cell">मोबाइल</TableHead>
                    <TableHead className="text-right">राशि</TableHead>
                    <TableHead>भुगतान</TableHead>
                    <TableHead>स्थिति</TableHead>
                    <TableHead className="hidden sm:table-cell">स्रोत</TableHead>
                    <TableHead className="hidden md:table-cell">बुकिंग दिनांक</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shringarLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}>
                        {Array.from({ length: 9 }).map((_, j) => (
                          <TableCell key={j}>
                            <Skeleton className="h-5 w-full" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : shringarBookings.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="py-10 text-center text-muted-foreground">
                        कोई श्रृंगार बुकिंग नहीं मिली
                      </TableCell>
                    </TableRow>
                  ) : (
                    shringarBookings.map((b) => {
                      const st = STATUS_CONFIG[b.status] || { label: b.status, variant: "outline" as const, className: "" }
                      return (
                        <TableRow key={b.id}>
                          <TableCell className="font-semibold">
                            {format(new Date(b.date), "dd/MM/yyyy")}
                          </TableCell>
                          <TableCell className="text-sm">
                            {SLOT_LABELS[b.slot || ""] || b.slot || "—"}
                          </TableCell>
                          <TableCell className="font-medium">{b.name}</TableCell>
                          <TableCell className="hidden sm:table-cell">{b.phone || "—"}</TableCell>
                          <TableCell className="text-right font-semibold">
                            {b.amount ? `₹${fmtCurrency(b.amount)}` : "—"}
                          </TableCell>
                          <TableCell className="text-sm">
                            {PAYMENT_LABELS[b.paymentMethod || ""] || b.paymentMethod || "—"}
                          </TableCell>
                          <TableCell>
                            <Badge variant={st.variant} className={st.className}>
                              {st.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="hidden sm:table-cell">
                            <Badge variant="outline" className={
                              b.source === "counter"
                                ? "bg-blue-50 text-blue-700 border-blue-200"
                                : b.source === "website"
                                  ? "bg-purple-50 text-purple-700 border-purple-200"
                                  : "bg-gray-50 text-gray-700"
                            }>
                              {b.source === "counter" ? "काउंटर" : b.source === "website" ? "वेबसाइट" : b.source === "admin" ? "एडमिन" : b.source || "—"}
                            </Badge>
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                            {format(new Date(b.createdAt), "dd/MM/yy HH:mm")}
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </>
        )}

        {/* ── Vastu Daan Tab ── */}
        {activeTab === "vastu" && (
          <>
            <div className="flex gap-2">
              <Input
                placeholder="नाम, मोबाइल या रसीद नं. खोजें..."
                value={vastuSearch}
                onChange={(e) => { setVastuSearch(e.target.value); setVastuPage(1) }}
                className="min-h-[44px] max-w-md"
              />
            </div>

            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>रसीद नं.</TableHead>
                    <TableHead>दाता</TableHead>
                    <TableHead className="hidden sm:table-cell">श्रेणी</TableHead>
                    <TableHead className="hidden md:table-cell">वस्तुएं</TableHead>
                    <TableHead className="hidden sm:table-cell">दिनांक</TableHead>
                    <TableHead className="hidden lg:table-cell">काउंटर</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {vastuLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}>
                        {Array.from({ length: 7 }).map((_, j) => (
                          <TableCell key={j}><Skeleton className="h-5 w-full" /></TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : !vastuData?.donations?.length ? (
                    <TableRow>
                      <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                        कोई वस्तु दान रिकॉर्ड नहीं मिला
                      </TableCell>
                    </TableRow>
                  ) : (
                    vastuData.donations.map((d) => {
                      const cats = [...new Set(d.items.map((it: any) => it.category))]
                      return (
                        <TableRow key={d.id} className="cursor-pointer hover:bg-gray-50" onClick={() => setSelectedVastuId(d.id)}>
                          <TableCell className="font-mono text-xs text-orange-700">{d.receiptNumber}</TableCell>
                          <TableCell>
                            <p className="font-medium">{d.donorName}</p>
                            {d.donorPhone && <p className="text-xs text-muted-foreground">{d.donorPhone}</p>}
                          </TableCell>
                          <TableCell className="hidden sm:table-cell">
                            <div className="flex flex-wrap gap-1">
                              {cats.map((c: string) => (
                                <Badge key={c} variant="outline" className="text-xs">{VASTU_CATEGORY_LABELS[c] || c}</Badge>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-muted-foreground">
                            {d.items.length} वस्तु
                          </TableCell>
                          <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">
                            {format(new Date(d.createdAt), "dd/MM/yy")}
                          </TableCell>
                          <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">
                            {d.staffName || "—"}
                          </TableCell>
                          <TableCell>
                            <Button variant="ghost" size="sm" className="min-h-[36px]" onClick={(e) => { e.stopPropagation(); setSelectedVastuId(d.id) }}>
                              <Eye className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            {vastuData && vastuData.totalPages > 1 && (
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">पृष्ठ {vastuData.page} / {vastuData.totalPages}</p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="min-h-[44px]" disabled={vastuPage <= 1} onClick={() => setVastuPage(vastuPage - 1)}>
                    <ChevronLeft className="mr-1 h-4 w-4" /> पिछला
                  </Button>
                  <Button variant="outline" size="sm" className="min-h-[44px]" disabled={vastuPage >= vastuData.totalPages} onClick={() => setVastuPage(vastuPage + 1)}>
                    अगला <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}

        {/* ── Cash Donation Tab ── */}
        {activeTab === "cash" && (
          <>
            <div className="flex gap-2">
              <Input
                placeholder="नाम, मोबाइल या रसीद नं. खोजें..."
                value={cashSearch}
                onChange={(e) => { setCashSearch(e.target.value); setCashPage(1) }}
                className="min-h-[44px] max-w-md"
              />
            </div>

            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>रसीद नं.</TableHead>
                    <TableHead>दाता</TableHead>
                    <TableHead className="hidden sm:table-cell">उपलक्ष्य</TableHead>
                    <TableHead className="hidden sm:table-cell">भुगतान</TableHead>
                    <TableHead className="text-right">राशि</TableHead>
                    <TableHead className="hidden sm:table-cell">दिनांक</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cashLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}>
                        {Array.from({ length: 7 }).map((_, j) => (
                          <TableCell key={j}><Skeleton className="h-5 w-full" /></TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : !cashData?.donations?.length ? (
                    <TableRow>
                      <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                        कोई नकद दान रिकॉर्ड नहीं मिला
                      </TableCell>
                    </TableRow>
                  ) : (
                    cashData.donations.map((cd) => (
                      <TableRow key={cd.id} className="cursor-pointer hover:bg-gray-50" onClick={() => setSelectedCash(cd)}>
                        <TableCell className="font-mono text-xs">{cd.receiptNumber}</TableCell>
                        <TableCell>
                          <p className="font-medium">{cd.donorName}</p>
                          {cd.donorPhone && <p className="text-xs text-muted-foreground">{cd.donorPhone}</p>}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          <Badge variant="outline" className="text-xs">{CASH_PURPOSE_MAP[cd.purpose] || cd.customPurpose || cd.purpose}</Badge>
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          <Badge variant="secondary" className="text-xs">{PAYMENT_LABELS[cd.paymentMethod] || cd.paymentMethod || "नकद"}</Badge>
                        </TableCell>
                        <TableCell className="text-right font-semibold text-orange-700">₹{fmtCurrency(cd.totalAmount)}</TableCell>
                        <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">
                          {format(new Date(cd.donationDate), "dd/MM/yy")}
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm" className="min-h-[36px]" onClick={(e) => { e.stopPropagation(); setSelectedCash(cd) }}>
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {cashData && cashData.totalPages > 1 && (
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">पृष्ठ {cashData.page} / {cashData.totalPages}</p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="min-h-[44px]" disabled={cashPage <= 1} onClick={() => setCashPage(cashPage - 1)}>
                    <ChevronLeft className="mr-1 h-4 w-4" /> पिछला
                  </Button>
                  <Button variant="outline" size="sm" className="min-h-[44px]" disabled={cashPage >= cashData.totalPages} onClick={() => setCashPage(cashPage + 1)}>
                    अगला <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}

        {/* ── Tokens Tab ── */}
        {activeTab === "tokens" && (
          <>
            <div className="flex gap-2">
              <Input
                placeholder="नाम, सीरियल नं. या मोबाइल खोजें..."
                value={tokenSearch}
                onChange={(e) => { setTokenSearch(e.target.value); setTokenPage(1) }}
                className="min-h-[44px] max-w-md"
              />
            </div>

            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>सीरियल नं.</TableHead>
                    <TableHead>प्रकार</TableHead>
                    <TableHead>भक्त</TableHead>
                    <TableHead className="hidden sm:table-cell">पुजारी</TableHead>
                    <TableHead className="text-right">राशि</TableHead>
                    <TableHead className="hidden sm:table-cell">दिनांक</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tokenLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}>
                        {Array.from({ length: 7 }).map((_, j) => (
                          <TableCell key={j}><Skeleton className="h-5 w-full" /></TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : !tokenData?.tokens?.length ? (
                    <TableRow>
                      <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                        कोई टोकन रिकॉर्ड नहीं मिला
                      </TableCell>
                    </TableRow>
                  ) : (
                    tokenData.tokens.map((tk) => (
                      <TableRow key={tk.id} className="cursor-pointer hover:bg-gray-50" onClick={() => setSelectedToken(tk)}>
                        <TableCell className="font-mono text-xs text-orange-700">{tk.serialNumber}</TableCell>
                        <TableCell><Badge variant="outline" className="text-xs">{tk.tokenTypeName}</Badge></TableCell>
                        <TableCell>
                          <p className="font-medium">{tk.customerName}</p>
                          {tk.customerPhone && <p className="text-xs text-muted-foreground">{tk.customerPhone}</p>}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell text-sm">{tk.pujariName || "—"}</TableCell>
                        <TableCell className="text-right font-semibold text-orange-700">₹{fmtCurrency(tk.price)}</TableCell>
                        <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">
                          {format(new Date(tk.createdAt), "dd/MM/yy HH:mm")}
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm" className="min-h-[36px]" onClick={(e) => { e.stopPropagation(); setSelectedToken(tk) }}>
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {tokenData && tokenData.totalPages > 1 && (
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">पृष्ठ {tokenData.page} / {tokenData.totalPages}</p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="min-h-[44px]" disabled={tokenPage <= 1} onClick={() => setTokenPage(tokenPage - 1)}>
                    <ChevronLeft className="mr-1 h-4 w-4" /> पिछला
                  </Button>
                  <Button variant="outline" size="sm" className="min-h-[44px]" disabled={tokenPage >= tokenData.totalPages} onClick={() => setTokenPage(tokenPage + 1)}>
                    अगला <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Booking Detail Dialog (seva only) */}
      <Dialog open={!!selectedBooking} onOpenChange={() => setSelectedBooking(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>बुकिंग विवरण</DialogTitle>
          </DialogHeader>
          {selectedBooking && <ReceiptView ref={receiptRef} booking={selectedBooking} />}
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              className="min-h-[44px]"
              onClick={() => window.print()}
            >
              <Printer className="mr-2 h-4 w-4" /> प्रिंट
            </Button>
            <Button
              className="min-h-[44px]"
              onClick={() => setSelectedBooking(null)}
            >
              बंद करें
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Print-only receipt for dialog */}
      {selectedBooking && (
        <div className="print-receipt-history hidden print:block">
          <ReceiptView booking={selectedBooking} />
        </div>
      )}

      {/* Vastu Daan Detail Dialog */}
      <Dialog open={!!selectedVastuId} onOpenChange={(o) => { if (!o) setSelectedVastuId(null) }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-orange-700">वस्तु दान विवरण</DialogTitle>
          </DialogHeader>
          {vastuDetail ? (
            <div className="space-y-4">
              <div ref={vastuReceiptRef} className="vastu-detail-receipt border rounded-lg p-5 bg-white text-sm space-y-3">
                <div className="text-center">
                  <p className="text-sm text-orange-700">॥ श्री त्रिपुरासुन्दरी नमः ॥</p>
                  <h2 className="text-lg font-bold">श्री त्रिपुरासुन्दरी मंदिर</h2>
                  <p className="text-xs text-gray-600">व्यवस्थापक मण्डल, बांसवाड़ा (राज.)</p>
                  <div className="mt-2 border-t border-dashed" />
                  <p className="mt-2 font-semibold text-orange-700">वस्तु दान रसीद</p>
                  <p className="text-xs text-gray-500">रसीद संख्या: {vastuDetail.receiptNumber}</p>
                </div>
                <div className="space-y-1">
                  <p><span className="font-semibold">दाता:</span> {vastuDetail.donorName}</p>
                  {vastuDetail.donorPhone && <p><span className="font-semibold">मोबाइल:</span> {vastuDetail.donorPhone}</p>}
                  {vastuDetail.donorAddress && <p><span className="font-semibold">पता:</span> {vastuDetail.donorAddress}</p>}
                  <p><span className="font-semibold">दिनांक:</span> {format(new Date(vastuDetail.createdAt), "dd/MM/yyyy hh:mm a")}</p>
                </div>
                <div className="border-t border-dashed" />
                <div className="space-y-2">
                  <p className="font-semibold">दान की वस्तुएं:</p>
                  {vastuDetail.items.map((it: any, i: number) => (
                    <div key={i} className="ml-2 border-l-2 border-orange-200 pl-2">
                      <p className="font-medium">{it.itemType} ({VASTU_CATEGORY_LABELS[it.category] || it.category})</p>
                      {it.description && <p className="text-xs text-gray-600">{it.description}</p>}
                      <p className="text-xs text-gray-600">
                        {it.weight != null && `${it.weight} ${VASTU_UNIT_LABELS[it.weightUnit || ""] || it.weightUnit}`}
                        {(it.quantity || 0) > 1 && ` × ${it.quantity}`}
                        {it.color && ` | ${it.color}`}
                      </p>
                    </div>
                  ))}
                </div>
                {vastuDetail.note && (
                  <>
                    <div className="border-t border-dashed" />
                    <p className="text-xs"><span className="font-semibold">टिप्पणी:</span> {vastuDetail.note}</p>
                  </>
                )}
                <div className="border-t border-dashed" />
                <p className="text-center text-sm font-semibold text-orange-700">माँ त्रिपुरा सुंदरी के श्रीचरणों में सादर समर्पित</p>
                <div className="text-center text-xs text-gray-500">
                  <p>काउंटर: {vastuDetail.staffName || "—"}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1 min-h-[44px]" onClick={() => window.print()}>
                  <Printer className="h-4 w-4 mr-2" /> प्रिंट
                </Button>
                <Button variant="outline" className="flex-1 min-h-[44px]" onClick={async () => {
                  if (!vastuReceiptRef.current) return
                  try {
                    const { default: html2canvas } = await import("html2canvas-pro")
                    const { default: jsPDF } = await import("jspdf")
                    const canvas = await html2canvas(vastuReceiptRef.current, { scale: 2, useCORS: true })
                    const imgData = canvas.toDataURL("image/png")
                    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" })
                    const imgWidth = 210
                    const imgHeight = (canvas.height * imgWidth) / canvas.width
                    pdf.addImage(imgData, "PNG", 0, 0, imgWidth, imgHeight)
                    pdf.save(`vastu-daan-${vastuDetail.receiptNumber}.pdf`)
                  } catch {}
                }}>
                  <Download className="h-4 w-4 mr-2" /> PDF
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-orange-500" />
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Cash Donation Detail Dialog */}
      <Dialog open={!!selectedCash} onOpenChange={() => setSelectedCash(null)}>
        <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-orange-700">नकद दान रसीद</DialogTitle>
          </DialogHeader>
          {selectedCash && (
            <div className="space-y-4">
              <div ref={cashReceiptRef} className="cash-detail-receipt border border-gray-300 bg-white p-5 text-sm rounded">
                <div className="mb-3 text-center">
                  <p className="text-sm text-orange-700">॥ श्री त्रिपुरासुन्दरी नमः ॥</p>
                  <h2 className="text-lg font-bold">श्री त्रिपुरासुन्दरी मंदिर</h2>
                  <p className="text-xs text-gray-600">व्यवस्थापक मण्डल, बांसवाड़ा (राज.)</p>
                  <div className="mt-2 border-t border-dashed" />
                  <p className="mt-1 font-semibold text-orange-700">दान रसीद</p>
                  <p className="text-xs text-gray-500">{selectedCash.receiptNumber}</p>
                </div>
                <div className="space-y-1 text-sm">
                  <p><span className="font-semibold">दाता:</span> {selectedCash.donorName}</p>
                  {selectedCash.donorPhone && <p><span className="font-semibold">मोबाइल:</span> {selectedCash.donorPhone}</p>}
                  <p><span className="font-semibold">दिनांक:</span> {format(new Date(selectedCash.donationDate), "dd/MM/yyyy")}</p>
                  <p><span className="font-semibold">उपलक्ष्य:</span> {CASH_PURPOSE_MAP[selectedCash.purpose] || selectedCash.customPurpose}</p>
                  <p><span className="font-semibold">भुगतान:</span> {PAYMENT_LABELS[selectedCash.paymentMethod] || selectedCash.paymentMethod || "नकद"}</p>
                  {selectedCash.transactionRef && <p><span className="font-semibold">Ref:</span> {selectedCash.transactionRef}</p>}
                </div>
                <div className="my-2 border-t border-dashed" />
                {selectedCash.paymentMethod === "CASH" && selectedCash.denominations && (
                  <div className="space-y-1 text-sm">
                    {[500, 200, 100, 50, 20, 10].filter((dn) => selectedCash.denominations?.notes?.[dn]).map((dn) => (
                      <div key={dn} className="flex justify-between ml-2">
                        <span>₹{dn} × {selectedCash.denominations.notes[dn]}</span>
                        <span>₹{fmtCurrency(dn * selectedCash.denominations.notes[dn])}</span>
                      </div>
                    ))}
                    {[20, 10, 5, 2, 1].filter((dn) => selectedCash.denominations?.coins?.[dn]).map((dn) => (
                      <div key={dn} className="flex justify-between ml-2">
                        <span>₹{dn} (सिक्का) × {selectedCash.denominations.coins[dn]}</span>
                        <span>₹{fmtCurrency(dn * selectedCash.denominations.coins[dn])}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex justify-between font-bold border-t border-dashed pt-1 mt-1">
                  <span>कुल</span><span>₹{fmtCurrency(selectedCash.totalAmount)}</span>
                </div>
                <div className="mt-3 text-center text-xs text-gray-500">
                  <p>काउंटर: {selectedCash.staffName || "—"}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1 min-h-[44px]" onClick={() => window.print()}>
                  <Printer className="h-4 w-4 mr-2" /> प्रिंट
                </Button>
                <Button variant="outline" className="flex-1 min-h-[44px]" onClick={async () => {
                  if (!cashReceiptRef.current) return
                  try {
                    const { default: html2canvas } = await import("html2canvas-pro")
                    const { default: jsPDF } = await import("jspdf")
                    const canvas = await html2canvas(cashReceiptRef.current, { scale: 2, useCORS: true })
                    const imgData = canvas.toDataURL("image/png")
                    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: [80, canvas.height * 80 / canvas.width] })
                    pdf.addImage(imgData, "PNG", 0, 0, 80, canvas.height * 80 / canvas.width)
                    pdf.save(`daan-${selectedCash.receiptNumber}.pdf`)
                  } catch {}
                }}>
                  <Download className="h-4 w-4 mr-2" /> PDF
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Token Detail Dialog */}
      <Dialog open={!!selectedToken} onOpenChange={() => setSelectedToken(null)}>
        <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-orange-700">टोकन विवरण</DialogTitle>
          </DialogHeader>
          {selectedToken && (
            <div className="space-y-4">
              <div ref={tokenReceiptRef} className="border rounded-lg p-5 bg-white text-sm space-y-3">
                <div className="text-center">
                  <p className="text-sm text-orange-700 font-semibold">॥ श्री त्रिपुरासुन्दरी नमः ॥</p>
                  <h2 className="text-lg font-bold">श्री त्रिपुरासुन्दरी मंदिर</h2>
                  <p className="text-xs text-gray-600">व्यवस्थापक मण्डल, बांसवाड़ा (राज.)</p>
                  <div className="mt-2 border-t border-dashed" />
                </div>
                <div className="text-center">
                  <Badge className="bg-orange-500 text-white text-xl px-5 py-1.5 font-bold">
                    {selectedToken.serialNumber}
                  </Badge>
                  <p className="mt-2 font-semibold text-orange-700 text-lg">{selectedToken.tokenTypeName}</p>
                </div>
                <div className="border-t border-dashed" />
                <div className="space-y-1">
                  <p><span className="font-semibold">भक्त:</span> {selectedToken.customerName}</p>
                  {selectedToken.customerPhone && <p><span className="font-semibold">मोबाइल:</span> {selectedToken.customerPhone}</p>}
                  {Object.entries(selectedToken.dynamicFields || {}).map(([k, v]) => (
                    v ? <p key={k}><span className="font-semibold">{k}:</span> {v}</p> : null
                  ))}
                  {selectedToken.pujariName && <p><span className="font-semibold">पुजारी:</span> {selectedToken.pujariName}</p>}
                  <p><span className="font-semibold">दिनांक:</span> {format(new Date(selectedToken.createdAt), "dd/MM/yyyy hh:mm a")}</p>
                </div>
                <div className="border-t border-dashed" />
                <div className="text-center">
                  <p className="text-2xl font-bold text-orange-700">₹{fmtCurrency(selectedToken.price)}</p>
                </div>
                <div className="border-t border-dashed" />
                <p className="text-center text-sm font-semibold text-orange-700">माँ त्रिपुरा सुंदरी के श्रीचरणों में सादर समर्पित</p>
                <p className="text-center text-xs text-gray-500">काउंटर: {selectedToken.staffName || "—"}</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1 min-h-[44px]" onClick={() => window.print()}>
                  <Printer className="h-4 w-4 mr-2" /> प्रिंट
                </Button>
                <Button variant="outline" className="flex-1 min-h-[44px]" onClick={async () => {
                  if (!tokenReceiptRef.current) return
                  try {
                    const { default: html2canvas } = await import("html2canvas-pro")
                    const { default: jsPDF } = await import("jspdf")
                    const canvas = await html2canvas(tokenReceiptRef.current, { scale: 2, useCORS: true })
                    const imgData = canvas.toDataURL("image/png")
                    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: [80, 150] })
                    const imgWidth = 76
                    const imgHeight = (canvas.height * imgWidth) / canvas.width
                    pdf.addImage(imgData, "PNG", 2, 2, imgWidth, imgHeight)
                    pdf.save(`token-${selectedToken.serialNumber}.pdf`)
                  } catch {}
                }}>
                  <Download className="h-4 w-4 mr-2" /> PDF
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
