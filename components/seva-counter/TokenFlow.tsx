"use client"

import { useState, useRef } from "react"
import { format } from "date-fns"
import { useSession } from "next-auth/react"
import { toast } from "sonner"
import {
  Ticket, User, Phone, FileText, ChevronLeft, ChevronRight, Printer, Download,
  Loader2, IndianRupee, StickyNote,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useTokenConfig, useCreateToken } from "@/data-hooks/mutation-query/useToken"
import type { Token, TokenType, Pujari } from "@/data-hooks/requests/token"

const fmt = (n: number) => new Intl.NumberFormat("hi-IN").format(n)

type Step = "TYPE" | "DETAILS" | "RECEIPT"

export default function TokenFlow() {
  const { data: session } = useSession()
  const { data: config, isLoading: configLoading } = useTokenConfig()
  const createMutation = useCreateToken()

  const [step, setStep] = useState<Step>("TYPE")
  const [selectedType, setSelectedType] = useState<TokenType | null>(null)
  const [selectedPujari, setSelectedPujari] = useState<Pujari | null>(null)
  const [customerName, setCustomerName] = useState("")
  const [customerPhone, setCustomerPhone] = useState("")
  const [price, setPrice] = useState("")
  const [note, setNote] = useState("")
  const [dynamicFields, setDynamicFields] = useState<Record<string, string>>({})
  const [createdToken, setCreatedToken] = useState<Token | null>(null)
  const receiptRef = useRef<HTMLDivElement>(null)

  const tokenTypes = config?.tokenTypes || []
  const pujaris = config?.pujaris || []
  const staffName = session?.user?.name || ""

  const handleSelectType = (t: TokenType) => {
    setSelectedType(t)
    setPrice(String(t.defaultPrice || ""))
    setDynamicFields({})
    setStep("DETAILS")
  }

  const handleSubmit = async () => {
    if (!customerName.trim()) return toast.error("नाम दें")
    if (!selectedType) return
    const finalPrice = parseInt(price, 10) || 0
    if (finalPrice < 0) return toast.error("सही राशि दें")

    // validate required dynamic fields
    for (const f of selectedType.fields || []) {
      if (f.required && !dynamicFields[f.key]?.trim()) {
        return toast.error(`${f.label} भरें`)
      }
    }

    try {
      const token = await createMutation.mutateAsync({
        tokenTypeId: selectedType.id,
        pujariId: selectedPujari?.id,
        price: finalPrice,
        customerName: customerName.trim(),
        customerPhone: customerPhone || undefined,
        dynamicFields,
        note: note || undefined,
      })
      setCreatedToken(token)
      setStep("RECEIPT")
      toast.success("टोकन बन गया!")
    } catch (err: any) {
      toast.error(err.message || "टोकन बनाने में त्रुटि")
    }
  }

  const handleNewToken = () => {
    setStep("TYPE")
    setSelectedType(null)
    setSelectedPujari(null)
    setCustomerName("")
    setCustomerPhone("")
    setPrice("")
    setNote("")
    setDynamicFields({})
    setCreatedToken(null)
  }

  const handlePrint = () => window.print()

  const handlePDF = async () => {
    if (!receiptRef.current) return
    try {
      const { default: html2canvas } = await import("html2canvas-pro")
      const { default: jsPDF } = await import("jspdf")
      const canvas = await html2canvas(receiptRef.current, { scale: 2, useCORS: true })
      const imgData = canvas.toDataURL("image/png")
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: [80, 150] })
      const imgWidth = 76
      const imgHeight = (canvas.height * imgWidth) / canvas.width
      pdf.addImage(imgData, "PNG", 2, 2, imgWidth, imgHeight)
      pdf.save(`token-${createdToken?.serialNumber || "receipt"}.pdf`)
    } catch {}
  }

  if (configLoading) {
    return (
      <div className="flex justify-center items-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-4">
      {/* ── Step 1: Select Token Type ── */}
      {step === "TYPE" && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-orange-700 flex items-center gap-2">
            <Ticket className="h-5 w-5" /> टोकन प्रकार चुनें
          </h2>
          {tokenTypes.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-muted-foreground">
                कोई टोकन प्रकार नहीं मिला। पहले एडमिन पैनल से टोकन प्रकार जोड़ें।
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {tokenTypes.map((t) => (
                <Card
                  key={t.id}
                  className="cursor-pointer border-2 hover:border-orange-400 hover:shadow-md transition-all"
                  onClick={() => handleSelectType(t)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold text-lg">{t.name}</p>
                        {t.description && <p className="text-sm text-muted-foreground mt-1">{t.description}</p>}
                      </div>
                      <Badge className="bg-orange-100 text-orange-700 border-orange-300 text-lg px-3">
                        ₹{fmt(t.defaultPrice)}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Step 2: Fill Details ── */}
      {step === "DETAILS" && selectedType && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-orange-700 flex items-center gap-2">
              <Ticket className="h-5 w-5" /> {selectedType.name}
            </h2>
            <Button variant="outline" size="sm" onClick={() => setStep("TYPE")} className="min-h-[40px]">
              <ChevronLeft className="h-4 w-4 mr-1" /> वापस
            </Button>
          </div>

          <Card>
            <CardContent className="p-4 space-y-4">
              {/* Customer Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5"><User className="h-4 w-4 text-gray-500" /> नाम *</Label>
                  <Input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="भक्त का नाम"
                    className="min-h-[44px]"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5"><Phone className="h-4 w-4 text-gray-500" /> मोबाइल</Label>
                  <Input
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    placeholder="मोबाइल नंबर"
                    inputMode="numeric"
                    className="min-h-[44px]"
                  />
                </div>
              </div>

              {/* Dynamic Fields from Token Type */}
              {(selectedType.fields || []).length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {selectedType.fields.map((f) => (
                    <div key={f.key} className="space-y-1.5">
                      <Label>{f.label} {f.required && "*"}</Label>
                      {f.type === "select" ? (
                        <Select value={dynamicFields[f.key] || ""} onValueChange={(v) => setDynamicFields({ ...dynamicFields, [f.key]: v })}>
                          <SelectTrigger className="min-h-[44px]"><SelectValue placeholder="चुनें..." /></SelectTrigger>
                          <SelectContent>
                            {(f.options || []).map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Input
                          type={f.type === "number" ? "number" : "text"}
                          inputMode={f.type === "number" ? "numeric" : "text"}
                          value={dynamicFields[f.key] || ""}
                          onChange={(e) => setDynamicFields({ ...dynamicFields, [f.key]: e.target.value })}
                          className="min-h-[44px]"
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Pujari + Price */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>पुजारी</Label>
                  <Select value={selectedPujari?.id || ""} onValueChange={(v) => setSelectedPujari(pujaris.find((p) => p.id === v) || null)}>
                    <SelectTrigger className="min-h-[44px]"><SelectValue placeholder="पुजारी चुनें (वैकल्पिक)" /></SelectTrigger>
                    <SelectContent>
                      {pujaris.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5"><IndianRupee className="h-4 w-4 text-gray-500" /> राशि (₹)</Label>
                  <Input
                    type="number"
                    inputMode="numeric"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="min-h-[44px] text-lg font-bold"
                  />
                </div>
              </div>

              {/* Note */}
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5"><StickyNote className="h-4 w-4 text-gray-500" /> टिप्पणी (वैकल्पिक)</Label>
                <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="कोई विशेष टिप्पणी..." rows={2} />
              </div>

              {/* Submit */}
              <Button
                className="w-full min-h-[52px] bg-orange-500 hover:bg-orange-600 text-white text-lg font-semibold"
                onClick={handleSubmit}
                disabled={createMutation.isPending}
              >
                {createMutation.isPending ? (
                  <><Loader2 className="h-5 w-5 mr-2 animate-spin" /> बन रहा है...</>
                ) : (
                  <><Ticket className="h-5 w-5 mr-2" /> टोकन बनाएं</>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ── Step 3: Receipt + Token ── */}
      {step === "RECEIPT" && createdToken && (
        <div className="space-y-4">
          <div ref={receiptRef} className="border rounded-lg p-5 bg-white text-sm space-y-3 max-w-sm mx-auto">
            {/* Temple Header */}
            <div className="text-center">
              <p className="text-sm text-orange-700 font-semibold">॥ श्री त्रिपुरासुन्दरी नमः ॥</p>
              <h2 className="text-lg font-bold">श्री त्रिपुरासुन्दरी मंदिर</h2>
              <p className="text-xs text-gray-600">व्यवस्थापक मण्डल, बांसवाड़ा (राज.)</p>
              <div className="mt-2 border-t border-dashed" />
            </div>

            {/* Token Badge */}
            <div className="text-center">
              <Badge className="bg-orange-500 text-white text-2xl px-6 py-2 font-bold">
                {createdToken.serialNumber}
              </Badge>
              <p className="mt-2 font-semibold text-orange-700 text-lg">{createdToken.tokenTypeName}</p>
            </div>

            <div className="border-t border-dashed" />

            {/* Details */}
            <div className="space-y-1">
              <p><span className="font-semibold">भक्त:</span> {createdToken.customerName}</p>
              {createdToken.customerPhone && <p><span className="font-semibold">मोबाइल:</span> {createdToken.customerPhone}</p>}
              {Object.entries(createdToken.dynamicFields || {}).map(([k, v]) => {
                if (!v) return null
                const fieldDef = selectedType?.fields?.find((f) => f.key === k)
                return <p key={k}><span className="font-semibold">{fieldDef?.label || k}:</span> {v}</p>
              })}
              {createdToken.pujariName && <p><span className="font-semibold">पुजारी:</span> {createdToken.pujariName}</p>}
              <p><span className="font-semibold">दिनांक:</span> {format(new Date(createdToken.createdAt), "dd/MM/yyyy hh:mm a")}</p>
            </div>

            <div className="border-t border-dashed" />

            {/* Amount */}
            <div className="text-center">
              <p className="text-2xl font-bold text-orange-700">₹{fmt(createdToken.price)}</p>
            </div>

            <div className="border-t border-dashed" />
            <p className="text-center text-sm font-semibold text-orange-700">माँ त्रिपुरा सुंदरी के श्रीचरणों में सादर समर्पित</p>
            <p className="text-center text-xs text-gray-500">काउंटर: {createdToken.staffName || staffName || "—"}</p>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 max-w-sm mx-auto">
            <Button variant="outline" className="flex-1 min-h-[44px]" onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-2" /> प्रिंट
            </Button>
            <Button variant="outline" className="flex-1 min-h-[44px]" onClick={handlePDF}>
              <Download className="h-4 w-4 mr-2" /> PDF
            </Button>
          </div>
          <Button
            className="w-full max-w-sm mx-auto block min-h-[48px] bg-orange-500 hover:bg-orange-600 text-white font-semibold"
            onClick={handleNewToken}
          >
            <Ticket className="h-5 w-5 mr-2 inline" /> नया टोकन बनाएं
          </Button>
        </div>
      )}
    </div>
  )
}
