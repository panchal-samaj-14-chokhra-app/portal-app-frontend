"use client"

import { useState, useRef } from "react"
import { format, addDays, isBefore, parseISO } from "date-fns"
import { toast } from "sonner"
import {
  CalendarDays,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Printer,
  Download,
  PlusCircle,
  Banknote,
  Smartphone,
  CreditCard,
  MoreHorizontal,
  Loader2,
  Clock,
  Sun,
  Sunset,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  useShringarAvailability,
  useCreateShringarBooking,
} from "@/data-hooks/mutation-query/useShringarCounter"
import type { ShringarCounterResponse } from "@/data-hooks/requests/shringar-counter"

const fmtCurrency = (n: number) => new Intl.NumberFormat("hi-IN").format(n)

type Step = "SELECT_DATE" | "DEVOTEE" | "PAYMENT" | "CONFIRMATION"

const SLOT_ICONS: Record<string, typeof Sun> = {
  pratah: Sun,
  madhyantar: Sunset,
}

const PAYMENT_METHODS = [
  { key: "CASH", label: "नकद", icon: Banknote, color: "bg-green-100 border-green-500 text-green-800" },
  { key: "UPI", label: "UPI", icon: Smartphone, color: "bg-blue-100 border-blue-500 text-blue-800" },
  { key: "POS_CARD", label: "POS कार्ड", icon: CreditCard, color: "bg-purple-100 border-purple-500 text-purple-800" },
  { key: "OTHER", label: "अन्य", icon: MoreHorizontal, color: "bg-gray-200 border-gray-500 text-gray-800" },
] as const

