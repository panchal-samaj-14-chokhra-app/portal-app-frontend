"use client";
import { useState } from "react"
import { useSession, signOut } from "next-auth/react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LogOut, Landmark, Menu, ClipboardList, Wallet, Building2, ChevronDown,
  ArrowRightLeft, UserCircle, LayoutDashboard, ShieldCheck, FileBarChart,
  IndianRupee, Calendar, ShoppingBag, Sparkles, UtensilsCrossed, CalendarDays,
  HandCoins, FileText, CreditCard, Package, ShoppingCart, QrCode, Users,
  Heart, Monitor, BarChart3, ScrollText, Bell, Globe, Camera, Settings, Archive,
  Gift, Clock, BookOpen, Banknote,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import ProfileDialog from "@/components/seva-counter/ProfileDialog"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

type NavItem = { href: string; label: string; icon: typeof Landmark }
type NavGroup = { group: string; icon: typeof Building2; items: NavItem[] }
type SidebarEntry = NavItem | NavGroup

const SIDEBAR: SidebarEntry[] = [
  { href: "/mandir-admin/financial-dashboard", label: "डैशबोर्ड 360°", icon: LayoutDashboard },
  {
    group: "दान प्रबंधन",
    icon: HandCoins,
    items: [
      { href: "/mandir-admin/nakad-daan", label: "नकद दान", icon: HandCoins },
      { href: "/mandir-admin/donation-box", label: "दान पेटी", icon: Archive },
      { href: "/mandir-admin/mandir?section=donations", label: "ऑनलाइन दान", icon: Globe },
      { href: "/mandir-admin/vastu-daan", label: "वस्तु दान", icon: Gift },
    ],
  },
  {
    group: "मंदिर सेवाएं",
    icon: Landmark,
    items: [
      { href: "/mandir-admin/estore", label: "पूजा एवं अनुष्ठान", icon: ShoppingBag },
      { href: "/mandir-admin/shringar", label: "श्रृंगार बुकिंग", icon: Sparkles },
    ],
  },
  {
    group: "व्यय प्रबंधन",
    icon: Wallet,
    items: [
      { href: "/mandir-admin/expense", label: "खर्च इतिहास", icon: Wallet },
      { href: "/mandir-admin/approval", label: "लंबित अनुमोदन", icon: Clock },
      { href: "/mandir-admin/vouchers", label: "वाउचर", icon: FileText },
    ],
  },
  { href: "/mandir-admin/bookings", label: "बुकिंग हिस्ट्री", icon: CalendarDays },
  {
    group: "लेखा-जोखा",
    icon: BookOpen,
    items: [
      { href: "/mandir-admin/ledger", label: "खाता बही", icon: BookOpen },
      { href: "/mandir-admin/cash-book", label: "रोकड़ बही", icon: Banknote },
      { href: "/mandir-admin/bank", label: "बैंक खाते", icon: Building2 },
      { href: "/mandir-admin/payments", label: "ऑनलाइन भुगतान", icon: CreditCard },
      { href: "/mandir-admin/pos", label: "POS भुगतान", icon: Monitor },
      { href: "/mandir-admin/settlements", label: "सेटलमेंट", icon: ArrowRightLeft },
    ],
  },
  {
    group: "INVENTORY & ASSETS",
    icon: Package,
    items: [
      { href: "/mandir-admin/inventory", label: "Inventory Management", icon: Package },
      { href: "/mandir-admin/barcode", label: "Barcode Management", icon: QrCode },
      { href: "/mandir-admin/assets", label: "Assets Management", icon: Building2 },
      { href: "/mandir-admin/documents", label: "Document Register", icon: ScrollText },
    ],
  },
  {
    group: "PEOPLE & COUNTERS",
    icon: Users,
    items: [
      { href: "/mandir-admin/devotees", label: "भक्त सूची", icon: Heart },
      { href: "/mandir-admin/duty-register", label: "Staff & Employee", icon: ClipboardList },
      { href: "/mandir-admin/roles", label: "Roles & Permissions", icon: ShieldCheck },
    ],
  },
  {
    group: "REPORTS & CONTROL",
    icon: FileBarChart,
    items: [
      { href: "/mandir-admin/reports", label: "Reports & Analytics", icon: BarChart3 },
      { href: "/mandir-admin/audit", label: "Audit Logs", icon: ScrollText },
      { href: "/mandir-admin/notifications", label: "Notifications", icon: Bell },
    ],
  },
  {
    group: "WEBSITE & SYSTEM",
    icon: Globe,
    items: [
      { href: "/mandir-admin/mandir", label: "Website Management", icon: Globe },
      { href: "/mandir-admin/gallery", label: "Gallery & Darshan", icon: Camera },
      { href: "/mandir-admin/settings", label: "System Settings", icon: Settings },
    ],
  },
]

