"use client"

import { useState } from "react"
import { Settings, FileText, Mail, Eye, Receipt, Printer } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

const RECEIPT_FORMATS = [
  {
    id: "cash_donation",
    title: "नकद दान रसीद",
    description: "काउंटर से नकद/UPI/POS/चेक दान की रसीद",
    fields: ["रसीद संख्या", "दिनांक", "दानकर्ता नाम", "मोबाइल", "पता", "उद्देश्य", "राशि", "भुगतान माध्यम", "संदर्भ नं", "काउंटर स्टाफ"],
    source: "सेवा काउंटर → नकद दान",
    format: "ND-YYYYMMDD-XXX",
    auto: true,
  },
  {
    id: "physical_donation",
    title: "वस्तु दान रसीद",
    description: "भौतिक वस्तुओं के दान की रसीद (कपड़े, अनाज, बर्तन आदि)",
    fields: ["रसीद संख्या", "दिनांक", "दानकर्ता नाम", "मोबाइल", "पता", "वस्तुओं की सूची (नाम × मात्रा)", "काउंटर स्टाफ"],
    source: "सेवा काउंटर → वस्तु दान",
    format: "PD-YYYYMMDD-XXX",
    auto: true,
  },
  {
    id: "seva_booking",
    title: "सेवा बुकिंग रसीद",
    description: "पूजा सेवा बुकिंग की रसीद (अभिषेक, रुद्राभिषेक आदि)",
    fields: ["बुकिंग नं / Order ID", "दिनांक", "भक्त नाम", "मोबाइल", "गोत्र", "पता", "सेवा सूची (नाम × मात्रा × राशि)", "कुल राशि", "भुगतान माध्यम", "स्थिति", "सेवा दिनांक", "काउंटर स्टाफ"],
    source: "सेवा काउंटर → पूजा सेवा / ऑनलाइन बुकिंग",
    format: "SVA-YYYYMMDD-XXX",
    auto: true,
  },
  {
    id: "shringar_booking",
    title: "श्रृंगार बुकिंग रसीद",
    description: "श्रृंगार सेवा बुकिंग की रसीद",
    fields: ["Order ID", "दिनांक", "भक्त नाम", "मोबाइल", "स्लॉट", "राशि", "भुगतान माध्यम", "स्थिति"],
    source: "सेवा काउंटर → श्रृंगार / ऑनलाइन बुकिंग",
    format: "Order ID (UUID)",
    auto: true,
  },
  {
    id: "expense_voucher",
    title: "खर्च वाउचर",
    description: "मंदिर खर्चों का वाउचर",
    fields: ["वाउचर नं", "दिनांक", "श्रेणी", "विवरण", "राशि", "भुगतान माध्यम", "स्वीकृतकर्ता"],
    source: "सेवा काउंटर → खर्च प्रबंधन",
    format: "EXP-YYYYMMDD-XXX",
    auto: true,
  },
]

const EMAIL_FORMATS = [
  {
    id: "seva_booking_email",
    title: "पूजा बुकिंग रसीद ईमेल",
    description: "पूजा सेवा बुकिंग होने पर भक्त को ईमेल",
    subject: "पूजा बुकिंग रसीद — ₹{राशि} — {Order ID} | श्री त्रिपुरा सुंदरी मंदिर",
    recipients: ["भक्त (बुकिंग करने वाला)"],
    trigger: "बुकिंग भुगतान सफल होने पर",
    content: ["मंदिर हेडर", "बुकिंग विवरण", "सेवा सूची", "भुगतान जानकारी", "मंदिर फुटर"],
  },
  {
    id: "donation_email",
    title: "ऑनलाइन दान रसीद ईमेल",
    description: "ऑनलाइन दान (Cashfree) होने पर दानकर्ता को ईमेल",
    subject: "{दान प्रकार} रसीद — ₹{राशि} — {रसीद नं} | श्री त्रिपुरा सुंदरी मंदिर",
    recipients: ["दानकर्ता"],
    trigger: "ऑनलाइन दान सफल होने पर",
    content: ["मंदिर हेडर", "दान विवरण", "राशि", "भुगतान जानकारी", "मंदिर फुटर"],
  },
  {
    id: "shringar_booking_email",
    title: "श्रृंगार बुकिंग सूचना ईमेल",
    description: "नई श्रृंगार बुकिंग होने पर मंदिर टीम को ईमेल",
    subject: "नई श्रृंगार बुकिंग — {दिनांक} ({स्लॉट}) — {स्रोत}",
    recipients: ["maatripurasundarimandir@gmail.com", "lokesh (admin)", "shreetripur (admin)", "panchal samaj (admin)"],
    trigger: "श्रृंगार बुकिंग कन्फर्म होने पर",
    content: ["बुकिंग विवरण", "भक्त जानकारी", "स्लॉट", "राशि", "भुगतान स्थिति"],
  },
  {
    id: "otp_email",
    title: "OTP / लॉगिन ईमेल",
    description: "लॉगिन और रजिस्ट्रेशन के लिए OTP ईमेल",
    subject: "OTP — पंचाल समाज पोर्टल",
    recipients: ["उपयोगकर्ता"],
    trigger: "लॉगिन / रजिस्ट्रेशन अनुरोध पर",
    content: ["OTP कोड", "समय सीमा"],
  },
  {
    id: "subscriber_email",
    title: "न्यूज़लेटर / सदस्यता ईमेल",
    description: "नए सब्सक्राइबर को स्वागत ईमेल और न्यूज़लेटर",
    subject: "विषय अनुसार बदलता है",
    recipients: ["सभी सब्सक्राइबर"],
    trigger: "सदस्यता / न्यूज़लेटर भेजने पर",
    content: ["विषय", "मुख्य सामग्री", "अनसब्सक्राइब लिंक"],
  },
  {
    id: "matrimonial_email",
    title: "वैवाहिक प्रोफाइल ईमेल",
    description: "वैवाहिक प्रोफाइल स्वीकृत/अस्वीकृत होने पर ईमेल",
    subject: "प्रोफाइल स्थिति — पंचाल समाज",
    recipients: ["प्रोफाइल बनाने वाला"],
    trigger: "प्रोफाइल स्वीकृत/अस्वीकृत होने पर",
    content: ["प्रोफाइल स्थिति", "विवरण"],
  },
]

