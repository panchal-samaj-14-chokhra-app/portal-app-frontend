"use client"

import { IndianRupee, FileText, TrendingUp } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import CashDonationHistory from "@/components/seva-counter/CashDonationHistory"
import { useCashDashboard } from "@/data-hooks/mutation-query/useCashDonation"

const fmt = (n: number) => `₹${n.toLocaleString("hi-IN")}`

export default function AdminNakadDaanPage() {
  const { data: stats, isLoading } = useCashDashboard()

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-orange-700">नकद दान</h1>

      {/* Summary Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)
        ) : (
          <>
            <Card className="border-0 shadow-sm bg-gradient-to-br from-emerald-50 to-emerald-100">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-emerald-600 mb-1">
                  <IndianRupee className="h-4 w-4" />
                  <span className="text-xs font-semibold uppercase tracking-wide">कुल राशि</span>
                </div>
                <p className="text-2xl font-extrabold text-emerald-700">{fmt(stats?.totalAmount || 0)}</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm bg-gradient-to-br from-blue-50 to-blue-100">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-blue-600 mb-1">
                  <FileText className="h-4 w-4" />
                  <span className="text-xs font-semibold uppercase tracking-wide">कुल रसीदें</span>
                </div>
                <p className="text-2xl font-extrabold text-blue-700">{stats?.totalDonations || 0}</p>
              </CardContent>
            </Card>
            {stats?.byPurpose?.slice(0, 2).map((p) => (
              <Card key={p.purpose} className="border-0 shadow-sm bg-gradient-to-br from-orange-50 to-orange-100">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-orange-600 mb-1">
                    <TrendingUp className="h-4 w-4" />
                    <span className="text-xs font-semibold uppercase tracking-wide truncate">
                      {PURPOSE_MAP[p.purpose] || p.purpose}
                    </span>
                  </div>
                  <p className="text-2xl font-extrabold text-orange-700">{fmt(p.total)}</p>
                  <p className="text-xs text-orange-500">{p.count} रसीदें</p>
                </CardContent>
              </Card>
            ))}
          </>
        )}
      </div>

      <CashDonationHistory />
    </div>
  )
}

const PURPOSE_MAP: Record<string, string> = {
  general: "सामान्य दान", construction: "मंदिर निर्माण", maintenance: "मंदिर रखरखाव",
  mata_charan: "माता रानी समर्पण", puja: "पूजा/अनुष्ठान", navratri: "नवरात्रि उत्सव",
  bhog: "भोग/प्रसाद सेवा", anna_kshetra: "अन्न क्षेत्र", gau_seva: "गौ सेवा", other: "अन्य",
}
