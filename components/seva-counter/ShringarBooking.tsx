"use client"

import { useState, useMemo, useCallback } from "react"
import { format, parseISO } from "date-fns"
import { toast } from "sonner"
import {
  CalendarDays,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Printer,
  PlusCircle,
  Banknote,
  Smartphone,
  CreditCard,
  MoreHorizontal,
  Loader2,
  Clock,
  Sun,
  Sunset,
  ChevronLeft,
  ChevronRight,
  FileText,
  Landmark,
  QrCode,
  Shirt,
  User,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  useShringarAvailability,
  useCreateShringarBooking,
} from "@/data-hooks/mutation-query/useShringarCounter"
import type { ShringarCounterResponse } from "@/data-hooks/requests/shringar-counter"
import LogoLoader from "./LogoLoader"
import ApiErrorCard, { classifyErrorTitle } from "./ApiErrorCard"
import CounterQrPayment from "@/components/mandir-admin/CounterQrPayment"

const fmtCurrency = (n: number) => new Intl.NumberFormat("hi-IN").format(n)

const MONTHS = ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"]
const WEEKDAYS = ["रवि", "सोम", "मंगल", "बुध", "गुरु", "शुक्र", "शनि"]
const WEEKDAYS_LONG = ["रविवार", "सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार"]