function ReceiptPreview({ receipt }: { receipt: typeof RECEIPT_FORMATS[0] }) {
  return (
    <div className="border rounded-xl p-4 bg-white shadow-sm">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-bold text-gray-800">{receipt.title}</h3>
          <p className="text-sm text-gray-500 mt-0.5">{receipt.description}</p>
        </div>
        <span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full font-medium flex items-center gap-1">
          <Printer className="h-3 w-3" /> प्रिंट
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-gray-400 text-xs mb-1">स्रोत</p>
          <p className="text-gray-700">{receipt.source}</p>
        </div>
        <div>
          <p className="text-gray-400 text-xs mb-1">रसीद नं फॉर्मेट</p>
          <p className="font-mono text-orange-700 text-xs bg-orange-50 px-2 py-1 rounded inline-block">{receipt.format}</p>
        </div>
      </div>

      <div className="mt-3">
        <p className="text-gray-400 text-xs mb-1.5">रसीद में शामिल फील्ड</p>
        <div className="flex flex-wrap gap-1.5">
          {receipt.fields.map((f) => (
            <span key={f} className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded">{f}</span>
          ))}
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-dashed text-xs text-gray-400">
        हेडर: ॥ श्री त्रिपुरासुन्दरी नमः ॥ — श्री त्रिपुरासुन्दरी मंदिर, बांसवाड़ा | फुटर: "यह कंप्यूटर जनित रसीद है"
      </div>
    </div>
  )
}

