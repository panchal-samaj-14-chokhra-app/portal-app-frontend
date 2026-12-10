"use client"

import { useState } from "react"
import { toast } from "sonner"
import { classifyErrorTitle } from "./ApiErrorCard"
import {
  User,
  Lock,
  Phone,
  Mail,
  History,
  MapPin,
  Monitor,
  Loader2,
  Eye,
  EyeOff,
  Save,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  useProfile,
  useUpdateProfile,
  useChangePassword,
  useLoginHistory,
} from "@/data-hooks/mutation-query/useProfile"

type Tab = "profile" | "password" | "history"

function parseUA(ua: string | null): string {
  if (!ua) return "अज्ञात"
  const browser =
    ua.includes("Chrome") && !ua.includes("Edg") ? "Chrome"
    : ua.includes("Firefox") ? "Firefox"
    : ua.includes("Safari") && !ua.includes("Chrome") ? "Safari"
    : ua.includes("Edg") ? "Edge"
    : "ब्राउज़र"
  const os =
    ua.includes("Windows") ? "Windows"
    : ua.includes("Mac") ? "Mac"
    : ua.includes("Linux") ? "Linux"
    : ua.includes("Android") ? "Android"
    : ua.includes("iPhone") || ua.includes("iPad") ? "iOS"
    : ""
  return `${browser}${os ? ` / ${os}` : ""}`
}

function formatEpoch(ms: number): string {
  if (!ms) return "—"
  const d = new Date(ms)
  return d.toLocaleDateString("hi-IN", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: true,
  })
}

export default function ProfileDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [tab, setTab] = useState<Tab>("profile")

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto p-0">
        <DialogHeader className="px-5 pt-5 pb-0">
          <DialogTitle className="flex items-center gap-2 text-orange-700">
            <User className="h-5 w-5" /> मेरी प्रोफ़ाइल
          </DialogTitle>
        </DialogHeader>

        {/* Tabs */}
        <div className="flex gap-1 border-b px-5">
          {([
            { key: "profile" as Tab, label: "प्रोफ़ाइल", icon: User },
            { key: "password" as Tab, label: "पासवर्ड", icon: Lock },
            { key: "history" as Tab, label: "लॉगिन इतिहास", icon: History },
          ]).map((t) => {
            const Icon = t.icon
            const active = tab === t.key
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium border-b-2 transition ${
                  active
                    ? "border-orange-500 text-orange-700"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            )
          })}
        </div>

        <div className="px-5 pb-5 pt-3">
          {tab === "profile" && <ProfileTab />}
          {tab === "password" && <PasswordTab />}
          {tab === "history" && <HistoryTab />}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function ProfileTab() {
  const { data: profile, isLoading } = useProfile()
  const updateProfile = useUpdateProfile()
  const [editing, setEditing] = useState(false)
  const [mobile, setMobile] = useState("")
  const [email, setEmail] = useState("")

  const startEdit = () => {
    setMobile(profile?.mobileNumber || "")
    setEmail(profile?.email || "")
    setEditing(true)
  }

  const handleSave = async () => {
    try {
      await updateProfile.mutateAsync({
        mobileNumber: mobile,
        email: email,
      })
      toast.success("प्रोफ़ाइल अपडेट हो गई")
      setEditing(false)
    } catch (err: unknown) {
      toast.error(classifyErrorTitle(err), { description: (err as any)?.message || "अपडेट में त्रुटि" })
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    )
  }

  if (!profile) return <p className="text-muted-foreground text-center py-6">प्रोफ़ाइल लोड नहीं हो सकी</p>

  const ROLE_LABELS: Record<string, string> = {
    SUPER_ADMIN: "सुपर एडमिन",
    MANDIR_ADMIN: "मंदिर एडमिन",
    VILLAGE_ADMIN: "ग्राम एडमिन",
    USER: "उपयोगकर्ता",
  }

  return (
    <div className="space-y-4">
      {/* Name & Role */}
      <div className="flex items-center gap-3 rounded-lg bg-orange-50 p-4 border border-orange-200">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-orange-600 text-white font-bold text-lg">
          {profile.fullName.charAt(0).toUpperCase()}
        </div>
        <div>
          <p className="font-semibold text-lg">{profile.fullName}</p>
          <Badge className="bg-orange-100 text-orange-700 border-orange-300">
            {ROLE_LABELS[profile.globalRole] || profile.globalRole}
          </Badge>
        </div>
      </div>

      {editing ? (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5">
              <Phone className="h-4 w-4 text-gray-500" /> मोबाइल नंबर
            </Label>
            <Input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={mobile}
              onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))}
              placeholder="10 अंकों का मोबाइल नंबर"
              className="min-h-[44px]"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5">
              <Mail className="h-4 w-4 text-gray-500" /> ईमेल
            </Label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ईमेल"
              className="min-h-[44px]"
            />
          </div>
          <div className="flex gap-2 pt-2">
            <Button
              variant="outline"
              className="flex-1 min-h-[44px]"
              onClick={() => setEditing(false)}
              disabled={updateProfile.isPending}
            >
              रद्द करें
            </Button>
            <Button
              className="flex-1 min-h-[44px] bg-orange-500 hover:bg-orange-600 text-white"
              onClick={handleSave}
              disabled={updateProfile.isPending}
            >
              {updateProfile.isPending ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> सेव हो रहा है...</>
              ) : (
                <><Save className="h-4 w-4 mr-2" /> सेव करें</>
              )}
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div className="flex items-center gap-2 text-sm">
              <Phone className="h-4 w-4 text-gray-400" />
              <span className="text-muted-foreground">मोबाइल:</span>
            </div>
            <span className="font-medium">{profile.mobileNumber || "—"}</span>
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div className="flex items-center gap-2 text-sm">
              <Mail className="h-4 w-4 text-gray-400" />
              <span className="text-muted-foreground">ईमेल:</span>
            </div>
            <span className="font-medium text-sm">{profile.email || "—"}</span>
          </div>
          <Button
            variant="outline"
            className="w-full min-h-[44px]"
            onClick={startEdit}
          >
            प्रोफ़ाइल संपादित करें
          </Button>
        </div>
      )}
    </div>
  )
}

