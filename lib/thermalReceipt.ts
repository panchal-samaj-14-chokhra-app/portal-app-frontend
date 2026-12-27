/**
 * Unified 72mm (3-inch) thermal receipt builder for seva counter.
 * All receipts share the same header, footer, font sizes and print method.
 */

const TEMPLE_HEADER = `
  <div style="text-align:center;margin-bottom:2mm">
    <div style="font-size:10px;color:#c2410c">॥ श्री त्रिपुरासुन्दरी नमः ॥</div>
    <div style="font-size:14px;font-weight:bold;line-height:1.3">श्री त्रिपुरासुन्दरी मंदिर</div>
    <div style="font-size:10px;color:#444">व्यवस्थापक मण्डल, बांसवाड़ा (राज.)</div>
    <div style="border-top:1px dashed #000;margin-top:2mm"></div>
  </div>`

function templeFooter(staffName?: string | null, extraLine?: string | null) {
  return `
  <div style="border-top:1px dashed #000;margin-top:2mm;padding-top:2mm;text-align:center">
    <div style="font-size:10px;font-weight:600;color:#c2410c">माँ त्रिपुरा सुंदरी के श्रीचरणों में सादर समर्पित</div>
    <div style="font-size:9px;color:#555;margin-top:1mm">
      ${staffName ? `<div>काउंटर: ${staffName}</div>` : ""}
      ${extraLine ? `<div>${extraLine}</div>` : ""}
      <div>यह कंप्यूटर जनित रसीद है</div>
    </div>
  </div>`
}

const BASE_STYLES = `
  @page { size: 72mm auto; margin: 0; }
  * { margin:0; padding:0; box-sizing:border-box; }
  html, body { height: auto !important; min-height: 0 !important; }
  body { font-family: 'Noto Sans Devanagari', sans-serif; width:72mm; padding:2mm 3mm; font-size:11px; color:#000; line-height:1.4; }
  .title { text-align:center; font-size:12px; font-weight:bold; color:#c2410c; margin:1mm 0 2mm; }
  .sep { border-top:1px dashed #000; margin:1.5mm 0; }
  .row { display:flex; justify-content:space-between; padding:0.5mm 0; }
  .row .lbl { color:#333; }
  .row .val { font-weight:600; text-align:right; max-width:60%; }
  .amount-box { text-align:center; border:1px solid #c2410c; border-radius:2mm; padding:2mm; margin:2mm 0; }
  .amount-box .amt { font-size:16px; font-weight:bold; color:#c2410c; }
  .amount-box .sub { font-size:9px; color:#555; }
  table { width:100%; border-collapse:collapse; margin:1mm 0; }
  th { font-size:10px; font-weight:600; text-align:left; border-bottom:1px solid #333; padding:0.5mm 0; }
  th:last-child, td:last-child { text-align:right; }
  th:nth-child(2), td:nth-child(2) { text-align:center; }
  td { font-size:11px; padding:0.5mm 0; border-bottom:1px dotted #ccc; }
  .total-row td { border-top:1px solid #333; border-bottom:none; font-weight:bold; font-size:12px; padding-top:1mm; }
  .badge { display:inline-block; padding:0.5mm 2mm; border-radius:1mm; font-size:10px; font-weight:600; }
  .badge-green { background:#dcfce7; color:#166534; }
  .badge-amber { background:#fef3c7; color:#92400e; }
  .badge-red { background:#fee2e2; color:#991b1b; }
  @media print { html, body { height: auto !important; } }
`

const fmtCurrency = (n: number) => `₹${new Intl.NumberFormat("hi-IN").format(Math.round(n))}`

function statusBadge(status: string) {
  const map: Record<string, { label: string; cls: string }> = {
    PAID: { label: "सफल", cls: "badge-green" },
    PENDING: { label: "लंबित", cls: "badge-amber" },
    CANCELLED: { label: "रद्द", cls: "badge-red" },
    FAILED: { label: "असफल", cls: "badge-red" },
    REFUNDED: { label: "वापसी", cls: "badge-amber" },
    APPROVED: { label: "स्वीकृत", cls: "badge-green" },
    REJECTED: { label: "अस्वीकृत", cls: "badge-red" },
  }
  const s = map[status] || { label: status, cls: "" }
  return `<span class="badge ${s.cls}">${s.label}</span>`
}

const PAYMENT_LABELS: Record<string, string> = {
  CASH: "नकद", UPI: "UPI", POS_CARD: "कार्ड (POS)", POS: "POS/कार्ड",
  CHEQUE: "चेक", DD: "डिमांड ड्राफ्ट", BANK_TRANSFER: "बैंक ट्रांसफर",
  OTHER: "अन्य", ONLINE: "ऑनलाइन",
}