function EmailPreview({ email }: { email: typeof EMAIL_FORMATS[0] }) {
  return (
    <div className="border rounded-xl p-4 bg-white shadow-sm">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-bold text-gray-800">{email.title}</h3>
          <p className="text-sm text-gray-500 mt-0.5">{email.description}</p>
        </div>
        <span className="bg-blue-100 text-blue-700 text-xs px-2 py-1 rounded-full font-medium flex items-center gap-1">
          <Mail className="h-3 w-3" /> ईमेल
        </span>
      </div>

      <div className="space-y-2 text-sm">
        <div>
          <p className="text-gray-400 text-xs mb-0.5">विषय (Subject)</p>
          <p className="font-mono text-xs bg-blue-50 text-blue-800 px-2 py-1 rounded">{email.subject}</p>
        </div>

        <div>
          <p className="text-gray-400 text-xs mb-0.5">प्राप्तकर्ता</p>
          <div className="flex flex-wrap gap-1.5">
            {email.recipients.map((r) => (
              <span key={r} className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded">{r}</span>
            ))}
          </div>
        </div>

        <div>
          <p className="text-gray-400 text-xs mb-0.5">ट्रिगर</p>
          <p className="text-gray-700 text-sm">{email.trigger}</p>
        </div>

        <div>
          <p className="text-gray-400 text-xs mb-1">ईमेल में शामिल</p>
          <div className="flex flex-wrap gap-1.5">
            {email.content.map((c) => (
              <span key={c} className="bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded">{c}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ReceiptManagement() {
  return (
    <div className="p-3 sm:p-6 space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Settings className="h-6 w-6 text-orange-600" />
        <h1 className="text-xl sm:text-2xl font-bold text-gray-800">सिस्टम सेटिंग्स</h1>
      </div>

      <Tabs defaultValue="receipts" className="w-full">
        <TabsList className="w-full sm:w-auto overflow-x-auto">
          <TabsTrigger value="receipts" className="gap-1.5">
            <Receipt className="h-4 w-4" /> रसीद फॉर्मेट
          </TabsTrigger>
          <TabsTrigger value="emails" className="gap-1.5">
            <Mail className="h-4 w-4" /> ईमेल फॉर्मेट
          </TabsTrigger>
          <TabsTrigger value="system" className="gap-1.5">
            <Eye className="h-4 w-4" /> सिस्टम जानकारी
          </TabsTrigger>
        </TabsList>

        <TabsContent value="receipts" className="mt-4">
          <div className="mb-3">
            <p className="text-sm text-gray-500">सिस्टम में कुल <span className="font-bold text-orange-700">{RECEIPT_FORMATS.length}</span> प्रकार की रसीदें बनती हैं। सभी रसीदें स्वचालित रूप से बनती और प्रिंट होती हैं।</p>
          </div>
          <div className="grid gap-4">
            {RECEIPT_FORMATS.map((r) => (
              <ReceiptPreview key={r.id} receipt={r} />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="emails" className="mt-4">
          <div className="mb-3">
            <p className="text-sm text-gray-500">सिस्टम से कुल <span className="font-bold text-blue-700">{EMAIL_FORMATS.length}</span> प्रकार की ईमेल भेजी जाती हैं। सभी ईमेल <span className="font-mono text-xs bg-gray-100 px-1 rounded">mehulpanchal2410@gmail.com</span> से भेजी जाती हैं।</p>
          </div>
          <div className="grid gap-4">
            {EMAIL_FORMATS.map((e) => (
              <EmailPreview key={e.id} email={e} />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="system" className="mt-4">
          <div className="grid gap-4">
            <div className="border rounded-xl p-4 bg-white shadow-sm">
              <h3 className="font-bold text-gray-800 mb-3">भुगतान गेटवे</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between py-1 border-b border-gray-100">
                  <span className="text-gray-600">प्रदाता</span>
                  <span className="font-medium">Cashfree Payments</span>
                </div>
                <div className="flex justify-between py-1 border-b border-gray-100">
                  <span className="text-gray-600">ऑनलाइन भुगतान</span>
                  <span className="text-green-600 font-medium">सक्रिय</span>
                </div>
                <div className="flex justify-between py-1 border-b border-gray-100">
                  <span className="text-gray-600">काउंटर UPI (SoftPOS)</span>
                  <span className="text-green-600 font-medium">सक्रिय — Terminal #329750</span>
                </div>
                <div className="flex justify-between py-1 border-b border-gray-100">
                  <span className="text-gray-600">वेबहुक</span>
                  <span className="font-mono text-xs bg-gray-100 px-2 py-0.5 rounded">/donations/webhook, /estore-orders/webhook, /counter-qr/webhook</span>
                </div>
              </div>
            </div>

            <div className="border rounded-xl p-4 bg-white shadow-sm">
              <h3 className="font-bold text-gray-800 mb-3">भुगतान माध्यम (काउंटर)</h3>
              <div className="flex flex-wrap gap-2">
                {["नकद (CASH)", "UPI (QR Code)", "POS कार्ड", "चेक (CHEQUE)", "डिमांड ड्राफ्ट (DD)"].map((m) => (
                  <span key={m} className="bg-green-50 text-green-700 text-sm px-3 py-1 rounded-full border border-green-200">{m}</span>
                ))}
              </div>
            </div>

            <div className="border rounded-xl p-4 bg-white shadow-sm">
              <h3 className="font-bold text-gray-800 mb-3">सेवा काउंटर मॉड्यूल</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                {[
                  "नकद दान (Cash Donation)",
                  "वस्तु दान (Physical Donation)",
                  "पूजा सेवा बुकिंग (Seva Booking)",
                  "श्रृंगार बुकिंग (Shringar)",
                  "खर्च प्रबंधन (Expense Manager)",
                  "दान इतिहास (Donation History)",
                  "बुकिंग इतिहास (Booking History)",
                  "काउंटर डैशबोर्ड (Dashboard)",
                ].map((m) => (
                  <div key={m} className="flex items-center gap-2 py-1">
                    <span className="h-2 w-2 rounded-full bg-green-500" />
                    <span className="text-gray-700">{m}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border rounded-xl p-4 bg-white shadow-sm">
              <h3 className="font-bold text-gray-800 mb-3">एडमिन मॉड्यूल</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                {[
                  "Dashboard 360°",
                  "बैंक खाते (Bank Management)",
                  "ऑनलाइन भुगतान (Online Payments)",
                  "POS भुगतान (POS Payments)",
                  "सेटलमेंट (Settlements)",
                  "इन्वेंटरी (Inventory & Barcode)",
                  "एसेट प्रबंधन (Asset Management)",
                  "परचेस ऑर्डर (Purchase Orders)",
                  "डॉक्यूमेंट (Document Management)",
                  "दान पेटी (Donation Box)",
                  "भक्त सूची (Devotee List)",
                  "वित्तीय लेजर (Financial Ledger)",
                  "कैश बुक (Cash Book)",
                  "अनुमोदन केंद्र (Approval Center)",
                  "दर्शन प्रबंधन (Darshan)",
                  "ड्यूटी रजिस्टर (Duty Register)",
                ].map((m) => (
                  <div key={m} className="flex items-center gap-2 py-1">
                    <span className="h-2 w-2 rounded-full bg-orange-500" />
                    <span className="text-gray-700">{m}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
