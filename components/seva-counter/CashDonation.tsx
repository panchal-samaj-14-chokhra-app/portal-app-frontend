"use client"

import { useState, useRef } from "react"
import { format } from "date-fns"
import { toast } from "sonner"
import { classifyErrorTitle } from "./ApiErrorCard"
import { useSession } from "next-auth/react"
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Printer,
  Download,
  PlusCircle,
  Loader2,
  Banknote,
  Coins,
  Smartphone,
  CreditCard,
  FileText,
  Landmark,
  QrCode,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { useCreateCashDonation } from "@/data-hooks/mutation-query/useCashDonation"
import CounterQrPayment from "@/components/mandir-admin/CounterQrPayment"
import type { CashDonation as CDType, Denominations, PaymentMethod } from "@/data-hooks/requests/cash-donation"

type Step = "DONOR" | "PURPOSE" | "PAYMENT" | "COUNTING" | "AMOUNT" | "VERIFY" | "RECEIPT"

const PURPOSES: { key: string; label: string }[] = [
  { key: "general", label: "सामान्य दान" },
  { key: "construction", label: "मंदिर निर्माण एवं विकास" },
  { key: "maintenance", label: "मंदिर रखरखाव" },
  { key: "mata_charan", label: "माता रानी के चरणों में समर्पण" },
  { key: "puja", label: "पूजा एवं धार्मिक अनुष्ठान" },
  { key: "navratri", label: "नवरात्रि उत्सव" },
  { key: "bhog", label: "भोग एवं प्रसाद सेवा" },
  { key: "anna_kshetra", label: "अन्न क्षेत्र" },
  { key: "gau_seva", label: "गौ सेवा" },
  { key: "other", label: "अन्य विशेष अवसर" },
]

const PURPOSE_MAP: Record<string, string> = Object.fromEntries(PURPOSES.map((p) => [p.key, p.label]))

const PAYMENT_OPTIONS: { key: PaymentMethod; label: string; sublabel: string; icon: typeof Banknote; color: string; activeColor: string }[] = [
  { key: "CASH", label: "नकद", sublabel: "नोट एवं सिक्के गिनें", icon: Banknote, color: "border-orange-300 text-orange-700 hover:bg-orange-50", activeColor: "bg-orange-500 hover:bg-orange-600 text-white border-orange-500" },
  { key: "UPI", label: "UPI", sublabel: "GPay, PhonePe, Paytm आदि", icon: Smartphone, color: "border-purple-300 text-purple-700 hover:bg-purple-50", activeColor: "bg-purple-600 hover:bg-purple-700 text-white border-purple-600" },
  { key: "POS", label: "POS / कार्ड", sublabel: "कार्ड स्वाइप / POS मशीन", icon: CreditCard, color: "border-blue-300 text-blue-700 hover:bg-blue-50", activeColor: "bg-blue-600 hover:bg-blue-700 text-white border-blue-600" },
  { key: "CHEQUE" as PaymentMethod, label: "चेक", sublabel: "बैंक चेक से दान", icon: FileText, color: "border-teal-300 text-teal-700 hover:bg-teal-50", activeColor: "bg-teal-600 hover:bg-teal-700 text-white border-teal-600" },
  { key: "DD" as PaymentMethod, label: "डिमांड ड्राफ्ट", sublabel: "बैंक DD से दान", icon: Landmark, color: "border-indigo-300 text-indigo-700 hover:bg-indigo-50", activeColor: "bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-600" },
]

const CASH_INSTRUMENT_METHODS = ["CHEQUE", "DD"]

const PAYMENT_LABEL: Record<string, string> = { CASH: "नकद", UPI: "UPI", POS: "POS/कार्ड", CHEQUE: "चेक", DD: "डिमांड ड्राफ्ट" }

const NOTE_DENOMS = [500, 200, 100, 50, 20, 10]
const COIN_DENOMS = [20, 10, 5, 2, 1]

