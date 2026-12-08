"use client"

import PhysicalDonationFlow from "@/components/seva-counter/PhysicalDonation"

export default function VastuDaanPage() {
  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-auto">
        <PhysicalDonationFlow />
      </div>
    </div>
  )
}
