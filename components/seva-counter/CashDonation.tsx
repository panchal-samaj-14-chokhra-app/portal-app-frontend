"use client"

import { useState, useRef } from "react"
import { format } from "date-fns"
import { toast } from "sonner"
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
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useCreateCashDonation } from "@/data-hooks/mutation-query/useCashDonation"
import type { CashDonation as CDType, Denominations } from "@/data-hooks/requests/cash-donation"

type Step = "DONOR" | "PURPOSE" | "COUNTING" | "VERIFY" | "RECEIPT"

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

const NOTE_DENOMS = [500, 200, 100, 50, 20, 10]
const COIN_DENOMS = [20, 10, 5, 2, 1]

export default function CashDonation() {
  const [step, setStep] = useState<Step>("DONOR")
  const [donorName, setDonorName] = useState("")
  const [donorPhone, setDonorPhone] = useState("")
  const [donorAddress, setDonorAddress] = useState("")
  const [donationDate, setDonationDate] = useState(format(new Date(), "yyyy-MM-dd"))
  const [purpose, setPurpose] = useState("")
  const [customPurpose, setCustomPurpose] = useState("")
  const [notes, setNotes] = useState<Record<number, number>>({})
  const [coins, setCoins] = useState<Record<number, number>>({})
  const [countedBy, setCountedBy] = useState("")
  const [verifiedBy, setVerifiedBy] = useState("")
  const [generalNote, setGeneralNote] = useState("")
  const [confirmedDonation, setConfirmedDonation] = useState<CDType | null>(null)
  const receiptRef = useRef<HTMLDivElement>(null)

  const createDonation = useCreateCashDonation()

  const totalNotes = NOTE_DENOMS.reduce((sum, d) => sum + d * (notes[d] || 0), 0)
  const totalCoins = COIN_DENOMS.reduce((sum, d) => sum + d * (coins[d] || 0), 0)
  const grandTotal = totalNotes + totalCoins
  const noteCount = NOTE_DENOMS.reduce((sum, d) => sum + (notes[d] || 0), 0)
  const coinCount = COIN_DENOMS.reduce((sum, d) => sum + (coins[d] || 0), 0)

  const handleSubmit = async () => {
    if (grandTotal <= 0) return toast.error("दान राशि शून्य से अधिक होनी चाहिए")
    try {
      const denominations: Denominations = {
        notes: Object.fromEntries(NOTE_DENOMS.filter((d) => notes[d]).map((d) => [String(d), notes[d]])),
        coins: Object.fromEntries(COIN_DENOMS.filter((d) => coins[d]).map((d) => [String(d), coins[d]])),
      }
      const donation = await createDonation.mutateAsync({
        donorName: donorName.trim(),
        donorPhone: donorPhone.replace(/\D/g, "") || undefined,
        donorAddress: donorAddress.trim() || undefined,
        donationDate,
        purpose,
        customPurpose: purpose === "other" ? customPurpose.trim() : undefined,
        denominations,
        countedBy: countedBy.trim() || undefined,
        verifiedBy: verifiedBy.trim() || undefined,
        note: generalNote.trim() || undefined,
      })
      setConfirmedDonation(donation)
      setStep("RECEIPT")
      toast.success("नकद दान सफलतापूर्वक दर्ज!")
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err.message || "दान दर्ज करने में त्रुटि")
    }
  }

  const handleNewDonation = () => {
    setStep("DONOR")
    setDonorName("")
    setDonorPhone("")
    setDonorAddress("")
    setDonationDate(format(new Date(), "yyyy-MM-dd"))
    setPurpose("")
    setCustomPurpose("")
    setNotes({})
    setCoins({})
    setCountedBy("")
    setVerifiedBy("")
    setGeneralNote("")
    setConfirmedDonation(null)
  }

  const handlePrint = () => window.print()

  const handleDownloadPDF = async () => {
    if (!receiptRef.current) return
    try {
      const { default: html2canvas } = await import("html2canvas-pro")
      const { default: jsPDF } = await import("jspdf")
      const canvas = await html2canvas(receiptRef.current, { scale: 2, useCORS: true })
      const imgData = canvas.toDataURL("image/png")
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: [80, canvas.height * 80 / canvas.width] })
      pdf.addImage(imgData, "PNG", 0, 0, 80, canvas.height * 80 / canvas.width)
      pdf.save(`nakad-daan-${confirmedDonation?.receiptNumber || "receipt"}.pdf`)
    } catch { toast.error("PDF बनाने में त्रुटि") }
  }

  const formatCurrency = (n: number) => `₹${n.toLocaleString("hi-IN")}`

  // ── Step 1: Donor ──
  if (step === "DONOR") {
    return (
      <div className="flex justify-center py-6 px-4">
        <Card className="w-full max-w-lg border-green-200">
          <CardHeader>
            <CardTitle className="text-xl text-green-700 flex items-center gap-2">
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
            <div className="space-y-1.5">
              <Label>दान दिनांक</Label>
              <Input type="date" className="min-h-[44px]" value={donationDate} onChange={(e) => setDonationDate(e.target.value)} />
            </div>
            <Button
              className="w-full min-h-[48px] bg-gradient-to-r from-green-500 to-green-600 text-white font-semibold"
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
        <Card className="w-full max-w-lg border-green-200">
          <CardHeader>
            <CardTitle className="text-xl text-green-700">दान किस उपलक्ष्य में?</CardTitle>
            <p className="text-sm text-muted-foreground">{donorName}</p>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 gap-2">
              {PURPOSES.map((p) => (
                <Button
                  key={p.key}
                  variant={purpose === p.key ? "default" : "outline"}
                  className={`min-h-[48px] justify-start text-left ${purpose === p.key ? "bg-green-600 hover:bg-green-700 text-white" : ""}`}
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
                className="min-h-[48px] flex-1 bg-gradient-to-r from-green-500 to-green-600 text-white font-semibold"
                onClick={() => {
                  if (!purpose) return toast.error("उपलक्ष्य चुनें")
                  if (purpose === "other" && !customPurpose.trim()) return toast.error("विवरण दें")
                  setStep("COUNTING")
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

  // ── Step 3: Cash Counting ──
  if (step === "COUNTING") {
    return (
      <div className="flex justify-center py-6 px-4">
        <Card className="w-full max-w-2xl border-green-200">
          <CardHeader>
            <CardTitle className="text-xl text-green-700 flex items-center gap-2">
              <Banknote className="h-5 w-5" /> नकद गणना
            </CardTitle>
            <p className="text-sm text-muted-foreground">{donorName} — {PURPOSE_MAP[purpose] || customPurpose}</p>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Notes */}
            <div>
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                <Banknote className="h-4 w-4 text-green-600" /> नोट
              </h3>
              <div className="space-y-2">
                {NOTE_DENOMS.map((d) => {
                  const qty = notes[d] || 0
                  const sub = d * qty
                  return (
                    <div key={d} className="grid grid-cols-[80px_1fr_100px] gap-3 items-center">
                      <Badge variant="outline" className="justify-center min-h-[40px] text-base font-bold border-green-300 text-green-700">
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
                      <span className="text-right text-sm font-semibold text-green-700">
                        {sub > 0 ? formatCurrency(sub) : "—"}
                      </span>
                    </div>
                  )
                })}
                <div className="flex justify-between pt-1 border-t border-green-200">
                  <span className="text-sm font-medium">नोट कुल ({noteCount} नोट)</span>
                  <span className="text-sm font-bold text-green-700">{formatCurrency(totalNotes)}</span>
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
            <div className="rounded-lg bg-green-50 border-2 border-green-300 p-4 text-center">
              <p className="text-sm text-green-700 mb-1">कुल दान राशि</p>
              <p className="text-3xl font-bold text-green-800">{formatCurrency(grandTotal)}</p>
              <p className="text-xs text-muted-foreground mt-1">{noteCount} नोट + {coinCount} सिक्के</p>
            </div>

            <div className="flex gap-3 pt-2">
              <Button variant="outline" className="min-h-[44px] flex-1" onClick={() => setStep("PURPOSE")}>
                <ArrowLeft className="w-4 h-4 mr-2" /> पीछे
              </Button>
              <Button
                className="min-h-[48px] flex-1 bg-gradient-to-r from-green-500 to-green-600 text-white font-semibold"
                onClick={() => {
                  if (grandTotal <= 0) return toast.error("कम से कम एक नोट/सिक्का दर्ज करें")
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

  // ── Step 4: Verify & Submit ──
  if (step === "VERIFY") {
    return (
      <div className="flex justify-center py-6 px-4">
        <Card className="w-full max-w-lg border-green-200">
          <CardHeader>
            <CardTitle className="text-xl text-green-700">समीक्षा एवं सत्यापन</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Donor summary */}
            <div className="rounded-lg bg-green-50 p-3 border border-green-200 space-y-1 text-sm">
              <p><span className="font-semibold">दाता:</span> {donorName}</p>
              {donorPhone && <p><span className="font-semibold">मोबाइल:</span> {donorPhone}</p>}
              {donorAddress && <p><span className="font-semibold">पता:</span> {donorAddress}</p>}
              <p><span className="font-semibold">दिनांक:</span> {format(new Date(donationDate), "dd/MM/yyyy")}</p>
              <p><span className="font-semibold">उपलक्ष्य:</span> {PURPOSE_MAP[purpose] || customPurpose}</p>
            </div>

            {/* Cash summary */}
            <div className="rounded-lg border p-3 space-y-2 text-sm">
              <p className="font-semibold">नकद विवरण:</p>
              {NOTE_DENOMS.filter((d) => notes[d]).map((d) => (
                <div key={d} className="flex justify-between text-sm">
                  <span>₹{d} × {notes[d]}</span>
                  <span className="font-medium">{formatCurrency(d * notes[d])}</span>
                </div>
              ))}
              {totalNotes > 0 && (
                <div className="flex justify-between border-t pt-1 text-sm font-semibold text-green-700">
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
              <div className="flex justify-between border-t-2 border-green-300 pt-2 text-base font-bold text-green-800">
                <span>कुल दान राशि</span>
                <span>{formatCurrency(grandTotal)}</span>
              </div>
            </div>

            {/* Verification fields */}
            <div className="space-y-3 border-t pt-3">
              <p className="font-semibold text-sm text-green-700">सत्यापन</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">गणना किसने की (Counted By)</Label>
                  <Input placeholder="नाम" className="min-h-[44px]" value={countedBy} onChange={(e) => setCountedBy(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">सत्यापनकर्ता (Verified By)</Label>
                  <Input placeholder="नाम" className="min-h-[44px]" value={verifiedBy} onChange={(e) => setVerifiedBy(e.target.value)} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">टिप्पणी (वैकल्पिक)</Label>
                <Textarea placeholder="कोई विशेष टिप्पणी..." className="min-h-[44px]" value={generalNote} onChange={(e) => setGeneralNote(e.target.value)} />
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <Button variant="outline" className="min-h-[44px] flex-1" onClick={() => setStep("COUNTING")}>
                <ArrowLeft className="w-4 h-4 mr-2" /> पीछे
              </Button>
              <Button
                disabled={createDonation.isPending}
                className="min-h-[48px] flex-1 bg-gradient-to-r from-green-600 to-green-700 text-white font-semibold"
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
    return (
      <>
        <style>{`
          @media print {
            body * { visibility: hidden !important; }
            .cash-receipt, .cash-receipt * { visibility: visible !important; }
            .cash-receipt { position: absolute; left: 0; top: 0; width: 100%; }
          }
        `}</style>

        <div className="mx-auto max-w-xl space-y-6 py-4 px-4 print:hidden">
          <div className="flex flex-col items-center space-y-2">
            <div className="animate-bounce">
              <CheckCircle2 className="h-16 w-16 text-green-500" />
            </div>
            <h2 className="text-2xl font-bold text-green-700">नकद दान सफलतापूर्वक दर्ज!</h2>
          </div>

          {/* Receipt */}
          <div ref={receiptRef} className="cash-receipt mx-auto max-w-[400px] border border-gray-300 bg-white p-6 text-sm">
            <div className="mb-3 text-center">
              <p className="text-sm text-green-700">॥ श्री त्रिपुरासुन्दरी नमः ॥</p>
              <h2 className="text-xl font-bold">श्री त्रिपुरासुन्दरी मंदिर</h2>
              <p className="text-sm text-gray-600">व्यवस्थापक मण्डल, बांसवाड़ा (राज.)</p>
              <div className="mt-2 border-t border-dashed border-gray-400" />
              <p className="mt-2 font-semibold text-green-700">नकद दान रसीद</p>
              <p className="text-xs text-gray-500">रसीद संख्या: {d.receiptNumber}</p>
            </div>

            <div className="space-y-1 text-sm">
              <p><span className="font-semibold">दाता:</span> {d.donorName}</p>
              {d.donorPhone && <p><span className="font-semibold">मोबाइल:</span> {d.donorPhone}</p>}
              {d.donorAddress && <p><span className="font-semibold">पता:</span> {d.donorAddress}</p>}
              <p><span className="font-semibold">दिनांक:</span> {format(new Date(d.donationDate), "dd/MM/yyyy")}</p>
              <p><span className="font-semibold">उपलक्ष्य:</span> {PURPOSE_MAP[d.purpose] || d.customPurpose || d.purpose}</p>
            </div>

            <div className="my-2 border-t border-dashed border-gray-400" />

            <div className="space-y-1 text-sm">
              <p className="font-semibold">नकद विवरण:</p>
              {NOTE_DENOMS.filter((dn) => denom.notes?.[dn]).map((dn) => (
                <div key={dn} className="flex justify-between ml-2">
                  <span>₹{dn} × {denom.notes[dn]}</span>
                  <span>{formatCurrency(dn * denom.notes[dn])}</span>
                </div>
              ))}
              {COIN_DENOMS.filter((dn) => denom.coins?.[dn]).map((dn) => (
                <div key={dn} className="flex justify-between ml-2">
                  <span>₹{dn} (सिक्का) × {denom.coins[dn]}</span>
                  <span>{formatCurrency(dn * denom.coins[dn])}</span>
                </div>
              ))}
              <div className="flex justify-between font-bold border-t border-dashed border-gray-300 pt-1 mt-1">
                <span>कुल राशि</span>
                <span>{formatCurrency(d.totalAmount)}</span>
              </div>
            </div>

            {(d.countedBy || d.verifiedBy) && (
              <>
                <div className="my-2 border-t border-dashed border-gray-400" />
                <div className="text-xs space-y-0.5">
                  {d.countedBy && <p><span className="font-semibold">गणनाकर्ता:</span> {d.countedBy}</p>}
                  {d.verifiedBy && <p><span className="font-semibold">सत्यापनकर्ता:</span> {d.verifiedBy}</p>}
                </div>
              </>
            )}

            {d.note && (
              <>
                <div className="my-2 border-t border-dashed border-gray-400" />
                <p className="text-xs"><span className="font-semibold">टिप्पणी:</span> {d.note}</p>
              </>
            )}

            <div className="my-3 border-t border-dashed border-gray-400" />
            <p className="text-center text-sm font-semibold text-green-700">
              माँ त्रिपुरा सुंदरी के श्रीचरणों में सादर समर्पित
            </p>

            <div className="mt-3 text-center text-xs text-gray-500 space-y-0.5">
              <p>काउंटर: {d.staffName || "—"}</p>
              <p>यह कंप्यूटर जनित रसीद है</p>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-3">
            <Button variant="outline" className="w-full min-h-[48px] text-base" onClick={handlePrint}>
              <Printer className="mr-2 h-5 w-5" /> रसीद प्रिंट करें
            </Button>
            <Button variant="outline" className="w-full min-h-[48px] text-base" onClick={handleDownloadPDF}>
              <Download className="mr-2 h-5 w-5" /> PDF डाउनलोड करें
            </Button>
            <Button
              className="w-full min-h-[52px] bg-gradient-to-r from-green-600 to-green-700 text-base text-white hover:from-green-700 hover:to-green-800"
              onClick={handleNewDonation}
            >
              <PlusCircle className="mr-2 h-5 w-5" /> नया नकद दान
            </Button>
          </div>
        </div>
      </>
    )
  }

  return null
}
