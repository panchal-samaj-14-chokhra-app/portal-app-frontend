"use client"

import { useState } from "react"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Banknote, FileText } from "lucide-react"
import CashDonation from "@/components/seva-counter/CashDonation"
import CashDonationHistory from "@/components/seva-counter/CashDonationHistory"

export default function AdminNakadDaanPage() {
  const [tab, setTab] = useState("register")

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-orange-700">नकद दान प्रबंधन</h1>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="bg-orange-50">
          <TabsTrigger value="register" className="min-h-[40px] data-[state=active]:bg-orange-500 data-[state=active]:text-white">
            <Banknote className="h-4 w-4 mr-2" />
            नया दान दर्ज करें
          </TabsTrigger>
          <TabsTrigger value="history" className="min-h-[40px] data-[state=active]:bg-orange-500 data-[state=active]:text-white">
            <FileText className="h-4 w-4 mr-2" />
            दान रिकॉर्ड
          </TabsTrigger>
        </TabsList>
      </Tabs>
      <div>
        {tab === "register" ? <CashDonation /> : <CashDonationHistory />}
      </div>
    </div>
  )
}
