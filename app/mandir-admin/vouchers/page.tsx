"use client"

import VoucherTable from "@/components/mandir-admin/VoucherTable"

export default function Page() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-orange-700">वाउचर रजिस्टर</h1>
      <VoucherTable />
    </div>
  )
}
