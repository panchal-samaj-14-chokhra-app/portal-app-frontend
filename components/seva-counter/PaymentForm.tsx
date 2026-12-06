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
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"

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
    key: "OTHER",
    label: "अन्य",
    icon: MoreHorizontal,
    selectedBg: "bg-gray-200 border-gray-500 text-gray-800",
  },
] as const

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
}

export default function PaymentForm({
  total,
  onSubmit,
  onBack,
  isSubmitting,
}: PaymentFormProps) {
  const [method, setMethod] = useState("")
  const [status, setStatus] = useState("")
  const [transactionRef, setTransactionRef] = useState("")

  const handleMethodSelect = (key: string) => {
    setMethod(key)
    setStatus(key === "CASH" ? "PAID" : "PENDING")
  }

  const needsRef = method && method !== "CASH"

  const handleConfirm = () => {
    if (!method) return
    onSubmit({
      paymentMethod: method,
      paymentStatus: status || "PENDING",
      transactionRef,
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
            <div className="grid grid-cols-2 gap-3">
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

          {/* Transaction Reference */}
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
              disabled={!method || isSubmitting}
              className="min-h-[48px] flex-1 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-semibold"
              onClick={handleConfirm}
            >
              {isSubmitting ? "बुकिंग बन रही है..." : "बुकिंग की पुष्टि करें"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
