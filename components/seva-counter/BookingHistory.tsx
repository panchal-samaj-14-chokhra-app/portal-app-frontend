"use client"

import { useState, useRef } from "react"
import { format } from "date-fns"
import { Search, Eye, Printer, ChevronLeft, ChevronRight } from "lucide-react"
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
import type { SevaBooking, BookingFilters } from "@/data-hooks/requests/seva-counter"

const fmtCurrency = (n: number) => new Intl.NumberFormat("hi-IN").format(n)

const PAYMENT_LABELS: Record<string, string> = {
  CASH: "नकद",
  UPI: "UPI",
  POS_CARD: "कार्ड",
  OTHER: "अन्य",
}

const STATUS_CONFIG: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline"; className: string }> = {
  PAID: { label: "सफल", variant: "default", className: "bg-green-100 text-green-800 hover:bg-green-100" },
  PENDING: { label: "लंबित", variant: "secondary", className: "bg-amber-100 text-amber-800 hover:bg-amber-100" },
  CANCELLED: { label: "रद्द", variant: "destructive", className: "bg-red-100 text-red-800 hover:bg-red-100" },
  FAILED: { label: "असफल", variant: "destructive", className: "bg-red-100 text-red-800 hover:bg-red-100" },
  REFUNDED: { label: "वापसी", variant: "outline", className: "bg-blue-100 text-blue-800 hover:bg-blue-100" },
}

export default function BookingHistory() {
  const [filters, setFilters] = useState<BookingFilters>({ page: 1, limit: 20 })
  const [searchInput, setSearchInput] = useState("")
  const [selectedBooking, setSelectedBooking] = useState<SevaBooking | null>(null)
  const receiptRef = useRef<HTMLDivElement>(null)

  const { data, isLoading } = useSevaBookings(filters)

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
      </div>

      {/* Booking Detail Dialog */}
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
    </>
  )
}
