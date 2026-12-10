"use client"

import CashDonationHistory from "@/components/seva-counter/CashDonationHistory"

export default function AdminNakadDaanPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-orange-700">नकद दान</h1>
      <CashDonationHistory />
    </div>
  )
}
