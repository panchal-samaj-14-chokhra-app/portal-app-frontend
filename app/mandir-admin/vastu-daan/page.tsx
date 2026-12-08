"use client"

import PhysicalDonationFlow from "@/components/seva-counter/PhysicalDonation"

export default function AdminVastuDaanPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-orange-700">वस्तु दान प्रबंधन</h1>
      <PhysicalDonationFlow />
    </div>
  )
}
