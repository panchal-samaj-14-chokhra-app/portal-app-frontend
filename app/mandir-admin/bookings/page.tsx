"use client"
import BookingHistory from "@/components/seva-counter/BookingHistory"

export default function BookingManagementPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-orange-700">बुकिंग हिस्ट्री</h1>
      <BookingHistory hideHeader adminMode />
    </div>
  )
}
