"use client"

import { WifiOff, ServerCrash, AlertTriangle, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { isAxiosError } from "axios"

type Props = {
  error: unknown
  onRetry?: () => void
}

type ErrorInfo = {
  icon: typeof WifiOff
  title: string
  message: string
  color: string
}

function classify(error: unknown): ErrorInfo {
  if (isAxiosError(error)) {
    if (!error.response) {
      return {
        icon: WifiOff,
        title: "नेटवर्क समस्या",
        message: "इंटरनेट कनेक्शन जांचें और पुनः प्रयास करें",
        color: "text-blue-600 bg-blue-50 border-blue-200",
      }
    }
    const status = error.response.status
    const serverMsg: string =
      error.response.data?.message || error.response.data?.error || ""

    if (status === 400) {
      return {
        icon: AlertTriangle,
        title: "अमान्य जानकारी",
        message: serverMsg || "कृपया सभी फ़ील्ड सही भरें और पुनः प्रयास करें",
        color: "text-amber-700 bg-amber-50 border-amber-200",
      }
    }
    if (status === 401 || status === 403) {
      return {
        icon: AlertTriangle,
        title: "अनुमति नहीं है",
        message: serverMsg || "कृपया फिर से लॉगिन करें",
        color: "text-red-600 bg-red-50 border-red-200",
      }
    }
    if (status === 409) {
      return {
        icon: AlertTriangle,
        title: "यह स्लॉट पहले से बुक है",
        message: serverMsg || "कृपया दूसरी तिथि या स्लॉट चुनें",
        color: "text-amber-700 bg-amber-50 border-amber-200",
      }
    }
    if (status >= 500) {
      return {
        icon: ServerCrash,
        title: "सर्वर में त्रुटि",
        message: serverMsg || "सर्वर अभी उपलब्ध नहीं है, कुछ देर बाद प्रयास करें",
        color: "text-red-600 bg-red-50 border-red-200",
      }
    }
    return {
      icon: AlertTriangle,
      title: "त्रुटि",
      message: serverMsg || "कुछ गलत हुआ, पुनः प्रयास करें",
      color: "text-gray-700 bg-gray-50 border-gray-200",
    }
  }

  if (error instanceof TypeError && (error.message === "Failed to fetch" || error.message === "Load failed")) {
    return {
      icon: WifiOff,
      title: "नेटवर्क समस्या",
      message: "इंटरनेट कनेक्शन जांचें और पुनः प्रयास करें",
      color: "text-blue-600 bg-blue-50 border-blue-200",
    }
  }

  return {
    icon: AlertTriangle,
    title: "त्रुटि",
    message: (error as any)?.message || "कुछ गलत हुआ, पुनः प्रयास करें",
    color: "text-gray-700 bg-gray-50 border-gray-200",
  }
}

export function classifyErrorMessage(error: unknown): string {
  return classify(error).message
}

export function classifyErrorTitle(error: unknown): string {
  return classify(error).title
}

export default function ApiErrorCard({ error, onRetry }: Props) {
  const info = classify(error)
  const Icon = info.icon

  return (
    <div className={`mx-auto max-w-md rounded-xl border-2 p-6 text-center ${info.color}`}>
      <Icon className="mx-auto h-12 w-12 mb-3 opacity-80" />
      <h3 className="text-lg font-bold mb-1">{info.title}</h3>
      <p className="text-sm mb-4 opacity-90">{info.message}</p>
      {onRetry && (
        <Button
          onClick={onRetry}
          variant="outline"
          className="min-h-[44px] border-current/30 hover:bg-white/50"
        >
          <RefreshCw className="w-4 h-4 mr-2" /> पुनः प्रयास करें
        </Button>
      )}
    </div>
  )
}
