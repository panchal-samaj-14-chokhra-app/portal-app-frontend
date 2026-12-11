import ApprovalCenter from "@/components/mandir-admin/ApprovalCenter"

export default function ApprovalPage() {
  return (
    <div className="p-6 max-w-6xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold text-orange-700">लंबित अनुमोदन</h1>
      <ApprovalCenter />
    </div>
  )
}
