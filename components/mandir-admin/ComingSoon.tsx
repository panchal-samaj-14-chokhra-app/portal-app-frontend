"use client"
import { Construction } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"

export default function ComingSoon({ title, description }: { title: string; description?: string }) {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <Card className="max-w-md w-full border-orange-200 shadow-lg">
        <CardContent className="pt-10 pb-10 text-center space-y-4">
          <div className="mx-auto w-16 h-16 rounded-full bg-orange-100 flex items-center justify-center">
            <Construction className="w-8 h-8 text-orange-600" />
          </div>
          <h2 className="text-xl font-bold text-orange-700">{title}</h2>
          <p className="text-gray-500 text-sm">जल्द आ रहा है</p>
          {description && <p className="text-gray-400 text-xs">{description}</p>}
          <div className="pt-2">
            <span className="inline-block px-4 py-1.5 rounded-full bg-orange-50 text-orange-600 text-xs font-medium border border-orange-200">
              Coming Soon
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
