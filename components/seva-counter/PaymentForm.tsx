"use client"

import { useState } from "react"
import {
  Banknote,
  Smartphone,
  CreditCard,
  MoreHorizontal,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileText,
  Landmark,
  QrCode,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import CounterQrPayment from "@/components/mandir-admin/CounterQrPayment"

const fmt = new Intl.NumberFormat("hi-IN")

const PAYMENT_METHODS = [
  {
    key: "CASH",
    label: "नकद",
    icon: Banknote,
    selectedBg: "bg-green-100 border-green-500 text-green-800",
  },
  {
    key: "UPI",
    label: "UPI",
    icon: Smartphone,
    selectedBg: "bg-blue-100 border-blue-500 text-blue-800",
  },
  {
    key: "POS_CARD",
    label: "POS कार्ड",
    icon: CreditCard,
    selectedBg: "bg-purple-100 border-purple-500 text-purple-800",
  },
  {
    key: "CHEQUE",
    label: "चेक",
    icon: FileText,
    selectedBg: "bg-teal-100 border-teal-500 text-teal-800",
  },
  {
    key: "DD",
    label: "डिमांड ड्राफ्ट",
    icon: Landmark,
    selectedBg: "bg-indigo-100 border-indigo-500 text-indigo-800",
  },
  {
    key: "OTHER",
    label: "अन्य",
    icon: MoreHorizontal,
    selectedBg: "bg-gray-200 border-gray-500 text-gray-800",
  },
] as const

const INSTRUMENT_METHODS = ["CHEQUE", "DD"]

const REF_PLACEHOLDERS: Record<string, string> = {
  UPI: "UPI संदर्भ संख्या दें",
  POS_CARD: "कार्ड रसीद संख्या दें",
  OTHER: "लेनदेन संदर्भ संख्या दें",
}

interface PaymentFormProps {
  total: number
  onSubmit: (data: {
    paymentMethod: string
    paymentStatus: string
    transactionRef: string
  }) => void
  onBack: () => void
  isSubmitting?: boolean
  customerName?: string
  customerPhone?: string
  customerEmail?: string
}

export default function PaymentForm({
  total,
  onSubmit,
  onBack,
  isSubmitting,
  customerName,
  customerPhone,
  customerEmail,
}: PaymentFormProps) {
  const [method, setMethod] = useState("")
  const [status, setStatus] = useState("")
  const [transactionRef, setTransactionRef] = useState("")
  const [bankName, setBankName] = useState("")
  const [instrumentNumber, setInstrumentNumber] = useState("")
  const [instrumentDate, setInstrumentDate] = useState("")
  const [showQr, setShowQr] = useState(false)

  const handleMethodSelect = (key: string) => {
    setMethod(key)
    setStatus(key === "CASH" ? "PAID" : "PENDING")
    if (!INSTRUMENT_METHODS.includes(key)) {
      setBankName("")
      setInstrumentNumber("")
      setInstrumentDate("")
    }
  }

  const isInstrument = INSTRUMENT_METHODS.includes(method)
  const needsRef = method && method !== "CASH" && !isInstrument

  const buildTransactionRef = () => {
    if (isInstrument) {
      const type = method === "DD" ? "DD" : "चेक"
      return `${type} | बैंक: ${bankName.trim()} | नं: ${instrumentNumber.trim()} | दिनांक: ${instrumentDate}`
    }
    return transactionRef
  }

  const handleConfirm = () => {
    if (!method) return
    onSubmit({
      paymentMethod: method,
      paymentStatus: status || "PENDING",
      transactionRef: buildTransactionRef(),
    })
  }

  return (
    <div className="flex justify-center py-6 px-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-xl text-orange-700">भुगतान</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Total */}
          <div className="text-center py-3 bg-orange-50 rounded-lg">
            <p className="text-sm text-muted-foreground">कुल राशि</p>
            <p className="text-2xl font-bold text-orange-700">
              ₹{fmt.format(total)}
            </p>
          </div>

          {/* Payment Method */}
          <div className="space-y-3">
            <Label className="text-base">भुगतान का तरीका</Label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {PAYMENT_METHODS.map((pm) => {
                const Icon = pm.icon
                const selected = method === pm.key
                return (
                  <button
                    key={pm.key}
                    type="button"
                    className={`flex flex-col items-center justify-center gap-2 min-h-[80px] rounded-lg border-2 transition-all duration-150 active:scale-[0.97] ${
                      selected
                        ? pm.selectedBg
                        : "border-gray-200 bg-white hover:bg-gray-50 text-gray-700"
                    }`}
                    onClick={() => handleMethodSelect(pm.key)}
                  >
                    <Icon className="w-6 h-6" />
                    <span className="font-medium text-sm">{pm.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* UPI QR Button */}
          {method === "UPI" && customerName && customerPhone && (
            <Button
              type="button"
              className="w-full min-h-[48px] bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold gap-2"
              onClick={() => setShowQr(true)}
            >
              <QrCode className="w-5 h-5" /> UPI QR से भुगतान कराएं
            </Button>
          )}

          {/* Transaction Reference (UPI / POS / OTHER) */}
          {needsRef && (
            <div className="space-y-2">
              <Label htmlFor="transactionRef">लेनदेन संदर्भ संख्या</Label>
              <Input
                id="transactionRef"
                value={transactionRef}
                onChange={(e) => setTransactionRef(e.target.value)}
                placeholder={REF_PLACEHOLDERS[method] || ""}
                className="min-h-[44px]"
              />
            </div>
          )}

          {/* Instrument Details (Cheque / DD) */}
          {isInstrument && (
            <div className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4">
              <p className="text-sm font-semibold text-gray-700">
                {method === "DD" ? "डिमांड ड्राफ्ट" : "चेक"} विवरण
              </p>
              <div className="space-y-2">
                <Label>बैंक का नाम <span className="text-destructive">*</span></Label>
                <Input
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="जैसे: State Bank of India"
                  className="min-h-[44px]"
                />
              </div>
              <div className="space-y-2">
                <Label>{method === "DD" ? "DD" : "चेक"} नंबर <span className="text-destructive">*</span></Label>
                <Input
                  value={instrumentNumber}
                  onChange={(e) => setInstrumentNumber(e.target.value)}
                  placeholder={method === "DD" ? "DD नंबर दें" : "चेक नंबर दें"}
                  className="min-h-[44px]"
                />
              </div>
              <div className="space-y-2">
                <Label>{method === "DD" ? "DD" : "चेक"} दिनांक <span className="text-destructive">*</span></Label>
                <Input
                  type="date"
                  value={instrumentDate}
                  onChange={(e) => setInstrumentDate(e.target.value)}
                  className="min-h-[44px]"
                />
              </div>
            </div>
          )}

          {/* Payment Status */}
          {method && (
            <div className="space-y-3">
              <Label className="text-base">भुगतान की स्थिति</Label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  className={`flex items-center justify-center gap-2 min-h-[52px] rounded-lg border-2 transition-all active:scale-[0.97] ${
                    status === "PAID"
                      ? "bg-green-100 border-green-500 text-green-800"
                      : "border-gray-200 bg-white hover:bg-gray-50 text-gray-700"
                  }`}
                  onClick={() => setStatus("PAID")}
                >
                  <CheckCircle2 className="w-5 h-5" />
                  <span className="font-medium text-sm">भुगतान सफल</span>
                </button>
                <button
                  type="button"
                  className={`flex items-center justify-center gap-2 min-h-[52px] rounded-lg border-2 transition-all active:scale-[0.97] ${
                    status === "PENDING"
                      ? "bg-amber-100 border-amber-500 text-amber-800"
                      : "border-gray-200 bg-white hover:bg-gray-50 text-gray-700"
                  }`}
                  onClick={() => setStatus("PENDING")}
                >
                  <Clock className="w-5 h-5" />
                  <span className="font-medium text-sm">भुगतान लंबित</span>
                </button>
              </div>
            </div>
          )}

          {/* Buttons */}
          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              className="min-h-[48px] flex-1"
              onClick={onBack}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              पीछे जाएं
            </Button>
            <Button
              type="button"
              disabled={!method || isSubmitting || (isInstrument && (!bankName.trim() || !instrumentNumber.trim() || !instrumentDate))}
              className="min-h-[48px] flex-1 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-semibold"
              onClick={handleConfirm}
            >
              {isSubmitting ? "बुकिंग बन रही है..." : "बुकिंग की पुष्टि करें"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Counter QR Payment Dialog */}
      {customerName && customerPhone && (
        <CounterQrPayment
          open={showQr}
          onClose={() => setShowQr(false)}
          onSuccess={(data) => {
            setShowQr(false)
            onSubmit({
              paymentMethod: "UPI",
              paymentStatus: "PAID",
              transactionRef: `QR | ${data.orderId}${data.cfPaymentId ? ` | CF:${data.cfPaymentId}` : ""}`,
            })
          }}
          amount={total}
          customerName={customerName}
          customerPhone={customerPhone}
          customerEmail={customerEmail}
          source="SEVA"
          note="सेवा बुकिंग (काउंटर QR)"
        />
      )}
    </div>
  )
}
