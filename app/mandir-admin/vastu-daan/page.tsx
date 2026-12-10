"use client"

import DonationHistory from "@/components/seva-counter/DonationHistory"

export default function AdminVastuDaanPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-orange-700">वस्तु दान</h1>
      <DonationHistory />
    </div>
  )
}
