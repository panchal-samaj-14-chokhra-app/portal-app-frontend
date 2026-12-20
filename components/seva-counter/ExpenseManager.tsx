"use client"

import { useState } from "react"
import { format } from "date-fns"
import { toast } from "sonner"
import { classifyErrorTitle } from "./ApiErrorCard"
import { useSession } from "next-auth/react"
import {
  ArrowLeft,
  PlusCircle,
  Loader2,
  Banknote,
  Smartphone,
  CreditCard,
  FileText,
  Landmark,
  Building2,
  Search,
  ChevronLeft,
  ChevronRight,
  Eye,
  CheckCircle2,
  XCircle,
  Clock,
  IndianRupee,
  TrendingUp,
  Receipt,
  Filter,
  X,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import {
  useExpenseConfig,
  useExpenses,
  useExpenseDashboard,
  useCreateExpense,
  useUpdateExpenseStatus,
} from "@/data-hooks/mutation-query/useExpense"
import type { Expense, ExpenseFilters, ExpenseStatus } from "@/data-hooks/requests/expense"
import { uploadExpenseBillPhoto } from "@/data-hooks/requests/expense"
import { listItems, type ItemMaster } from "@/data-hooks/requests/inventory"
import { listAssets } from "@/data-hooks/requests/asset"
import { useQuery } from "@tanstack/react-query"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Camera, Package, Wrench, ShoppingCart } from "lucide-react"
import ExpenseVoucher from "./ExpenseVoucher"

type View = "DASHBOARD" | "ADD" | "HISTORY" | "VOUCHER"

const CATEGORY_OPTIONS: { key: string; label: string; icon: string }[] = [
  { key: "puja_samagri", label: "पूजा सामग्री", icon: "🪔" },
  { key: "flower_decoration", label: "फूल एवं सजावट", icon: "🌸" },
  { key: "food_annakshetra", label: "भोजन एवं अन्नक्षेत्र", icon: "🍲" },
  { key: "cleaning_maintenance", label: "सफाई एवं रखरखाव", icon: "🧹" },
  { key: "electricity_water", label: "बिजली एवं पानी", icon: "💡" },
  { key: "festival_expenses", label: "त्योहार खर्च", icon: "🎉" },
  { key: "office_expenses", label: "कार्यालय खर्च", icon: "🏢" },
  { key: "transportation", label: "परिवहन", icon: "🚗" },
  { key: "construction_repair", label: "निर्माण एवं मरम्मत", icon: "🔨" },
  { key: "salary_wages", label: "वेतन एवं मजदूरी", icon: "👷" },
  { key: "miscellaneous", label: "विविध", icon: "📋" },
]

const CATEGORY_MAP: Record<string, string> = Object.fromEntries(
  CATEGORY_OPTIONS.map((c) => [c.key, c.label])
)

const PAYMENT_OPTIONS: { key: string; label: string; icon: typeof Banknote }[] = [
  { key: "CASH", label: "नकद", icon: Banknote },
  { key: "UPI", label: "UPI", icon: Smartphone },
  { key: "BANK_TRANSFER", label: "बैंक ट्रांसफर", icon: Building2 },
  { key: "CHEQUE", label: "चेक", icon: FileText },
  { key: "DD", label: "डिमांड ड्राफ्ट", icon: Landmark },
  { key: "POS_CARD", label: "कार्ड (POS)", icon: CreditCard },
]

const PAYMENT_MAP: Record<string, string> = Object.fromEntries(
  PAYMENT_OPTIONS.map((p) => [p.key, p.label])
)

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  PENDING: { label: "लंबित", color: "text-yellow-700", bg: "bg-yellow-100" },
  APPROVED: { label: "स्वीकृत", color: "text-green-700", bg: "bg-green-100" },
  REJECTED: { label: "अस्वीकृत", color: "text-red-700", bg: "bg-red-100" },
  PAID: { label: "भुगतान हो गया", color: "text-blue-700", bg: "bg-blue-100" },
}