function isGroup(entry: SidebarEntry): entry is NavGroup {
  return "group" in entry
}

function SidebarNav({
  entries,
  isActive,
  onLinkClick,
}: {
  entries: SidebarEntry[]
  isActive: (href: string) => boolean
  onLinkClick?: () => void
}) {
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {}
    for (const e of entries) {
      if (isGroup(e)) {
        init[e.group] = e.items.some((i) => isActive(i.href))
      }
    }
    return init
  })

  const toggleGroup = (group: string) =>
    setOpenGroups((prev) => ({ ...prev, [group]: !prev[group] }))

  return (
    <div className="space-y-1">
      {entries.map((entry) => {
        if (isGroup(entry)) {
          const GroupIcon = entry.icon
          const open = openGroups[entry.group] !== false
          const anyActive = entry.items.some((i) => isActive(i.href))
          return (
            <div key={entry.group} className="pt-3 first:pt-0">
              <button
                onClick={() => toggleGroup(entry.group)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors duration-150 ${
                  anyActive
                    ? "bg-orange-50 border border-orange-200"
                    : "hover:bg-gray-50"
                }`}
              >
                <span className={`flex items-center gap-2 text-xs font-bold tracking-wide uppercase ${
                  anyActive ? "text-orange-700" : "text-gray-500"
                }`}>
                  <GroupIcon className="w-4 h-4" />
                  {entry.group}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-200 ${open ? "" : "-rotate-90"}`}
                />
              </button>
              {open && (
                <div className="ml-4 mt-1 pl-3 border-l-2 border-orange-200 space-y-0.5">
                  {entry.items.map((item) => {
                    const Icon = item.icon
                    const active = isActive(item.href)
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={onLinkClick}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors duration-150 ${
                          active
                            ? "bg-orange-500 text-white font-medium shadow-sm"
                            : "text-gray-600 hover:bg-orange-50 hover:text-orange-700"
                        }`}
                      >
                        <Icon className={`w-4 h-4 flex-shrink-0 ${active ? "text-white/90" : "text-gray-400"}`} />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>
          )
        }

        const Icon = entry.icon
        const active = isActive(entry.href)
        return (
          <Link
            key={entry.href}
            href={entry.href}
            onClick={onLinkClick}
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 ${
              active
                ? "bg-orange-500 text-white shadow-sm"
                : "text-gray-700 hover:bg-orange-50 hover:text-orange-700"
            }`}
          >
            <Icon className={`w-4 h-4 flex-shrink-0 ${active ? "text-white/90" : "text-gray-500"}`} />
            {entry.label}
          </Link>
        )
      })}
    </div>
  )
}

export default function MandirAdminLayout({ children }: { children: React.ReactNode }) {
  const { data: userData } = useSession()
  const pathname = usePathname()
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [showProfile, setShowProfile] = useState(false)

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`)

  const handleLogoutClick = () => setShowLogoutConfirm(true)
  const handleLogoutConfirm = () => {
    setShowLogoutConfirm(false)
    signOut({ callbackUrl: "/login" })
  }
  const handleLogoutCancel = () => setShowLogoutConfirm(false)

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-orange-100">
      {/* Header */}
      <header className="bg-gradient-to-r from-orange-500 to-orange-600 shadow-lg">
        <div className="w-full px-3 sm:px-4 lg:px-6 py-4 sm:py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 sm:space-x-4 min-w-0 flex-1">
              {/* Mobile Menu Button */}
              <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                <SheetTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="md:hidden bg-white/10 border-white/20 text-white hover:bg-white/20 flex-shrink-0"
                  >
                    <Menu className="w-5 h-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-80 bg-white p-0">
                  <div className="flex flex-col h-full">
                    <div className="p-6 border-b bg-gradient-to-r from-orange-500 to-orange-600">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Image
                            src="/images/main-logo.png"
                            alt="Panchal Samaj Logo"
                            width={40}
                            height={40}
                            className="rounded-full shadow-lg"
                          />
                          <div>
                            <h2 className="text-white font-bold text-lg">श्री त्रिपुरा सुंदरी मंदिर</h2>
                            <p className="text-orange-100 text-sm">मंदिर एडमिन पैनल</p>
                          </div>
                        </div>
                      </div>
                    </div>
                    <nav className="flex-1 p-4">
                      <SidebarNav
                        entries={SIDEBAR}
                        isActive={isActive}
                        onLinkClick={() => setMobileMenuOpen(false)}
                      />
                    </nav>
                    <div className="p-4 border-t space-y-2">
                      <Button
                        onClick={() => { setMobileMenuOpen(false); setShowProfile(true) }}
                        variant="outline"
                        className="w-full justify-start text-orange-700 border-orange-200 hover:bg-orange-50 bg-transparent"
                      >
                        <UserCircle className="w-4 h-4 mr-3" />
                        मेरी प्रोफ़ाइल
                      </Button>
                      <Link href="/seva-counter" onClick={() => setMobileMenuOpen(false)}>
                        <Button
                          variant="outline"
                          className="w-full justify-start text-orange-700 border-orange-200 hover:bg-orange-50 bg-transparent"
                        >
                          <ArrowRightLeft className="w-4 h-4 mr-3" />
                          सेवा काउंटर पर जाएं
                        </Button>
                      </Link>
                      <Button
                        onClick={handleLogoutClick}
                        variant="outline"
                        className="w-full justify-start text-red-600 border-red-200 hover:bg-red-50 bg-transparent"
                      >
                        <LogOut className="w-4 h-4 mr-3" />
                        लॉगआउट
                      </Button>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>

              <Image
                src="/images/main-logo.png"
                alt="Panchal Samaj Logo"
                width={40}
                height={40}
                className="sm:w-[50px] sm:h-[50px] rounded-full shadow-lg flex-shrink-0"
              />
              <div className="min-w-0 flex-1">
                <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-white truncate">
                  श्री त्रिपुरा सुंदरी मंदिर - मंदिर एडमिन
                </h1>
                <p className="text-orange-100 text-xs sm:text-sm truncate">स्वागत है, {userData?.user?.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <Link href="/seva-counter">
                <Button
                  variant="outline"
                  className="bg-white/10 border-white/20 text-white hover:bg-white/20 flex text-sm"
                >
                  <ArrowRightLeft className="w-4 h-4 sm:mr-2" />
                  <span className="hidden sm:inline">सेवा काउंटर</span>
                </Button>
              </Link>
              <button
                onClick={() => setShowProfile(true)}
                className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-white hover:bg-white/20 transition"
              >
                <UserCircle className="w-4 h-4" />
                <span className="hidden sm:inline text-sm truncate max-w-[120px]">
                  {userData?.user?.name}
                </span>
              </button>
              <Button
                onClick={handleLogoutClick}
                variant="ghost"
                size="icon"
                className="bg-white/10 text-white hover:bg-white/20"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-5rem)]">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex md:flex-col w-60 shrink-0 bg-white border-r shadow-sm sticky top-0 h-screen overflow-hidden">
          <nav className="flex-1 px-3 py-4 overflow-y-auto">
            <SidebarNav entries={SIDEBAR} isActive={isActive} />
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 w-full px-2 sm:px-4 lg:px-6 py-4 sm:py-6 lg:py-8">
          <div className="w-full max-w-full">{children}</div>
        </main>
      </div>

      {/* Logout Confirmation Dialog */}
      <AlertDialog open={showLogoutConfirm} onOpenChange={setShowLogoutConfirm}>
        <AlertDialogContent className="sm:max-w-[420px]">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-orange-700">
              <LogOut className="w-5 h-5" />
              लॉगआउट की पुष्टि करें
            </AlertDialogTitle>
            <AlertDialogDescription className="text-gray-700">
              क्या आप वाकई लॉगआउट करना चाहते हैं? आपको दोबारा लॉगिन करना होगा।
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleLogoutCancel} className="bg-gray-100 hover:bg-gray-200">
              रद्द करें
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleLogoutConfirm} className="bg-red-600 hover:bg-red-700 text-white">
              हां, लॉगआउट करें
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ProfileDialog open={showProfile} onOpenChange={setShowProfile} />
    </div>
  )
}
