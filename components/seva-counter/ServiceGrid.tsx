"use client"

import { useState } from "react"
import { Search } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import { useSevaServices } from "@/data-hooks/mutation-query/useSevaCounter"
import type { SevaService } from "@/data-hooks/requests/seva-counter"

const CATEGORIES = [
  { key: "all", label: "सभी" },
  { key: "puja", label: "पूजा" },
  { key: "havan", label: "हवन" },
  { key: "prasad", label: "प्रसाद" },
  { key: "donation", label: "दान" },
  { key: "other", label: "अन्य सेवा" },
] as const

const fmt = new Intl.NumberFormat("hi-IN")

interface ServiceGridProps {
  onAddToCart: (service: SevaService) => void
}

export default function ServiceGrid({ onAddToCart }: ServiceGridProps) {
  const { data: services, isLoading } = useSevaServices()
  const [activeCategory, setActiveCategory] = useState("all")
  const [search, setSearch] = useState("")

  const filtered = (services || []).filter((s) => {
    const cat = s.category || "other"
    if (cat === "shringar") return false
    const vis = s.visibility || "both"
    if (vis === "website") return false
    if (activeCategory !== "all") {
      if (cat !== activeCategory) return false
    }
    if (search) {
      const q = search.toLowerCase()
      if (!s.name.toLowerCase().includes(q)) return false
    }
    return true
  })

  return (
    <div className="flex flex-col h-full gap-3">
      {/* Category tabs */}
      <ScrollArea className="w-full whitespace-nowrap">
        <div className="flex gap-2 pb-2">
          {CATEGORIES.map((cat) => (
            <Button
              key={cat.key}
              variant={activeCategory === cat.key ? "default" : "secondary"}
              size="sm"
              className={`min-h-[44px] px-4 rounded-full shrink-0 ${
                activeCategory === cat.key
                  ? "bg-orange-500 hover:bg-orange-600 text-white"
                  : "bg-gray-100 hover:bg-gray-200 text-gray-700"
              }`}
              onClick={() => setActiveCategory(cat.key)}
            >
              {cat.label}
            </Button>
          ))}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>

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
        ) : filtered.length === 0 ? (
          <div className="flex items-center justify-center h-40 text-muted-foreground">
            कोई सेवा उपलब्ध नहीं
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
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