export default function ShringarBooking() {
  const { data: info, isLoading } = useShringarAvailability()
  const createBooking = useCreateShringarBooking()

  const [step, setStep] = useState<Step>("SELECT_DATE")
  const [selectedDate, setSelectedDate] = useState("")
  const [selectedSlot, setSelectedSlot] = useState("")
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [paymentMethod, setPaymentMethod] = useState("")
  const [paymentStatus, setPaymentStatus] = useState("")
  const [transactionRef, setTransactionRef] = useState("")
  const [confirmedBooking, setConfirmedBooking] = useState<ShringarCounterResponse | null>(null)
  const receiptRef = useRef<HTMLDivElement>(null)

  const amount = info?.amount || 2100
  const slotLabels = info?.slotLabels || { pratah: "प्रातः दर्शन श्रृंगार", madhyantar: "मध्यान्तर श्रृंगार" }

  const isSlotAvailable = (date: string, slot: string) => {
    if (!info?.data?.booked) return true
    const booked = info.data.booked[date]
    if (!booked) return true
    return !booked.includes(slot)
  }

  const generateDates = () => {
    if (!info?.data) return []
    const dates: { date: string; pratah: boolean; madhyantar: boolean }[] = []
    const from = parseISO(info.data.from)
    const to = parseISO(info.data.to)
    let current = addDays(from, 1)
    while (!isBefore(to, current)) {
      const dateStr = format(current, "yyyy-MM-dd")
      dates.push({
        date: dateStr,
        pratah: isSlotAvailable(dateStr, "pratah"),
        madhyantar: isSlotAvailable(dateStr, "madhyantar"),
      })
      current = addDays(current, 1)
    }
    return dates
  }

  const handleDateSlotSelect = (date: string, slot: string) => {
    setSelectedDate(date)
    setSelectedSlot(slot)
    setStep("DEVOTEE")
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

  const handlePaymentSubmit = async () => {
    if (!paymentMethod) {
      toast.error("भुगतान का तरीका चुनें")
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
        transactionRef: transactionRef || undefined,
      })
      setConfirmedBooking(booking)
      setStep("CONFIRMATION")
      toast.success("श्रृंगार बुकिंग सफल!")
    } catch (err: any) {
      toast.error(err.message || "बुकिंग में त्रुटि हुई")
    }
  }

  const handleNewBooking = () => {
    setStep("SELECT_DATE")
    setSelectedDate("")
    setSelectedSlot("")
    setName("")
    setPhone("")
    setEmail("")
    setPaymentMethod("")
    setPaymentStatus("")
    setTransactionRef("")
    setConfirmedBooking(null)
  }

  const handlePrint = () => window.print()

  const handleDownloadPDF = async () => {
    if (!receiptRef.current) return
    try {
      const html2canvas = (await import("html2canvas-pro")).default
      const jsPDF = (await import("jspdf")).default
      const canvas = await html2canvas(receiptRef.current, { scale: 2, useCORS: true, backgroundColor: "#ffffff" })
      const imgWidth = 210
      const imgHeight = (canvas.height * imgWidth) / canvas.width
      const pdf = new jsPDF("p", "mm", "a4")
      pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, imgWidth, imgHeight)
      pdf.save(`shringar-${selectedDate}-${selectedSlot}.pdf`)
    } catch (err) {
      console.error("PDF generation failed:", err)
    }
  }

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
      </div>
    )
  }

  // ── Step 1: Select Date & Slot ──
  if (step === "SELECT_DATE") {
    const dates = generateDates()
    return (
      <div className="p-4 sm:p-6 space-y-4">
        <div className="flex items-center gap-3">
          <CalendarDays className="h-6 w-6 text-orange-600" />
          <h1 className="text-2xl font-bold">श्रृंगार बुकिंग</h1>
          <Badge className="bg-orange-100 text-orange-700">₹{fmtCurrency(amount)}</Badge>
        </div>
        <p className="text-muted-foreground">तिथि और स्लॉट चुनें</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {dates.map((d) => {
            const dateObj = parseISO(d.date)
            const dateLabel = format(dateObj, "dd MMM yyyy")
            const dayLabel = format(dateObj, "EEEE")
            const anyAvailable = d.pratah || d.madhyantar

            return (
              <Card
                key={d.date}
                className={`${!anyAvailable ? "opacity-50" : ""}`}
              >
                <CardContent className="p-3 space-y-2">
                  <div>
                    <p className="font-semibold text-sm">{dateLabel}</p>
                    <p className="text-xs text-muted-foreground">{dayLabel}</p>
                  </div>
                  <div className="space-y-1.5">
                    {(["pratah", "madhyantar"] as const).map((slot) => {
                      const available = slot === "pratah" ? d.pratah : d.madhyantar
                      const Icon = SLOT_ICONS[slot] || Sun
                      return (
                        <Button
                          key={slot}
                          variant={available ? "outline" : "ghost"}
                          size="sm"
                          disabled={!available}
                          className={`w-full min-h-[44px] justify-start gap-2 ${
                            available
                              ? "hover:bg-orange-50 hover:border-orange-300"
                              : "line-through text-muted-foreground"
                          }`}
                          onClick={() => handleDateSlotSelect(d.date, slot)}
                        >
                          <Icon className="h-4 w-4" />
                          <span className="text-xs">{slotLabels[slot]}</span>
                          {available ? (
                            <Badge variant="secondary" className="ml-auto bg-green-100 text-green-700 text-[10px]">
                              उपलब्ध
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="ml-auto bg-red-100 text-red-700 text-[10px]">
                              बुक
                            </Badge>
                          )}
                        </Button>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {dates.length === 0 && (
          <div className="text-center py-10 text-muted-foreground">
            कोई उपलब्ध तिथि नहीं मिली
          </div>
        )}
      </div>
    )
  }

  // ── Step 2: Devotee Details ──
  if (step === "DEVOTEE") {
    return (
      <div className="flex justify-center py-6 px-4">
        <Card className="w-full max-w-lg">
          <CardHeader>
            <CardTitle className="text-xl text-orange-700">भक्त की जानकारी</CardTitle>
            <div className="flex gap-2 mt-2">
              <Badge className="bg-orange-100 text-orange-700">
                {format(parseISO(selectedDate), "dd MMM yyyy")}
              </Badge>
              <Badge className="bg-blue-100 text-blue-700">
                {slotLabels[selectedSlot]}
              </Badge>
              <Badge className="bg-green-100 text-green-700">₹{fmtCurrency(amount)}</Badge>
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
              <Button variant="outline" className="min-h-[44px] flex-1" onClick={() => setStep("SELECT_DATE")}>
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
        <Card className="w-full max-w-lg">
          <CardHeader>
            <CardTitle className="text-xl text-orange-700">भुगतान</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-center py-3 bg-orange-50 rounded-lg">
              <p className="text-sm text-muted-foreground">श्रृंगार बुकिंग राशि</p>
              <p className="text-2xl font-bold text-orange-700">₹{fmtCurrency(amount)}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {format(parseISO(selectedDate), "dd MMM yyyy")} — {slotLabels[selectedSlot]}
              </p>
            </div>

            <div className="space-y-3">
              <Label className="text-base">भुगतान का तरीका</Label>
              <div className="grid grid-cols-2 gap-3">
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
                      }}
                    >
                      <Icon className="w-6 h-6" />
                      <span className="font-medium text-sm">{pm.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {paymentMethod && paymentMethod !== "CASH" && (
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
      </div>
    )
  }

  // ── Step 4: Confirmation ──
  if (step === "CONFIRMATION" && confirmedBooking) {
    const PAYMENT_LABELS: Record<string, string> = { CASH: "नकद", UPI: "UPI", POS_CARD: "कार्ड", OTHER: "अन्य" }
    return (
      <>
        <style>{`
          @media print {
            body * { visibility: hidden !important; }
            .shringar-receipt, .shringar-receipt * { visibility: visible !important; }
            .shringar-receipt { position: absolute; left: 0; top: 0; width: 100%; }
          }
        `}</style>

        <div className="mx-auto max-w-xl space-y-6 py-4 px-4 print:hidden">
          <div className="flex flex-col items-center space-y-2">
            <div className="animate-bounce">
              <CheckCircle2 className="h-16 w-16 text-green-500" />
            </div>
            <h2 className="text-2xl font-bold text-green-700">श्रृंगार बुकिंग सफल!</h2>
          </div>

          {/* Receipt */}
          <div
            ref={receiptRef}
            className="shringar-receipt mx-auto max-w-[400px] border border-gray-300 bg-white p-6 text-sm"
          >
            <div className="mb-3 text-center">
              <p className="text-sm text-orange-700">॥ श्री त्रिपुरासुन्दरी नमः ॥</p>
              <h2 className="text-xl font-bold">श्री त्रिपुरासुन्दरी मंदिर</h2>
              <p className="text-sm text-gray-600">व्यवस्थापक मण्डल, बांसवाड़ा (राज.)</p>
              <div className="mt-2 border-t border-dashed border-gray-400" />
              <p className="mt-2 font-semibold text-orange-700">श्रृंगार बुकिंग रसीद</p>
            </div>

            <div className="space-y-1 text-sm">
              <p><span className="font-semibold">तिथि:</span> {format(parseISO(confirmedBooking.date), "dd/MM/yyyy")}</p>
              <p><span className="font-semibold">स्लॉट:</span> {slotLabels[confirmedBooking.slot || ""] || confirmedBooking.slot}</p>
              <p><span className="font-semibold">भक्त:</span> {confirmedBooking.name}</p>
              <p><span className="font-semibold">मोबाइल:</span> {confirmedBooking.phone}</p>
              {confirmedBooking.email && <p><span className="font-semibold">ईमेल:</span> {confirmedBooking.email}</p>}
            </div>

            <div className="my-2 border-t border-dashed border-gray-400" />

            <div className="space-y-1 text-sm">
              <p><span className="font-semibold">राशि:</span> <span className="font-bold">₹{fmtCurrency(confirmedBooking.amount || amount)}</span></p>
              <p><span className="font-semibold">भुगतान:</span> {PAYMENT_LABELS[confirmedBooking.paymentMethod || ""] || confirmedBooking.paymentMethod || "—"}</p>
              <p>
                <span className="font-semibold">स्थिति:</span>{" "}
                <span className={confirmedBooking.paymentStatus === "PAID" ? "text-green-700 font-semibold" : "text-amber-700 font-semibold"}>
                  {confirmedBooking.paymentStatus === "PAID" ? "सफल" : "लंबित"}
                </span>
              </p>
              {transactionRef && <p><span className="font-semibold">संदर्भ:</span> {transactionRef}</p>}
            </div>

            <div className="my-2 border-t border-dashed border-gray-400" />
            <div className="text-center text-xs text-gray-500 space-y-0.5">
              <p>काउंटर: {confirmedBooking.staffName || "—"}</p>
              <p>{format(new Date(confirmedBooking.createdAt), "dd/MM/yyyy hh:mm a")}</p>
              <p>यह कंप्यूटर जनित रसीद है</p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            <Button variant="outline" className="w-full min-h-[48px] text-base" onClick={handlePrint}>
              <Printer className="mr-2 h-5 w-5" /> रसीद प्रिंट करें
            </Button>
            <Button variant="outline" className="w-full min-h-[48px] text-base" onClick={handleDownloadPDF}>
              <Download className="mr-2 h-5 w-5" /> PDF डाउनलोड करें
            </Button>
            <Button
              className="w-full min-h-[52px] bg-gradient-to-r from-green-600 to-green-700 text-base text-white hover:from-green-700 hover:to-green-800"
              onClick={handleNewBooking}
            >
              <PlusCircle className="mr-2 h-5 w-5" /> नई श्रृंगार बुकिंग
            </Button>
          </div>
        </div>
      </>
    )
  }

  return null
}
