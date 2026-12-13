"use client"

import { Printer } from "lucide-react"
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
  const handlePrint = () => {
    const { printExpenseVoucher } = require("@/lib/thermalReceipt")
    printExpenseVoucher({
      voucherNumber: expense.voucherNumber,
      expenseDate: expense.expenseDate,
      category: expense.category,
      categoryLabel: CATEGORY_LABELS[expense.category],
      subcategory: expense.subcategory,
      paymentMode: expense.paymentMode,
      vendorName: expense.vendorName,
      description: expense.description,
      billNumber: expense.billNumber,
      amount: expense.amount,
      status: expense.status,
      staffName: expense.staffName,
      approvedBy: expense.approvedBy,
    })
  }

  return (
    <div className="flex gap-2">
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
  )
}