export default function ExpenseManager() {
  const [view, setView] = useState<View>("DASHBOARD")
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null)

  return (
    <div className="p-3 sm:p-4 space-y-4 max-w-5xl mx-auto">
      {view === "DASHBOARD" && (
        <ExpenseDashboardView
          onAdd={() => setView("ADD")}
          onHistory={() => setView("HISTORY")}
          onViewExpense={(e) => { setSelectedExpense(e); setView("VOUCHER") }}
        />
      )}
      {view === "ADD" && (
        <AddExpenseView
          onBack={() => setView("DASHBOARD")}
          onCreated={(e) => { setSelectedExpense(e); setView("VOUCHER") }}
        />
      )}
      {view === "HISTORY" && (
        <ExpenseHistoryView
          onBack={() => setView("DASHBOARD")}
          onViewExpense={(e) => { setSelectedExpense(e); setView("VOUCHER") }}
        />
      )}
      {view === "VOUCHER" && selectedExpense && (
        <div>
          <Button
            variant="ghost"
            onClick={() => setView("DASHBOARD")}
            className="mb-3 text-orange-700"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            वापस जाएं
          </Button>
          <ExpenseVoucher
            expense={selectedExpense}
            onClose={() => setView("DASHBOARD")}
          />
        </div>
      )}
    </div>
  )
}

