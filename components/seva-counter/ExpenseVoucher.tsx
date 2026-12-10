"use client"

import { useRef } from "react"
import { format } from "date-fns"
import { Printer, Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { Expense } from "@/data-hooks/requests/expense"

const CATEGORY_LABELS: Record<string, string> = {
  puja_samagri: "पूजा सामग्री",
  flower_decoration: "फूल एवं सजावट",
  food_annakshetra: "भोजन एवं अन्नक्षेत्र",
  cleaning_maintenance: "सफाई एवं रखरखाव",
  electricity_water: "बिजली एवं पानी",
  festival_expenses: "त्योहार खर्च",
  office_expenses: "कार्यालय खर्च",
  transportation: "परिवहन",
  construction_repair: "निर्माण एवं मरम्मत",
  salary_wages: "वेतन एवं मजदूरी",
  miscellaneous: "विविध",
}

const PAYMENT_LABELS: Record<string, string> = {
  CASH: "नकद",
  UPI: "UPI",
  BANK_TRANSFER: "बैंक ट्रांसफर",
  CHEQUE: "चेक",
  DD: "डिमांड ड्राफ्ट",
  POS_CARD: "कार्ड (POS)",
}

const STATUS_LABELS: Record<string, string> = {
  PENDING: "लंबित",
  APPROVED: "स्वीकृत",
  REJECTED: "अस्वीकृत",
  PAID: "भुगतान हो गया",
}

export default function ExpenseVoucher({
  expense,
  onClose,
}: {
  expense: Expense
  onClose?: () => void
}) {
  const printRef = useRef<HTMLDivElement>(null)

  const handlePrint = () => {
    const content = printRef.current
    if (!content) return
    const win = window.open("", "_blank")
    if (!win) return
    win.document.write(`
      <html>
        <head>
          <title>Expense Voucher - ${expense.voucherNumber}</title>
          <style>
            body { font-family: 'Noto Sans Devanagari', sans-serif; padding: 20px; }
            .voucher { max-width: 600px; margin: 0 auto; border: 2px solid #c2410c; padding: 24px; }
            .header { text-align: center; border-bottom: 2px solid #ea580c; padding-bottom: 16px; margin-bottom: 16px; }
            .header h1 { color: #c2410c; font-size: 20px; margin: 0; }
            .header h2 { color: #ea580c; font-size: 16px; margin: 4px 0 0; }
            .header h3 { color: #666; font-size: 13px; margin: 4px 0 0; font-weight: normal; }
            .row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px dashed #ddd; }
            .label { color: #666; font-size: 13px; }
            .value { font-weight: 600; font-size: 14px; }
            .amount-row { background: #fff7ed; padding: 12px; border-radius: 8px; text-align: center; margin: 16px 0; }
            .amount-row .label { font-size: 14px; }
            .amount-row .value { font-size: 28px; color: #c2410c; }
            .signatures { display: flex; justify-content: space-between; margin-top: 32px; padding-top: 16px; border-top: 1px solid #ddd; }
            .sig { text-align: center; }
            .sig-line { width: 120px; border-top: 1px solid #333; margin-top: 40px; padding-top: 4px; font-size: 12px; }
            @media print { body { margin: 0; } }
          </style>
        </head>
        <body>
          ${content.innerHTML}
        </body>
      </html>
    `)
    win.document.close()
    win.print()
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2 print:hidden">
        <Button onClick={handlePrint} className="bg-orange-600 hover:bg-orange-700 text-white">
          <Printer className="h-4 w-4 mr-2" />
          प्रिंट करें
        </Button>
        {onClose && (
          <Button variant="outline" onClick={onClose}>
            बंद करें
          </Button>
        )}
      </div>

      <div ref={printRef}>
        <div className="voucher" style={{ maxWidth: 600, margin: "0 auto", border: "2px solid #c2410c", padding: 24, borderRadius: 12 }}>
          <div style={{ textAlign: "center", borderBottom: "2px solid #ea580c", paddingBottom: 16, marginBottom: 16 }}>
            <h1 style={{ color: "#c2410c", fontSize: 20, margin: 0, fontWeight: 700 }}>
              श्री त्रिपुरा सुंदरी मंदिर
            </h1>
            <h2 style={{ color: "#ea580c", fontSize: 16, margin: "4px 0 0", fontWeight: 600 }}>
              EXPENSE VOUCHER / खर्च वाउचर
            </h2>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px dashed #ddd" }}>
            <span style={{ color: "#666", fontSize: 13 }}>वाउचर नं.</span>
            <span style={{ fontWeight: 600, fontSize: 14 }}>{expense.voucherNumber}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px dashed #ddd" }}>
            <span style={{ color: "#666", fontSize: 13 }}>दिनांक</span>
            <span style={{ fontWeight: 600, fontSize: 14 }}>
              {format(new Date(expense.expenseDate), "dd MMM yyyy")}
            </span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px dashed #ddd" }}>
            <span style={{ color: "#666", fontSize: 13 }}>श्रेणी</span>
            <span style={{ fontWeight: 600, fontSize: 14 }}>
              {CATEGORY_LABELS[expense.category] || expense.category}
            </span>
          </div>
          {expense.subcategory && (
            <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px dashed #ddd" }}>
              <span style={{ color: "#666", fontSize: 13 }}>उप-श्रेणी</span>
              <span style={{ fontWeight: 600, fontSize: 14 }}>{expense.subcategory}</span>
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px dashed #ddd" }}>
            <span style={{ color: "#666", fontSize: 13 }}>भुगतान माध्यम</span>
            <span style={{ fontWeight: 600, fontSize: 14 }}>
              {PAYMENT_LABELS[expense.paymentMode] || expense.paymentMode}
            </span>
          </div>
          {expense.vendorName && (
            <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px dashed #ddd" }}>
              <span style={{ color: "#666", fontSize: 13 }}>विक्रेता / दुकान</span>
              <span style={{ fontWeight: 600, fontSize: 14 }}>{expense.vendorName}</span>
            </div>
          )}
          {expense.description && (
            <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px dashed #ddd" }}>
              <span style={{ color: "#666", fontSize: 13 }}>विवरण</span>
              <span style={{ fontWeight: 600, fontSize: 14 }}>{expense.description}</span>
            </div>
          )}
          {expense.billNumber && (
            <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px dashed #ddd" }}>
              <span style={{ color: "#666", fontSize: 13 }}>बिल / इनवॉइस नं.</span>
              <span style={{ fontWeight: 600, fontSize: 14 }}>{expense.billNumber}</span>
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px dashed #ddd" }}>
            <span style={{ color: "#666", fontSize: 13 }}>स्थिति</span>
            <span style={{ fontWeight: 600, fontSize: 14 }}>
              {STATUS_LABELS[expense.status] || expense.status}
            </span>
          </div>

          <div style={{ background: "#fff7ed", padding: 12, borderRadius: 8, textAlign: "center", margin: "16px 0" }}>
            <div style={{ color: "#666", fontSize: 14 }}>कुल राशि</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: "#c2410c" }}>
              ₹{expense.amount.toLocaleString("en-IN")}
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 32, paddingTop: 16, borderTop: "1px solid #ddd" }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ width: 120, borderTop: "1px solid #333", marginTop: 40, paddingTop: 4, fontSize: 12 }}>
                {expense.staffName || "काउंटर मैनेजर"}
              </div>
              <div style={{ fontSize: 11, color: "#999" }}>बनाया</div>
            </div>
            <div style={{ textAlign: "center" }}>
              <div style={{ width: 120, borderTop: "1px solid #333", marginTop: 40, paddingTop: 4, fontSize: 12 }}>
                _______________
              </div>
              <div style={{ fontSize: 11, color: "#999" }}>सत्यापनकर्ता</div>
            </div>
            <div style={{ textAlign: "center" }}>
              <div style={{ width: 120, borderTop: "1px solid #333", marginTop: 40, paddingTop: 4, fontSize: 12 }}>
                {expense.approvedBy || "_______________"}
              </div>
              <div style={{ fontSize: 11, color: "#999" }}>स्वीकृतकर्ता</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