function paymentLabel(method?: string | null) {
  return PAYMENT_LABELS[method || ""] || method || "—"
}

function row(label: string, value: string) {
  return `<div class="row"><span class="lbl">${label}</span><span class="val">${value}</span></div>`
}

function printThermalReceipt(title: string, body: string, staffName?: string | null, extraFooter?: string | null) {
  const html = `<!DOCTYPE html><html><head><title>${title}</title><style>${BASE_STYLES}</style></head><body>
    ${TEMPLE_HEADER}
    <div class="title">${title}</div>
    ${body}
    ${templeFooter(staffName, extraFooter)}
  </body></html>`

  const win = window.open("", "_blank", "width=320,height=400")
  if (!win) return
  win.document.write(html)
  win.document.close()

  // The page must be exactly as tall as the receipt. If the content is even a fraction of a pixel taller
  // than the page, the browser starts a second (blank) page and the printer feeds/cuts an extra slip.
  // So: wait for fonts, measure the real (fractional) height incl. body padding, round UP, add a small
  // tail for the tear/cut, and clip anything that could still spill over.
  const measureAndPrint = () => {
    const doc = win.document
    const px = Math.ceil(doc.documentElement.getBoundingClientRect().height)
    const mm = Math.ceil((px * 25.4) / 96) + 4
    const style = doc.createElement("style")
    style.textContent = `
      @page { size: 72mm ${mm}mm; margin: 0; }
      @media print { html, body { height: auto !important; overflow: hidden !important; } }`
    doc.head.appendChild(style)
    setTimeout(() => { win.print(); win.close() }, 150)
  }
  const fontsReady: Promise<unknown> = (win.document as any).fonts?.ready ?? Promise.resolve()
  setTimeout(() => { fontsReady.then(measureAndPrint, measureAndPrint) }, 300)
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Receipt builders
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface SevaReceiptData {
  bookingNumber?: string | null
  orderId?: string | null
  createdAt: string
  customerName: string
  customerPhone: string
  customerGotra?: string | null
  customerAddress?: string | null
  items: { name: string; price: number; quantity: number }[]
  amount: number
  paymentMethod?: string | null
  status: string
  transactionRef?: string | null
  serviceDate?: string | null
  staffName?: string | null
}

export function printSevaReceipt(d: SevaReceiptData) {
  const dateStr = d.createdAt ? new Date(d.createdAt).toLocaleString("hi-IN", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit", hour12: true }) : "—"
  const sevaDate = d.serviceDate ? new Date(d.serviceDate).toLocaleDateString("hi-IN", { day: "2-digit", month: "2-digit", year: "numeric" }) : null

  let body = ""
  body += row("रसीद संख्या", d.bookingNumber || d.orderId || "—")
  body += row("दिनांक", dateStr)
  body += `<div class="sep"></div>`
  body += row("भक्त", d.customerName)
  body += row("मोबाइल", d.customerPhone)
  if (d.customerGotra) body += row("गोत्र", d.customerGotra)
  if (d.customerAddress) body += row("पता", d.customerAddress)
  body += `<div class="sep"></div>`

  body += `<table><thead><tr><th>सेवा</th><th>मात्रा</th><th>राशि</th></tr></thead><tbody>`
  for (const item of d.items) {
    body += `<tr><td>${item.name}</td><td>${item.quantity}</td><td>${fmtCurrency(item.price * item.quantity)}</td></tr>`
  }
  body += `</tbody><tfoot><tr class="total-row"><td colspan="2">कुल राशि</td><td>${fmtCurrency(d.amount)}</td></tr></tfoot></table>`

  body += `<div class="sep"></div>`
  body += row("भुगतान", paymentLabel(d.paymentMethod))
  body += row("स्थिति", statusBadge(d.status))
  if (d.transactionRef) body += row("संदर्भ", d.transactionRef)
  if (sevaDate) body += row("सेवा दिनांक", sevaDate)

  printThermalReceipt("सेवा बुकिंग रसीद", body, d.staffName)
}

export interface ShringarReceiptData {
  date: string
  slot?: string
  name: string
  phone: string
  email?: string
  amount: number
  paymentMethod?: string
  paymentStatus?: string
  transactionRef?: string
  staffName?: string
  createdAt: string
}

export function printShringarReceipt(d: ShringarReceiptData, slotLabel?: string) {
  const dateStr = new Date(d.createdAt).toLocaleString("hi-IN", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit", hour12: true })

  let body = ""
  body += row("दिनांक", dateStr)
  body += `<div class="sep"></div>`
  body += row("श्रृंगार तिथि", d.date)
  if (d.slot) body += row("स्लॉट", slotLabel || d.slot)
  body += row("भक्त", d.name)
  body += row("मोबाइल", d.phone)
  if (d.email) body += row("ईमेल", d.email)
  body += `<div class="sep"></div>`

  body += `<div class="amount-box"><div class="sub">श्रृंगार राशि</div><div class="amt">${fmtCurrency(d.amount)}</div></div>`

  body += row("भुगतान", paymentLabel(d.paymentMethod))
  body += row("स्थिति", statusBadge(d.paymentStatus || "PENDING"))
  if (d.transactionRef) body += row("संदर्भ", d.transactionRef)

  printThermalReceipt("श्रृंगार बुकिंग रसीद", body, d.staffName)
}

export interface CashDonationReceiptData {
  receiptNumber: string
  donorName: string
  donorPhone?: string | null
  donorAddress?: string | null
  purpose: string
  purposeLabel?: string | null
  customPurpose?: string | null
  paymentMethod: string
  totalAmount: number
  transactionRef?: string | null
  denominations?: { notes?: Record<number, number>; coins?: Record<number, number> } | null
  note?: string | null
  staffName?: string | null
  createdAt: string
}

export function printCashDonationReceipt(d: CashDonationReceiptData) {
  const dateStr = new Date(d.createdAt).toLocaleString("hi-IN", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit", hour12: true })
  const isCash = d.paymentMethod === "CASH"
  const NOTE_DENOMS = [500, 200, 100, 50, 20, 10]
  const COIN_DENOMS = [20, 10, 5, 2, 1]

  let body = ""
  body += row("रसीद", d.receiptNumber)
  body += row("दिनांक", dateStr)
  body += `<div class="sep"></div>`
  body += row("दाता", d.donorName)
  if (d.donorPhone) body += row("मोबाइल", d.donorPhone)
  if (d.donorAddress) body += row("पता", d.donorAddress)
  body += row("उपलक्ष्य", d.purposeLabel || d.customPurpose || d.purpose)
  body += row("भुगतान", paymentLabel(d.paymentMethod))
  body += `<div class="sep"></div>`

  if (isCash && d.denominations) {
    const notes = d.denominations.notes || {}
    const coins = d.denominations.coins || {}
    const hasNotes = NOTE_DENOMS.some(dn => notes[dn])
    const hasCoins = COIN_DENOMS.some(dn => coins[dn])

    if (hasNotes || hasCoins) {
      body += `<div style="font-size:10px;font-weight:600;margin-bottom:1mm">नकद विवरण:</div>`
      for (const dn of NOTE_DENOMS) {
        if (notes[dn]) body += `<div class="row" style="padding-left:2mm"><span>₹${dn} × ${notes[dn]}</span><span class="val">${fmtCurrency(dn * notes[dn])}</span></div>`
      }
      for (const dn of COIN_DENOMS) {
        if (coins[dn]) body += `<div class="row" style="padding-left:2mm"><span>₹${dn} सि. × ${coins[dn]}</span><span class="val">${fmtCurrency(dn * coins[dn])}</span></div>`
      }
    }
  }

  body += `<div class="amount-box"><div class="sub">कुल दान राशि</div><div class="amt">${fmtCurrency(d.totalAmount)}</div></div>`

  if (!isCash && d.transactionRef) body += row("Ref", d.transactionRef)
  if (d.note) body += row("टिप्पणी", d.note)

  printThermalReceipt("दान रसीद", body, d.staffName)
}

export interface PhysicalDonationReceiptData {
  receiptNumber: string
  donorName: string
  donorPhone?: string | null
  donorAddress?: string | null
  items: { name: string; quantity: number; unit?: string | null; estimatedValue?: number | null }[]
  totalEstimatedValue?: number | null
  note?: string | null
  staffName?: string | null
  createdAt: string
}

export function printPhysicalDonationReceipt(d: PhysicalDonationReceiptData) {
  const dateStr = new Date(d.createdAt).toLocaleString("hi-IN", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit", hour12: true })

  let body = ""
  body += row("रसीद", d.receiptNumber)
  body += row("दिनांक", dateStr)
  body += `<div class="sep"></div>`
  body += row("दाता", d.donorName)
  if (d.donorPhone) body += row("मोबाइल", d.donorPhone)
  if (d.donorAddress) body += row("पता", d.donorAddress)
  body += `<div class="sep"></div>`

  body += `<table><thead><tr><th>वस्तु</th><th>मात्रा</th><th>मूल्य</th></tr></thead><tbody>`
  for (const item of d.items) {
    const qty = item.unit ? `${item.quantity} ${item.unit}` : String(item.quantity)
    body += `<tr><td>${item.name}</td><td>${qty}</td><td>${item.estimatedValue ? fmtCurrency(item.estimatedValue) : "—"}</td></tr>`
  }
  if (d.totalEstimatedValue) {
    body += `<tr class="total-row"><td colspan="2">अनुमानित मूल्य</td><td>${fmtCurrency(d.totalEstimatedValue)}</td></tr>`
  }
  body += `</tbody></table>`

  if (d.note) body += row("टिप्पणी", d.note)

  printThermalReceipt("वस्तु दान रसीद", body, d.staffName)
}

export interface ExpenseVoucherData {
  voucherNumber: string
  expenseDate: string
  category: string
  categoryLabel?: string
  subcategory?: string
  paymentMode: string
  vendorName?: string
  description?: string
  billNumber?: string
  amount: number
  status: string
  staffName?: string
  approvedBy?: string
}

export function printExpenseVoucher(d: ExpenseVoucherData) {
  const dateStr = new Date(d.expenseDate).toLocaleDateString("hi-IN", { day: "2-digit", month: "short", year: "numeric" })

  let body = ""
  body += row("वाउचर नं.", d.voucherNumber)
  body += row("दिनांक", dateStr)
  body += `<div class="sep"></div>`
  body += row("श्रेणी", d.categoryLabel || d.category)
  if (d.subcategory) body += row("उप-श्रेणी", d.subcategory)
  body += row("भुगतान", paymentLabel(d.paymentMode))
  if (d.vendorName) body += row("विक्रेता", d.vendorName)
  if (d.description) body += row("विवरण", d.description)
  if (d.billNumber) body += row("बिल नं.", d.billNumber)
  body += row("स्थिति", statusBadge(d.status))

  body += `<div class="amount-box"><div class="sub">कुल राशि</div><div class="amt">${fmtCurrency(d.amount)}</div></div>`

  let footer = ""
  if (d.approvedBy) footer = `स्वीकृत: ${d.approvedBy}`

  printThermalReceipt("खर्च वाउचर", body, d.staffName, footer)
}

export interface OnlineDonationReceiptData {
  orderId: string
  donorName: string
  donorPhone?: string
  donorEmail?: string
  amount: number
  status: string
  paymentMethod?: string
  cfPaymentId?: string
  note?: string
  paidAt?: string
  createdAt: string
}

export function printOnlineDonationReceipt(d: OnlineDonationReceiptData) {
  const dateStr = new Date(d.paidAt || d.createdAt).toLocaleString("hi-IN", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit", hour12: true })

  let body = ""
  body += row("ऑर्डर ID", d.orderId)
  body += row("दिनांक", dateStr)
  body += `<div class="sep"></div>`
  body += row("दाता", d.donorName)
  if (d.donorPhone) body += row("मोबाइल", d.donorPhone)
  if (d.donorEmail) body += row("ईमेल", d.donorEmail)
  if (d.note) body += row("उपलक्ष्य", d.note)
  body += `<div class="sep"></div>`

  body += `<div class="amount-box"><div class="sub">दान राशि</div><div class="amt">${fmtCurrency(d.amount)}</div></div>`

  body += row("भुगतान", paymentLabel(d.paymentMethod))
  body += row("स्थिति", statusBadge(d.status))
  if (d.cfPaymentId) body += row("Ref", d.cfPaymentId)

  printThermalReceipt("ऑनलाइन दान रसीद", body)
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Shringar booking list (date-range statement)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface ShringarListBooking {
  date: string // YYYY-MM-DD
  slot: string | null
  name: string
  phone?: string | null
  status: string // pending | confirmed | blocked | cancelled
  paymentStatus?: string | null
  paymentMethod?: string | null
  amount?: number | null
  source?: string
  note?: string | null
}

const LIST_SLOTS: { key: string; label: string }[] = [
  { key: "pratah", label: "प्रातः" },
  { key: "madhyantar", label: "मध्या." },
]
const LIST_MONTHS = ["जन.", "फ़र.", "मार्च", "अप्रै.", "मई", "जून", "जुला.", "अग.", "सितं.", "अक्टू.", "नवं.", "दिसं."]
const LIST_WEEKDAYS = ["रवि", "सोम", "मंगल", "बुध", "गुरु", "शुक्र", "शनि"]

const escHtml = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string)

function listDateLabel(s: string, withWeekday = true) {
  const [y, m, d] = s.split("-").map(Number)
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay()
  return `${withWeekday ? LIST_WEEKDAYS[wd] + ", " : ""}${d} ${LIST_MONTHS[m - 1]} ${y}`
}

function listDays(from: string, to: string) {
  const out: string[] = []
  const d = new Date(`${from}T00:00:00Z`)
  const end = new Date(`${to}T00:00:00Z`)
  while (d <= end) {
    out.push(d.toISOString().slice(0, 10))
    d.setUTCDate(d.getUTCDate() + 1)
  }
  return out
}

const maskPhone = (p?: string | null) => (p ? `****${String(p).slice(-4)}` : "")

function listEntry(slotLabel: string, b?: ShringarListBooking) {
  const head = `<div class="row" style="justify-content:flex-start;gap:2mm"><span style="min-width:12mm;font-weight:600">${slotLabel}</span>`
  if (!b) return `${head}<span style="color:#666">— खाली —</span></div>`
  if (b.status === "blocked") return `${head}<span>[बंद] ${escHtml(b.note || b.name)}</span></div>`
  const paid = b.paymentStatus === "PAID"
  const meta = [
    maskPhone(b.phone),
    b.paymentMethod ? paymentLabel(b.paymentMethod) : b.source === "website" ? "ऑनलाइन" : "",
    paid ? "✔" : b.status === "pending" ? "⏳ प्रतीक्षा" : "भुगतान बाकी",
  ].filter(Boolean).join(" · ")
  return `${head}<span style="font-weight:600;word-break:break-word">${escHtml(b.name)}</span></div>
    <div style="padding-left:14mm;font-size:10px;color:#333">${escHtml(meta)}</div>`
}

/** Prints every day and slot between from and to (inclusive) on a 72mm thermal roll. */
export function printShringarList(from: string, to: string, bookings: ShringarListBooking[], staffName?: string) {
  const days = listDays(from, to)
  const live = bookings.filter((b) => b.status !== "cancelled" && b.date >= from && b.date <= to)

  let booked = 0, blocked = 0, empty = 0, total = 0
  const byMethod: Record<string, number> = {}

  let body = `<div style="text-align:center;font-size:11px;font-weight:600">${listDateLabel(from, false)}${from !== to ? ` – ${listDateLabel(to, false)}` : ""}</div>`
  body += `<div style="text-align:center;font-size:9px;color:#555">(${days.length} दिन)</div>`

  for (const day of days) {
    const dayRows = live.filter((b) => b.date === day)
    body += `<div class="sep"></div><div style="font-weight:bold;font-size:11px;margin-bottom:0.5mm">${listDateLabel(day)}</div>`
    for (const s of LIST_SLOTS) {
      const inSlot = dayRows.filter((b) => b.slot === s.key)
      if (inSlot.length === 0) { empty++; body += listEntry(s.label) }
      for (const b of inSlot) body += listEntry(s.label, b)
    }
    // bookings saved without a recognised slot still need to be seen
    for (const b of dayRows.filter((r) => !LIST_SLOTS.some((s) => s.key === r.slot))) body += listEntry("—", b)

    for (const b of dayRows) {
      if (b.status === "blocked") { blocked++; continue }
      booked++
      if (b.paymentStatus === "PAID" && b.amount) {
        const m = paymentLabel(b.paymentMethod || (b.source === "website" ? "ONLINE" : "OTHER"))
        byMethod[m] = (byMethod[m] || 0) + b.amount
        total += b.amount
      }
    }
  }

  body += `<div style="border-top:2px solid #000;margin:2mm 0 1mm"></div>`
  body += `<div style="font-weight:bold;font-size:11px">सारांश</div>`
  body += row("कुल स्लॉट", String(days.length * LIST_SLOTS.length))
  body += row("बुक", String(booked))
  body += row("खाली", String(empty))
  if (blocked) body += row("बंद", String(blocked))
  const methods = Object.entries(byMethod)
  if (methods.length) {
    body += `<div class="sep"></div>`
    for (const [m, amt] of methods) body += row(m, fmtCurrency(amt))
    body += `<div class="row" style="font-weight:bold;font-size:12px;border-top:1px solid #000;margin-top:1mm;padding-top:1mm"><span>कुल प्राप्त राशि</span><span>${fmtCurrency(total)}</span></div>`
  }

  const printedAt = new Date().toLocaleString("hi-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true })
  body += `<div style="margin-top:5mm;font-size:10px">हस्ताक्षर: ____________________</div>`
  printThermalReceipt("श्रृंगार बुकिंग सूची", body, staffName, `प्रिंट: ${printedAt}`)
}
