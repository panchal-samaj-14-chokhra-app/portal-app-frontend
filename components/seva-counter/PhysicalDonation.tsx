"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { format } from "date-fns"
import { toast } from "sonner"
import {
  Gift,
  ArrowLeft,
  ArrowRight,
  Plus,
  Trash2,
  Camera,
  MapPin,
  CheckCircle2,
  Printer,
  PlusCircle,
  Loader2,
  X,
  ScanLine,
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
import {
  useCreateDonation,
  useUploadDonationPhotos,
} from "@/data-hooks/mutation-query/usePhysicalDonation"
import type { DonationItem, DonationCategory, PhysicalDonation as PDType } from "@/data-hooks/requests/physical-donation"
import { getBlankBarcode } from "@/data-hooks/requests/physical-donation"
import { QrCode } from "lucide-react"

const CATEGORIES: { key: DonationCategory; label: string; icon: string }[] = [
  { key: "metal", label: "धातु दान", icon: "💎" },
  { key: "clothing", label: "साड़ी एवं वस्त्र दान", icon: "👗" },
  { key: "food", label: "अन्न दान", icon: "🌾" },
]

const ITEM_TYPES: Record<string, string[]> = {
  metal: ["सोना", "चांदी", "हीरा", "तांबा", "अन्य धातु / आभूषण"],
  clothing: ["साड़ी", "धोती", "कुर्ता", "शॉल", "चुनरी", "अन्य वस्त्र"],
  food: ["गेहूं", "चावल", "दाल", "आटा", "गुड़", "चीनी", "अन्य खाद्य सामग्री"],
}

const WEIGHT_UNITS: Record<string, string[]> = {
  metal: ["mg", "gram", "kg", "carat"],
  clothing: ["piece", "kg"],
  food: ["gram", "kg", "quintal", "litre", "bag"],
}

const PURITY_OPTIONS: Record<string, string[]> = {
  "सोना": ["24K", "22K", "18K", "14K"],
  "चांदी": ["999", "925", "900", "800"],
  "हीरा": ["VVS1", "VVS2", "VS1", "VS2", "SI1", "SI2"],
}

const UNIT_LABELS: Record<string, string> = {
  mg: "मिलीग्राम", gram: "ग्राम", kg: "किलोग्राम", carat: "कैरेट",
  quintal: "क्विंटल", litre: "लीटर", piece: "पीस", bag: "बोरी",
}

const CATEGORY_LABELS: Record<string, string> = {
  metal: "धातु दान", clothing: "साड़ी एवं वस्त्र दान", food: "अन्न दान",
}

type Step = "CATEGORY" | "DONOR" | "ITEMS" | "PHOTOS" | "REVIEW" | "RECEIPT"

type ItemEntry = DonationItem & { _id: string }

export default function PhysicalDonationFlow() {
  const createDonation = useCreateDonation()
  const uploadPhotos = useUploadDonationPhotos()

  const [step, setStep] = useState<Step>("CATEGORY")
  const [selectedCategory, setSelectedCategory] = useState<DonationCategory | "">("")
  const [donorName, setDonorName] = useState("")
  const [donorPhone, setDonorPhone] = useState("")
  const [donorAddress, setDonorAddress] = useState("")
  const [generalNote, setGeneralNote] = useState("")
  const [items, setItems] = useState<ItemEntry[]>([])
  const [photos, setPhotos] = useState<File[]>([])
  const [photoPreviewUrls, setPhotoPreviewUrls] = useState<string[]>([])
  const [location, setLocation] = useState<{ lat: number; lng: number; ts: string } | null>(null)
  const [locationLoading, setLocationLoading] = useState(false)
  const [confirmedDonation, setConfirmedDonation] = useState<PDType | null>(null)
  const [scanSerial, setScanSerial] = useState("")
  const [scanLoading, setScanLoading] = useState(false)
  const scannerDivRef = useRef<HTMLDivElement>(null)
  const itemScannerRef = useRef<any>(null)

  const barcodeAreaRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const captureLocation = useCallback(() => {
    if (!navigator.geolocation) return
    setLocationLoading(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude, ts: new Date().toISOString() })
        setLocationLoading(false)
      },
      () => setLocationLoading(false),
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }, [])

  useEffect(() => {
    if (step === "DONOR") captureLocation()
  }, [step, captureLocation])

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 720 }, height: { ideal: 720 } },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.play()
      }
    } catch {
      toast.error("कैमरा एक्सेस नहीं मिला")
    }
  }, [])

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (videoRef.current) videoRef.current.srcObject = null
  }, [])

  const capturePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return
    const maxPhotos = Math.max(items.length, 3)
    if (photos.length >= maxPhotos) { toast.error(`अधिकतम ${maxPhotos} फ़ोटो ही ले सकते हैं`); return }
    const video = videoRef.current
    const canvas = canvasRef.current
    const size = Math.min(video.videoWidth, video.videoHeight)
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext("2d")!
    const sx = (video.videoWidth - size) / 2
    const sy = (video.videoHeight - size) / 2
    ctx.drawImage(video, sx, sy, size, size, 0, 0, size, size)
    canvas.toBlob((blob) => {
      if (!blob) return
      const file = new File([blob], `photo-${Date.now()}.jpg`, { type: "image/jpeg" })
      setPhotos((prev) => [...prev, file])
      setPhotoPreviewUrls((prev) => [...prev, URL.createObjectURL(blob)])
    }, "image/jpeg", 0.85)
  }, [photos.length])

  useEffect(() => {
    if (step === "PHOTOS") startCamera()
    else stopCamera()
    return () => stopCamera()
  }, [step, startCamera, stopCamera])

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      {
        _id: Date.now().toString(),
        category: selectedCategory as DonationCategory,
        itemType: "",
        description: "",
        weight: null,
        weightUnit: WEIGHT_UNITS[selectedCategory || "metal"]?.[0] || "gram",
        quantity: 1,
        color: "",
        note: "",
      },
    ])
  }

  const [barcodeMode, setBarcodeMode] = useState<"choice" | "print" | "scan">("choice")
  const [scanItemIndex, setScanItemIndex] = useState(0)
  const [assignedSerials, setAssignedSerials] = useState<Record<string, string>>({})

  const scanProcessingRef = useRef(false)

  const handleScanBarcode = async (serial: string) => {
    if (!serial.trim() || scanProcessingRef.current) return
    scanProcessingRef.current = true
    setScanLoading(true)
    try {
      const trimmedSerial = serial.trim()
      const alreadyUsed = Object.values(assignedSerials).includes(trimmedSerial)
      if (alreadyUsed) { toast.error("यह बारकोड इसी दान में पहले से लगा है"); return }
      const barcode = await getBlankBarcode(trimmedSerial)
      if (!barcode) { toast.error("बारकोड नहीं मिला"); return }
      if (barcode.status === "assigned") { toast.error("यह बारकोड पहले से उपयोग हो चुका है"); return }

      const item = items[scanItemIndex]
      if (!item) { toast.error("वस्तु नहीं मिली"); return }

      const newAssigned = { ...assignedSerials, [item._id]: serial.trim() }
      setAssignedSerials(newAssigned)
      toast.success(`${item.itemType} → ${serial.trim()}`)

      stopItemScanner()
      setScanSerial("")

      if (scanItemIndex < items.length - 1) {
        const nextIdx = scanItemIndex + 1
        setScanItemIndex(nextIdx)
        setTimeout(() => startItemScanner(), 500)
      } else {
        toast.success("सभी बारकोड स्कैन हो गए! दर्ज हो रहा है...")
        setScanAllDone(true)
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "बारकोड खोजने में त्रुटि")
    } finally {
      setScanLoading(false)
      scanProcessingRef.current = false
    }
  }

  const [scanAllDone, setScanAllDone] = useState(false)

  useEffect(() => {
    if (scanAllDone && barcodeMode === "scan") {
      handleSubmit()
      setScanAllDone(false)
    }
  }, [scanAllDone])

  const startItemScanner = async () => {
    try {
      const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import("html5-qrcode")
      if (itemScannerRef.current) {
        try { await itemScannerRef.current.stop() } catch {}
      }
      await new Promise((r) => setTimeout(r, 300))
      const el = document.getElementById("item-scanner-region")
      if (!el) return
      const scanner = new Html5Qrcode("item-scanner-region", {
        formatsToSupport: [
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.QR_CODE,
        ],
        useBarCodeDetectorIfSupported: true,
        verbose: false,
      })
      itemScannerRef.current = scanner
      const containerWidth = el.clientWidth || 300
      const qrboxWidth = Math.min(280, containerWidth - 20)
      await scanner.start(
        { facingMode: "environment" },
        { fps: 15, qrbox: { width: qrboxWidth, height: Math.min(100, qrboxWidth / 2.5) }, aspectRatio: 1.0 },
        (decodedText: string) => {
          handleScanBarcode(decodedText)
        },
        () => {}
      )
    } catch (err) {
      console.error("Item scanner error:", err)
      toast.error("कैमरा एक्सेस नहीं मिला")
    }
  }

  const stopItemScanner = () => {
    if (itemScannerRef.current) {
      itemScannerRef.current.stop().catch(() => {})
      itemScannerRef.current = null
    }
  }

  const updateItem = (id: string, field: string, value: any) => {
    setItems((prev) => prev.map((it) => (it._id === id ? { ...it, [field]: value } : it)))
  }

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it._id !== id))
  }

  const addPhotos = (files: FileList | null) => {
    if (!files) return
    const newFiles = Array.from(files).slice(0, 3 - photos.length)
    setPhotos((prev) => [...prev, ...newFiles])
    newFiles.forEach((f) => {
      const url = URL.createObjectURL(f)
      setPhotoPreviewUrls((prev) => [...prev, url])
    })
  }

  const removePhoto = (idx: number) => {
    URL.revokeObjectURL(photoPreviewUrls[idx])
    setPhotos((prev) => prev.filter((_, i) => i !== idx))
    setPhotoPreviewUrls((prev) => prev.filter((_, i) => i !== idx))
  }

  const handleSubmit = async () => {
    if (items.length === 0) return toast.error("कम से कम एक वस्तु जोड़ें")
    for (const it of items) {
      if (!it.itemType) return toast.error("सभी वस्तुओं का प्रकार चुनें")
      if (it.category === "metal" && !it.description?.trim()) return toast.error("धातु वस्तु का नाम दें (हार, कंगन, मूर्ति...)")
    }

    try {
      const donation = await createDonation.mutateAsync({
        donorName: donorName.trim(),
        donorPhone: donorPhone.replace(/\D/g, "") || undefined,
        donorAddress: donorAddress.trim() || undefined,
        note: generalNote.trim() || undefined,
        latitude: location?.lat || null,
        longitude: location?.lng || null,
        locationCapturedAt: location?.ts,
        items: items.map(({ _id, ...rest }) => ({
          ...rest,
          serialNumber: assignedSerials[_id] || undefined,
        })),
      })

      if (photos.length > 0) {
        try {
          await uploadPhotos.mutateAsync({ donationId: donation.id, photos })
        } catch {
          toast.error("फ़ोटो अपलोड में त्रुटि, लेकिन दान दर्ज हो गया")
        }
      }

      setConfirmedDonation(donation)
      setStep("RECEIPT")
      toast.success("वस्तु दान सफलतापूर्वक दर्ज!")
    } catch (err: any) {
      toast.error(err.message || "दान दर्ज करने में त्रुटि")
    }
  }

  const handleNewDonation = () => {
    setStep("CATEGORY")
    setSelectedCategory("")
    setDonorName("")
    setDonorPhone("")
    setDonorAddress("")
    setGeneralNote("")
    setItems([])
    setPhotos([])
    photoPreviewUrls.forEach(URL.revokeObjectURL)
    setPhotoPreviewUrls([])
    setLocation(null)
    setConfirmedDonation(null)
    setBarcodeMode("choice")
    setAssignedSerials({})
    setScanItemIndex(0)
    setScanAllDone(false)
    stopItemScanner()
  }

  const handlePrint = () => {
    if (!confirmedDonation) return
    const { printPhysicalDonationReceipt } = require("@/lib/thermalReceipt")
    printPhysicalDonationReceipt({
      receiptNumber: confirmedDonation.receiptNumber,
      donorName: confirmedDonation.donorName,
      donorPhone: confirmedDonation.donorPhone,
      donorAddress: confirmedDonation.donorAddress,
      items: confirmedDonation.items.map((it: any) => {
        const weightStr = it.weight != null ? `${it.weight} ${UNIT_LABELS[it.weightUnit || ""] || it.weightUnit || ""}` : ""
        const qtyStr = (it.quantity || 0) > 1 ? `×${it.quantity}` : ""
        return {
          name: `${it.itemType}${it.description ? ` (${it.description})` : ""}${it.color ? ` | ${it.color}` : ""}`,
          quantity: it.quantity || 1,
          unit: weightStr || undefined,
        }
      }),
      note: confirmedDonation.note,
      staffName: confirmedDonation.staffName,
      createdAt: confirmedDonation.createdAt,
    })
  }

  const renderBarcodes = useCallback(async () => {
    if (!confirmedDonation?.items?.length || !barcodeAreaRef.current) return
    try {
      const JsBarcode = (await import("jsbarcode")).default
      barcodeAreaRef.current.querySelectorAll<SVGSVGElement>("svg[data-serial]").forEach((svg) => {
        const serial = svg.dataset.serial
        if (serial) {
          JsBarcode(svg, serial, { format: "CODE128", width: 2, height: 50, displayValue: true, fontSize: 12, font: "monospace", fontOptions: "bold", margin: 4, textMargin: 2 })
        }
      })
    } catch {}
  }, [confirmedDonation])

  useEffect(() => {
    if (step === "RECEIPT" && confirmedDonation) renderBarcodes()
  }, [step, confirmedDonation, renderBarcodes])

  const handlePrintBarcodes = () => {
    if (!barcodeAreaRef.current) return
    const printWin = window.open("", "_blank", "width=600,height=400")
    if (!printWin) return
    printWin.document.write(`
      <html><head><title>बारकोड लेबल</title>
      <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js"><\/script>
      <style>
        @page { size: auto; margin: 3mm; }
        body { margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 2mm; font-family: sans-serif; }
        .label { width: 50mm; height: 25mm; border: 0.5px solid #ccc; display: inline-flex; flex-direction: column; align-items: center; justify-content: center; padding: 1mm 2mm; box-sizing: border-box; break-inside: avoid; }
        .label svg { max-width: 100%; max-height: 15mm; }
        .item-name { font-size: 7px; margin-top: 0.5mm; }
        .date { font-size: 6px; color: #666; }
      </style></head><body>
      ${barcodeAreaRef.current.innerHTML}
      <script>
        window.onload = function() {
          document.querySelectorAll("svg[data-serial]").forEach(function(svg) {
            var serial = svg.dataset.serial;
            if (serial) JsBarcode(svg, serial, { format: "CODE128", width: 2, height: 50, displayValue: true, fontSize: 12, font: "monospace", fontOptions: "bold", margin: 4, textMargin: 2 });
          });
          setTimeout(function() { window.print(); window.close(); }, 500);
        }
      <\/script></body></html>
    `)
    printWin.document.close()
  }

  // ── Step 1: Category ──
  if (step === "CATEGORY") {
    return (
      <div className="p-4 sm:p-6">
        <div className="mx-auto max-w-2xl space-y-5">
          <div className="flex items-center gap-3">
            <Gift className="h-6 w-6 text-orange-600" />
            <h1 className="text-2xl font-bold">वस्तु दान</h1>
          </div>
          <p className="text-muted-foreground">दान की श्रेणी चुनें</p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {CATEGORIES.map((cat) => (
              <Card
                key={cat.key}
                className={`cursor-pointer transition-all hover:shadow-md hover:scale-[1.02] active:scale-[0.98] min-h-[120px] ${
                  selectedCategory === cat.key ? "ring-2 ring-orange-500 bg-orange-50" : ""
                }`}
                onClick={() => {
                  setSelectedCategory(cat.key)
                  setItems([{
                    _id: Date.now().toString(),
                    category: cat.key,
                    itemType: "",
                    description: "",
                    weight: null,
                    weightUnit: WEIGHT_UNITS[cat.key][0],
                    quantity: 1,
                    color: "",
                    note: "",
                  }])
                  setStep("DONOR")
                }}
              >
                <CardContent className="flex flex-col items-center justify-center p-6 gap-2">
                  <span className="text-3xl">{cat.icon}</span>
                  <p className="font-semibold text-center">{cat.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // ── Step 2: Donor Info ──
  if (step === "DONOR") {
    return (
      <div className="flex justify-center py-6 px-4">
        <Card className="w-full max-w-lg border-orange-200">
          <CardHeader>
            <CardTitle className="text-xl text-orange-700">दाता की जानकारी</CardTitle>
            <Badge className="w-fit bg-orange-100 text-orange-700 border-orange-300">
              {CATEGORY_LABELS[selectedCategory]}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>दाता का नाम <span className="text-destructive">*</span></Label>
              <Input
                placeholder="पूरा नाम"
                className="min-h-[44px]"
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>मोबाइल नंबर</Label>
              <Input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="10 अंकों का मोबाइल नंबर"
                className="min-h-[44px]"
                value={donorPhone}
                onChange={(e) => setDonorPhone(e.target.value.replace(/\D/g, ""))}
              />
            </div>
            <div className="space-y-2">
              <Label>पता (वैकल्पिक)</Label>
              <Textarea
                placeholder="दाता का पता"
                value={donorAddress}
                onChange={(e) => setDonorAddress(e.target.value)}
                rows={2}
              />
            </div>

            {/* Location */}
            <div className="rounded-lg border p-3 bg-gray-50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="h-4 w-4 text-gray-500" />
                  <span className="text-muted-foreground">GPS स्थान:</span>
                </div>
                {location ? (
                  <Badge className="bg-green-100 text-green-700 border-green-300 text-xs">
                    {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                  </Badge>
                ) : locationLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-orange-500" />
                ) : (
                  <Button variant="outline" size="sm" onClick={captureLocation}>
                    स्थान लें
                  </Button>
                )}
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <Button variant="outline" className="min-h-[44px] flex-1" onClick={() => { setStep("CATEGORY"); setSelectedCategory("") }}>
                <ArrowLeft className="w-4 h-4 mr-2" /> पीछे
              </Button>
              <Button
                className="min-h-[44px] flex-1 bg-gradient-to-r from-orange-500 to-orange-600 text-white"
                onClick={() => {
                  if (!donorName.trim() || donorName.trim().length < 2) return toast.error("दाता का नाम दें")
                  setStep("ITEMS")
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

  // ── Step 3: Items ──
  if (step === "ITEMS") {
    const catTypes = ITEM_TYPES[selectedCategory] || []
    const catUnits = WEIGHT_UNITS[selectedCategory] || []

    return (
      <div className="flex justify-center py-6 px-4">
        <Card className="w-full max-w-2xl border-orange-200">
          <CardHeader>
            <CardTitle className="text-xl text-orange-700">दान की वस्तुएं</CardTitle>
            <p className="text-sm text-muted-foreground">{CATEGORY_LABELS[selectedCategory]} — {donorName}</p>
          </CardHeader>
          <CardContent className="space-y-4">
            {items.map((item, idx) => {
              const itemCatTypes = ITEM_TYPES[item.category] || catTypes
              const itemCatUnits = WEIGHT_UNITS[item.category] || catUnits
              const isMetal = item.category === "metal"

              return (
              <div key={item._id} className="rounded-lg border p-4 space-y-3 bg-gray-50/50">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-sm text-orange-700">वस्तु {idx + 1}
                    {item.category !== selectedCategory && <span className="text-xs font-normal text-gray-500 ml-2">({CATEGORY_LABELS[item.category] || item.category})</span>}
                  </p>
                  {items.length > 1 && (
                    <Button variant="ghost" size="sm" onClick={() => removeItem(item._id)} className="text-red-500 h-8">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>

                {isMetal ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">वस्तु का नाम <span className="text-destructive">*</span></Label>
                      <Input
                        placeholder="हार, कंगन, मूर्ति, सिक्का, अंगूठी..."
                        className="min-h-[44px]"
                        value={item.description || ""}
                        onChange={(e) => updateItem(item._id, "description", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">धातु <span className="text-destructive">*</span></Label>
                      <Select value={item.itemType} onValueChange={(v) => updateItem(item._id, "itemType", v)}>
                        <SelectTrigger className="min-h-[44px]"><SelectValue placeholder="धातु चुनें" /></SelectTrigger>
                        <SelectContent>
                          {itemCatTypes.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    {PURITY_OPTIONS[item.itemType] && (
                      <div className="space-y-1.5">
                        <Label className="text-xs">शुद्धता</Label>
                        <Select value={item.purity || ""} onValueChange={(v) => updateItem(item._id, "purity", v)}>
                          <SelectTrigger className="min-h-[44px]"><SelectValue placeholder="शुद्धता चुनें" /></SelectTrigger>
                          <SelectContent>
                            {PURITY_OPTIONS[item.itemType].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">वस्तु का प्रकार <span className="text-destructive">*</span></Label>
                      <Select value={item.itemType} onValueChange={(v) => updateItem(item._id, "itemType", v)}>
                        <SelectTrigger className="min-h-[44px]"><SelectValue placeholder="प्रकार चुनें" /></SelectTrigger>
                        <SelectContent>
                          {itemCatTypes.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">विवरण</Label>
                      <Input
                        placeholder="विवरण"
                        className="min-h-[44px]"
                        value={item.description || ""}
                        onChange={(e) => updateItem(item._id, "description", e.target.value)}
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">वजन / मात्रा</Label>
                    <Input
                      type="number"
                      inputMode="decimal"
                      placeholder="वजन"
                      className="min-h-[44px]"
                      value={item.weight ?? ""}
                      onChange={(e) => updateItem(item._id, "weight", e.target.value ? parseFloat(e.target.value) : null)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">इकाई</Label>
                    <Select value={item.weightUnit || ""} onValueChange={(v) => updateItem(item._id, "weightUnit", v)}>
                      <SelectTrigger className="min-h-[44px]"><SelectValue placeholder="इकाई" /></SelectTrigger>
                      <SelectContent>
                        {itemCatUnits.map((u) => <SelectItem key={u} value={u}>{UNIT_LABELS[u] || u}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">संख्या</Label>
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      className="min-h-[44px]"
                      value={item.quantity ?? 1}
                      onChange={(e) => updateItem(item._id, "quantity", parseInt(e.target.value, 10) || 1)}
                    />
                  </div>
                </div>

                {selectedCategory === "clothing" && (
                  <div className="space-y-1.5">
                    <Label className="text-xs">रंग / अन्य विवरण</Label>
                    <Input
                      placeholder="रंग या अन्य विवरण"
                      className="min-h-[44px]"
                      value={item.color || ""}
                      onChange={(e) => updateItem(item._id, "color", e.target.value)}
                    />
                  </div>
                )}
              </div>
            )})}

            <Button variant="outline" className="w-full min-h-[44px]" onClick={addItem}>
              <Plus className="h-4 w-4 mr-2" /> और वस्तु जोड़ें
            </Button>

            {/* Add items from other categories */}
            {CATEGORIES.filter((c) => c.key !== selectedCategory).map((cat) => (
              <Button
                key={cat.key}
                variant="ghost"
                size="sm"
                className="text-xs text-muted-foreground"
                onClick={() => {
                  setItems((prev) => [...prev, {
                    _id: Date.now().toString(),
                    category: cat.key,
                    itemType: "",
                    description: "",
                    weight: null,
                    weightUnit: WEIGHT_UNITS[cat.key][0],
                    quantity: 1,
                    color: "",
                    note: "",
                  }])
                }}
              >
                <Plus className="h-3 w-3 mr-1" /> {cat.label} भी जोड़ें
              </Button>
            ))}

            <div className="flex gap-3 pt-4">
              <Button variant="outline" className="min-h-[44px] flex-1" onClick={() => setStep("DONOR")}>
                <ArrowLeft className="w-4 h-4 mr-2" /> पीछे
              </Button>
              <Button
                className="min-h-[44px] flex-1 bg-gradient-to-r from-orange-500 to-orange-600 text-white"
                onClick={() => {
                  for (const it of items) {
                    if (!it.itemType) return toast.error("सभी वस्तुओं का प्रकार चुनें")
                    if (it.category === "metal" && !it.description?.trim()) return toast.error("धातु वस्तु का नाम दें (हार, कंगन, मूर्ति...)")
                  }
                  setStep("PHOTOS")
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

  // ── Step 4: Photos ──
  if (step === "PHOTOS") {
    return (
      <div className="flex justify-center py-6 px-4">
        <Card className="w-full max-w-lg border-orange-200">
          <CardHeader>
            <CardTitle className="text-xl text-orange-700">फ़ोटो कैप्चर करें</CardTitle>
            <p className="text-sm text-muted-foreground">हर वस्तु की फ़ोटो लें (वैकल्पिक, क्रम में — पहली फ़ोटो पहली वस्तु की)</p>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Inline camera preview */}
            {/* Item-wise photo guide */}
            {items.length > 1 && (
              <div className="bg-orange-50 rounded-lg p-3 text-sm space-y-1">
                <p className="font-medium text-orange-700">वस्तु क्रम:</p>
                {items.map((it, i) => (
                  <p key={it._id} className={`text-xs ${i < photos.length ? "text-green-700" : "text-gray-600"}`}>
                    {i < photos.length ? "✅" : `📷`} फ़ोटो {i + 1}: {it.description || it.itemType}{it.quantity && it.quantity > 1 ? ` (×${it.quantity})` : ""}
                  </p>
                ))}
              </div>
            )}

            {photos.length < items.length && (
              <div className="space-y-3">
                <p className="text-sm text-center text-orange-600 font-medium">
                  अभी: {items[photos.length]?.description || items[photos.length]?.itemType} की फ़ोटो लें
                </p>
                <div className="relative aspect-square w-full max-w-[320px] mx-auto rounded-xl overflow-hidden border-2 border-orange-300 bg-black">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  <canvas ref={canvasRef} className="hidden" />
                </div>
                <Button
                  className="w-full max-w-[320px] mx-auto flex min-h-[52px] bg-gradient-to-r from-orange-500 to-orange-600 text-white text-base font-semibold"
                  onClick={capturePhoto}
                >
                  <Camera className="h-5 w-5 mr-2" />
                  फ़ोटो खींचें ({photos.length}/{items.length})
                </Button>
              </div>
            )}

            {photos.length >= items.length && photos.length > 0 && (
              <div className="text-center py-3">
                <Badge className="bg-green-100 text-green-700 border-green-300 text-sm px-3 py-1">
                  <CheckCircle2 className="h-4 w-4 mr-1.5" /> सभी वस्तुओं की फ़ोटो ली गईं
                </Badge>
              </div>
            )}

            {/* Photo previews with item labels */}
            {photoPreviewUrls.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {photoPreviewUrls.map((url, i) => (
                  <div key={i} className="relative rounded-lg overflow-hidden border">
                    <div className="aspect-square">
                      <img src={url} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                    </div>
                    <p className="text-[10px] text-center py-0.5 bg-gray-100 truncate px-1">
                      {items[i]?.description || items[i]?.itemType || `फ़ोटो ${i + 1}`}
                    </p>
                    <button
                      type="button"
                      onClick={() => removePhoto(i)}
                      className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-1"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* General note */}
            <div className="space-y-2">
              <Label>अतिरिक्त टिप्पणी</Label>
              <Textarea
                placeholder="कोई विशेष टिप्पणी..."
                value={generalNote}
                onChange={(e) => setGeneralNote(e.target.value)}
                rows={2}
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button variant="outline" className="min-h-[44px] flex-1" onClick={() => setStep("ITEMS")}>
                <ArrowLeft className="w-4 h-4 mr-2" /> पीछे
              </Button>
              <Button
                className="min-h-[44px] flex-1 bg-gradient-to-r from-orange-500 to-orange-600 text-white"
                onClick={() => setStep("REVIEW")}
              >
                समीक्षा करें <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ── Step 5: Review ──
  if (step === "REVIEW") {
    return (
      <div className="flex justify-center py-6 px-4">
        <Card className="w-full max-w-lg border-orange-200">
          <CardHeader>
            <CardTitle className="text-xl text-orange-700">समीक्षा करें</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Donor */}
            <div className="rounded-lg bg-orange-50 p-3 border border-orange-200 space-y-1 text-sm">
              <p><span className="font-semibold">दाता:</span> {donorName}</p>
              {donorPhone && <p><span className="font-semibold">मोबाइल:</span> {donorPhone}</p>}
              {donorAddress && <p><span className="font-semibold">पता:</span> {donorAddress}</p>}
              {location && (
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="h-3 w-3" /> {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                </p>
              )}
            </div>

            {/* Items */}
            <div className="space-y-2">
              <p className="font-semibold text-sm">दान की वस्तुएं ({items.length}):</p>
              {items.map((it, i) => (
                <div key={it._id} className="rounded border p-2.5 text-sm bg-gray-50">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{it.itemType}</span>
                    <Badge variant="outline" className="text-xs">{CATEGORY_LABELS[it.category]}</Badge>
                  </div>
                  {it.description && <p className="text-muted-foreground text-xs mt-0.5">{it.description}</p>}
                  <div className="flex gap-3 mt-1 text-xs text-muted-foreground">
                    {it.weight != null && <span>वजन: {it.weight} {UNIT_LABELS[it.weightUnit || ""] || it.weightUnit}</span>}
                    {(it.quantity || 0) > 1 && <span>संख्या: {it.quantity}</span>}
                    {it.color && <span>रंग: {it.color}</span>}
                  </div>
                </div>
              ))}
            </div>

            {/* Photos count */}
            {photos.length > 0 && (
              <div className="flex items-center gap-2 text-sm">
                <Camera className="h-4 w-4 text-gray-500" />
                <span>{photos.length} फ़ोटो संलग्न</span>
              </div>
            )}

            {generalNote && (
              <p className="text-sm"><span className="font-semibold">टिप्पणी:</span> {generalNote}</p>
            )}

            {/* Barcode mode: choice or scanning */}
            {barcodeMode === "choice" && (
              <div className="flex gap-3 pt-4">
                <Button variant="outline" className="min-h-[44px] flex-1" onClick={() => setStep("PHOTOS")}>
                  <ArrowLeft className="w-4 h-4 mr-2" /> पीछे
                </Button>
                <Button
                  disabled={createDonation.isPending || uploadPhotos.isPending}
                  className="min-h-[48px] flex-1 bg-gradient-to-r from-orange-500 to-orange-600 text-white font-semibold"
                  onClick={() => { setBarcodeMode("print"); handleSubmit() }}
                >
                  {createDonation.isPending || uploadPhotos.isPending ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> दर्ज हो रहा है...</>
                  ) : (
                    <><Printer className="w-4 h-4 mr-2" /> नया प्रिंट करें</>
                  )}
                </Button>
                <Button
                  disabled={createDonation.isPending}
                  className="min-h-[48px] flex-1 bg-gradient-to-r from-blue-500 to-blue-600 text-white font-semibold"
                  onClick={() => {
                    setBarcodeMode("scan")
                    setScanItemIndex(0)
                    setAssignedSerials({})
                    setTimeout(() => startItemScanner(), 600)
                  }}
                >
                  <ScanLine className="w-4 h-4 mr-2" /> बारकोड स्कैन करें
                </Button>
              </div>
            )}

            {barcodeMode === "scan" && (
              <div className="space-y-3 border-t pt-4">
                {/* Per-item progress */}
                <div className="space-y-1.5">
                  {items.map((it, i) => (
                    <div key={it._id} className={`flex items-center gap-2 p-2 rounded-lg text-sm ${
                      assignedSerials[it._id] ? "bg-green-50 border border-green-200" :
                      i === scanItemIndex ? "bg-blue-50 border border-blue-300" :
                      "bg-gray-50 border border-gray-200"
                    }`}>
                      {assignedSerials[it._id] ? (
                        <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                      ) : i === scanItemIndex ? (
                        <ScanLine className="h-4 w-4 text-blue-500 shrink-0 animate-pulse" />
                      ) : (
                        <div className="h-4 w-4 rounded-full border-2 border-gray-300 shrink-0" />
                      )}
                      <span className="font-medium">{it.itemType}</span>
                      {assignedSerials[it._id] && (
                        <Badge variant="outline" className="ml-auto text-[10px] border-green-300 text-green-700 font-mono">
                          {assignedSerials[it._id]}
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>

                {/* Camera + manual entry */}
                {scanItemIndex < items.length && !assignedSerials[items[scanItemIndex]?._id] && (
                  <div className="space-y-2">
                    <p className="text-sm text-blue-700 font-medium">
                      वस्तु {scanItemIndex + 1}/{items.length}: {items[scanItemIndex].itemType}
                    </p>
                    <div id="item-scanner-region" ref={scannerDivRef} className="w-full rounded-lg overflow-hidden border" />
                    <div className="flex gap-2">
                      <Input
                        placeholder="या सीरियल नंबर टाइप करें (BL-...)"
                        className="min-h-[44px]"
                        value={scanSerial}
                        onChange={(e) => setScanSerial(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Enter") handleScanBarcode(scanSerial) }}
                      />
                      <Button
                        className="min-h-[44px] bg-blue-600 hover:bg-blue-700 text-white"
                        disabled={scanLoading || !scanSerial.trim()}
                        onClick={() => handleScanBarcode(scanSerial)}
                      >
                        {scanLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "जोड़ें"}
                      </Button>
                    </div>
                  </div>
                )}

                {createDonation.isPending && (
                  <div className="flex items-center justify-center gap-2 py-2">
                    <Loader2 className="h-5 w-5 animate-spin text-orange-500" />
                    <span className="text-sm text-orange-700">दर्ज हो रहा है...</span>
                  </div>
                )}

                <div className="flex gap-3">
                  <Button variant="outline" className="min-h-[44px] flex-1" onClick={() => { stopItemScanner(); setBarcodeMode("choice"); setAssignedSerials({}) }}>
                    <ArrowLeft className="w-4 h-4 mr-2" /> वापस
                  </Button>
                </div>
              </div>
            )}

            {barcodeMode === "print" && !createDonation.isPending && !confirmedDonation && (
              <div className="flex items-center justify-center gap-2 py-2">
                <Loader2 className="h-5 w-5 animate-spin text-orange-500" />
                <span className="text-sm text-orange-700">दर्ज हो रहा है...</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  // ── Step 6: Receipt ──
  if (step === "RECEIPT" && confirmedDonation) {
    return (
      <div className="mx-auto max-w-xl space-y-6 py-4 px-4">
        <div className="flex flex-col items-center space-y-2">
          <div className="animate-bounce">
            <CheckCircle2 className="h-16 w-16 text-green-500" />
          </div>
          <h2 className="text-2xl font-bold text-green-700">वस्तु दान सफलतापूर्वक दर्ज!</h2>
          <p className="text-sm text-muted-foreground">
            रसीद: {confirmedDonation.receiptNumber} — {confirmedDonation.items.length} वस्तुएं
          </p>
        </div>

        {/* Barcode Labels */}
        {barcodeMode === "print" && confirmedDonation.items.some((it) => it.serialNumber) && (
          <div className="border border-orange-200 rounded-lg p-4 bg-orange-50/50">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <QrCode className="h-4 w-4 text-orange-600" />
                बारकोड लेबल (50 × 25 mm)
              </h3>
              <Button size="sm" variant="outline" className="text-orange-700 border-orange-300" onClick={handlePrintBarcodes}>
                <Printer className="h-3.5 w-3.5 mr-1.5" /> लेबल प्रिंट
              </Button>
            </div>
            <div ref={barcodeAreaRef} className="flex flex-wrap gap-2">
              {confirmedDonation.items.filter((it) => it.serialNumber).map((it, i) => (
                <div
                  key={i}
                  className="label inline-flex flex-col items-center justify-center border border-gray-300 bg-white p-1"
                  style={{ width: "50mm", height: "25mm" }}
                >
                  <svg data-serial={it.serialNumber} style={{ maxHeight: "15mm", maxWidth: "100%" }} />
                  <p className="item-name text-[7px] leading-tight truncate max-w-full">{it.itemType}</p>
                  <p className="date text-[6px] text-gray-500 leading-tight">
                    {format(new Date(confirmedDonation.createdAt), "dd/MM/yy")}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Scan mode: show assigned serials */}
        {barcodeMode === "scan" && Object.keys(assignedSerials).length > 0 && (
          <div className="border border-green-200 rounded-lg p-4 bg-green-50/50">
            <h3 className="font-semibold text-sm flex items-center gap-2 mb-2">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              स्कैन किये गये बारकोड
            </h3>
            <div className="space-y-1">
              {confirmedDonation.items.map((it, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <span className="font-medium">{it.itemType}</span>
                  <span className="text-muted-foreground">→</span>
                  <Badge variant="outline" className="text-[10px] border-green-300 text-green-700 font-mono">
                    {it.serialNumber}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-3">
          <Button variant="outline" className="w-full min-h-[48px] text-base" onClick={handlePrint}>
            <Printer className="mr-2 h-5 w-5" /> रसीद प्रिंट करें
          </Button>
          <Button
            className="w-full min-h-[52px] bg-gradient-to-r from-green-600 to-green-700 text-base text-white hover:from-green-700 hover:to-green-800"
            onClick={handleNewDonation}
          >
            <PlusCircle className="mr-2 h-5 w-5" /> नया वस्तु दान
          </Button>
        </div>
      </div>
    )
  }

  return null
}
