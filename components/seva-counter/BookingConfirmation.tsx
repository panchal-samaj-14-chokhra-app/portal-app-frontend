"use client"

import { useRef } from "react"
import { CheckCircle2, Printer, Download, PlusCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import ReceiptView from "@/components/seva-counter/ReceiptView"
import type { SevaBooking } from "@/data-hooks/requests/seva-counter"

interface BookingConfirmationProps {
  booking: SevaBooking
  onNewBooking: () => void
}

export default function BookingConfirmation({ booking, onNewBooking }: BookingConfirmationProps) {
  const receiptRef = useRef<HTMLDivElement>(null)

  const handlePrint = () => {
    window.print()
  }

  const handleDownloadPDF = async () => {
    if (!receiptRef.current) return
    try {
      const html2canvas = (await import("html2canvas-pro")).default
      const jsPDF = (await import("jspdf")).default

      const canvas = await html2canvas(receiptRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
      })

      const imgWidth = 210
      const imgHeight = (canvas.height * imgWidth) / canvas.width
      const pdf = new jsPDF("p", "mm", "a4")
      pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, imgWidth, imgHeight)
      pdf.save(`receipt-${booking.bookingNumber || booking.orderId}.pdf`)
    } catch (err) {
      console.error("PDF generation failed:", err)
    }
  }

  return (
    <>
      {/* Print-only: show only receipt */}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          .print-receipt, .print-receipt * { visibility: visible !important; }
          .print-receipt { position: absolute; left: 0; top: 0; width: 100%; }
        }
      `}</style>

      <div className="mx-auto max-w-xl space-y-6 py-4 print:hidden">
        {/* Success Header */}
        <div className="flex flex-col items-center space-y-2">
          <div className="animate-bounce">
            <CheckCircle2 className="h-16 w-16 text-green-500" />
          </div>
          <h2 className="text-2xl font-bold text-green-700">बुकिंग सफल!</h2>
          <p className="text-sm text-muted-foreground">
            रसीद संख्या: {booking.bookingNumber || booking.orderId}
          </p>
        </div>

        {/* Receipt */}
        <ReceiptView ref={receiptRef} booking={booking} />

        {/* Action Buttons */}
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
            onClick={handleDownloadPDF}
            variant="outline"
            className="w-full min-h-[48px] text-base"
          >
            <Download className="mr-2 h-5 w-5" />
            PDF डाउनलोड करें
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

      {/* Hidden print-only receipt */}
      <div className="print-receipt hidden print:block">
        <ReceiptView booking={booking} />
      </div>
    </>
  )
}
