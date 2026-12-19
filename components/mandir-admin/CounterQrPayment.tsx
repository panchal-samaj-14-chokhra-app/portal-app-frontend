"use client"

import { useState, useEffect, useCallback } from "react"
import { QRCodeSVG } from "qrcode.react"
import { CheckCircle, XCircle, Loader2, QrCode, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { useCreateQrOrder, useQrStatus } from "@/data-hooks/mutation-query/useCounterQr"

interface CounterQrPaymentProps {
  open: boolean
  onClose: () => void
  onSuccess: (data: { orderId: string; paymentMethod: string; cfPaymentId?: string; paidAt?: string }) => void
  amount: number
  customerName: string
  customerPhone: string
  customerEmail?: string
  source: string
  sourceId?: string
  note?: string
}

const fmt = (n: number) => new Intl.NumberFormat("hi-IN").format(Math.round(n))

export default function CounterQrPayment({
  open, onClose, onSuccess,
  amount, customerName, customerPhone, customerEmail,
  source, sourceId, note,
}: CounterQrPaymentProps) {
  const [orderId, setOrderId] = useState<string | null>(null)
  const [qrCode, setQrCode] = useState<string | null>(null)
  const [qrType, setQrType] = useState<"upi_intent" | "link" | "qr_image">("link")
  const [status, setStatus] = useState<"idle" | "loading" | "waiting" | "paid" | "failed" | "expired">("idle")
  const [polling, setPolling] = useState(false)
  const [elapsed, setElapsed] = useState(0)

  const createMut = useCreateQrOrder()
  const { data: statusData } = useQrStatus(orderId, polling)

  const TIMEOUT_SECONDS = 300 // 5 min

  const generateQr = useCallback(async () => {
    setStatus("loading")
    setElapsed(0)
    try {
      const res = await createMut.mutateAsync({
        amount, name: customerName, phone: customerPhone,
        email: customerEmail, source, sourceId, note,
      })
      setOrderId(res.orderId)
      setQrCode(res.qrCode)
      setQrType(res.qrType || "link")
      setStatus("waiting")
      setPolling(true)
    } catch {
      setStatus("failed")
    }
  }, [amount, customerName, customerPhone, customerEmail, source, sourceId, note])

  useEffect(() => {
    if (open && status === "idle") {
      generateQr()
    }
  }, [open, status])

  // Timer
  useEffect(() => {
    if (status !== "waiting") return
    const interval = setInterval(() => {
      setElapsed(prev => {
        if (prev + 1 >= TIMEOUT_SECONDS) {
          setStatus("expired")
          setPolling(false)
          return prev + 1
        }
        return prev + 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [status])

  // Poll result
  useEffect(() => {
    if (!statusData) return
    if (statusData.orderStatus === "PAID") {
      setStatus("paid")
      setPolling(false)
      onSuccess({
        orderId: statusData.orderId,
        paymentMethod: statusData.paymentMethod || "UPI",
        cfPaymentId: statusData.cfPaymentId,
        paidAt: statusData.paidAt,
      })
    } else if (statusData.orderStatus === "FAILED" || statusData.orderStatus === "CANCELLED") {
      setStatus("failed")
      setPolling(false)
    }
  }, [statusData])

  const handleClose = () => {
    setOrderId(null)
    setQrCode(null)
    setQrType("link")
    setStatus("idle")
    setPolling(false)
    setElapsed(0)
    onClose()
  }

  const handleRetry = () => {
    setOrderId(null)
    setQrCode(null)
    setQrType("link")
    setStatus("idle")
    setPolling(false)
    setElapsed(0)
    generateQr()
  }

  const remaining = Math.max(0, TIMEOUT_SECONDS - elapsed)
  const mins = Math.floor(remaining / 60)
  const secs = remaining % 60

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-blue-700">
            <QrCode className="h-5 w-5" /> UPI QR भुगतान
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col items-center py-4 space-y-4">
          {/* Amount */}
          <div className="text-center">
            <p className="text-3xl font-extrabold text-gray-900">₹{fmt(amount)}</p>
            <p className="text-sm text-gray-500 mt-1">{customerName} • {customerPhone}</p>
          </div>

          {/* QR Code */}
          {status === "loading" && (
            <div className="flex flex-col items-center gap-3 py-8">
              <Loader2 className="h-10 w-10 text-blue-500 animate-spin" />
              <p className="text-sm text-gray-500">QR बन रहा है...</p>
            </div>
          )}

          {status === "waiting" && qrCode && (
            <>
              <div className="bg-white p-4 rounded-2xl border-2 border-blue-100 shadow-lg">
                {qrType === "qr_image" ? (
                  <img src={qrCode} alt="UPI QR Code" width={220} height={220} className="rounded" />
                ) : (
                  <QRCodeSVG
                    value={qrCode}
                    size={220}
                    level="M"
                    includeMargin
                    bgColor="#ffffff"
                    fgColor="#1e293b"
                  />
                )}
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />
                <span className="text-gray-600">भुगतान की प्रतीक्षा...</span>
                <span className="text-gray-400 font-mono">{mins}:{String(secs).padStart(2, "0")}</span>
              </div>
              <p className="text-xs text-gray-400 text-center max-w-[250px]">
                {qrType === "upi_intent" || qrType === "qr_image"
                  ? "भक्त से यह QR स्कैन कराएं — किसी भी UPI ऐप से सीधे भुगतान हो जाएगा"
                  : "भक्त से यह QR स्कैन कराएं — Cashfree पेमेंट पेज खुलेगा"}
              </p>
            </>
          )}

          {status === "paid" && (
            <div className="flex flex-col items-center gap-3 py-6">
              <div className="h-20 w-20 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle className="h-12 w-12 text-green-600" />
              </div>
              <p className="text-lg font-bold text-green-700">भुगतान सफल!</p>
              <p className="text-sm text-gray-500">₹{fmt(amount)} प्राप्त हुए</p>
            </div>
          )}

          {status === "failed" && (
            <div className="flex flex-col items-center gap-3 py-6">
              <div className="h-20 w-20 rounded-full bg-red-100 flex items-center justify-center">
                <XCircle className="h-12 w-12 text-red-500" />
              </div>
              <p className="text-lg font-bold text-red-700">भुगतान विफल</p>
              <Button variant="outline" onClick={handleRetry} className="gap-1 mt-2">
                <RefreshCw className="h-4 w-4" /> पुनः प्रयास करें
              </Button>
            </div>
          )}

          {status === "expired" && (
            <div className="flex flex-col items-center gap-3 py-6">
              <div className="h-20 w-20 rounded-full bg-orange-100 flex items-center justify-center">
                <XCircle className="h-12 w-12 text-orange-500" />
              </div>
              <p className="text-lg font-bold text-orange-700">समय समाप्त</p>
              <p className="text-sm text-gray-500">QR की अवधि समाप्त हो गई</p>
              <Button variant="outline" onClick={handleRetry} className="gap-1 mt-2">
                <RefreshCw className="h-4 w-4" /> नया QR बनाएं
              </Button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-center">
          {status === "paid" ? (
            <Button className="bg-green-600 hover:bg-green-700" onClick={handleClose}>बंद करें</Button>
          ) : (
            <Button variant="outline" onClick={handleClose}>रद्द करें</Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
