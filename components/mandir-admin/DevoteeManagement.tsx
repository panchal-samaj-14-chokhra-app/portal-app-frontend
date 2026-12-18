"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { format } from "date-fns"
import {
  Search, ChevronLeft, ChevronRight, Users, IndianRupee, Package, Phone, MapPin, ChevronDown, ChevronUp, Globe,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { listDevotees, type Devotee } from "@/data-hooks/requests/devotee"

export default function DevoteeManagement() {
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [page, setPage] = useState(1)
  const [expandedPhone, setExpandedPhone] = useState<string | null>(null)
  const limit = 30

  const { data, isLoading } = useQuery({
    queryKey: ["devotees", debouncedSearch, page],
    queryFn: () => listDevotees({ search: debouncedSearch || undefined, page, limit }),
  })

  const handleSearch = () => {
    setDebouncedSearch(search)
    setPage(1)
  }

  const totalDevotees = data?.total || 0
  const totalPages = Math.ceil(totalDevotees / limit)

  return (
    <div className="space-y-4">
      <Card className="border-orange-200">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2 text-orange-800">
            <Users className="h-5 w-5" /> भक्त सूची
            {totalDevotees > 0 && (
              <Badge variant="outline" className="ml-2 text-orange-600 border-orange-300">
                {totalDevotees} भक्त
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="नाम, मोबाइल, या पता से खोजें..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                className="pl-9"
              />
            </div>
            <Button onClick={handleSearch} className="bg-orange-500 hover:bg-orange-600">
              खोजें
            </Button>
          </div>

          {isLoading ? (
            <div className="text-center py-12 text-gray-400">लोड हो रहा है...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-orange-50 text-orange-800">
                    <th className="px-3 py-2 text-left">#</th>
                    <th className="px-3 py-2 text-left">नाम</th>
                    <th className="px-3 py-2 text-left">मोबाइल</th>
                    <th className="px-3 py-2 text-left">पता</th>
                    <th className="px-3 py-2 text-center">नकद दान</th>
                    <th className="px-3 py-2 text-center">ऑनलाइन दान</th>
                    <th className="px-3 py-2 text-center">वस्तु दान</th>
                    <th className="px-3 py-2 text-right">कुल राशि</th>
                    <th className="px-3 py-2 text-center">विवरण</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.items.map((d, i) => (
                    <DevoteeRow
                      key={d.phone}
                      devotee={d}
                      index={(page - 1) * limit + i + 1}
                      isExpanded={expandedPhone === d.phone}
                      onToggle={() => setExpandedPhone(expandedPhone === d.phone ? null : d.phone)}
                    />
                  ))}
                  {!data?.items.length && (
                    <tr>
                      <td colSpan={9} className="text-center py-8 text-gray-400">
                        कोई भक्त नहीं मिला
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4 text-sm text-gray-600">
              <span>पृष्ठ {page} / {totalPages}</span>
              <div className="flex gap-1">
                <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function DevoteeRow({ devotee: d, index, isExpanded, onToggle }: {
  devotee: Devotee; index: number; isExpanded: boolean; onToggle: () => void
}) {
  const grandTotal = (d.totalCash || 0) + (d.totalOnline || 0)

  return (
    <>
      <tr className="border-t hover:bg-orange-50/50 cursor-pointer" onClick={onToggle}>
        <td className="px-3 py-2 text-gray-500">{index}</td>
        <td className="px-3 py-2 font-medium text-gray-800">{d.name}</td>
        <td className="px-3 py-2">
          <span className="flex items-center gap-1 text-gray-600">
            <Phone className="h-3 w-3" /> {d.phone}
          </span>
        </td>
        <td className="px-3 py-2 text-gray-600 max-w-[200px] truncate">
          {d.address ? (
            <span className="flex items-center gap-1"><MapPin className="h-3 w-3 shrink-0" /> {d.address}</span>
          ) : "—"}
        </td>
        <td className="px-3 py-2 text-center">
          {d.cashDonations.length > 0 ? (
            <Badge variant="outline" className="text-green-700 border-green-300">
              {d.cashDonations.length} बार
            </Badge>
          ) : "—"}
        </td>
        <td className="px-3 py-2 text-center">
          {d.onlineDonations?.length > 0 ? (
            <Badge variant="outline" className="text-purple-700 border-purple-300">
              {d.onlineDonations.length} बार
            </Badge>
          ) : "—"}
        </td>
        <td className="px-3 py-2 text-center">
          {d.physicalDonations.length > 0 ? (
            <Badge variant="outline" className="text-blue-700 border-blue-300">
              {d.physicalDonations.length} बार
            </Badge>
          ) : "—"}
        </td>
        <td className="px-3 py-2 text-right font-semibold text-orange-700">
          ₹{grandTotal.toLocaleString("en-IN")}
        </td>
        <td className="px-3 py-2 text-center">
          <Button size="sm" variant="ghost" className="h-7 w-7 p-0">
            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>
        </td>
      </tr>
      {isExpanded && (
        <tr>
          <td colSpan={9} className="bg-orange-50/30 px-6 py-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {d.cashDonations.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-green-700 mb-2 flex items-center gap-1">
                    <IndianRupee className="h-3 w-3" /> नकद दान ({d.cashDonations.length})
                  </h4>
                  <div className="space-y-1">
                    {d.cashDonations.map((c, i) => (
                      <div key={i} className="flex justify-between text-xs bg-white rounded px-2 py-1 border border-green-100">
                        <span className="text-gray-600">
                          {format(new Date(c.date), "dd/MM/yyyy")} — {c.purpose}
                        </span>
                        <span className="font-medium text-green-700">₹{c.amount.toLocaleString("en-IN")}</span>
                      </div>
                    ))}
                  </div>
                  <div className="text-xs text-right mt-1 font-semibold text-green-700">
                    कुल: ₹{d.totalCash.toLocaleString("en-IN")}
                  </div>
                </div>
              )}
              {d.onlineDonations?.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-purple-700 mb-2 flex items-center gap-1">
                    <Globe className="h-3 w-3" /> ऑनलाइन दान ({d.onlineDonations.length})
                  </h4>
                  <div className="space-y-1">
                    {d.onlineDonations.map((o, i) => (
                      <div key={i} className="flex justify-between text-xs bg-white rounded px-2 py-1 border border-purple-100">
                        <span className="text-gray-600">
                          {format(new Date(o.date), "dd/MM/yyyy")} — {o.source}
                        </span>
                        <span className="font-medium text-purple-700">₹{o.amount.toLocaleString("en-IN")}</span>
                      </div>
                    ))}
                  </div>
                  <div className="text-xs text-right mt-1 font-semibold text-purple-700">
                    कुल: ₹{d.totalOnline.toLocaleString("en-IN")}
                  </div>
                </div>
              )}
              {d.physicalDonations.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-blue-700 mb-2 flex items-center gap-1">
                    <Package className="h-3 w-3" /> वस्तु दान ({d.physicalDonations.length})
                  </h4>
                  <div className="space-y-1">
                    {d.physicalDonations.map((p, i) => (
                      <div key={i} className="flex justify-between text-xs bg-white rounded px-2 py-1 border border-blue-100">
                        <span className="text-gray-600 truncate max-w-[200px]">
                          {format(new Date(p.date), "dd/MM/yyyy")} — {p.items}
                        </span>
                        <span className="font-medium text-blue-700">{p.quantity} वस्तु</span>
                      </div>
                    ))}
                  </div>
                  <div className="text-xs text-right mt-1 font-semibold text-blue-700">
                    कुल: {d.totalPhysicalItems} वस्तुएं
                  </div>
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  )
}
