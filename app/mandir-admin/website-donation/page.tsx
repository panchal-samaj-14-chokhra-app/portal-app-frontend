import { redirect } from "next/navigation"

// Online donations now live under Website Management → Donations.
// Keep this route so old links and bookmarks still work.
export default function Page() {
  redirect("/mandir-admin/mandir?section=donations")
}
