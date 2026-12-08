"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Search, Sparkles, Gift, Banknote, Ticket } from "lucide-react"
import { Card } from "@/components/ui/card"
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
  const tokenMatchesSearch = !search || "टोकन".toLowerCase().includes(q) || "token".includes(q) || "पूजा टोकन".toLowerCase().includes(q)

  return (
    <div className="flex flex-col h-full gap-3">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="सेवा खोजें..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 min-h-[44px]"
        />
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-auto">
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-[100px] rounded-lg" />
            ))}
          </div>
        ) : filtered.length === 0 && !shringarMatchesSearch ? (
          <div className="flex items-center justify-center h-40 text-muted-foreground">
            कोई सेवा उपलब्ध नहीं
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {/* Shringar booking card */}
            {shringarMatchesSearch && (
              <Card
                className="relative cursor-pointer min-h-[100px] p-3 flex flex-col justify-between hover:shadow-md hover:scale-[1.02] transition-all duration-150 active:scale-[0.98] border-orange-200 bg-orange-50/50"
                onClick={() => router.push("/seva-counter/shringar")}
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-orange-600" />
                    <p className="font-semibold text-base leading-tight">श्रृंगार बुकिंग</p>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                    प्रतिदिन 2 स्लॉट — प्रातः दर्शन और मध्यान्तर
                  </p>
                </div>
                <div className="flex justify-end mt-2">
                  <Badge variant="secondary" className="bg-orange-100 text-orange-700 font-semibold">
                    ₹{fmt.format(2100)}
                  </Badge>
                </div>
              </Card>
            )}

            {/* Vastu Daan card */}
            {vastuDaanMatchesSearch && (
              <Card
                className="relative cursor-pointer min-h-[100px] p-3 flex flex-col justify-between hover:shadow-md hover:scale-[1.02] transition-all duration-150 active:scale-[0.98] border-orange-200 bg-orange-50/50"
                onClick={() => router.push("/seva-counter/vastu-daan")}
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <Gift className="h-4 w-4 text-orange-600" />
                    <p className="font-semibold text-base leading-tight">वस्तु दान</p>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                    वस्तुओं का दान दर्ज करें
                  </p>
                </div>
              </Card>
            )}

            {/* Nakad Daan card */}
            {nakadDaanMatchesSearch && (
              <Card
                className="relative cursor-pointer min-h-[100px] p-3 flex flex-col justify-between hover:shadow-md hover:scale-[1.02] transition-all duration-150 active:scale-[0.98] border-orange-200 bg-orange-50/50"
                onClick={() => router.push("/seva-counter/nakad-daan")}
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <Banknote className="h-4 w-4 text-orange-600" />
                    <p className="font-semibold text-base leading-tight">नकद दान</p>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                    नकद / UPI / POS दान दर्ज करें
                  </p>
                </div>
              </Card>
            )}

            {/* Token card */}
            {tokenMatchesSearch && (
              <Card
                className="relative cursor-pointer min-h-[100px] p-3 flex flex-col justify-between hover:shadow-md hover:scale-[1.02] transition-all duration-150 active:scale-[0.98] border-orange-200 bg-orange-50/50"
                onClick={() => router.push("/seva-counter/tokens")}
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <Ticket className="h-4 w-4 text-orange-600" />
                    <p className="font-semibold text-base leading-tight">पूजा टोकन</p>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                    पूजा / दर्शन टोकन बनाएं
                  </p>
                </div>
              </Card>
            )}

            {/* Regular service cards */}
            {filtered.map((service, i) => (
              <Card
                key={`${service.name}-${i}`}
                className="relative cursor-pointer min-h-[100px] p-3 flex flex-col justify-between hover:shadow-md hover:scale-[1.02] transition-all duration-150 active:scale-[0.98]"
                onClick={() => onAddToCart(service)}
              >
                <div>
                  <p className="font-semibold text-base leading-tight">
                    {service.name}
                  </p>
                  {service.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                      {service.description}
                    </p>
                  )}
                </div>
                <div className="flex justify-end mt-2">
                  <Badge
                    variant="secondary"
                    className="bg-orange-100 text-orange-700 font-semibold"
                  >
                    ₹{fmt.format(Number(service.price))}
                  </Badge>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
