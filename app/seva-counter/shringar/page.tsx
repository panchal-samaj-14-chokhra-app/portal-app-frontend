"use client"

import { useState } from "react"
import { CalendarDays, PlusCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import ShringarBooking from "@/components/seva-counter/ShringarBooking"
import ShringarOverview from "@/components/seva-counter/ShringarOverview"

type Mode = "overview" | "booking"

export default function ShringarPage() {
  const [mode, setMode] = useState<Mode>("overview")

  return (
    <div className="p-4 sm:p-6 space-y-4">
      {/* Mode Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-orange-200 p-1 bg-white">
          <Button
            size="sm"
            variant={mode === "overview" ? "default" : "ghost"}
            onClick={() => setMode("overview")}
            className={mode === "overview" ? "bg-orange-600 hover:bg-orange-700 text-white" : "text-gray-600"}
          >
            <CalendarDays className="mr-1.5 h-4 w-4" />
            बुकिंग दर्शन
          </Button>
          <Button
            size="sm"
            variant={mode === "booking" ? "default" : "ghost"}
            onClick={() => setMode("booking")}
            className={mode === "booking" ? "bg-orange-600 hover:bg-orange-700 text-white" : "text-gray-600"}
          >
            <PlusCircle className="mr-1.5 h-4 w-4" />
            नई बुकिंग
          </Button>
        </div>
      </div>

      {mode === "overview" ? (
        <ShringarOverview />
      ) : (
        <ShringarBooking />
      )}
    </div>
  )
}
