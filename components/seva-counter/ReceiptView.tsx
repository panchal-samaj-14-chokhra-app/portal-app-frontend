"use client"

import React from "react"
import { format } from "date-fns"
import type { SevaBooking } from "@/data-hooks/requests/seva-counter"

const fmt = (n: number) => new Intl.NumberFormat("hi-IN").format(n)

const PAYMENT_LABELS: Record<string, string> = {
  CASH: "नकद",
  UPI: "UPI",
  POS_CARD: "कार्ड",
  CHEQUE: "चेक",
  DD: "डिमांड ड्राफ्ट",
  OTHER: "अन्य",
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  PAID: { label: "सफल", color: "text-green-700" },
  PENDING: { label: "लंबित", color: "text-amber-700" },
  CANCELLED: { label: "रद्द", color: "text-red-700" },
  FAILED: { label: "असफल", color: "text-red-700" },
  REFUNDED: { label: "वापसी", color: "text-blue-700" },
}

const ReceiptView = React.forwardRef<HTMLDivElement, { booking: SevaBooking }>(
  ({ booking }, ref) => {
    const createdDate = booking.createdAt
      ? format(new Date(booking.createdAt), "dd/MM/yyyy hh:mm a")
      : "—"

    const sevaDate = booking.serviceDate
      ? format(new Date(booking.serviceDate), "dd/MM/yyyy")
      : null

    const statusInfo = STATUS_LABELS[booking.status] || {
      label: booking.status,
      color: "text-gray-700",
    }

    return (
      <div
        ref={ref}
        className="mx-auto max-w-[400px] border border-gray-300 bg-white p-6 text-sm print:border-none print:p-1 print:m-0 print:max-w-none print:w-full print:text-[11px]"
      >
        {/* Temple Header */}
        <div className="mb-3 text-center">
          <p className="text-sm text-orange-700">॥ श्री त्रिपुरासुन्दरी नमः ॥</p>
          <h2 className="text-xl font-bold">श्री त्रिपुरासुन्दरी मंदिर</h2>
          <p className="text-sm text-gray-600">व्यवस्थापक मण्डल, बांसवाड़ा (राज.)</p>
          <div className="mt-2 border-t border-dashed border-gray-400" />
        </div>

        {/* Booking Info */}
        <div className="mb-2 flex justify-between text-xs">
          <span>
            <span className="font-semibold">रसीद संख्या:</span>{" "}
            {booking.bookingNumber || booking.orderId}
          </span>
          <span>{createdDate}</span>
        </div>

        {/* Devotee Info */}
        <div className="mb-2 space-y-0.5">
          <p>
            <span className="font-semibold">भक्त:</span> {booking.customerName}
          </p>
          <p>
            <span className="font-semibold">मोबाइल:</span> {booking.customerPhone}
          </p>
          {booking.customerGotra && (
            <p>
              <span className="font-semibold">गोत्र:</span> {booking.customerGotra}
            </p>
          )}
          {booking.customerAddress && (
            <p>
              <span className="font-semibold">पता:</span> {booking.customerAddress}
            </p>
          )}
        </div>

        <div className="border-t border-dashed border-gray-400" />

        {/* Services Table */}
        <table className="my-2 w-full text-sm">
          <thead>
            <tr className="border-b border-gray-300 text-left text-xs font-semibold">
              <th className="py-1">सेवा</th>
              <th className="py-1 text-center">मात्रा</th>
              <th className="py-1 text-right">राशि</th>
            </tr>
          </thead>
          <tbody>
            {booking.items.map((item) => (
              <tr key={item.id} className="border-b border-gray-100">
                <td className="py-1">{item.name}</td>
                <td className="py-1 text-center">{item.quantity}</td>
                <td className="py-1 text-right">₹{fmt(item.price * item.quantity)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-gray-300">
              <td className="py-1.5 font-bold" colSpan={2}>
                कुल राशि
              </td>
              <td className="py-1.5 text-right font-bold">₹{fmt(booking.amount)}</td>
            </tr>
          </tfoot>
        </table>

        <div className="border-t border-dashed border-gray-400" />

        {/* Payment Info */}
        <div className="my-2 space-y-0.5 text-sm">
          <p>
            <span className="font-semibold">भुगतान:</span>{" "}
            {PAYMENT_LABELS[booking.paymentMethod || ""] || booking.paymentMethod || "—"}
          </p>
          <p>
            <span className="font-semibold">स्थिति:</span>{" "}
            <span className={`font-semibold ${statusInfo.color}`}>{statusInfo.label}</span>
          </p>
          {booking.transactionRef && (
            <p>
              <span className="font-semibold">संदर्भ:</span> {booking.transactionRef}
            </p>
          )}
          {sevaDate && (
            <p>
              <span className="font-semibold">सेवा दिनांक:</span> {sevaDate}
            </p>
          )}
        </div>

        <div className="border-t border-dashed border-gray-400" />

        {/* Footer */}
        <div className="mt-2 space-y-0.5 text-center text-xs text-gray-500">
          <p>काउंटर: {booking.staffName || "—"}</p>
          <p>यह कंप्यूटर जनित रसीद है</p>
          <p>श्री त्रिपुरा सुंदरी मंदिर ट्रस्ट, बांसवाड़ा</p>
        </div>
      </div>
    )
  }
)

ReceiptView.displayName = "ReceiptView"

export default ReceiptView
