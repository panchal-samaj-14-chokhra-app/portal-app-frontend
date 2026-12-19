"use client"

import { CheckCircle2, Printer, PlusCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { printSevaReceipt } from "@/lib/thermalReceipt"
import type { SevaBooking } from "@/data-hooks/requests/seva-counter"
import ReceiptView from "./ReceiptView"

interface BookingConfirmationProps {
  booking: SevaBooking
  onNewBooking: () => void
}

export default function BookingConfirmation({ booking, onNewBooking }: BookingConfirmationProps) {
  const handlePrint = () => {
    printSevaReceipt({
      bookingNumber: booking.bookingNumber || undefined,
      orderId: booking.orderId || undefined,
      createdAt: booking.createdAt,
      customerName: booking.customerName,
      customerPhone: booking.customerPhone,
      customerGotra: booking.customerGotra || undefined,
      customerAddress: booking.customerAddress || undefined,
      items: booking.items.map(i => ({ name: i.name, price: i.price, quantity: i.quantity })),
      amount: booking.amount,
      paymentMethod: booking.paymentMethod || undefined,
      status: booking.status,
      transactionRef: booking.transactionRef || undefined,
      serviceDate: booking.serviceDate || undefined,
      staffName: booking.staffName || undefined,
    })
  }

  return (
    <div className="mx-auto max-w-xl space-y-4 py-4">
      <div className="flex flex-col items-center space-y-2">
        <CheckCircle2 className="h-12 w-12 text-green-500" />
        <h2 className="text-xl font-bold text-green-700">बुकिंग सफल!</h2>
      </div>

      <ReceiptView booking={booking} />

      <div className="space-y-3">
        <Button
          onClick={handlePrint}
          variant="outline"
          className="w-full min-h-[48px] text-base"
        >
          <Printer className="mr-2 h-5 w-5" />
          रसीद प्रिंट करें
        </Button>

        <Button
          onClick={onNewBooking}
          className="w-full min-h-[52px] bg-gradient-to-r from-green-600 to-green-700 text-base text-white hover:from-green-700 hover:to-green-800"
        >
          <PlusCircle className="mr-2 h-5 w-5" />
          नई बुकिंग शुरू करें
        </Button>
      </div>
    </div>
  )
}