const pad = (n: number) => String(n).padStart(2, "0")
const ymd = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`
const parts = (s: string) => s.split("-").map(Number) as [number, number, number]

function longLabel(s: string) {
  const [y, m, d] = parts(s)
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay()
  return `${d} ${MONTHS[m - 1]} ${y} (${WEEKDAYS_LONG[wd]})`
}

type Step = "SELECT_DATE" | "SELECT_SLOT" | "SELECT_TYPE" | "DEVOTEE" | "PAYMENT" | "CONFIRMATION"
type SlotKey = "pratah" | "madhyantar"

const SLOT_INFO: Record<SlotKey, { label: string; icon: typeof Sun; time: string }> = {
  pratah: { label: "प्रातः दर्शन श्रृंगार", icon: Sun, time: "सुबह" },
  madhyantar: { label: "मध्यान्तर श्रृंगार", icon: Sunset, time: "दोपहर" },
}

const PAYMENT_METHODS = [
  { key: "CASH", label: "नकद", icon: Banknote, color: "bg-green-100 border-green-500 text-green-800" },
  { key: "UPI", label: "UPI", icon: Smartphone, color: "bg-blue-100 border-blue-500 text-blue-800" },
  { key: "POS_CARD", label: "POS कार्ड", icon: CreditCard, color: "bg-purple-100 border-purple-500 text-purple-800" },
  { key: "CHEQUE", label: "चेक", icon: FileText, color: "bg-teal-100 border-teal-500 text-teal-800" },
  { key: "DD", label: "डिमांड ड्राफ्ट", icon: Landmark, color: "bg-indigo-100 border-indigo-500 text-indigo-800" },
  { key: "OTHER", label: "अन्य", icon: MoreHorizontal, color: "bg-gray-200 border-gray-500 text-gray-800" },
] as const

const SHRINGAR_INSTRUMENT_METHODS = ["CHEQUE", "DD"]

export default function ShringarBooking() {
  const { data: info, isLoading, isError, error: loadError, refetch } = useShringarAvailability()
  const createBooking = useCreateShringarBooking()

  const [step, setStep] = useState<Step>("SELECT_DATE")
  const [monthIdx, setMonthIdx] = useState(0)
  const [selectedDate, setSelectedDate] = useState("")
  const [selectedSlot, setSelectedSlot] = useState("")
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [paymentMethod, setPaymentMethod] = useState("")
  const [paymentStatus, setPaymentStatus] = useState("")
  const [transactionRef, setTransactionRef] = useState("")
  const [bankName, setBankName] = useState("")
  const [instrumentNumber, setInstrumentNumber] = useState("")
  const [instrumentDate, setInstrumentDate] = useState("")
  const [confirmedBooking, setConfirmedBooking] = useState<ShringarCounterResponse | null>(null)
  const [showQr, setShowQr] = useState(false)
  const [shringarType, setShringarType] = useState("")

  const shringarTypes = info?.shringarTypes || { with_sadi: { label: "साड़ी सहित श्रृंगार", amount: 2100 }, without_sadi: { label: "निजी साड़ी श्रृंगार", amount: 1100 } }
  const amount = shringarType && shringarTypes[shringarType] ? shringarTypes[shringarType].amount : (info?.amount || 2100)
  const slotLabels = info?.slotLabels || { pratah: "प्रातः दर्शन श्रृंगार", madhyantar: "मध्यान्तर श्रृंगार" }

  const months = useMemo(() => {
    if (!info?.data) return []
    const [y, m] = parts(info.data.from)
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(Date.UTC(y, m - 1 + i, 1))
      return { y: d.getUTCFullYear(), m: d.getUTCMonth() }
    })
  }, [info?.data])

  const freeSlots = useCallback(
    (date: string): SlotKey[] => {
      if (!info?.data || date <= info.data.from || date > info.data.to) return []
      const taken = info.data.booked[date] || []
      return (["pratah", "madhyantar"] as SlotKey[]).filter((s) => !taken.includes(s))
    },
    [info?.data],
  )

  const handleDateClick = (date: string) => {
    const free = freeSlots(date)
    if (free.length === 0) return
    setSelectedDate(date)
    setStep("SELECT_SLOT")
  }

  const handleSlotSelect = (slot: SlotKey) => {
    setSelectedSlot(slot)
    setStep("SELECT_TYPE")
  }

  const handleDevoteeSubmit = () => {
    if (!name.trim() || name.trim().length < 2) {
      toast.error("भक्त का नाम दें")
      return
    }
    const cleanPhone = phone.replace(/\D/g, "")
    if (cleanPhone.length !== 10) {
      toast.error("10 अंकों का मोबाइल नंबर दें")
      return
    }
    setStep("PAYMENT")
  }

  const isInstrument = SHRINGAR_INSTRUMENT_METHODS.includes(paymentMethod)

  const buildRef = () => {
    if (isInstrument) {
      const type = paymentMethod === "DD" ? "DD" : "चेक"
      return `${type} | बैंक: ${bankName.trim()} | नं: ${instrumentNumber.trim()} | दिनांक: ${instrumentDate}`
    }
    return transactionRef || undefined
  }

  const handlePaymentSubmit = async () => {
    if (!paymentMethod) {
      toast.error("भुगतान का तरीका चुनें")
      return
    }
    if (isInstrument && (!bankName.trim() || !instrumentNumber.trim() || !instrumentDate)) {
      toast.error("बैंक का नाम, नंबर और दिनांक भरें")
      return
    }
    try {
      const booking = await createBooking.mutateAsync({
        date: selectedDate,
        slot: selectedSlot,
        name: name.trim(),
        phone: phone.replace(/\D/g, ""),
        email: email.trim() || undefined,
        paymentMethod,
        paymentStatus: paymentStatus || "PENDING",
        transactionRef: buildRef(),
        shringarType: shringarType || undefined,
      })
      setConfirmedBooking(booking)
      setStep("CONFIRMATION")
      toast.success("श्रृंगार बुकिंग सफल!")
    } catch (err: unknown) {
      toast.error(classifyErrorTitle(err), { description: (err as any)?.message || "बुकिंग में त्रुटि हुई" })
    }
  }

  const handleNewBooking = () => {
    setStep("SELECT_DATE")
    setSelectedDate("")
    setSelectedSlot("")
    setShringarType("")
    setName("")
    setPhone("")
    setEmail("")
    setPaymentMethod("")
    setPaymentStatus("")
    setTransactionRef("")
    setConfirmedBooking(null)
  }

  const handlePrint = () => {
    if (!confirmedBooking) return
    const { printShringarReceipt } = require("@/lib/thermalReceipt")
    const typeLabel = shringarType && shringarTypes[shringarType] ? shringarTypes[shringarType].label : undefined
    printShringarReceipt({
      date: confirmedBooking.date,
      slot: confirmedBooking.slot,
      name: confirmedBooking.name,
      phone: confirmedBooking.phone,
      email: confirmedBooking.email,
      amount: confirmedBooking.amount || amount,
      paymentMethod: confirmedBooking.paymentMethod,
      paymentStatus: confirmedBooking.paymentStatus,
      transactionRef,
      staffName: confirmedBooking.staffName,
      createdAt: confirmedBooking.createdAt,
      shringarTypeLabel: typeLabel,
    }, slotLabels[confirmedBooking.slot || ""] || confirmedBooking.slot)
  }

  if (isLoading) {
    return <LogoLoader text="श्रृंगार कैलेंडर लोड हो रहा है…" />
  }

  if (isError) {
    return (
      <div className="p-6">
        <ApiErrorCard error={loadError} onRetry={() => refetch()} />
      </div>
    )
  }

  // ── Step 1: Calendar Date Picker ──
  if (step === "SELECT_DATE") {
    if (!info?.data || months.length === 0) {
      return (
        <div className="text-center py-16 text-muted-foreground">
          कोई उपलब्ध तिथि नहीं मिली
        </div>
      )
    }

    const cur = months[monthIdx]
    const firstWd = new Date(Date.UTC(cur.y, cur.m, 1)).getUTCDay()
    const daysInMonth = new Date(Date.UTC(cur.y, cur.m + 1, 0)).getUTCDate()
    const cells: (number | null)[] = [...Array(firstWd).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)]

    return (
      <div className="p-4 sm:p-6">
        <div className="mx-auto max-w-3xl space-y-4">
          {/* Title */}
          <div className="flex items-center gap-3">
            <CalendarDays className="h-6 w-6 text-orange-600" />
            <h1 className="text-2xl font-bold">श्रृंगार बुकिंग</h1>
            <Badge className="bg-orange-100 text-orange-700 border-orange-300">₹{fmtCurrency(shringarTypes.without_sadi?.amount || 1100)} — ₹{fmtCurrency(shringarTypes.with_sadi?.amount || 2100)}</Badge>
          </div>

          <Card className="overflow-hidden border-orange-200">
            {/* Month header with arrows */}
            <div className="flex items-center justify-between bg-gradient-to-r from-orange-500 via-orange-600 to-orange-500 px-4 py-3 text-white">
              <button
                type="button"
                onClick={() => setMonthIdx((i) => Math.max(0, i - 1))}
                disabled={monthIdx === 0}
                className="rounded-full p-2 transition hover:bg-white/15 disabled:opacity-30"
              >
                <ChevronLeft size={22} />
              </button>
              <h2 className="text-xl font-bold tracking-wide">
                {MONTHS[cur.m]} {cur.y}
              </h2>
              <button
                type="button"
                onClick={() => setMonthIdx((i) => Math.min(months.length - 1, i + 1))}
                disabled={monthIdx === months.length - 1}
                className="rounded-full p-2 transition hover:bg-white/15 disabled:opacity-30"
              >
                <ChevronRight size={22} />
              </button>
            </div>

            {/* Month tabs */}
            <div className="flex gap-2 overflow-x-auto border-b px-3 py-2.5 sm:justify-center bg-orange-50/50">
              {months.map((mo, i) => (
                <button
                  key={`${mo.y}-${mo.m}`}
                  type="button"
                  onClick={() => setMonthIdx(i)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition sm:text-sm ${
                    i === monthIdx
                      ? "bg-orange-600 text-white shadow-sm"
                      : "bg-white text-orange-700 hover:bg-orange-100 border border-orange-200"
                  }`}
                >
                  {MONTHS[mo.m]}
                </button>
              ))}
            </div>

            <CardContent className="p-3 sm:p-5">
              {/* Weekday headers */}
              <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-orange-700 sm:gap-2 sm:text-sm">
                {WEEKDAYS.map((w) => (
                  <div key={w} className="py-1.5">{w}</div>
                ))}
              </div>

              {/* Date cells */}
              <div className="mt-1 grid grid-cols-7 gap-1 sm:gap-2">
                {cells.map((d, i) => {
                  if (d === null) return <div key={`b${i}`} />
                  const date = ymd(cur.y, cur.m, d)
                  const free = freeSlots(date)
                  const anyFree = free.length > 0
                  const bothFree = free.length === 2
                  const past = date <= (info?.data?.from || "")

                  return (
                    <button
                      key={date}
                      type="button"
                      disabled={!anyFree}
                      onClick={() => handleDateClick(date)}
                      title={`${longLabel(date)} — ${anyFree ? (bothFree ? "दोनों स्लॉट उपलब्ध" : "1 स्लॉट उपलब्ध") : past ? "बीत चुकी तिथि" : "बुक हो चुका"}`}
                      className={`relative flex aspect-square items-center justify-center rounded-lg text-sm font-semibold transition sm:rounded-xl sm:text-base ${
                        anyFree
                          ? bothFree
                            ? "border-2 border-green-300 bg-green-50 text-green-800 hover:-translate-y-0.5 hover:bg-green-100 hover:shadow-md cursor-pointer"
                            : "border-2 border-amber-300 bg-amber-50 text-amber-800 hover:-translate-y-0.5 hover:bg-amber-100 hover:shadow-md cursor-pointer"
                          : past
                            ? "bg-transparent text-gray-300"
                            : "bg-red-50 text-red-300 border border-red-100 line-through"
                      }`}
                    >
                      {d}
                      {anyFree && (
                        <span className="absolute bottom-0.5 left-1/2 flex -translate-x-1/2 gap-0.5">
                          {bothFree ? (
                            <>
                              <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                              <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                            </>
                          ) : (
                            <>
                              <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                              <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
                            </>
                          )}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>

              {/* Legend */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-gray-600">
                <span className="flex items-center gap-1.5">
                  <span className="h-4 w-4 rounded border-2 border-green-300 bg-green-50" />
                  दोनों स्लॉट उपलब्ध
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-4 w-4 rounded border-2 border-amber-300 bg-amber-50" />
                  1 स्लॉट उपलब्ध
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-4 w-4 rounded border border-red-100 bg-red-50" />
                  बुक हो चुका
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="flex gap-0.5">
                    <span className="h-2 w-2 rounded-full bg-green-500" />
                    <span className="h-2 w-2 rounded-full bg-green-500" />
                  </span>
                  दोनों स्लॉट
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="flex gap-0.5">
                    <span className="h-2 w-2 rounded-full bg-green-500" />
                    <span className="h-2 w-2 rounded-full bg-red-400" />
                  </span>
                  1 स्लॉट
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Info footer */}
          <p className="text-center text-sm text-muted-foreground">
            प्रतिदिन 2 स्लॉट — प्रातः दर्शन और मध्यान्तर श्रृंगार | शुल्क: ₹{fmtCurrency(shringarTypes.without_sadi?.amount || 1100)} / ₹{fmtCurrency(shringarTypes.with_sadi?.amount || 2100)}
          </p>
        </div>
      </div>
    )
  }

  // ── Step 1b: Slot Picker ──
  if (step === "SELECT_SLOT") {
    const free = freeSlots(selectedDate)
    return (
      <div className="flex justify-center py-6 px-4">
        <Card className="w-full max-w-md border-orange-200">
          <CardHeader className="bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-t-lg">
            <CardTitle className="text-lg font-bold">स्लॉट चुनें</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 p-5">
            {/* Selected date display */}
            <div className="rounded-lg bg-orange-50 px-4 py-3 text-center border border-orange-200">
              <CalendarDays size={18} className="inline mr-2 text-orange-600" />
              <span className="font-semibold text-orange-800">{longLabel(selectedDate)}</span>
            </div>

            {/* Slot buttons */}
            <div className="space-y-3">
              <p className="text-center text-sm font-medium text-gray-600">उपलब्ध स्लॉट:</p>
              {(["pratah", "madhyantar"] as SlotKey[]).map((s) => {
                const isFree = free.includes(s)
                const si = SLOT_INFO[s]
                const Icon = si.icon
                return (
                  <button
                    key={s}
                    type="button"
                    disabled={!isFree}
                    onClick={() => handleSlotSelect(s)}
                    className={`flex w-full items-center gap-4 rounded-xl border-2 p-4 text-left transition min-h-[72px] ${
                      isFree
                        ? "border-orange-200 bg-orange-50 hover:border-orange-500 hover:bg-orange-100 cursor-pointer"
                        : "border-gray-200 bg-gray-50 opacity-50 cursor-not-allowed"
                    }`}
                  >
                    <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${
                      isFree ? "bg-gradient-to-br from-orange-500 to-orange-600 text-white" : "bg-gray-200 text-gray-400"
                    }`}>
                      <Icon size={22} />
                    </span>
                    <div className="flex-1">
                      <p className={`font-semibold ${isFree ? "text-orange-800" : "text-gray-400"}`}>{si.label}</p>
                      <p className={`text-xs ${isFree ? "text-gray-600" : "text-gray-400"}`}>
                        {isFree ? `${si.time} — उपलब्ध ✓` : "बुक हो चुका है ✗"}
                      </p>
                    </div>
                    {isFree && (
                      <Badge className="bg-green-100 text-green-700 border-green-300">
                        ₹{fmtCurrency(shringarTypes.without_sadi?.amount || 1100)}+
                      </Badge>
                    )}
                  </button>
                )
              })}
            </div>

            <Button
              variant="outline"
              className="w-full min-h-[44px]"
              onClick={() => { setSelectedDate(""); setStep("SELECT_DATE") }}
            >
              <ArrowLeft className="w-4 h-4 mr-2" /> कैलेंडर पर वापस जाएं
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ── Step 1c: Shringar Type Selection ──
  if (step === "SELECT_TYPE") {
    return (
      <div className="flex justify-center py-6 px-4">
        <Card className="w-full max-w-md border-orange-200">
          <CardHeader className="bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-t-lg">
            <CardTitle className="text-lg font-bold">श्रृंगार प्रकार चुनें</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 p-5">
            <div className="rounded-lg bg-orange-50 px-4 py-3 text-center border border-orange-200">
              <CalendarDays size={18} className="inline mr-2 text-orange-600" />
              <span className="font-semibold text-orange-800">{longLabel(selectedDate)}</span>
              <span className="mx-2 text-orange-400">·</span>
              <span className="font-medium text-orange-700">{slotLabels[selectedSlot]}</span>
            </div>

            <div className="space-y-3">
              <p className="text-center text-sm font-medium text-gray-600">साड़ी का विकल्प चुनें:</p>
              {Object.entries(shringarTypes).map(([key, typeInfo]) => {
                const isWithSadi = key === "with_sadi"
                const Icon = isWithSadi ? Shirt : User
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => { setShringarType(key); setStep("DEVOTEE") }}
                    className="flex w-full items-center gap-4 rounded-xl border-2 border-orange-200 bg-orange-50 p-4 text-left transition min-h-[80px] hover:border-orange-500 hover:bg-orange-100 cursor-pointer active:scale-[0.98]"
                  >
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-orange-600 text-white">
                      <Icon size={26} />
                    </span>
                    <div className="flex-1">
                      <p className="font-semibold text-orange-800 text-base">{typeInfo.label}</p>
                      <p className="text-xs text-gray-600 mt-0.5">
                        {isWithSadi ? "मंदिर की साड़ी से श्रृंगार" : "भक्त अपनी साड़ी लेकर आएंगे"}
                      </p>
                    </div>
                    <Badge className="bg-green-100 text-green-700 border-green-300 text-base px-3 py-1">
                      ₹{fmtCurrency(typeInfo.amount)}
                    </Badge>
                  </button>
                )
              })}
            </div>

            <Button
              variant="outline"
              className="w-full min-h-[44px]"
              onClick={() => setStep("SELECT_SLOT")}
            >
              <ArrowLeft className="w-4 h-4 mr-2" /> स्लॉट पर वापस जाएं
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ── Step 2: Devotee Details ──
  if (step === "DEVOTEE") {
    return (
      <div className="flex justify-center py-6 px-4">
        <Card className="w-full max-w-lg border-orange-200">
          <CardHeader>
            <CardTitle className="text-xl text-orange-700">भक्त की जानकारी</CardTitle>
            <div className="flex gap-2 mt-2 flex-wrap">
              <Badge className="bg-orange-100 text-orange-700 border-orange-300">
                {longLabel(selectedDate)}
              </Badge>
              <Badge className="bg-blue-100 text-blue-700 border-blue-300">
                {slotLabels[selectedSlot]}
              </Badge>
              {shringarType && shringarTypes[shringarType] && (
                <Badge className="bg-purple-100 text-purple-700 border-purple-300">
                  {shringarTypes[shringarType].label}
                </Badge>
              )}
              <Badge className="bg-green-100 text-green-700 border-green-300">₹{fmtCurrency(amount)}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>मोबाइल नंबर <span className="text-destructive">*</span></Label>
              <Input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="10 अंकों का मोबाइल नंबर"
                className="min-h-[44px]"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
              />
            </div>
            <div className="space-y-2">
              <Label>भक्त का नाम <span className="text-destructive">*</span></Label>
              <Input
                placeholder="पूरा नाम"
                className="min-h-[44px]"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>ईमेल</Label>
              <Input
                type="email"
                placeholder="ईमेल (वैकल्पिक)"
                className="min-h-[44px]"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="flex gap-3 pt-4">
              <Button variant="outline" className="min-h-[44px] flex-1" onClick={() => setStep("SELECT_TYPE")}>
                <ArrowLeft className="w-4 h-4 mr-2" /> पीछे जाएं
              </Button>
              <Button
                className="min-h-[44px] flex-1 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white"
                onClick={handleDevoteeSubmit}
              >
                आगे बढ़ें <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ── Step 3: Payment ──
  if (step === "PAYMENT") {
    return (
      <div className="flex justify-center py-6 px-4">
        <Card className="w-full max-w-lg border-orange-200">
          <CardHeader>
            <CardTitle className="text-xl text-orange-700">भुगतान</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-center py-3 bg-orange-50 rounded-lg border border-orange-200">
              <p className="text-sm text-muted-foreground">
                {shringarType && shringarTypes[shringarType] ? shringarTypes[shringarType].label : "श्रृंगार बुकिंग राशि"}
              </p>
              <p className="text-2xl font-bold text-orange-700">₹{fmtCurrency(amount)}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {longLabel(selectedDate)} — {slotLabels[selectedSlot]}
              </p>
            </div>

            <div className="space-y-3">
              <Label className="text-base">भुगतान का तरीका</Label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {PAYMENT_METHODS.map((pm) => {
                  const Icon = pm.icon
                  const selected = paymentMethod === pm.key
                  return (
                    <button
                      key={pm.key}
                      type="button"
                      className={`flex flex-col items-center justify-center gap-2 min-h-[80px] rounded-lg border-2 transition-all active:scale-[0.97] ${
                        selected ? pm.color : "border-gray-200 bg-white hover:bg-gray-50 text-gray-700"
                      }`}
                      onClick={() => {
                        setPaymentMethod(pm.key)
                        setPaymentStatus(pm.key === "CASH" ? "PAID" : "PENDING")
                        if (!SHRINGAR_INSTRUMENT_METHODS.includes(pm.key)) {
                          setBankName("")
                          setInstrumentNumber("")
                          setInstrumentDate("")
                        }
                      }}
                    >
                      <Icon className="w-6 h-6" />
                      <span className="font-medium text-sm">{pm.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {paymentMethod === "UPI" && name.trim() && phone.trim() && (
              <Button
                type="button"
                className="w-full min-h-[48px] bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold gap-2"
                onClick={() => setShowQr(true)}
              >
                <QrCode className="w-5 h-5" /> UPI QR से भुगतान कराएं
              </Button>
            )}

            {paymentMethod && paymentMethod !== "CASH" && !isInstrument && (
              <div className="space-y-2">
                <Label>लेनदेन संदर्भ संख्या</Label>
                <Input
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  placeholder="संदर्भ संख्या दें"
                  className="min-h-[44px]"
                />
              </div>
            )}

            {isInstrument && (
              <div className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4">
                <p className="text-sm font-semibold text-gray-700">
                  {paymentMethod === "DD" ? "डिमांड ड्राफ्ट" : "चेक"} विवरण
                </p>
                <div className="space-y-2">
                  <Label>बैंक का नाम <span className="text-destructive">*</span></Label>
                  <Input value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="जैसे: State Bank of India" className="min-h-[44px]" />
                </div>
                <div className="space-y-2">
                  <Label>{paymentMethod === "DD" ? "DD" : "चेक"} नंबर <span className="text-destructive">*</span></Label>
                  <Input value={instrumentNumber} onChange={(e) => setInstrumentNumber(e.target.value)} placeholder={paymentMethod === "DD" ? "DD नंबर दें" : "चेक नंबर दें"} className="min-h-[44px]" />
                </div>
                <div className="space-y-2">
                  <Label>{paymentMethod === "DD" ? "DD" : "चेक"} दिनांक <span className="text-destructive">*</span></Label>
                  <Input type="date" value={instrumentDate} onChange={(e) => setInstrumentDate(e.target.value)} className="min-h-[44px]" />
                </div>
              </div>
            )}

            {paymentMethod && (
              <div className="space-y-3">
                <Label className="text-base">भुगतान की स्थिति</Label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    className={`flex items-center justify-center gap-2 min-h-[52px] rounded-lg border-2 transition-all active:scale-[0.97] ${
                      paymentStatus === "PAID"
                        ? "bg-green-100 border-green-500 text-green-800"
                        : "border-gray-200 bg-white hover:bg-gray-50 text-gray-700"
                    }`}
                    onClick={() => setPaymentStatus("PAID")}
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    <span className="font-medium text-sm">भुगतान सफल</span>
                  </button>
                  <button
                    type="button"
                    className={`flex items-center justify-center gap-2 min-h-[52px] rounded-lg border-2 transition-all active:scale-[0.97] ${
                      paymentStatus === "PENDING"
                        ? "bg-amber-100 border-amber-500 text-amber-800"
                        : "border-gray-200 bg-white hover:bg-gray-50 text-gray-700"
                    }`}
                    onClick={() => setPaymentStatus("PENDING")}
                  >
                    <Clock className="w-5 h-5" />
                    <span className="font-medium text-sm">भुगतान लंबित</span>
                  </button>
                </div>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <Button variant="outline" className="min-h-[48px] flex-1" onClick={() => setStep("DEVOTEE")}>
                <ArrowLeft className="w-4 h-4 mr-2" /> पीछे जाएं
              </Button>
              <Button
                disabled={!paymentMethod || createBooking.isPending}
                className="min-h-[48px] flex-1 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-semibold"
                onClick={handlePaymentSubmit}
              >
                {createBooking.isPending ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> बुकिंग बन रही है...</>
                ) : (
                  "बुकिंग की पुष्टि करें"
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {name.trim() && phone.trim() && (
          <CounterQrPayment
            open={showQr}
            onClose={() => setShowQr(false)}
            onSuccess={async (data) => {
              setShowQr(false)
              setPaymentMethod("UPI")
              setPaymentStatus("PAID")
              setTransactionRef(`QR | ${data.orderId}${data.cfPaymentId ? ` | CF:${data.cfPaymentId}` : ""}`)
              try {
                const booking = await createBooking.mutateAsync({
                  date: selectedDate, slot: selectedSlot,
                  name: name.trim(), phone: phone.replace(/\D/g, ""),
                  email: email.trim() || undefined,
                  paymentMethod: "UPI", paymentStatus: "PAID",
                  transactionRef: `QR | ${data.orderId}`,
                  shringarType: shringarType || undefined,
                })
                setConfirmedBooking(booking)
                setStep("CONFIRMATION")
                toast.success("श्रृंगार बुकिंग सफल!")
              } catch (err: unknown) {
                toast.error(classifyErrorTitle(err), { description: (err as any)?.message || "बुकिंग में त्रुटि" })
              }
            }}
            amount={amount}
            customerName={name.trim()}
            customerPhone={phone.replace(/\D/g, "")}
            customerEmail={email.trim() || undefined}
            source="SHRINGAR"
            note={`श्रृंगार बुकिंग — ${selectedDate} ${selectedSlot}`}
          />
        )}
      </div>
    )
  }

  // ── Step 4: Confirmation ──
  if (step === "CONFIRMATION" && confirmedBooking) {
    return (
      <div className="mx-auto max-w-xl space-y-6 py-4 px-4">
        <div className="flex flex-col items-center space-y-2">
          <div className="animate-bounce">
            <CheckCircle2 className="h-16 w-16 text-green-500" />
          </div>
          <h2 className="text-2xl font-bold text-green-700">श्रृंगार बुकिंग सफल!</h2>
          <p className="text-sm text-muted-foreground">
            {longLabel(confirmedBooking.date)} — {slotLabels[confirmedBooking.slot || ""] || confirmedBooking.slot}
          </p>
        </div>

        <div className="space-y-3">
          <Button variant="outline" className="w-full min-h-[48px] text-base" onClick={handlePrint}>
            <Printer className="mr-2 h-5 w-5" /> रसीद प्रिंट करें
          </Button>
          <Button
            className="w-full min-h-[52px] bg-gradient-to-r from-green-600 to-green-700 text-base text-white hover:from-green-700 hover:to-green-800"
            onClick={handleNewBooking}
          >
            <PlusCircle className="mr-2 h-5 w-5" /> नई श्रृंगार बुकिंग
          </Button>
        </div>
      </div>
    )
  }

  return null
}
