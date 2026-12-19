"use client"

import { useState, useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  Loader2, Download, ArrowLeft, Search, Filter,
  ChevronLeft, ChevronRight, Users, CalendarDays,
  TrendingUp, Eye, X, FileText, ExternalLink, ClipboardList,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  fetchChokhlaForms, fetchChokhlaResponses,
  type SurveyForm,
} from "@/data-hooks/requests/survey"

const PAGE_SIZE = 20

export default function ChokhlaSurveyResponses() {
  const [selectedFormId, setSelectedFormId] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [filterQ, setFilterQ] = useState<Record<string, string>>({})
  const [filterDateFrom, setFilterDateFrom] = useState("")
  const [filterDateTo, setFilterDateTo] = useState("")
  const [page, setPage] = useState(1)
  const [viewingResponse, setViewingResponse] = useState<any | null>(null)

  const { data: forms = [], isLoading: loadingForms } = useQuery({
    queryKey: ["chokhla-survey-forms"],
    queryFn: fetchChokhlaForms,
  })

  const { data: responses = [], isLoading: loadingResponses } = useQuery({
    queryKey: ["chokhla-survey-responses", selectedFormId],
    queryFn: () => fetchChokhlaResponses(selectedFormId!),
    enabled: !!selectedFormId,
  })

  const selectedForm = useMemo(() => forms.find(f => f.id === selectedFormId), [forms, selectedFormId])

  const exportCsv = () => {
    if (!filtered.length) return
    const qLabels = responses[0]?.answers?.map((a: any) => a.question?.label || a.questionId) || []
    const headers = ["नाम", "मोबाइल", "ईमेल", "गाँव", "दिनांक", ...qLabels]
    const rows = filtered.map((r: any) => [
      r.respondentName,
      r.mobileNumber,
      r.email || "",
      r.village?.name || "",
      new Date(r.submittedAt).toLocaleDateString("hi-IN"),
      ...r.answers.map((a: any) => a.fileUrl ? a.fileUrl : (a.value || "")),
    ])
    const csv = [headers, ...rows].map(row => row.map((c: any) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n")
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a"); a.href = url; a.download = `${selectedForm?.title || "responses"}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  // Filters
  const getChokhla = (r: any) => r.chokhlaName || r.village?.chakola?.name || ""
  const hasFilters = search || filterDateFrom || filterDateTo || Object.values(filterQ).some(Boolean)
  const clearAll = () => { setSearch(""); setFilterDateFrom(""); setFilterDateTo(""); setFilterQ({}); setPage(1) }

  const villages = useMemo(() =>
    [...new Set(responses.map((r: any) => r.village?.name).filter(Boolean))] as string[],
    [responses]
  )

  const filtered = useMemo(() => responses.filter((r: any) => {
    const q = search.toLowerCase()
    if (q && !r.respondentName.toLowerCase().includes(q) && !r.mobileNumber.includes(q)) return false
    if (filterQ["__village"] && r.village?.name !== filterQ["__village"]) return false
    if (filterDateFrom && new Date(r.submittedAt).toLocaleDateString("en-CA") < filterDateFrom) return false
    if (filterDateTo && new Date(r.submittedAt).toLocaleDateString("en-CA") > filterDateTo) return false
    return true
  }), [responses, search, filterQ, filterDateFrom, filterDateTo])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const pageData = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  // Analytics
  const today = new Date().toLocaleDateString("en-CA")
  const todayCount = responses.filter((r: any) =>
    new Date(r.submittedAt).toLocaleDateString("en-CA") === today
  ).length
  const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7)
  const weekCount = responses.filter((r: any) => new Date(r.submittedAt) >= weekAgo).length

  // Question columns for table
  const allQuestionCols: { id: string; label: string; type: string }[] =
    responses[0]?.answers?.map((a: any) => ({
      id: a.questionId,
      label: a.question?.label || a.questionId,
      type: a.question?.type || "short_answer",
    })) || []
  const keyTextCol = allQuestionCols.find(q => q.type !== "file_upload")
  const keyDropCol = allQuestionCols.find(q => q.type === "dropdown" || q.type === "multiple_choice")

  // ── Responses view ────────────────────────────────────────────────────────────
  if (selectedFormId) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => {
            setSelectedFormId(null); setSearch(""); setFilterQ({});
            setFilterDateFrom(""); setFilterDateTo(""); setPage(1)
          }}>
            <ArrowLeft className="w-4 h-4 mr-1" /> वापस
          </Button>
          <h2 className="text-base font-bold text-gray-800 flex-1 truncate">{selectedForm?.title}</h2>
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={!filtered.length}>
            <Download className="w-4 h-4 mr-1" /> CSV
          </Button>
        </div>

        {loadingResponses ? (
          <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-orange-500" /></div>
        ) : (
          <>
            {/* Analytics cards */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-orange-50 border border-orange-100 rounded-xl p-3 text-center">
                <Users className="w-5 h-5 text-orange-500 mx-auto mb-1" />
                <p className="text-2xl font-bold text-orange-700">{responses.length}</p>
                <p className="text-xs text-gray-500">कुल प्रतिक्रियाएं</p>
              </div>
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-center">
                <CalendarDays className="w-5 h-5 text-blue-500 mx-auto mb-1" />
                <p className="text-2xl font-bold text-blue-700">{todayCount}</p>
                <p className="text-xs text-gray-500">आज</p>
              </div>
              <div className="bg-green-50 border border-green-100 rounded-xl p-3 text-center">
                <TrendingUp className="w-5 h-5 text-green-500 mx-auto mb-1" />
                <p className="text-2xl font-bold text-green-700">{weekCount}</p>
                <p className="text-xs text-gray-500">इस सप्ताह</p>
              </div>
            </div>

            {/* Search + Filters */}
            <div className="bg-white border border-gray-200 rounded-xl p-3 space-y-2">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-gray-400 flex-shrink-0" />
                <span className="text-sm font-medium text-gray-600">फ़िल्टर करें</span>
                {hasFilters && (
                  <button onClick={clearAll} className="ml-auto text-xs text-orange-600 hover:underline">सभी हटाएं</button>
                )}
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input value={search} onChange={e => { setSearch(e.target.value); setPage(1) }}
                  placeholder="नाम या मोबाइल से खोजें..."
                  className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select value={filterQ["__village"] || ""}
                  onChange={e => { setFilterQ(prev => ({ ...prev, __village: e.target.value })); setPage(1) }}
                  className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300">
                  <option value="">सभी गाँव</option>
                  {villages.map(v => <option key={v} value={v}>{v}</option>)}
                </select>
                <div />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="date" value={filterDateFrom} onChange={e => { setFilterDateFrom(e.target.value); setPage(1) }}
                  className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
                <input type="date" value={filterDateTo} onChange={e => { setFilterDateTo(e.target.value); setPage(1) }}
                  className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300" />
              </div>
              <p className="text-xs text-gray-400">{filtered.length} परिणाम मिले</p>
            </div>

            {/* Table */}
            {!filtered.length ? (
              <div className="text-center py-12 text-gray-400">आपके चोखरे की कोई प्रतिक्रिया नहीं मिली</div>
            ) : (
              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="text-left px-3 py-2.5 font-semibold text-gray-600 text-xs w-8">#</th>
                        <th className="text-left px-3 py-2.5 font-semibold text-gray-600 text-xs min-w-[130px]">नाम</th>
                        {keyTextCol && (
                          <th className="text-left px-3 py-2.5 font-semibold text-gray-600 text-xs min-w-[120px]">
                            <span className="line-clamp-1">{keyTextCol.label}</span>
                          </th>
                        )}
                        {keyDropCol && keyDropCol.id !== keyTextCol?.id && (
                          <th className="text-left px-3 py-2.5 font-semibold text-gray-600 text-xs min-w-[140px]">
                            <span className="line-clamp-1">{keyDropCol.label}</span>
                          </th>
                        )}
                        <th className="text-left px-3 py-2.5 font-semibold text-gray-600 text-xs min-w-[80px]">गाँव</th>
                        <th className="text-left px-3 py-2.5 font-semibold text-gray-600 text-xs min-w-[85px]">दिनांक</th>
                        <th className="text-left px-3 py-2.5 font-semibold text-gray-600 text-xs w-12">देखें</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {pageData.map((r: any, i: number) => {
                        const answerMap: Record<string, any> = {}
                        r.answers.forEach((a: any) => { answerMap[a.questionId] = a })
                        return (
                          <tr key={r.id} className="hover:bg-orange-50/30 transition-colors">
                            <td className="px-3 py-2.5 text-gray-400 text-xs">{(page - 1) * PAGE_SIZE + i + 1}</td>
                            <td className="px-3 py-2.5">
                              <p className="font-medium text-gray-900 text-xs">{r.respondentName}</p>
                              <p className="text-gray-400 text-[11px]">{r.mobileNumber}</p>
                            </td>
                            {keyTextCol && (
                              <td className="px-3 py-2.5 text-gray-700 text-xs">
                                {answerMap[keyTextCol.id]?.value || "—"}
                              </td>
                            )}
                            {keyDropCol && keyDropCol.id !== keyTextCol?.id && (
                              <td className="px-3 py-2.5 text-xs">
                                {answerMap[keyDropCol.id]?.value
                                  ? <span className="inline-block bg-orange-100 text-orange-700 rounded-full px-2 py-0.5 text-[11px] font-medium line-clamp-1">
                                      {answerMap[keyDropCol.id].value}
                                    </span>
                                  : <span className="text-gray-400">—</span>
                                }
                              </td>
                            )}
                            <td className="px-3 py-2.5 text-gray-600 text-xs">{r.village?.name || "—"}</td>
                            <td className="px-3 py-2.5 text-gray-400 text-xs whitespace-nowrap">
                              {new Date(r.submittedAt).toLocaleDateString("hi-IN")}
                            </td>
                            <td className="px-3 py-2.5">
                              <button
                                onClick={() => setViewingResponse(r)}
                                className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-500 hover:text-blue-700 transition-colors"
                                title="विवरण देखें"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 bg-gray-50">
                    <span className="text-xs text-gray-500">
                      {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} / {filtered.length}
                    </span>
                    <div className="flex items-center gap-1">
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setPage(p => p - 1)} disabled={page === 1}>
                        <ChevronLeft className="w-4 h-4" />
                      </Button>
                      {Array.from({ length: totalPages }, (_, i) => i + 1)
                        .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                        .reduce<(number | "...")[]>((acc, p, idx, arr) => {
                          if (idx > 0 && p - (arr[idx - 1] as number) > 1) acc.push("...")
                          acc.push(p); return acc
                        }, [])
                        .map((p, i) => p === "..." ? (
                          <span key={i} className="px-1 text-gray-400 text-xs">…</span>
                        ) : (
                          <Button key={p} size="icon" variant={p === page ? "default" : "ghost"}
                            className={`h-7 w-7 text-xs ${p === page ? "bg-orange-600 hover:bg-orange-700 text-white" : ""}`}
                            onClick={() => setPage(p as number)}>
                            {p}
                          </Button>
                        ))
                      }
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setPage(p => p + 1)} disabled={page === totalPages}>
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* View Response Modal */}
            {viewingResponse && (
              <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/50"
                onClick={() => setViewingResponse(null)}>
                <div className="bg-white rounded-2xl w-full max-w-lg max-h-[85vh] flex flex-col shadow-2xl"
                  onClick={e => e.stopPropagation()}>
                  <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                    <div>
                      <p className="font-bold text-gray-900">{viewingResponse.respondentName}</p>
                      <p className="text-xs text-gray-500">{viewingResponse.mobileNumber} · {viewingResponse.village?.name || ""}</p>
                    </div>
                    <button onClick={() => setViewingResponse(null)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="overflow-y-auto flex-1 px-5 py-4 space-y-3">
                    {viewingResponse.answers.map((a: any) => (
                      <div key={a.questionId} className="space-y-0.5">
                        <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">
                          {a.question?.label || a.questionId}
                        </p>
                        {a.fileUrl ? (
                          <a href={a.fileUrl} target="_blank" rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-blue-600 text-sm hover:underline">
                            <FileText className="w-4 h-4" />
                            फ़ाइल देखें / डाउनलोड
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <p className="text-sm text-gray-800">{a.value || <span className="text-gray-400 italic">—</span>}</p>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="px-5 py-3 border-t border-gray-100 text-xs text-gray-400">
                    सबमिट: {new Date(viewingResponse.submittedAt).toLocaleString("hi-IN")}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    )
  }

  // ── Forms list ────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-gray-900">सर्वे प्रतिक्रियाएं</h2>
        <p className="text-sm text-gray-500">आपके चोखरे के लिए उपलब्ध सर्वे फॉर्म</p>
      </div>

      {loadingForms ? (
        <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-orange-500" /></div>
      ) : !forms.length ? (
        <div className="text-center py-16 border-2 border-dashed border-orange-200 rounded-2xl">
          <ClipboardList className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p className="text-gray-400">अभी कोई सर्वे फॉर्म उपलब्ध नहीं है</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {forms.map(form => (
            <div key={form.id} className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow space-y-3">
              <div>
                <h3 className="font-semibold text-gray-900 truncate">{form.title}</h3>
                {form.eventName && <p className="text-xs text-orange-600 truncate">{form.eventName}</p>}
                {form.description && <p className="text-xs text-gray-500 line-clamp-2 mt-0.5">{form.description}</p>}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500">{form._count?.responses || 0} प्रतिक्रियाएं</span>
                <Badge className={form.status === "published" ? "bg-green-100 text-green-700 border-green-200" : "bg-red-100 text-red-700 border-red-200"}>
                  {form.status === "published" ? "सक्रिय" : "बंद"}
                </Badge>
              </div>
              <Button
                size="sm"
                className="w-full bg-orange-600 hover:bg-orange-700 text-white"
                onClick={() => { setSelectedFormId(form.id); setPage(1) }}
              >
                <Eye className="w-4 h-4 mr-2" /> प्रतिक्रियाएं देखें
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
