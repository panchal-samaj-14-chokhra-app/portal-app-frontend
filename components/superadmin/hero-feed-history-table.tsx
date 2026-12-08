"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Loader2, Eye, Download, ChevronLeft, ChevronRight, X, Heart, MessageSquare } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useHeroFeedHistory, useHeroFeedComments } from "@/data-hooks/mutation-query/useHeroFeed"
import { FEED_TYPES } from "@/data-hooks/requests/hero-feed"
import type { HeroFeed } from "@/data-hooks/requests/hero-feed"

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
        <img src={url} alt="हीरो फीड" className="max-h-[85vh] rounded-lg shadow-2xl object-contain" />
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
    a.download = (url.split("/").pop() || "hero-feed-image") + ".jpg"
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(blobUrl)
  } catch {
    window.open(url, "_blank")
  }
}

function CommentsDialog({ feedId, heading, onClose }: { feedId: string; heading: string; onClose: () => void }) {
  const { data: comments, isLoading } = useHeroFeedComments(feedId)

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base">टिप्पणियां — {heading}</DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
          </div>
        ) : !comments?.length ? (
          <p className="text-sm text-gray-400 text-center py-6">कोई टिप्पणी नहीं।</p>
        ) : (
          <div className="space-y-3">
            {comments.map((c: any) => (
              <div key={c.id} className="border border-gray-100 rounded-xl p-3 bg-gray-50/50">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-semibold text-orange-700">{c.authorName}</span>
                  <span className="text-[11px] text-gray-400">
                    {new Date(c.createdAt).toLocaleString("hi-IN", { dateStyle: "medium", timeStyle: "short" })}
                  </span>
                </div>
                <p className="text-sm text-gray-700">{c.content}</p>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default function HeroFeedHistoryTable() {
  const [page, setPage] = useState(1)
  const [dateFilter, setDateFilter] = useState("")
  const [typeFilter, setTypeFilter] = useState("")
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [commentsFeed, setCommentsFeed] = useState<{ id: string; heading: string } | null>(null)
  const limit = 10

  const { data, isLoading } = useHeroFeedHistory(page, limit, dateFilter || undefined, typeFilter || undefined)
  const rows: HeroFeed[] = data?.data || []
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 }

  return (
    <div className="space-y-4 mt-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="text-sm font-bold text-gray-700">हीरो फीड इतिहास</h3>
        <div className="flex items-center gap-2">
          <Select value={typeFilter} onValueChange={(v) => { setTypeFilter(v === "all" ? "" : v); setPage(1) }}>
            <SelectTrigger className="w-[140px] text-sm h-9">
              <SelectValue placeholder="सभी प्रकार" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">सभी प्रकार</SelectItem>
              {FEED_TYPES.map((t) => (
                <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            type="date"
            value={dateFilter}
            onChange={(e) => { setDateFilter(e.target.value); setPage(1) }}
            className="w-auto text-sm h-9"
          />
          {(dateFilter || typeFilter) && (
            <Button size="sm" variant="ghost" onClick={() => { setDateFilter(""); setTypeFilter(""); setPage(1) }} className="text-gray-500 px-2 h-9">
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
        <p className="text-sm text-gray-400 text-center py-6">कोई रिकॉर्ड नहीं मिला।</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left text-gray-600">
                <th className="px-4 py-3 font-medium">क्र.</th>
                <th className="px-4 py-3 font-medium">दिनांक</th>
                <th className="px-4 py-3 font-medium">इमेज</th>
                <th className="px-4 py-3 font-medium">प्रकार</th>
                <th className="px-4 py-3 font-medium">शीर्षक</th>
                <th className="px-4 py-3 font-medium">व्यक्ति</th>
                <th className="px-4 py-3 font-medium text-center">लाइक</th>
                <th className="px-4 py-3 font-medium text-center">टिप्पणी</th>
                <th className="px-4 py-3 font-medium hidden md:table-cell">स्थिति</th>
                <th className="px-4 py-3 font-medium text-center">क्रियाएं</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((row, idx) => {
                const ft = FEED_TYPES.find((t) => t.value === row.type)
                const dateStr = new Date(row.createdAt).toLocaleString("hi-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })
                const serial = (pagination.page - 1) * limit + idx + 1
                return (
                  <tr key={row.id} className="hover:bg-gray-50/50">
                    <td className="px-4 py-3 text-gray-500">{serial}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs">{dateStr}</td>
                    <td className="px-4 py-3">
                      {row.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={row.imageUrl}
                          alt={row.heading}
                          className="h-10 w-10 rounded border object-cover cursor-pointer hover:ring-2 hover:ring-orange-400 transition-all"
                          onClick={() => setPreviewUrl(row.imageUrl)}
                          onError={(e) => ((e.target as HTMLImageElement).style.display = "none")}
                        />
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {ft && (
                        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${ft.bg} ${ft.color}`}>
                          {ft.label}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 max-w-[180px]">
                      <div className="truncate font-medium text-gray-800">{row.heading}</div>
                    </td>
                    <td className="px-4 py-3 text-orange-600 whitespace-nowrap">{row.personName}</td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center gap-1 text-pink-600 text-xs font-medium">
                        <Heart className="w-3.5 h-3.5" />{row.likesCount || 0}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        className="inline-flex items-center gap-1 text-blue-600 text-xs font-medium hover:text-blue-800 hover:underline cursor-pointer"
                        onClick={() => setCommentsFeed({ id: row.id, heading: row.heading })}
                      >
                        <MessageSquare className="w-3.5 h-3.5" />{row._count?.comments || 0}
                      </button>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <Badge
                        variant={row.status === "published" ? "default" : "secondary"}
                        className={row.status === "published" ? "bg-green-100 text-green-700 hover:bg-green-100" : "bg-yellow-100 text-yellow-700 hover:bg-yellow-100"}
                      >
                        {row.status === "published" ? "प्रकाशित" : "ड्राफ्ट"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        {row.imageUrl && (
                          <>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-blue-600 hover:bg-blue-50"
                              onClick={() => setPreviewUrl(row.imageUrl)}
                              title="देखें"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-green-600 hover:bg-green-50"
                              onClick={() => downloadImage(row.imageUrl)}
                              title="डाउनलोड"
                            >
                              <Download className="w-4 h-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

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

      {previewUrl && <ImagePreviewModal url={previewUrl} onClose={() => setPreviewUrl(null)} />}
      {commentsFeed && <CommentsDialog feedId={commentsFeed.id} heading={commentsFeed.heading} onClose={() => setCommentsFeed(null)} />}
    </div>
  )
}
