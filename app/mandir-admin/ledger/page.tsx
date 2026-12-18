import FinancialLedger from "@/components/mandir-admin/FinancialLedger"

export default function LedgerPage() {
  return (
    <div className="p-3 sm:p-6 max-w-7xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold text-orange-700">लेखा-जोखा (खाता बही)</h1>
      <FinancialLedger />
    </div>
  )
}