export default function CashDonation() {
  const { data: session } = useSession()
  const [step, setStep] = useState<Step>("DONOR")
  const [donorName, setDonorName] = useState("")
  const [donorPhone, setDonorPhone] = useState("")
  const [donorAddress, setDonorAddress] = useState("")
  const [purpose, setPurpose] = useState("")
  const [customPurpose, setCustomPurpose] = useState("")
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH")
  const [directAmount, setDirectAmount] = useState("")
  const [transactionRef, setTransactionRef] = useState("")
  const [bankName, setBankName] = useState("")
  const [instrumentNumber, setInstrumentNumber] = useState("")
  const [instrumentDate, setInstrumentDate] = useState("")
  const [notes, setNotes] = useState<Record<number, number>>({})
  const [coins, setCoins] = useState<Record<number, number>>({})
  const [generalNote, setGeneralNote] = useState("")
  const [confirmedDonation, setConfirmedDonation] = useState<CDType | null>(null)
  const [showQr, setShowQr] = useState(false)
  const receiptRef = useRef<HTMLDivElement>(null)

  const createDonation = useCreateCashDonation()

  const totalNotes = NOTE_DENOMS.reduce((sum, d) => sum + d * (notes[d] || 0), 0)
  const totalCoins = COIN_DENOMS.reduce((sum, d) => sum + d * (coins[d] || 0), 0)
  const cashTotal = totalNotes + totalCoins
  const noteCount = NOTE_DENOMS.reduce((sum, d) => sum + (notes[d] || 0), 0)
  const coinCount = COIN_DENOMS.reduce((sum, d) => sum + (coins[d] || 0), 0)

  const isInstrument = CASH_INSTRUMENT_METHODS.includes(paymentMethod)
  const grandTotal = paymentMethod === "CASH" ? cashTotal : (parseInt(directAmount, 10) || 0)

  const handleSubmit = async () => {
    if (grandTotal <= 0) return toast.error("दान राशि शून्य से अधिक होनी चाहिए")
    try {
      const payload: any = {
        donorName: donorName.trim(),
        donorPhone: donorPhone.replace(/\D/g, "") || undefined,
        donorAddress: donorAddress.trim() || undefined,
        purpose,
        customPurpose: purpose === "other" ? customPurpose.trim() : undefined,
        paymentMethod,
        note: generalNote.trim() || undefined,
      }

      if (paymentMethod === "CASH") {
        payload.denominations = {
          notes: Object.fromEntries(NOTE_DENOMS.filter((d) => notes[d]).map((d) => [String(d), notes[d]])),
          coins: Object.fromEntries(COIN_DENOMS.filter((d) => coins[d]).map((d) => [String(d), coins[d]])),
        }
      } else if (isInstrument) {
        payload.amount = parseInt(directAmount, 10)
        const type = paymentMethod === "DD" ? "DD" : "चेक"
        payload.transactionRef = `${type} | बैंक: ${bankName.trim()} | नं: ${instrumentNumber.trim()} | दिनांक: ${instrumentDate}`
      } else {
        payload.amount = parseInt(directAmount, 10)
        payload.transactionRef = transactionRef.trim()
      }

      const donation = await createDonation.mutateAsync(payload)
      setConfirmedDonation(donation)
      setStep("RECEIPT")
      toast.success("दान सफलतापूर्वक दर्ज!")
    } catch (err: unknown) {
      toast.error(classifyErrorTitle(err), { description: (err as any)?.message || "दान दर्ज करने में त्रुटि" })
    }
  }

  const handleNewDonation = () => {
    setStep("DONOR")
    setDonorName("")
    setDonorPhone("")
    setDonorAddress("")
    setPurpose("")
    setCustomPurpose("")
    setPaymentMethod("CASH")
    setDirectAmount("")
    setTransactionRef("")
    setBankName("")
    setInstrumentNumber("")
    setInstrumentDate("")
    setNotes({})
    setCoins({})
    setGeneralNote("")
    setConfirmedDonation(null)
  }

  const handlePrint = () => {
    if (!confirmedDonation) return
    const d = confirmedDonation
    const denom = d.denominations || { notes: {}, coins: {} }
    const isCash = d.paymentMethod === "CASH"
    const fmtDate = format(new Date(d.createdAt), "dd/MM/yy hh:mm a")
    const fmtAmt = (n: number) => `₹${n.toLocaleString("hi-IN")}`

    let denomRows = ""
    if (isCash) {
      denomRows += `<div style="font-weight:600;margin-bottom:1mm">नकद विवरण:</div>`
      NOTE_DENOMS.filter(dn => denom.notes?.[dn]).forEach(dn => {
        denomRows += `<div style="display:flex;justify-content:space-between;padding-left:2mm"><span>₹${dn} × ${denom.notes[dn]}</span><span>${fmtAmt(dn * denom.notes[dn])}</span></div>`
      })
      COIN_DENOMS.filter(dn => denom.coins?.[dn]).forEach(dn => {
        denomRows += `<div style="display:flex;justify-content:space-between;padding-left:2mm"><span>₹${dn} सि. × ${denom.coins[dn]}</span><span>${fmtAmt(dn * denom.coins[dn])}</span></div>`
      })
      denomRows += `<div style="display:flex;justify-content:space-between;font-weight:bold;font-size:12px;border-top:1px dashed #000;padding-top:1mm;margin-top:1mm"><span>कुल राशि</span><span>${fmtAmt(d.totalAmount)}</span></div>`
    } else {
      denomRows += `<div style="display:flex;justify-content:space-between;font-weight:bold;font-size:12px"><span>कुल राशि</span><span>${fmtAmt(d.totalAmount)}</span></div>`
      if (d.transactionRef) denomRows += `<div style="font-size:9px;color:#333">Ref: ${d.transactionRef}</div>`
    }

    const printWin = window.open("", "_blank", "width=320,height=500")
    if (!printWin) return
    printWin.document.write(`<html><head><title>दान रसीद</title>
      <style>
        @page { size: 72mm auto; margin: 0; }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: sans-serif; width: 72mm; padding: 2mm 3mm; font-size: 11px; color: #000; line-height: 1.4; }
      </style></head><body>
      <div style="text-align:center;margin-bottom:2mm">
        <div style="font-size:10px">॥ श्री त्रिपुरासुन्दरी नमः ॥</div>
        <div style="font-size:14px;font-weight:bold">श्री त्रिपुरासुन्दरी मंदिर</div>
        <div style="font-size:10px">व्यवस्थापक मण्डल, बांसवाड़ा (राज.)</div>
        <div style="border-top:1px dashed #000;margin:2mm 0"></div>
        <div style="font-weight:bold;font-size:12px">दान रसीद</div>
        <div style="font-size:9px">रसीद: ${d.receiptNumber}</div>
      </div>
      <div>
        <div><b>दाता:</b> ${d.donorName}</div>
        ${d.donorPhone ? `<div><b>मो:</b> ${d.donorPhone}</div>` : ""}
        ${d.donorAddress ? `<div><b>पता:</b> ${d.donorAddress}</div>` : ""}
        <div><b>दिनांक:</b> ${fmtDate}</div>
        <div><b>उपलक्ष्य:</b> ${PURPOSE_MAP[d.purpose] || d.customPurpose || d.purpose}</div>
        <div><b>भुगतान:</b> ${PAYMENT_LABEL[d.paymentMethod] || d.paymentMethod}</div>
      </div>
      <div style="border-top:1px dashed #000;margin:2mm 0"></div>
      ${denomRows}
      ${d.note ? `<div style="border-top:1px dashed #000;margin:2mm 0"></div><div style="font-size:10px"><b>टिप्पणी:</b> ${d.note}</div>` : ""}
      <div style="border-top:1px dashed #000;margin:2mm 0"></div>
      <div style="text-align:center;font-weight:600;font-size:10px">माँ त्रिपुरा सुंदरी के श्रीचरणों में सादर समर्पित</div>
      <div style="text-align:center;font-size:9px;color:#333;margin-top:1mm">
        <div>काउंटर: ${d.staffName || "—"}</div>
        <div>यह कंप्यूटर जनित रसीद है</div>
      </div>
    </body></html>`)
    printWin.document.close()
    setTimeout(() => { printWin.print(); printWin.close() }, 300)
  }

  const handleDownloadPDF = async () => {
    if (!receiptRef.current) return
    try {
      const { default: html2canvas } = await import("html2canvas-pro")
      const { default: jsPDF } = await import("jspdf")
      const canvas = await html2canvas(receiptRef.current, { scale: 3, useCORS: true, backgroundColor: "#ffffff" })
      const imgData = canvas.toDataURL("image/png")
      const pdfW = 72
      const pdfH = canvas.height * pdfW / canvas.width
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: [pdfW, pdfH] })
      pdf.addImage(imgData, "PNG", 0, 0, pdfW, pdfH)
      pdf.save(`daan-${confirmedDonation?.receiptNumber || "receipt"}.pdf`)
    } catch { toast.error("PDF बनाने में त्रुटि") }
  }

  const formatCurrency = (n: number) => `₹${n.toLocaleString("hi-IN")}`

  // ── Step 1: Donor ──
  if (step === "DONOR") {
    return (
      <div className="flex justify-center py-6 px-4">
        <Card className="w-full max-w-lg border-orange-200">
          <CardHeader>
            <CardTitle className="text-xl text-orange-700 flex items-center gap-2">
              <Banknote className="h-6 w-6" /> दाता की जानकारी
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>दाता का नाम <span className="text-destructive">*</span></Label>
              <Input placeholder="पूरा नाम" className="min-h-[44px]" value={donorName} onChange={(e) => setDonorName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>मोबाइल नंबर</Label>
              <Input placeholder="10 अंकों का मोबाइल नं." type="tel" inputMode="tel" className="min-h-[44px]" value={donorPhone} onChange={(e) => setDonorPhone(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>पता (वैकल्पिक)</Label>
              <Input placeholder="पता" className="min-h-[44px]" value={donorAddress} onChange={(e) => setDonorAddress(e.target.value)} />
            </div>
            <Button
              className="w-full min-h-[48px] bg-gradient-to-r from-orange-500 to-orange-600 text-white font-semibold"
              onClick={() => {
                if (!donorName.trim() || donorName.trim().length < 2) return toast.error("दाता का नाम दें (कम से कम 2 अक्षर)")
                setStep("PURPOSE")
              }}
            >
              आगे बढ़ें <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ── Step 2: Purpose ──
  if (step === "PURPOSE") {
    return (
      <div className="flex justify-center py-6 px-4">
        <Card className="w-full max-w-lg border-orange-200">
          <CardHeader>
            <CardTitle className="text-xl text-orange-700">दान किस उपलक्ष्य में?</CardTitle>
            <p className="text-sm text-muted-foreground">{donorName}</p>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 gap-2">
              {PURPOSES.map((p) => (
                <Button
                  key={p.key}
                  variant={purpose === p.key ? "default" : "outline"}
                  className={`min-h-[48px] justify-start text-left ${purpose === p.key ? "bg-orange-500 hover:bg-orange-600 text-white" : ""}`}
                  onClick={() => { setPurpose(p.key); if (p.key !== "other") setCustomPurpose("") }}
                >
                  {p.label}
                </Button>
              ))}
            </div>

            {purpose === "other" && (
              <div className="space-y-1.5 pt-2">
                <Label>विवरण दें <span className="text-destructive">*</span></Label>
                <Input placeholder="दान का उपलक्ष्य लिखें" className="min-h-[44px]" value={customPurpose} onChange={(e) => setCustomPurpose(e.target.value)} />
              </div>
            )}

            <div className="flex gap-3 pt-4">
              <Button variant="outline" className="min-h-[44px] flex-1" onClick={() => setStep("DONOR")}>
                <ArrowLeft className="w-4 h-4 mr-2" /> पीछे
              </Button>
              <Button
                className="min-h-[48px] flex-1 bg-gradient-to-r from-orange-500 to-orange-600 text-white font-semibold"
                onClick={() => {
                  if (!purpose) return toast.error("उपलक्ष्य चुनें")
                  if (purpose === "other" && !customPurpose.trim()) return toast.error("विवरण दें")
                  setStep("PAYMENT")
                }}
              >
                आगे बढ़ें <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ── Step 3: Payment Method ──
  if (step === "PAYMENT") {
    return (
      <div className="flex justify-center py-6 px-4">
        <Card className="w-full max-w-lg border-orange-200">
          <CardHeader>
            <CardTitle className="text-xl text-orange-700">भुगतान का तरीका</CardTitle>
            <p className="text-sm text-muted-foreground">{donorName} — {PURPOSE_MAP[purpose] || customPurpose}</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3">
              {PAYMENT_OPTIONS.map((opt) => {
                const Icon = opt.icon
                const active = paymentMethod === opt.key
                return (
                  <button
                    key={opt.key}
                    className={`flex items-center gap-4 rounded-xl border-2 p-4 min-h-[72px] transition-all ${active ? opt.activeColor : opt.color}`}
                    onClick={() => setPaymentMethod(opt.key)}
                  >
                    <Icon className="h-8 w-8 flex-shrink-0" />
                    <div className="text-left">
                      <p className="text-lg font-bold">{opt.label}</p>
                      <p className={`text-xs ${active ? "text-white/80" : "text-muted-foreground"}`}>{opt.sublabel}</p>
                    </div>
                  </button>
                )
              })}
            </div>

            <div className="flex gap-3 pt-4">
              <Button variant="outline" className="min-h-[44px] flex-1" onClick={() => setStep("PURPOSE")}>
                <ArrowLeft className="w-4 h-4 mr-2" /> पीछे
              </Button>
              <Button
                className="min-h-[48px] flex-1 bg-gradient-to-r from-orange-500 to-orange-600 text-white font-semibold"
                onClick={() => {
                  if (!CASH_INSTRUMENT_METHODS.includes(paymentMethod)) {
                    setBankName("")
                    setInstrumentNumber("")
                    setInstrumentDate("")
                  }
                  setStep(paymentMethod === "CASH" ? "COUNTING" : "AMOUNT")
                }}
              >
                आगे बढ़ें <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ── Step 3a: Cash Counting (only for CASH) ──
  if (step === "COUNTING") {
    return (
      <div className="flex justify-center py-6 px-4">
        <Card className="w-full max-w-2xl border-orange-200">
          <CardHeader>
            <CardTitle className="text-xl text-orange-700 flex items-center gap-2">
              <Banknote className="h-5 w-5" /> नकद गणना
            </CardTitle>
            <p className="text-sm text-muted-foreground">{donorName} — {PURPOSE_MAP[purpose] || customPurpose}</p>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Notes */}
            <div>
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                <Banknote className="h-4 w-4 text-orange-600" /> नोट
              </h3>
              <div className="space-y-2">
                {NOTE_DENOMS.map((d) => {
                  const qty = notes[d] || 0
                  const sub = d * qty
                  return (
                    <div key={d} className="grid grid-cols-[80px_1fr_100px] gap-3 items-center">
                      <Badge variant="outline" className="justify-center min-h-[40px] text-base font-bold border-orange-300 text-orange-700">
                        ₹{d}
                      </Badge>
                      <Input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        placeholder="नोटों की संख्या"
                        className="min-h-[44px]"
                        value={qty || ""}
                        onChange={(e) => setNotes((prev) => ({ ...prev, [d]: parseInt(e.target.value, 10) || 0 }))}
                      />
                      <span className="text-right text-sm font-semibold text-orange-700">
                        {sub > 0 ? formatCurrency(sub) : "—"}
                      </span>
                    </div>
                  )
                })}
                <div className="flex justify-between pt-1 border-t border-orange-200">
                  <span className="text-sm font-medium">नोट कुल ({noteCount} नोट)</span>
                  <span className="text-sm font-bold text-orange-700">{formatCurrency(totalNotes)}</span>
                </div>
              </div>
            </div>

            {/* Coins */}
            <div>
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                <Coins className="h-4 w-4 text-amber-600" /> सिक्के
              </h3>
              <div className="space-y-2">
                {COIN_DENOMS.map((d) => {
                  const qty = coins[d] || 0
                  const sub = d * qty
                  return (
                    <div key={d} className="grid grid-cols-[80px_1fr_100px] gap-3 items-center">
                      <Badge variant="outline" className="justify-center min-h-[40px] text-base font-bold border-amber-300 text-amber-700">
                        ₹{d}
                      </Badge>
                      <Input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        placeholder="सिक्कों की संख्या"
                        className="min-h-[44px]"
                        value={qty || ""}
                        onChange={(e) => setCoins((prev) => ({ ...prev, [d]: parseInt(e.target.value, 10) || 0 }))}
                      />
                      <span className="text-right text-sm font-semibold text-amber-700">
                        {sub > 0 ? formatCurrency(sub) : "—"}
                      </span>
                    </div>
                  )
                })}
                <div className="flex justify-between pt-1 border-t border-amber-200">
                  <span className="text-sm font-medium">सिक्के कुल ({coinCount} सिक्के)</span>
                  <span className="text-sm font-bold text-amber-700">{formatCurrency(totalCoins)}</span>
                </div>
              </div>
            </div>

            {/* Grand Total */}
            <div className="rounded-lg bg-orange-50 border-2 border-orange-300 p-4 text-center">
              <p className="text-sm text-orange-700 mb-1">कुल दान राशि</p>
              <p className="text-3xl font-bold text-orange-800">{formatCurrency(cashTotal)}</p>
              <p className="text-xs text-muted-foreground mt-1">{noteCount} नोट + {coinCount} सिक्के</p>
            </div>

            <div className="flex gap-3 pt-2">
              <Button variant="outline" className="min-h-[44px] flex-1" onClick={() => setStep("PAYMENT")}>
                <ArrowLeft className="w-4 h-4 mr-2" /> पीछे
              </Button>
              <Button
                className="min-h-[48px] flex-1 bg-gradient-to-r from-orange-500 to-orange-600 text-white font-semibold"
                onClick={() => {
                  if (cashTotal <= 0) return toast.error("कम से कम एक नोट/सिक्का दर्ज करें")
                  setStep("VERIFY")
                }}
              >
                आगे बढ़ें <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ── Step 3b: Amount + Reference (for UPI / POS / Cheque / DD) ──
  if (step === "AMOUNT") {
    const isUPI = paymentMethod === "UPI"
    const isCheque = paymentMethod === "CHEQUE"
    const isDD = paymentMethod === "DD"
    const isInstr = isCheque || isDD
    const colorMap: Record<string, { border: string; title: string; summaryBg: string; summaryBorder: string; summaryText: string; btn: string }> = {
      UPI: { border: "border-purple-200", title: "text-purple-700", summaryBg: "bg-purple-50", summaryBorder: "border-purple-300", summaryText: "text-purple-800", btn: "bg-gradient-to-r from-purple-500 to-purple-600" },
      POS: { border: "border-blue-200", title: "text-blue-700", summaryBg: "bg-blue-50", summaryBorder: "border-blue-300", summaryText: "text-blue-800", btn: "bg-gradient-to-r from-blue-500 to-blue-600" },
      CHEQUE: { border: "border-teal-200", title: "text-teal-700", summaryBg: "bg-teal-50", summaryBorder: "border-teal-300", summaryText: "text-teal-800", btn: "bg-gradient-to-r from-teal-500 to-teal-600" },
      DD: { border: "border-indigo-200", title: "text-indigo-700", summaryBg: "bg-indigo-50", summaryBorder: "border-indigo-300", summaryText: "text-indigo-800", btn: "bg-gradient-to-r from-indigo-500 to-indigo-600" },
    }
    const c = colorMap[paymentMethod] || colorMap.POS
    const MethodIcon = isUPI ? Smartphone : isInstr ? (isDD ? Landmark : FileText) : CreditCard
    return (
      <div className="flex justify-center py-6 px-4">
        <Card className={`w-full max-w-lg ${c.border}`}>
          <CardHeader>
            <CardTitle className={`text-xl flex items-center gap-2 ${c.title}`}>
              <MethodIcon className="h-5 w-5" /> {PAYMENT_LABEL[paymentMethod]} से दान
            </CardTitle>
            <p className="text-sm text-muted-foreground">{donorName} — {PURPOSE_MAP[purpose] || customPurpose}</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>दान राशि <span className="text-destructive">*</span></Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-lg font-bold text-gray-500">₹</span>
                <Input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  placeholder="राशि दर्ज करें"
                  className="min-h-[56px] pl-8 text-2xl font-bold"
                  value={directAmount}
                  onChange={(e) => setDirectAmount(e.target.value)}
                />
              </div>
            </div>

            {!isInstr && (
              <div className="space-y-1.5">
                <Label>
                  {isUPI ? "UPI Transaction ID / Reference No." : "POS Receipt No. / Transaction Ref."} <span className="text-destructive">*</span>
                </Label>
                <Input
                  placeholder={isUPI ? "जैसे: 435267891234" : "जैसे: TXN-78901234"}
                  className="min-h-[44px]"
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                />
              </div>
            )}

            {isUPI && (parseInt(directAmount, 10) || 0) > 0 && donorName.trim() && (
              <Button
                type="button"
                className="w-full min-h-[48px] bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold gap-2"
                onClick={() => setShowQr(true)}
              >
                <QrCode className="w-5 h-5" /> UPI QR से भुगतान कराएं
              </Button>
            )}

            {isInstr && (
              <div className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4">
                <p className="text-sm font-semibold text-gray-700">
                  {isDD ? "डिमांड ड्राफ्ट" : "चेक"} विवरण
                </p>
                <div className="space-y-2">
                  <Label>बैंक का नाम <span className="text-destructive">*</span></Label>
                  <Input value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="जैसे: State Bank of India" className="min-h-[44px]" />
                </div>
                <div className="space-y-2">
                  <Label>{isDD ? "DD" : "चेक"} नंबर <span className="text-destructive">*</span></Label>
                  <Input value={instrumentNumber} onChange={(e) => setInstrumentNumber(e.target.value)} placeholder={isDD ? "DD नंबर दें" : "चेक नंबर दें"} className="min-h-[44px]" />
                </div>
                <div className="space-y-2">
                  <Label>{isDD ? "DD" : "चेक"} दिनांक <span className="text-destructive">*</span></Label>
                  <Input type="date" value={instrumentDate} onChange={(e) => setInstrumentDate(e.target.value)} className="min-h-[44px]" />
                </div>
              </div>
            )}

            {(parseInt(directAmount, 10) || 0) > 0 && (
              <div className={`rounded-lg p-4 text-center border-2 ${c.summaryBg} ${c.summaryBorder}`}>
                <p className={`text-sm mb-1 ${c.title}`}>दान राशि ({PAYMENT_LABEL[paymentMethod]})</p>
                <p className={`text-3xl font-bold ${c.summaryText}`}>{formatCurrency(parseInt(directAmount, 10))}</p>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <Button variant="outline" className="min-h-[44px] flex-1" onClick={() => setStep("PAYMENT")}>
                <ArrowLeft className="w-4 h-4 mr-2" /> पीछे
              </Button>
              <Button
                className={`min-h-[48px] flex-1 text-white font-semibold ${c.btn}`}
                onClick={() => {
                  const amt = parseInt(directAmount, 10) || 0
                  if (amt <= 0) return toast.error("दान राशि दर्ज करें")
                  if (!isInstr && !transactionRef.trim()) return toast.error("ट्रांजेक्शन/रेफरेंस नंबर दें")
                  if (isInstr && (!bankName.trim() || !instrumentNumber.trim() || !instrumentDate)) return toast.error("बैंक का नाम, नंबर और दिनांक भरें")
                  setStep("VERIFY")
                }}
              >
                आगे बढ़ें <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {isUPI && donorName.trim() && (
          <CounterQrPayment
            open={showQr}
            onClose={() => setShowQr(false)}
            onSuccess={(data) => {
              setShowQr(false)
              setTransactionRef(`QR | ${data.orderId}${data.cfPaymentId ? ` | CF:${data.cfPaymentId}` : ""}`)
              setStep("VERIFY")
            }}
            amount={parseInt(directAmount, 10) || 0}
            customerName={donorName.trim()}
            customerPhone={donorPhone.replace(/\D/g, "") || "0000000000"}
            source="DONATION"
            note={`काउंटर दान — ${PURPOSE_MAP[purpose] || customPurpose || "सामान्य"}`}
          />
        )}
      </div>
    )
  }

  // ── Step 4: Verify & Submit ──
  if (step === "VERIFY") {
    return (
      <div className="flex justify-center py-6 px-4">
        <Card className="w-full max-w-lg border-orange-200">
          <CardHeader>
            <CardTitle className="text-xl text-orange-700">समीक्षा करें</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Donor summary */}
            <div className="rounded-lg bg-orange-50 p-3 border border-orange-200 space-y-1 text-sm">
              <p><span className="font-semibold">दाता:</span> {donorName}</p>
              {donorPhone && <p><span className="font-semibold">मोबाइल:</span> {donorPhone}</p>}
              {donorAddress && <p><span className="font-semibold">पता:</span> {donorAddress}</p>}
              <p><span className="font-semibold">उपलक्ष्य:</span> {PURPOSE_MAP[purpose] || customPurpose}</p>
              <p><span className="font-semibold">भुगतान:</span> <Badge variant="outline" className="ml-1">{PAYMENT_LABEL[paymentMethod]}</Badge></p>
              <p><span className="font-semibold">काउंटर:</span> {session?.user?.name || "—"}</p>
            </div>

            {/* Payment summary */}
            <div className="rounded-lg border p-3 space-y-2 text-sm">
              {paymentMethod === "CASH" ? (
                <>
                  <p className="font-semibold">नकद विवरण:</p>
                  {NOTE_DENOMS.filter((d) => notes[d]).map((d) => (
                    <div key={d} className="flex justify-between text-sm">
                      <span>₹{d} × {notes[d]}</span>
                      <span className="font-medium">{formatCurrency(d * notes[d])}</span>
                    </div>
                  ))}
                  {totalNotes > 0 && (
                    <div className="flex justify-between border-t pt-1 text-sm font-semibold text-orange-700">
                      <span>नोट कुल ({noteCount})</span>
                      <span>{formatCurrency(totalNotes)}</span>
                    </div>
                  )}
                  {COIN_DENOMS.filter((d) => coins[d]).map((d) => (
                    <div key={d} className="flex justify-between text-sm">
                      <span>₹{d} × {coins[d]}</span>
                      <span className="font-medium">{formatCurrency(d * coins[d])}</span>
                    </div>
                  ))}
                  {totalCoins > 0 && (
                    <div className="flex justify-between border-t pt-1 text-sm font-semibold text-amber-700">
                      <span>सिक्के कुल ({coinCount})</span>
                      <span>{formatCurrency(totalCoins)}</span>
                    </div>
                  )}
                </>
              ) : isInstrument ? (
                <>
                  <p className="font-semibold">{PAYMENT_LABEL[paymentMethod]} विवरण:</p>
                  <p><span className="font-medium">बैंक:</span> {bankName}</p>
                  <p><span className="font-medium">{paymentMethod === "DD" ? "DD" : "चेक"} नं:</span> {instrumentNumber}</p>
                  <p><span className="font-medium">दिनांक:</span> {instrumentDate}</p>
                </>
              ) : (
                <>
                  <p className="font-semibold">{PAYMENT_LABEL[paymentMethod]} विवरण:</p>
                  <p><span className="font-medium">Reference:</span> {transactionRef}</p>
                </>
              )}
              <div className="flex justify-between border-t-2 border-orange-300 pt-2 text-base font-bold text-orange-800">
                <span>कुल दान राशि</span>
                <span>{formatCurrency(grandTotal)}</span>
              </div>
            </div>

            {/* Optional note */}
            <div className="space-y-1.5">
              <Label className="text-xs">टिप्पणी (वैकल्पिक)</Label>
              <Textarea placeholder="कोई विशेष टिप्पणी..." className="min-h-[44px]" value={generalNote} onChange={(e) => setGeneralNote(e.target.value)} />
            </div>

            <div className="flex gap-3 pt-4">
              <Button variant="outline" className="min-h-[44px] flex-1" onClick={() => setStep(paymentMethod === "CASH" ? "COUNTING" : "AMOUNT")}>
                <ArrowLeft className="w-4 h-4 mr-2" /> पीछे
              </Button>
              <Button
                disabled={createDonation.isPending}
                className="min-h-[48px] flex-1 bg-gradient-to-r from-orange-500 to-orange-600 text-white font-semibold"
                onClick={handleSubmit}
              >
                {createDonation.isPending ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> दर्ज हो रहा है...</>
                ) : (
                  "दान दर्ज करें"
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ── Step 5: Receipt ──
  if (step === "RECEIPT" && confirmedDonation) {
    const d = confirmedDonation
    const denom = d.denominations || { notes: {}, coins: {} }
    const isCash = d.paymentMethod === "CASH"
    return (
      <>
<div className="mx-auto max-w-xl space-y-6 py-4 px-4">
          <div className="flex flex-col items-center space-y-2 print:hidden">
            <div className="animate-bounce">
              <CheckCircle2 className="h-16 w-16 text-green-500" />
            </div>
            <h2 className="text-2xl font-bold text-orange-700">दान सफलतापूर्वक दर्ज!</h2>
          </div>

          {/* Receipt */}
          <div ref={receiptRef} className="cash-receipt mx-auto bg-white px-4 py-3 text-xs" style={{ maxWidth: "72mm" }}>
            <div className="mb-2 text-center">
              <p className="text-[10px] text-orange-700">॥ श्री त्रिपुरासुन्दरी नमः ॥</p>
              <h2 className="text-sm font-bold leading-tight">श्री त्रिपुरासुन्दरी मंदिर</h2>
              <p className="text-[10px] text-gray-600">व्यवस्थापक मण्डल, बांसवाड़ा (राज.)</p>
              <div className="mt-1 border-t border-dashed border-gray-400" />
              <p className="mt-1 text-xs font-semibold text-orange-700">दान रसीद</p>
              <p className="text-[10px] text-gray-500">रसीद: {d.receiptNumber}</p>
            </div>

            <div className="space-y-0.5 text-[11px]">
              <p><span className="font-semibold">दाता:</span> {d.donorName}</p>
              {d.donorPhone && <p><span className="font-semibold">मो:</span> {d.donorPhone}</p>}
              {d.donorAddress && <p><span className="font-semibold">पता:</span> {d.donorAddress}</p>}
              <p><span className="font-semibold">दिनांक:</span> {format(new Date(d.createdAt), "dd/MM/yy hh:mm a")}</p>
              <p><span className="font-semibold">उपलक्ष्य:</span> {PURPOSE_MAP[d.purpose] || d.customPurpose || d.purpose}</p>
              <p><span className="font-semibold">भुगतान:</span> {PAYMENT_LABEL[d.paymentMethod] || d.paymentMethod}</p>
            </div>

            <div className="my-1 border-t border-dashed border-gray-400" />

            {isCash ? (
              <div className="space-y-0.5 text-[11px]">
                <p className="font-semibold text-[10px]">नकद विवरण:</p>
                {NOTE_DENOMS.filter((dn) => denom.notes?.[dn]).map((dn) => (
                  <div key={dn} className="flex justify-between ml-1">
                    <span>₹{dn} × {denom.notes[dn]}</span>
                    <span>{formatCurrency(dn * denom.notes[dn])}</span>
                  </div>
                ))}
                {COIN_DENOMS.filter((dn) => denom.coins?.[dn]).map((dn) => (
                  <div key={dn} className="flex justify-between ml-1">
                    <span>₹{dn} सि. × {denom.coins[dn]}</span>
                    <span>{formatCurrency(dn * denom.coins[dn])}</span>
                  </div>
                ))}
                <div className="flex justify-between font-bold border-t border-dashed border-gray-300 pt-0.5 mt-0.5 text-xs">
                  <span>कुल राशि</span>
                  <span>{formatCurrency(d.totalAmount)}</span>
                </div>
              </div>
            ) : (
              <div className="space-y-0.5 text-[11px]">
                <div className="flex justify-between font-bold text-xs">
                  <span>कुल राशि</span>
                  <span>{formatCurrency(d.totalAmount)}</span>
                </div>
                {d.transactionRef && (
                  <p className="text-[10px] text-gray-600">Ref: {d.transactionRef}</p>
                )}
              </div>
            )}

            {d.note && (
              <>
                <div className="my-1 border-t border-dashed border-gray-400" />
                <p className="text-[10px]"><span className="font-semibold">टिप्पणी:</span> {d.note}</p>
              </>
            )}

            <div className="my-2 border-t border-dashed border-gray-400" />
            <p className="text-center text-[10px] font-semibold text-orange-700">
              माँ त्रिपुरा सुंदरी के श्रीचरणों में सादर समर्पित
            </p>

            <div className="mt-1.5 text-center text-[9px] text-gray-500 space-y-0.5">
              <p>काउंटर: {d.staffName || "—"}</p>
              <p>यह कंप्यूटर जनित रसीद है</p>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-3 print:hidden">
            <Button variant="outline" className="w-full min-h-[48px] text-base" onClick={handlePrint}>
              <Printer className="mr-2 h-5 w-5" /> रसीद प्रिंट करें
            </Button>
            <Button variant="outline" className="w-full min-h-[48px] text-base" onClick={handleDownloadPDF}>
              <Download className="mr-2 h-5 w-5" /> PDF डाउनलोड करें
            </Button>
            <Button
              className="w-full min-h-[52px] bg-gradient-to-r from-orange-500 to-orange-600 text-base text-white hover:from-orange-600 hover:to-orange-700"
              onClick={handleNewDonation}
            >
              <PlusCircle className="mr-2 h-5 w-5" /> नया दान दर्ज करें
            </Button>
          </div>
        </div>
      </>
    )
  }

  return null
}
