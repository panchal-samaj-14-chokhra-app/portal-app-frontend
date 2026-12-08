"use client"

import CashDonation from "@/components/seva-counter/CashDonation"

export default function NakadDaanPage() {
  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-auto">
        <CashDonation />
      </div>
    </div>
  )
}
