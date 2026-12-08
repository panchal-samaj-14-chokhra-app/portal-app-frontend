"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Loader2, Eye, Download, ChevronLeft, ChevronRight, X } from "lucide-react"
import { useDarshanHistory } from "@/data-hooks/mutation-query/useContent"

function ImagePreviewModal({ url, onClose }: { url: string; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <div className="relative max-w-3xl max-h-[90vh] mx-4" onClick={(e) => e.stopPropagation()}>
        <Button
          size="icon"
          variant="ghost"
          className="absolute -top-10 right-0 text-white hover:bg-white/20"
          onClick={onClose}
        >
          <X className="w-5 h-5" />
        </Button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt="दर्शन" className="max-h-[85vh] rounded-lg shadow-2xl object-contain" />
      </div>
    </div>
  )
}

async function downloadImage(url: string) {
  try {
    const res = await fetch(url)
    const blob = await res.blob()
    const blobUrl = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = blobUrl
    a.download = (url.split("/").pop() || "darshan-image") + ".jpg"
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(blobUrl)
  } catch {
    window.open(url, "_blank")
  }
}

export default function DarshanHistoryTable() {
  const [page, setPage] = useState(1)
  const [dateFilter, setDateFilter] = useState("")
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const limit = 10

  const { data, isLoading } = useDarshanHistory(page, limit, dateFilter || undefined)
  const rows = data?.data || []
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 }

  return (
    <div className="space-y-4 mt-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="text-sm font-bold text-gray-700">अपलोड इतिहास</h3>
        <div className="flex items-center gap-2">
          <Input
            type="date"
            value={dateFilter}
            onChange={(e) => { setDateFilter(e.target.value); setPage(1) }}
            className="w-auto text-sm"
          />
          {dateFilter && (
            <Button size="sm" variant="ghost" onClick={() => { setDateFilter(""); setPage(1) }} className="text-gray-500 px-2">
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-orange-600" />
        </div>
      ) : rows.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-6">कोई इतिहास नहीं मिला।</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left text-gray-600">
                <th className="px-4 py-3 font-medium">क्र.</th>
                <th className="px-4 py-3 font-medium">दिनांक व समय</th>
                <th className="px-4 py-3 font-medium">इमेज</th>
                <th className="px-4 py-3 font-medium">द्वारा</th>
                <th className="px-4 py-3 font-medium text-center">क्रियाएं</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((row: any, idx: number) => {
                const images: string[] = Array.isArray(row.images) ? row.images : []
                const dateStr = new Date(row.createdAt).toLocaleString("hi-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })
                const serial = (pagination.page - 1) * limit + idx + 1
                return (
                  <tr key={row.id} className="hover:bg-gray-50/50">
                    <td className="px-4 py-3 text-gray-500">{serial}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{dateStr}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1.5 flex-wrap">
                        {images.map((url, i) => (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            key={i}
                            src={url}
                            alt={`दर्शन ${i + 1}`}
                            className="h-10 w-10 rounded border object-cover cursor-pointer hover:ring-2 hover:ring-orange-400 transition-all"
                            onClick={() => setPreviewUrl(url)}
                            onError={(e) => ((e.target as HTMLImageElement).style.display = "none")}
                          />
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{row.savedBy || "—"}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        {images.map((url, i) => (
                          <div key={i} className="flex gap-0.5">
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-blue-600 hover:bg-blue-50"
                              onClick={() => setPreviewUrl(url)}
                              title="देखें"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-green-600 hover:bg-green-50"
                              onClick={() => downloadImage(url)}
                              title="डाउनलोड"
                            >
                              <Download className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-gray-500">
          <span>
            कुल {pagination.total} रिकॉर्ड — पेज {pagination.page} / {pagination.totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              पिछला
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              अगला
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>
      )}

      {/* Image Preview Modal */}
      {previewUrl && <ImagePreviewModal url={previewUrl} onClose={() => setPreviewUrl(null)} />}
    </div>
  )
}
