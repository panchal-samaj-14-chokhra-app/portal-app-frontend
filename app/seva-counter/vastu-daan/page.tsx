"use client"

import { useState } from "react"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Gift, FileText } from "lucide-react"
import PhysicalDonationFlow from "@/components/seva-counter/PhysicalDonation"
import DonationHistory from "@/components/seva-counter/DonationHistory"

export default function VastuDaanPage() {
  const [tab, setTab] = useState("register")

  return (
    <div className="flex flex-col h-full">
      <div className="border-b bg-white px-4 pt-3 print:hidden">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="bg-orange-50">
            <TabsTrigger value="register" className="min-h-[40px] data-[state=active]:bg-orange-500 data-[state=active]:text-white">
              <Gift className="h-4 w-4 mr-2" />
              नया दान दर्ज करें
            </TabsTrigger>
            <TabsTrigger value="history" className="min-h-[40px] data-[state=active]:bg-orange-500 data-[state=active]:text-white">
              <FileText className="h-4 w-4 mr-2" />
              दान रिकॉर्ड
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="flex-1 overflow-auto">
        {tab === "register" ? <PhysicalDonationFlow /> : <DonationHistory />}
      </div>
    </div>
  )
}
