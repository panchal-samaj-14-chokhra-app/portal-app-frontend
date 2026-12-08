"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Search, Sparkles, Gift, Banknote, HandCoins, ShoppingBag } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { useSevaServices } from "@/data-hooks/mutation-query/useSevaCounter"
import type { SevaService } from "@/data-hooks/requests/seva-counter"

const fmt = new Intl.NumberFormat("hi-IN")

interface ServiceGridProps {
  onAddToCart: (service: SevaService) => void
}

export default function ServiceGrid({ onAddToCart }: ServiceGridProps) {
  const router = useRouter()
  const { data: services, isLoading } = useSevaServices()
  const [search, setSearch] = useState("")

  const filtered = (services || []).filter((s) => {
    const cat = s.category || "other"
    if (cat === "shringar") return false
    const vis = s.visibility || "both"
    if (vis === "website") return false
    if (search) {
      const q = search.toLowerCase()
      if (!s.name.toLowerCase().includes(q)) return false
    }
    return true
  })

  const q = search.toLowerCase()
  const shringarMatchesSearch = !search || "श्रृंगार बुकिंग".toLowerCase().includes(q) || "shringar".includes(q)
  const vastuDaanMatchesSearch = !search || "वस्तु दान".toLowerCase().includes(q) || "vastu daan".includes(q) || "physical donation".includes(q)
  const nakadDaanMatchesSearch = !search || "नकद दान".toLowerCase().includes(q) || "nakad daan".includes(q) || "cash donation".includes(q)

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 shadow-md shadow-orange-200">
          <ShoppingBag className="h-5 w-5 text-white" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-gray-900">सेवा चुनें</h2>
          <p className="text-xs text-gray-500">सेवा पर टैप करके कार्ट में जोड़ें</p>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-orange-400" />
        <Input
          placeholder="सेवा खोजें..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10 min-h-[44px] rounded-xl border-gray-200 bg-white shadow-sm focus:border-orange-300 focus:ring-orange-200"
        />
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-auto">
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-[120px] rounded-2xl" />
            ))}
          </div>
        ) : filtered.length === 0 && !shringarMatchesSearch && !vastuDaanMatchesSearch && !nakadDaanMatchesSearch ? (
          <div className="flex flex-col items-center justify-center h-40 gap-2 rounded-2xl border border-dashed border-orange-200 bg-orange-50/30">
            <Search className="h-8 w-8 text-orange-300" />
            <p className="text-gray-500 text-sm">कोई सेवा उपलब्ध नहीं</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {/* Shringar booking card */}
            {shringarMatchesSearch && (
              <div
                className="relative cursor-pointer min-h-[120px] p-4 flex flex-col justify-between rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-md shadow-orange-200/50 hover:shadow-lg hover:shadow-orange-300/50 hover:scale-[1.02] transition-all duration-200 active:scale-[0.98] overflow-hidden"
                onClick={() => router.push("/seva-counter/shringar")}
              >
                <div className="absolute -right-3 -top-3 h-16 w-16 rounded-full bg-white/10" />
                <div className="absolute -right-1 bottom-2 h-8 w-8 rounded-full bg-white/10" />
                <div className="relative z-10">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-white/20">
                      <Sparkles className="h-4 w-4 text-white" />
                    </div>
                    <p className="font-bold text-base leading-tight">श्रृंगार बुकिंग</p>
                  </div>
                  <p className="text-xs text-white/80 mt-1.5 line-clamp-2">
                    प्रतिदिन 2 स्लॉट — प्रातः दर्शन और मध्यान्तर
                  </p>
                </div>
                <div className="flex justify-end mt-2 relative z-10">
                  <Badge className="bg-white/20 text-white border-white/30 font-semibold backdrop-blur-sm">
                    ₹{fmt.format(2100)}
                  </Badge>
                </div>
              </div>
            )}

            {/* Vastu Daan card */}
            {vastuDaanMatchesSearch && (
              <div
                className="relative cursor-pointer min-h-[120px] p-4 flex flex-col justify-between rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-md shadow-emerald-200/50 hover:shadow-lg hover:shadow-emerald-300/50 hover:scale-[1.02] transition-all duration-200 active:scale-[0.98] overflow-hidden"
                onClick={() => router.push("/seva-counter/vastu-daan")}
              >
                <div className="absolute -right-3 -top-3 h-16 w-16 rounded-full bg-white/10" />
                <div className="absolute -right-1 bottom-2 h-8 w-8 rounded-full bg-white/10" />
                <div className="relative z-10">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-white/20">
                      <Gift className="h-4 w-4 text-white" />
                    </div>
                    <p className="font-bold text-base leading-tight">वस्तु दान</p>
                  </div>
                  <p className="text-xs text-white/80 mt-1.5 line-clamp-2">
                    वस्तुओं का दान दर्ज करें
                  </p>
                </div>
              </div>
            )}

            {/* Nakad Daan card */}
            {nakadDaanMatchesSearch && (
              <div
                className="relative cursor-pointer min-h-[120px] p-4 flex flex-col justify-between rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-500 text-white shadow-md shadow-blue-200/50 hover:shadow-lg hover:shadow-blue-300/50 hover:scale-[1.02] transition-all duration-200 active:scale-[0.98] overflow-hidden"
                onClick={() => router.push("/seva-counter/nakad-daan")}
              >
                <div className="absolute -right-3 -top-3 h-16 w-16 rounded-full bg-white/10" />
                <div className="absolute -right-1 bottom-2 h-8 w-8 rounded-full bg-white/10" />
                <div className="relative z-10">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-white/20">
                      <Banknote className="h-4 w-4 text-white" />
                    </div>
                    <p className="font-bold text-base leading-tight">नकद दान</p>
                  </div>
                  <p className="text-xs text-white/80 mt-1.5 line-clamp-2">
                    नकद / UPI / POS दान दर्ज करें
                  </p>
                </div>
              </div>
            )}

            {/* Regular service cards */}
            {filtered.map((service, i) => (
              <div
                key={`${service.name}-${i}`}
                className="relative cursor-pointer min-h-[120px] p-4 flex flex-col justify-between rounded-2xl border border-gray-100 bg-white shadow-sm hover:shadow-md hover:border-orange-200 hover:scale-[1.02] transition-all duration-200 active:scale-[0.98] group"
                onClick={() => onAddToCart(service)}
              >
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-orange-50/0 to-orange-50/0 group-hover:from-orange-50/50 group-hover:to-amber-50/30 transition-all duration-200" />
                <div className="relative z-10">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-orange-100 group-hover:bg-orange-200 transition-colors">
                      <HandCoins className="h-3.5 w-3.5 text-orange-600" />
                    </div>
                    <p className="font-semibold text-sm leading-tight text-gray-900">
                      {service.name}
                    </p>
                  </div>
                  {service.description && (
                    <p className="text-xs text-gray-500 line-clamp-2 mt-1.5 ml-9">
                      {service.description}
                    </p>
                  )}
                </div>
                <div className="flex justify-end mt-2 relative z-10">
                  <Badge className="bg-orange-100 text-orange-700 border-orange-200 font-semibold text-xs group-hover:bg-orange-200 transition-colors">
                    ₹{fmt.format(Number(service.price))}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