function ExpenseDashboardView({
  onAdd,
  onHistory,
  onViewExpense,
}: {
  onAdd: () => void
  onHistory: () => void
  onViewExpense: (e: Expense) => void
}) {
  const { data: stats, isLoading } = useExpenseDashboard()

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-gray-800">खर्च प्रबंधन</h2>
        <div className="flex gap-2">
          <Button
            onClick={onAdd}
            className="bg-orange-600 hover:bg-orange-700 text-white"
          >
            <PlusCircle className="h-4 w-4 mr-1.5" />
            नया खर्च
          </Button>
          <Button variant="outline" onClick={onHistory} className="border-orange-300 text-orange-700 hover:bg-orange-50">
            <Receipt className="h-4 w-4 mr-1.5" />
            इतिहास
          </Button>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard
          title="आज का खर्च"
          amount={stats?.today.amount || 0}
          count={stats?.today.count || 0}
          icon={<IndianRupee className="h-5 w-5" />}
          color="orange"
        />
        <StatCard
          title="लंबित अनुमोदन"
          amount={stats?.pending.amount || 0}
          count={stats?.pending.count || 0}
          icon={<Clock className="h-5 w-5" />}
          color="yellow"
        />
        <StatCard
          title="इस माह"
          amount={stats?.thisMonth.amount || 0}
          count={stats?.thisMonth.count || 0}
          icon={<TrendingUp className="h-5 w-5" />}
          color="blue"
        />
        <StatCard
          title="स्वीकृत"
          amount={stats?.approved.amount || 0}
          count={stats?.approved.count || 0}
          icon={<CheckCircle2 className="h-5 w-5" />}
          color="green"
        />
      </div>

      {/* Category breakdown */}
      {stats?.byCategory && stats.byCategory.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-gray-700">
              श्रेणी अनुसार खर्च
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {stats.byCategory.map((cat) => (
              <div key={cat.category} className="flex items-center justify-between text-sm">
                <span className="text-gray-600">
                  {CATEGORY_MAP[cat.category] || cat.category}
                </span>
                <div className="flex items-center gap-3">
                  <span className="text-gray-400 text-xs">{cat.count} entries</span>
                  <span className="font-semibold text-gray-800">
                    ₹{cat.amount.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Recent expenses */}
      {stats?.recentExpenses && stats.recentExpenses.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-gray-700">
              हाल के खर्च
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {stats.recentExpenses.map((exp) => (
                <div
                  key={exp.id}
                  className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 cursor-pointer border border-gray-100"
                  onClick={() => onViewExpense(exp)}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-800 truncate">
                        {CATEGORY_MAP[exp.category] || exp.category}
                      </span>
                      <StatusBadge status={exp.status} />
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      {exp.voucherNumber} &middot;{" "}
                      {format(new Date(exp.expenseDate), "dd MMM yyyy")}
                      {exp.vendorName && ` &middot; ${exp.vendorName}`}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 ml-2">
                    <div className="font-semibold text-gray-800">
                      ₹{exp.amount.toLocaleString("en-IN")}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick actions */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <QuickAction
          icon={<PlusCircle className="h-6 w-6" />}
          label="नया खर्च"
          sublabel="नई एंट्री"
          onClick={onAdd}
          color="orange"
        />
        <QuickAction
          icon={<Receipt className="h-6 w-6" />}
          label="खर्च इतिहास"
          sublabel="पिछले रिकॉर्ड"
          onClick={onHistory}
          color="blue"
        />
        <QuickAction
          icon={<Clock className="h-6 w-6" />}
          label="लंबित अनुमोदन"
          sublabel="अनुरोध ट्रैक करें"
          onClick={onHistory}
          color="yellow"
        />
      </div>
    </div>
  )
}

function AddExpenseView({
  onBack,
  onCreated,
}: {
  onBack: () => void
  onCreated: (e: Expense) => void
}) {
  const { data: session } = useSession()
  const createMutation = useCreateExpense()

  const [category, setCategory] = useState("")
  const [subcategory, setSubcategory] = useState("")
  const [description, setDescription] = useState("")
  const [amount, setAmount] = useState("")
  const [vendorName, setVendorName] = useState("")
  const [vendorMobile, setVendorMobile] = useState("")
  const [paymentMode, setPaymentMode] = useState("CASH")
  const [billNumber, setBillNumber] = useState("")
  const [note, setNote] = useState("")
  const [step, setStep] = useState<"CATEGORY" | "DETAILS" | "PAYMENT">("CATEGORY")
  const [expenseType, setExpenseType] = useState<"" | "PURCHASE" | "SERVICE" | "MAINTENANCE">("")
  const [inventoryItemId, setInventoryItemId] = useState("")
  const [inventoryQty, setInventoryQty] = useState("1")
  const [maintenanceAssetId, setMaintenanceAssetId] = useState("")
  const [billPhoto, setBillPhoto] = useState<File | null>(null)
  const [billPhotoPreview, setBillPhotoPreview] = useState<string>("")

  const { data: inventoryItems } = useQuery({
    queryKey: ["inv-items-for-expense"],
    queryFn: () => listItems({ limit: 500 }),
    enabled: expenseType === "PURCHASE",
  })

  const { data: assetsList } = useQuery({
    queryKey: ["assets-for-expense"],
    queryFn: () => listAssets({ limit: 500 }),
    enabled: expenseType === "MAINTENANCE",
  })

  const selectedItem = inventoryItems?.items.find((i) => i.id === inventoryItemId)
  const selectedAsset = assetsList?.assets.find((a: any) => a.id === maintenanceAssetId)

  const handleBillPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setBillPhoto(file)
      setBillPhotoPreview(URL.createObjectURL(file))
    }
  }

  const handleSubmit = async () => {
    if (!category) {
      toast.error("श्रेणी चुनें")
      return
    }
    if (!amount || Number(amount) < 1) {
      toast.error("सही राशि दें")
      return
    }

    try {
      const expense = await createMutation.mutateAsync({
        category,
        subcategory: subcategory || undefined,
        description: description || undefined,
        amount: Number(amount),
        vendorName: vendorName || undefined,
        vendorMobile: vendorMobile || undefined,
        paymentMode,
        billNumber: billNumber || undefined,
        note: note || undefined,
        purchaseType: expenseType || undefined,
        inventoryItemId: expenseType === "PURCHASE" && inventoryItemId ? inventoryItemId : undefined,
        inventoryQty: expenseType === "PURCHASE" && inventoryQty ? Number(inventoryQty) : undefined,
        maintenanceAssetId: expenseType === "MAINTENANCE" && maintenanceAssetId ? maintenanceAssetId : undefined,
      })

      if (billPhoto) {
        try {
          await uploadExpenseBillPhoto(expense.id, billPhoto)
        } catch {
          toast.error("बिल फोटो अपलोड नहीं हो पाई, खर्च फिर भी दर्ज हो गया")
        }
      }

      toast.success(`खर्च दर्ज हो गया — ${expense.voucherNumber}`)
      onCreated(expense)
    } catch (err: unknown) {
      toast.error(classifyErrorTitle(err), { description: (err as any)?.message || "खर्च दर्ज करने में त्रुटि" })
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" onClick={onBack} className="text-orange-700">
          <ArrowLeft className="h-4 w-4 mr-1" />
          वापस
        </Button>
        <h2 className="text-lg font-bold text-gray-800">नया खर्च दर्ज करें</h2>
      </div>

      {/* Step indicators */}
      <div className="flex items-center gap-2 text-sm">
        {(["CATEGORY", "DETAILS", "PAYMENT"] as const).map((s, i) => (
          <div key={s} className="flex items-center gap-1">
            {i > 0 && <div className="w-6 h-px bg-gray-300" />}
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                step === s
                  ? "bg-orange-500 text-white"
                  : ["CATEGORY", "DETAILS", "PAYMENT"].indexOf(step) > i
                    ? "bg-green-500 text-white"
                    : "bg-gray-200 text-gray-500"
              }`}
            >
              {i + 1}
            </div>
            <span className={`hidden sm:inline ${step === s ? "text-orange-700 font-medium" : "text-gray-500"}`}>
              {s === "CATEGORY" ? "श्रेणी" : s === "DETAILS" ? "विवरण" : "भुगतान"}
            </span>
          </div>
        ))}
      </div>

      {step === "CATEGORY" && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-700">खर्च की श्रेणी चुनें</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CATEGORY_OPTIONS.map((cat) => (
                <button
                  key={cat.key}
                  onClick={() => setCategory(cat.key)}
                  className={`p-3 rounded-lg border text-left transition-all ${
                    category === cat.key
                      ? "border-orange-500 bg-orange-50 ring-2 ring-orange-200"
                      : "border-gray-200 hover:border-orange-300 hover:bg-orange-50/50"
                  }`}
                >
                  <span className="text-xl">{cat.icon}</span>
                  <div className="text-sm font-medium mt-1">{cat.label}</div>
                </button>
              ))}
            </div>
            <div className="flex justify-end mt-4">
              <Button
                onClick={() => {
                  if (!category) { toast.error("श्रेणी चुनें"); return }
                  setStep("DETAILS")
                }}
                className="bg-orange-600 hover:bg-orange-700 text-white"
              >
                आगे बढ़ें
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "DETAILS" && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-700">खर्च का विवरण</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-gray-600">उप-श्रेणी (वैकल्पिक)</Label>
                <Input
                  value={subcategory}
                  onChange={(e) => setSubcategory(e.target.value)}
                  placeholder="उप-श्रेणी दर्ज करें"
                />
              </div>
              <div>
                <Label className="text-xs text-gray-600">
                  राशि (₹) <span className="text-red-500">*</span>
                </Label>
                <Input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="₹0"
                  min={1}
                  className="text-lg font-semibold"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs text-gray-600">विवरण</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="खर्च का विवरण लिखें..."
                rows={2}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-gray-600">विक्रेता / दुकान का नाम</Label>
                <Input
                  value={vendorName}
                  onChange={(e) => setVendorName(e.target.value)}
                  placeholder="विक्रेता का नाम"
                />
              </div>
              <div>
                <Label className="text-xs text-gray-600">विक्रेता मोबाइल (वैकल्पिक)</Label>
                <Input
                  type="tel"
                  value={vendorMobile}
                  onChange={(e) => setVendorMobile(e.target.value)}
                  placeholder="मोबाइल नंबर"
                  maxLength={10}
                />
              </div>
            </div>

            <div>
              <Label className="text-xs text-gray-600">बिल / इनवॉइस नंबर</Label>
              <Input
                value={billNumber}
                onChange={(e) => setBillNumber(e.target.value)}
                placeholder="बिल नंबर (वैकल्पिक)"
              />
            </div>

            {/* Bill Photo Upload */}
            <div>
              <Label className="text-xs text-gray-600">बिल की फोटो (वैकल्पिक)</Label>
              <div className="mt-1 flex items-center gap-3">
                <label className="flex items-center gap-2 px-3 py-2 border border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-orange-400 hover:bg-orange-50/50 transition-colors">
                  <Camera className="h-4 w-4 text-gray-500" />
                  <span className="text-sm text-gray-600">{billPhoto ? billPhoto.name : "फोटो चुनें"}</span>
                  <input type="file" accept="image/*" onChange={handleBillPhoto} className="hidden" />
                </label>
                {billPhotoPreview && (
                  <div className="relative">
                    <img src={billPhotoPreview} alt="बिल" className="h-14 w-14 object-cover rounded-lg border" />
                    <button
                      type="button"
                      onClick={() => { setBillPhoto(null); setBillPhotoPreview("") }}
                      className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center text-xs"
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Expense Type Selection */}
            <div className="border border-dashed border-orange-200 rounded-lg p-3 bg-orange-50/30">
              <Label className="text-xs text-gray-600 mb-2 block">खर्च का प्रकार</Label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: "PURCHASE" as const, label: "खरीद", icon: ShoppingCart, desc: "इन्वेंटरी में जुड़ेगा" },
                  { key: "SERVICE" as const, label: "सेवा", icon: FileText, desc: "केवल वाउचर" },
                  { key: "MAINTENANCE" as const, label: "रखरखाव", icon: Wrench, desc: "एसेट लॉग में जुड़ेगा" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setExpenseType(expenseType === opt.key ? "" : opt.key)
                      setInventoryItemId(""); setInventoryQty("1"); setMaintenanceAssetId("")
                    }}
                    className={`flex flex-col items-center gap-1 p-2 rounded-lg border text-center transition-all ${
                      expenseType === opt.key
                        ? "border-orange-500 bg-orange-50 text-orange-700"
                        : "border-gray-200 hover:border-orange-300 text-gray-600"
                    }`}
                  >
                    <opt.icon className="h-4 w-4" />
                    <span className="text-xs font-medium">{opt.label}</span>
                    <span className="text-[10px] text-gray-400">{opt.desc}</span>
                  </button>
                ))}
              </div>

              {expenseType === "PURCHASE" && (
                <>
                  <div className="mt-3 flex gap-3 items-end">
                    <div className="flex-1">
                      <Label className="text-xs text-gray-600">आइटम चुनें *</Label>
                      <Select value={inventoryItemId} onValueChange={setInventoryItemId}>
                        <SelectTrigger><SelectValue placeholder="आइटम खोजें..." /></SelectTrigger>
                        <SelectContent>
                          {inventoryItems?.items.map((item) => (
                            <SelectItem key={item.id} value={item.id}>
                              {item.name} ({item.category})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="w-20">
                      <Label className="text-xs text-gray-600">मात्रा *</Label>
                      <Input
                        type="number"
                        min={1}
                        value={inventoryQty}
                        onChange={(e) => setInventoryQty(e.target.value)}
                        placeholder="1"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-orange-600 mt-1">
                    स्वीकृत होने पर यह आइटम अपने आप इन्वेंटरी स्टॉक में जुड़ जाएगा
                  </p>
                </>
              )}

              {expenseType === "MAINTENANCE" && (
                <div className="mt-3">
                  <Label className="text-xs text-gray-600">किस एसेट का रखरखाव? *</Label>
                  <Select value={maintenanceAssetId} onValueChange={setMaintenanceAssetId}>
                    <SelectTrigger><SelectValue placeholder="एसेट चुनें..." /></SelectTrigger>
                    <SelectContent>
                      {assetsList?.assets.map((asset: any) => (
                        <SelectItem key={asset.id} value={asset.id}>
                          {asset.name} — {asset.location || "कोई स्थान नहीं"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-orange-600 mt-1">
                    स्वीकृत होने पर यह एसेट के रखरखाव लॉग में अपने आप जुड़ जाएगा
                  </p>
                </div>
              )}

              {expenseType === "SERVICE" && (
                <p className="text-xs text-gray-500 mt-2">
                  सेवा खर्च — केवल वाउचर बनेगा, कोई इन्वेंटरी/एसेट लिंक नहीं
                </p>
              )}
            </div>

            <div>
              <Label className="text-xs text-gray-600">अतिरिक्त नोट</Label>
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="अतिरिक्त नोट (वैकल्पिक)"
                rows={2}
              />
            </div>

            <div className="flex justify-between mt-4">
              <Button variant="outline" onClick={() => setStep("CATEGORY")}>
                <ArrowLeft className="h-4 w-4 mr-1" />
                पीछे
              </Button>
              <Button
                onClick={() => {
                  if (!amount || Number(amount) < 1) { toast.error("सही राशि दें"); return }
                  setStep("PAYMENT")
                }}
                className="bg-orange-600 hover:bg-orange-700 text-white"
              >
                आगे बढ़ें
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === "PAYMENT" && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-gray-700">भुगतान माध्यम</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PAYMENT_OPTIONS.map((pm) => {
                const Icon = pm.icon
                return (
                  <button
                    key={pm.key}
                    onClick={() => setPaymentMode(pm.key)}
                    className={`p-3 rounded-lg border flex flex-col items-center gap-1 transition-all ${
                      paymentMode === pm.key
                        ? "border-orange-500 bg-orange-50 ring-2 ring-orange-200"
                        : "border-gray-200 hover:border-orange-300"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="text-sm font-medium">{pm.label}</span>
                  </button>
                )
              })}
            </div>

            {/* Summary card */}
            <div className="bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 rounded-lg p-4 space-y-2">
              <h4 className="font-semibold text-gray-800 text-sm">खर्च सारांश</h4>
              <div className="text-sm space-y-1">
                <div className="flex justify-between">
                  <span className="text-gray-600">श्रेणी:</span>
                  <span className="font-medium">{CATEGORY_MAP[category]}</span>
                </div>
                {subcategory && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">उप-श्रेणी:</span>
                    <span className="font-medium">{subcategory}</span>
                  </div>
                )}
                {description && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">विवरण:</span>
                    <span className="font-medium truncate ml-2">{description}</span>
                  </div>
                )}
                {vendorName && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">विक्रेता:</span>
                    <span className="font-medium">{vendorName}</span>
                  </div>
                )}
                {expenseType && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">प्रकार:</span>
                    <Badge variant="outline" className="text-orange-700 border-orange-300">
                      {expenseType === "PURCHASE" ? "खरीद" : expenseType === "SERVICE" ? "सेवा" : "रखरखाव"}
                    </Badge>
                  </div>
                )}
                {expenseType === "PURCHASE" && selectedItem && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-gray-600">इन्वेंटरी आइटम:</span>
                      <span className="font-medium text-orange-700">{selectedItem.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">मात्रा:</span>
                      <span className="font-medium">{inventoryQty}</span>
                    </div>
                  </>
                )}
                {expenseType === "MAINTENANCE" && selectedAsset && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">एसेट:</span>
                    <span className="font-medium text-orange-700">{selectedAsset.name}</span>
                  </div>
                )}
                {billPhoto && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">बिल फोटो:</span>
                    <span className="font-medium text-green-600">अपलोड होगी</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-600">भुगतान:</span>
                  <span className="font-medium">{PAYMENT_MAP[paymentMode]}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-orange-200">
                  <span className="font-semibold text-gray-800">कुल राशि:</span>
                  <span className="font-bold text-lg text-orange-700">
                    ₹{Number(amount || 0).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep("DETAILS")}>
                <ArrowLeft className="h-4 w-4 mr-1" />
                पीछे
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={createMutation.isPending}
                className="bg-green-600 hover:bg-green-700 text-white min-w-[140px]"
              >
                {createMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-1" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 mr-1" />
                )}
                खर्च दर्ज करें
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function ExpenseHistoryView({
  onBack,
  onViewExpense,
}: {
  onBack: () => void
  onViewExpense: (e: Expense) => void
}) {
  const [filters, setFilters] = useState<ExpenseFilters>({ page: 1, limit: 20 })
  const [search, setSearch] = useState("")
  const [showFilters, setShowFilters] = useState(false)
  const { data, isLoading } = useExpenses(filters)
  const statusMutation = useUpdateExpenseStatus()

  const applySearch = () => {
    setFilters((f) => ({ ...f, search: search || undefined, page: 1 }))
  }

  const handleStatusChange = async (id: string, status: ExpenseStatus) => {
    try {
      await statusMutation.mutateAsync({ id, status })
      toast.success(status === "APPROVED" ? "खर्च स्वीकृत" : status === "REJECTED" ? "खर्च अस्वीकृत" : "स्थिति बदली")
    } catch (err: unknown) {
      toast.error(classifyErrorTitle(err), { description: (err as any)?.message || "स्थिति बदलने में त्रुटि" })
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" onClick={onBack} className="text-orange-700">
          <ArrowLeft className="h-4 w-4 mr-1" />
          वापस
        </Button>
        <h2 className="text-lg font-bold text-gray-800">खर्च इतिहास</h2>
      </div>

      {/* Search and filter bar */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="flex-1 flex gap-2">
          <Input
            placeholder="खोजें — वाउचर, विवरण, विक्रेता..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && applySearch()}
            className="flex-1"
          />
          <Button onClick={applySearch} variant="outline" className="border-orange-300">
            <Search className="h-4 w-4" />
          </Button>
        </div>
        <Button
          variant="outline"
          onClick={() => setShowFilters(!showFilters)}
          className={`border-orange-300 ${showFilters ? "bg-orange-50" : ""}`}
        >
          <Filter className="h-4 w-4 mr-1" />
          फ़िल्टर
        </Button>
      </div>

      {/* Filter panel */}
      {showFilters && (
        <Card className="border-orange-200">
          <CardContent className="pt-4 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <Label className="text-xs text-gray-600">श्रेणी</Label>
                <select
                  value={filters.category || ""}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, category: e.target.value || undefined, page: 1 }))
                  }
                  className="w-full border rounded-md p-2 text-sm"
                >
                  <option value="">सभी</option>
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c.key} value={c.key}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label className="text-xs text-gray-600">स्थिति</Label>
                <select
                  value={filters.status || ""}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, status: e.target.value || undefined, page: 1 }))
                  }
                  className="w-full border rounded-md p-2 text-sm"
                >
                  <option value="">सभी</option>
                  {Object.entries(STATUS_CONFIG).map(([key, val]) => (
                    <option key={key} value={key}>{val.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label className="text-xs text-gray-600">भुगतान माध्यम</Label>
                <select
                  value={filters.paymentMode || ""}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, paymentMode: e.target.value || undefined, page: 1 }))
                  }
                  className="w-full border rounded-md p-2 text-sm"
                >
                  <option value="">सभी</option>
                  {PAYMENT_OPTIONS.map((p) => (
                    <option key={p.key} value={p.key}>{p.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label className="text-xs text-gray-600">दिनांक से</Label>
                <Input
                  type="date"
                  value={filters.from || ""}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, from: e.target.value || undefined, page: 1 }))
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <Label className="text-xs text-gray-600">दिनांक तक</Label>
                <Input
                  type="date"
                  value={filters.to || ""}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, to: e.target.value || undefined, page: 1 }))
                  }
                />
              </div>
              <div>
                <Label className="text-xs text-gray-600">न्यूनतम राशि</Label>
                <Input
                  type="number"
                  value={filters.amountMin || ""}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, amountMin: Number(e.target.value) || undefined, page: 1 }))
                  }
                  placeholder="₹"
                />
              </div>
              <div>
                <Label className="text-xs text-gray-600">अधिकतम राशि</Label>
                <Input
                  type="number"
                  value={filters.amountMax || ""}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, amountMax: Number(e.target.value) || undefined, page: 1 }))
                  }
                  placeholder="₹"
                />
              </div>
              <div className="flex items-end">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setFilters({ page: 1, limit: 20 })
                    setSearch("")
                  }}
                  className="text-red-600 hover:bg-red-50"
                >
                  <X className="h-4 w-4 mr-1" />
                  सभी फ़िल्टर हटाएं
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary */}
      {data && (
        <div className="flex flex-wrap gap-3 text-sm">
          <span className="text-gray-500">
            कुल {data.total} रिकॉर्ड
          </span>
          <span className="text-gray-400">|</span>
          <span className="font-semibold text-orange-700">
            ₹{data.totalAmount.toLocaleString("en-IN")}
          </span>
        </div>
      )}

      {/* Expense list */}
      {isLoading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-6 w-6 animate-spin text-orange-500" />
        </div>
      ) : !data?.expenses.length ? (
        <div className="text-center py-10 text-gray-500">
          कोई खर्च नहीं मिला
        </div>
      ) : (
        <div className="space-y-2">
          {data.expenses.map((exp) => (
            <div
              key={exp.id}
              className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-sm transition"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm text-gray-800">
                      {CATEGORY_MAP[exp.category] || exp.category}
                    </span>
                    <StatusBadge status={exp.status} />
                    <span className="text-xs text-gray-400">{exp.voucherNumber}</span>
                  </div>
                  <div className="text-xs text-gray-500 mt-1 space-x-2">
                    <span>{format(new Date(exp.expenseDate), "dd MMM yyyy")}</span>
                    {exp.vendorName && <span>&middot; {exp.vendorName}</span>}
                    {exp.paymentMode && (
                      <span>&middot; {PAYMENT_MAP[exp.paymentMode] || exp.paymentMode}</span>
                    )}
                  </div>
                  {exp.description && (
                    <p className="text-xs text-gray-500 mt-1 truncate">{exp.description}</p>
                  )}
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="font-bold text-gray-800">
                    ₹{exp.amount.toLocaleString("en-IN")}
                  </div>
                  <div className="flex gap-1 mt-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onViewExpense(exp)}
                      className="h-7 px-2 text-xs text-orange-700 hover:bg-orange-50"
                    >
                      <Eye className="h-3 w-3 mr-1" />
                      वाउचर
                    </Button>
                    {exp.status === "PENDING" && (
                      <>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleStatusChange(exp.id, "APPROVED")}
                          disabled={statusMutation.isPending}
                          className="h-7 px-2 text-xs text-green-700 hover:bg-green-50"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleStatusChange(exp.id, "REJECTED")}
                          disabled={statusMutation.isPending}
                          className="h-7 px-2 text-xs text-red-700 hover:bg-red-50"
                        >
                          <XCircle className="h-3 w-3" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button
            size="sm"
            variant="outline"
            disabled={data.page <= 1}
            onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm text-gray-600">
            पृष्ठ {data.page} / {data.totalPages}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={data.page >= data.totalPages}
            onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  )
}

/* ── Helper components ───────────────────────────────────────────── */

function StatCard({
  title,
  amount,
  count,
  icon,
  color,
}: {
  title: string
  amount: number
  count: number
  icon: React.ReactNode
  color: "orange" | "yellow" | "blue" | "green"
}) {
  const colorMap = {
    orange: "from-orange-500 to-orange-600",
    yellow: "from-yellow-500 to-amber-500",
    blue: "from-blue-500 to-blue-600",
    green: "from-green-500 to-green-600",
  }

  return (
    <Card className={`bg-gradient-to-br ${colorMap[color]} text-white border-0 shadow`}>
      <CardContent className="p-3">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-medium text-white/80">{title}</span>
          <span className="text-white/60">{icon}</span>
        </div>
        <div className="text-xl font-bold">
          ₹{amount.toLocaleString("en-IN")}
        </div>
        <div className="text-xs text-white/70 mt-0.5">{count} एंट्री</div>
      </CardContent>
    </Card>
  )
}

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] || { label: status, color: "text-gray-700", bg: "bg-gray-100" }
  return (
    <span className={`inline-flex px-1.5 py-0.5 rounded text-xs font-medium ${cfg.bg} ${cfg.color}`}>
      {cfg.label}
    </span>
  )
}

function QuickAction({
  icon,
  label,
  sublabel,
  onClick,
  color,
}: {
  icon: React.ReactNode
  label: string
  sublabel: string
  onClick: () => void
  color: "orange" | "blue" | "yellow"
}) {
  const borderMap = {
    orange: "border-orange-200 hover:border-orange-400",
    blue: "border-blue-200 hover:border-blue-400",
    yellow: "border-yellow-200 hover:border-yellow-400",
  }
  const textMap = {
    orange: "text-orange-600",
    blue: "text-blue-600",
    yellow: "text-yellow-600",
  }

  return (
    <button
      onClick={onClick}
      className={`p-4 rounded-lg border ${borderMap[color]} bg-white text-left hover:shadow-sm transition-all`}
    >
      <div className={textMap[color]}>{icon}</div>
      <div className="font-semibold text-sm mt-2">{label}</div>
      <div className="text-xs text-gray-500">{sublabel}</div>
    </button>
  )
}
