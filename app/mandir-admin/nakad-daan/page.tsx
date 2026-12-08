"use client"

import CashDonation from "@/components/seva-counter/CashDonation"

export default function AdminNakadDaanPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-orange-700">नकद दान प्रबंधन</h1>
      <CashDonation />
    </div>
  )
}
