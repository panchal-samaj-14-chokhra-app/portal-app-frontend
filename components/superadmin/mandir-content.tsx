"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  ChevronRight, ArrowLeft, Heart,
  Info, Radio, List, ShieldCheck, Store,
  BookOpen, Users, Scissors, AlertTriangle, Star, FileText, HandCoins, Package,
  TableProperties, Loader2, ChevronLeft, ChevronRight as ChevronRightIcon,
  Gift, QrCode, Banknote, Ticket,
} from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { MANDIR_SECTIONS, SECTION_CATEGORIES, type SectionDef } from "@/lib/mandir-sections"
import ContentSectionEditor from "./content-section-editor"
import AartiManager from "./aarti-manager"
import BlogsTab from "./mandir-management"
import MandirSubscribers from "./mandir-subscribers"
import ShringarBookings from "./shringar-bookings"
import SubmissionsList from "./submissions-list"
import OrderBook from "./order-book"
import DonationManagement from "./donation-management"
import EstoreOrderManagement from "./estore-order-management"
import PhysicalDonationManagement from "./physical-donation-management"
import CashDonationHistory from "@/components/seva-counter/CashDonationHistory"
import AdminTokensPage from "@/app/mandir-admin/tokens/page"
import BarcodeLibrary from "./barcode-library"
import SectionFeatureFlags from "./section-feature-flags"
import { useSearchParams, useRouter, usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { getAccessToken } from "@/lib/auth/client"

const CATEGORY_META: Record<string, { icon: typeof Info; color: string; chipBg: string; chipText: string; chipBorder: string; chipHover: string; subtitle: string }> = {
  "सामान्य जानकारी": { icon: Info,        color: "text-blue-600",    chipBg: "bg-blue-50",    chipText: "text-blue-700",    chipBorder: "border-blue-200",    chipHover: "hover:bg-blue-100 hover:border-blue-300",    subtitle: "मंदिर की मूल जानकारी व पेज" },
  "लाइव व समय":      { icon: Radio,       color: "text-emerald-600", chipBg: "bg-emerald-50",  chipText: "text-emerald-700",  chipBorder: "border-emerald-200", chipHover: "hover:bg-emerald-100 hover:border-emerald-300", subtitle: "लाइव दर्शन, समय व सूचनाएं" },
  "सूचियाँ":          { icon: List,        color: "text-violet-600",  chipBg: "bg-violet-50",   chipText: "text-violet-700",   chipBorder: "border-violet-200",  chipHover: "hover:bg-violet-100 hover:border-violet-300",  subtitle: "कार्यक्रम, गैलरी, ट्रस्ट एवं अन्य सूचियाँ" },
  "नियम व संपर्क":    { icon: ShieldCheck, color: "text-amber-600",   chipBg: "bg-amber-50",    chipText: "text-amber-700",    chipBorder: "border-amber-200",   chipHover: "hover:bg-amber-100 hover:border-amber-300",   subtitle: "आचरण नियम एवं संपर्क" },
  "ई-स्टोर व दान":    { icon: Store,       color: "text-rose-600",    chipBg: "bg-rose-50",     chipText: "text-rose-700",     chipBorder: "border-rose-200",    chipHover: "hover:bg-rose-100 hover:border-rose-300",    subtitle: "ऑनलाइन सेवाएं, दान व ऑर्डर" },
}

const SECTION_ICONS: Record<string, typeof Info> = {
  "blogs": BookOpen, "subscribers": Users, "shringar": Scissors,
  "grievances": AlertTriangle, "testimonials": Star, "order-book": FileText,
  "donations": HandCoins, "estore-orders": Package,
  "physical-donations": Gift, "cash-donations": Banknote, "tokens": Ticket, "barcode-library": QrCode,
}


const BLOG_CATEGORY_META = { icon: BookOpen, color: "text-pink-600", chipBg: "bg-pink-50", chipText: "text-pink-700", chipBorder: "border-pink-200", chipHover: "hover:bg-pink-100 hover:border-pink-300", subtitle: "ब्लॉग, सदस्य, बुकिंग एवं शिकायतें" }

const API_URL = process.env.NEXT_PUBLIC_REQUEST_URL || process.env.NEXT_PUBLIC_API_URL

function DarshanLikeHistoryDialog({ onClose }: { onClose: () => void }) {
  const [page, setPage] = useState(1)
  const [rows, setRows] = useState<{ date: string; count: number }[]>([])
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    ;(async () => {
      try {
        setLoading(true)
        const token = await getAccessToken()
        const res = await fetch(`${API_URL}/darshan/likes/history?page=${page}&limit=15`, {
          headers: {
            Authorization: `Bearer ${token}`,
            ...(process.env.NEXT_PUBLIC_MANDIR_API_KEY ? { "x-api-key": process.env.NEXT_PUBLIC_MANDIR_API_KEY } : {}),
          },
          cache: "no-store",
        })
        const d = await res.json()
        if (d.data) setRows(d.data)
        if (d.pagination) setPagination(d.pagination)
      } catch {}
      finally { setLoading(false) }
    })()
  }, [page])

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base flex items-center gap-2">
            <Heart className="w-4 h-4 fill-red-500 stroke-red-500" />
            दर्शन पसंद — दिनांक अनुसार
          </DialogTitle>
        </DialogHeader>
        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-red-500" />
          </div>
        ) : rows.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">कोई रिकॉर्ड नहीं।</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left text-gray-600">
                  <th className="px-4 py-2.5 font-medium">क्र.</th>
                  <th className="px-4 py-2.5 font-medium">दिनांक</th>
                  <th className="px-4 py-2.5 font-medium text-center">पसंद</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((row, idx) => (
                  <tr key={row.date} className="hover:bg-gray-50/50">
                    <td className="px-4 py-2.5 text-gray-500">{(pagination.page - 1) * 15 + idx + 1}</td>
                    <td className="px-4 py-2.5">
                      {new Date(row.date).toLocaleDateString("hi-IN", { year: "numeric", month: "short", day: "numeric" })}
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <span className="inline-flex items-center gap-1 text-red-600 font-semibold">
                        <Heart className="w-3.5 h-3.5 fill-red-500 stroke-red-500" />{row.count}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between text-sm text-gray-500 pt-2">
            <span>पेज {pagination.page} / {pagination.totalPages}</span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                <ChevronLeft className="w-4 h-4 mr-1" />पिछला
              </Button>
              <Button size="sm" variant="outline" disabled={page >= pagination.totalPages} onClick={() => setPage(p => p + 1)}>
                अगला<ChevronRightIcon className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function DarshanLikeCount() {
  const [count, setCount] = useState<number | null>(null)
  const [lastLikedAt, setLastLikedAt] = useState<string | null>(null)
  const [showHistory, setShowHistory] = useState(false)

  useEffect(() => {
    ;(async () => {
      try {
        const token = await getAccessToken()
        const res = await fetch(`${API_URL}/darshan/likes/admin`, {
          headers: {
            Authorization: `Bearer ${token}`,
            ...(process.env.NEXT_PUBLIC_MANDIR_API_KEY ? { "x-api-key": process.env.NEXT_PUBLIC_MANDIR_API_KEY } : {}),
          },
          cache: "no-store",
        })
        const d = await res.json()
        if (d.count !== undefined) setCount(d.count)
        if (d.lastLikedAt) setLastLikedAt(new Date(d.lastLikedAt).toLocaleString("hi-IN"))
      } catch {}
    })()
  }, [])

  return (
    <>
      <Card className="border-red-200/60 bg-red-50/40">
        <CardContent className="p-4 flex items-center gap-4">
          <div className="flex items-center justify-center rounded-full bg-red-100 p-3">
            <Heart className="w-5 h-5 fill-red-500 stroke-red-500" />
          </div>
          <div className="flex-1">
            <p className="text-xs text-gray-500">आज के दर्शन — पसंद</p>
            <p className="text-2xl font-bold text-red-600">
              {count === null ? "…" : count.toLocaleString("hi-IN")}
            </p>
            {lastLikedAt && <p className="text-xs text-gray-400 mt-0.5">अंतिम: {lastLikedAt}</p>}
          </div>
          <Button
            size="icon"
            variant="ghost"
            className="h-9 w-9 text-red-500 hover:bg-red-100 hover:text-red-700"
            onClick={() => setShowHistory(true)}
            title="दिनांक अनुसार पसंद सूची"
          >
            <TableProperties className="w-5 h-5" />
          </Button>
        </CardContent>
      </Card>
      {showHistory && <DarshanLikeHistoryDialog onClose={() => setShowHistory(false)} />}
    </>
  )
}

type SpecialKey = "blogs" | "subscribers" | "shringar" | "grievances" | "testimonials" | "order-book" | "donations" | "estore-orders" | "physical-donations" | "cash-donations" | "tokens" | "barcode-library"

const ESTORE_SPECIAL: { key: SpecialKey; title: string; note: string }[] = [
  { key: "donations", title: "ऑनलाइन दान", note: "दान भुगतान सूची व रसीद" },
  { key: "estore-orders", title: "ई-सेवा ऑर्डर", note: "ई-सेवा बुकिंग व भुगतान सूची" },
  { key: "physical-donations", title: "वस्तु दान", note: "भौतिक दान रिकॉर्ड" },
  { key: "cash-donations", title: "नकद दान", note: "नकद दान रसीद व रिकॉर्ड" },
  { key: "tokens", title: "टोकन प्रबंधन", note: "पूजा टोकन प्रकार व पुजारी" },
  { key: "barcode-library", title: "बारकोड लाइब्रेरी", note: "इन्वेंटरी बारकोड" },
]

const SPECIAL_SECTIONS: { key: SpecialKey; title: string; note: string }[] = [
  { key: "order-book", title: "आदेश पुस्तिका", note: "आधिकारिक आदेश एवं पत्र लेखक" },
  { key: "blogs", title: "ब्लॉग", note: "सूची" },
  { key: "subscribers", title: "सदस्य एवं ईमेल", note: "सूची" },
  { key: "shringar", title: "श्रृंगार बुकिंग", note: "कैलेंडर व सूची" },
  { key: "grievances", title: "शिकायत निवारण", note: "वेबसाइट से आई शिकायतें" },
  { key: "testimonials", title: "भक्तों के अनुभव", note: "वेबसाइट से आए प्रशंसा-पत्र / फ़ोटो" },
]

const BLOG_CATEGORY = "ब्लॉग, सदस्य एवं बुकिंग"

function SpecialSectionView({ title, onBack, children }: { title: string; onBack: () => void; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-orange-700">{title}</h3>
        <Button variant="outline" onClick={onBack}><ArrowLeft className="w-4 h-4 mr-1.5" />वापस</Button>
      </div>
      {children}
    </div>
  )
}

export default function MandirContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const sectionKey = searchParams.get("section")
  const activeCms: SectionDef | null = sectionKey ? MANDIR_SECTIONS.find((s) => s.key === sectionKey) || null : null
  const activeSpecial = !activeCms && sectionKey ? (SPECIAL_SECTIONS.find((s) => s.key === sectionKey) || ESTORE_SPECIAL.find((s) => s.key === sectionKey) || null) : null

  const openSection = (key: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("section", key)
    router.push(`${pathname}?${params.toString()}`, { scroll: false })
  }

  const closeSection = () => {
    const params = new URLSearchParams(searchParams.toString())
    params.delete("section")
    router.push(`${pathname}?${params.toString()}`, { scroll: false })
  }

  if (activeCms?.key === "aarti-stuti") return <AartiManager onBack={closeSection} />
  if (activeCms) return <ContentSectionEditor section={activeCms} onBack={closeSection} />
  if (activeSpecial?.key === "blogs") {
    return (
      <SpecialSectionView title="ब्लॉग" onBack={closeSection}>
        <BlogsTab />
      </SpecialSectionView>
    )
  }
  if (activeSpecial?.key === "subscribers") {
    return (
      <SpecialSectionView title="सदस्य एवं ईमेल" onBack={closeSection}>
        <MandirSubscribers />
      </SpecialSectionView>
    )
  }

  if (activeSpecial?.key === "shringar") {
    return (
      <SpecialSectionView title="श्रृंगार बुकिंग" onBack={closeSection}>
        <ShringarBookings />
      </SpecialSectionView>
    )
  }

  if (activeSpecial?.key === "donations") {
    return (
      <SpecialSectionView title="ऑनलाइन दान — भुगतान सूची" onBack={closeSection}>
        <DonationManagement />
      </SpecialSectionView>
    )
  }

  if (activeSpecial?.key === "estore-orders") {
    return (
      <SpecialSectionView title="ई-सेवा ऑर्डर — बुकिंग सूची" onBack={closeSection}>
        <EstoreOrderManagement />
      </SpecialSectionView>
    )
  }

  if (activeSpecial?.key === "physical-donations") {
    return (
      <SpecialSectionView title="वस्तु दान — भौतिक दान रिकॉर्ड" onBack={closeSection}>
        <PhysicalDonationManagement />
      </SpecialSectionView>
    )
  }

  if (activeSpecial?.key === "cash-donations") {
    return (
      <SpecialSectionView title="नकद दान — दान रिकॉर्ड" onBack={closeSection}>
        <CashDonationHistory />
      </SpecialSectionView>
    )
  }

  if (activeSpecial?.key === "tokens") {
    return (
      <SpecialSectionView title="टोकन प्रबंधन — प्रकार व पुजारी" onBack={closeSection}>
        <AdminTokensPage />
      </SpecialSectionView>
    )
  }

  if (activeSpecial?.key === "barcode-library") {
    return (
      <SpecialSectionView title="बारकोड लाइब्रेरी — इन्वेंटरी" onBack={closeSection}>
        <BarcodeLibrary />
      </SpecialSectionView>
    )
  }

  if (activeSpecial?.key === "order-book") {
    return (
      <SpecialSectionView title="आदेश पुस्तिका" onBack={closeSection}>
        <OrderBook />
      </SpecialSectionView>
    )
  }

  if (activeSpecial?.key === "grievances") {
    return (
      <SpecialSectionView title="शिकायत निवारण — दर्ज शिकायतें" onBack={closeSection}>
        <SubmissionsList kind="grievance" />
      </SpecialSectionView>
    )
  }
  if (activeSpecial?.key === "testimonials") {
    return (
      <SpecialSectionView title="भक्तों के अनुभव (Testimonials)" onBack={closeSection}>
        <SubmissionsList kind="testimonial" />
      </SpecialSectionView>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Darshan Likes + Feature Flags side by side */}
        <DarshanLikeCount />
        <div className="bg-gray-50/80 rounded-xl border border-gray-100 p-5">
          <SectionFeatureFlags
            section="mandir"
            title="मंदिर — फ़ीचर फ्लैग्स"
            description="मंदिर पोर्टल की सुविधाएं चालू / बंद करें"
          />
        </div>

        {SECTION_CATEGORIES.map((category) => {
          const sections = MANDIR_SECTIONS.filter((s) => s.category === category)
          if (sections.length === 0) return null
          const meta = CATEGORY_META[category] || CATEGORY_META["सामान्य जानकारी"]
          const CatIcon = meta.icon
          return (
            <div key={category} className="bg-gray-50/80 rounded-xl border border-gray-100 p-5">
              <div className="flex items-baseline justify-between mb-4">
                <div className="flex items-center gap-2">
                  <CatIcon className={`w-4 h-4 ${meta.color}`} />
                  <h3 className="text-base font-bold text-gray-800">{category}</h3>
                </div>
                <span className="text-xs text-gray-400 italic hidden sm:block">{meta.subtitle}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {sections.map((s) => (
                  <button
                    key={s.key}
                    onClick={() => openSection(s.key)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-sm font-medium transition-all duration-150 cursor-pointer active:scale-[0.97] ${meta.chipBg} ${meta.chipText} ${meta.chipBorder} ${meta.chipHover}`}
                  >
                    {s.title}
                    <ChevronRight className="w-3.5 h-3.5 opacity-50" />
                  </button>
                ))}
                {category === "ई-स्टोर व दान" && ESTORE_SPECIAL.map((s) => {
                  const SIcon = SECTION_ICONS[s.key] || Store
                  return (
                    <button
                      key={s.key}
                      onClick={() => openSection(s.key)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-sm font-medium transition-all duration-150 cursor-pointer active:scale-[0.97] ${meta.chipBg} ${meta.chipText} ${meta.chipBorder} ${meta.chipHover}`}
                    >
                      <SIcon className="w-3.5 h-3.5 opacity-60" />
                      {s.title}
                      <ChevronRight className="w-3.5 h-3.5 opacity-50" />
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}

        <div className="bg-gray-50/80 rounded-xl border border-gray-100 p-5">
          <div className="flex items-baseline justify-between mb-4">
            <div className="flex items-center gap-2">
              <BLOG_CATEGORY_META.icon className={`w-4 h-4 ${BLOG_CATEGORY_META.color}`} />
              <h3 className="text-base font-bold text-gray-800">{BLOG_CATEGORY}</h3>
            </div>
            <span className="text-xs text-gray-400 italic hidden sm:block">{BLOG_CATEGORY_META.subtitle}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {SPECIAL_SECTIONS.map((s) => {
              const SIcon = SECTION_ICONS[s.key] || BookOpen
              return (
                <button
                  key={s.key}
                  onClick={() => openSection(s.key)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-sm font-medium transition-all duration-150 cursor-pointer active:scale-[0.97] ${BLOG_CATEGORY_META.chipBg} ${BLOG_CATEGORY_META.chipText} ${BLOG_CATEGORY_META.chipBorder} ${BLOG_CATEGORY_META.chipHover}`}
                >
                  <SIcon className="w-3.5 h-3.5 opacity-60" />
                  {s.title}
                  <ChevronRight className="w-3.5 h-3.5 opacity-50" />
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