function PasswordTab() {
  const changePw = useChangePassword()
  const [currentPw, setCurrentPw] = useState("")
  const [newPw, setNewPw] = useState("")
  const [confirmPw, setConfirmPw] = useState("")
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)

  const handleSubmit = async () => {
    if (!currentPw) return toast.error("वर्तमान पासवर्ड दें")
    if (newPw.length < 6) return toast.error("नया पासवर्ड कम से कम 6 अक्षर का हो")
    if (newPw !== confirmPw) return toast.error("नया पासवर्ड और पुष्टि पासवर्ड मेल नहीं खाते")
    try {
      await changePw.mutateAsync({ currentPassword: currentPw, newPassword: newPw })
      toast.success("पासवर्ड बदल दिया गया!")
      setCurrentPw("")
      setNewPw("")
      setConfirmPw("")
    } catch (err: unknown) {
      toast.error(classifyErrorTitle(err), { description: (err as any)?.message || "पासवर्ड बदलने में त्रुटि" })
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label>वर्तमान पासवर्ड</Label>
        <div className="relative">
          <Input
            type={showCurrent ? "text" : "password"}
            value={currentPw}
            onChange={(e) => setCurrentPw(e.target.value)}
            className="min-h-[44px] pr-10"
            placeholder="वर्तमान पासवर्ड"
          />
          <button
            type="button"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            onClick={() => setShowCurrent(!showCurrent)}
          >
            {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>नया पासवर्ड</Label>
        <div className="relative">
          <Input
            type={showNew ? "text" : "password"}
            value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
            className="min-h-[44px] pr-10"
            placeholder="नया पासवर्ड (कम से कम 6 अक्षर)"
          />
          <button
            type="button"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            onClick={() => setShowNew(!showNew)}
          >
            {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>नया पासवर्ड पुष्टि करें</Label>
        <Input
          type="password"
          value={confirmPw}
          onChange={(e) => setConfirmPw(e.target.value)}
          className="min-h-[44px]"
          placeholder="नया पासवर्ड दोबारा दें"
        />
      </div>
      <Button
        className="w-full min-h-[48px] bg-orange-500 hover:bg-orange-600 text-white font-semibold"
        onClick={handleSubmit}
        disabled={changePw.isPending}
      >
        {changePw.isPending ? (
          <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> बदल रहा है...</>
        ) : (
          <><Lock className="h-4 w-4 mr-2" /> पासवर्ड बदलें</>
        )}
      </Button>
    </div>
  )
}

function HistoryTab() {
  const { data: sessions, isLoading } = useLoginHistory()

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-lg" />
        ))}
      </div>
    )
  }

  if (!sessions?.length) {
    return <p className="text-center text-muted-foreground py-6">कोई लॉगिन इतिहास नहीं मिला</p>
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">हाल के लॉगिन (अधिकतम 20)</p>
      {sessions.map((s, i) => (
        <div
          key={s.id}
          className={`rounded-lg border p-3 space-y-1.5 ${i === 0 ? "border-green-300 bg-green-50" : ""}`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Monitor className="h-4 w-4 text-gray-500" />
              <span className="text-sm font-medium">{parseUA(s.userAgent)}</span>
            </div>
            {i === 0 && (
              <Badge className="bg-green-100 text-green-700 border-green-300 text-xs">
                वर्तमान
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <MapPin className="h-3 w-3" />
            <span>IP: {s.ip || "अज्ञात"}</span>
          </div>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>लॉगिन: {formatEpoch(s.createdAt)}</span>
            <span>अंतिम: {formatEpoch(s.lastUsedAt)}</span>
          </div>
        </div>
      ))}
    </div>
  )
}
