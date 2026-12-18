"use client"
import { useState } from "react"
import { useSession, signOut } from "next-auth/react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LogOut,
  Menu,
  ShoppingCart,
  History,
  LayoutDashboard,
  UserCircle,
  Wallet,
  ArrowRightLeft,
  ChevronDown,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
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
import ProfileDialog from "@/components/seva-counter/ProfileDialog"

const NAV_LINKS = [
  { href: "/seva-counter", label: "नई बुकिंग", icon: ShoppingCart },
  { href: "/seva-counter/history", label: "बुकिंग इतिहास", icon: History },
  {
    href: "/seva-counter/dashboard",
    label: "डैशबोर्ड",
    icon: LayoutDashboard,
  },
  {
    href: "/seva-counter/expense",
    label: "खर्च प्रबंधन",
    icon: Wallet,
  },
]

export default function SevaCounterLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { data: session } = useSession()
  const pathname = usePathname()
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [showProfile, setShowProfile] = useState(false)

  const isActive = (href: string) =>
    href === "/seva-counter"
      ? pathname === "/seva-counter"
      : pathname.startsWith(href)

  return (
    <div className="flex h-screen flex-col bg-gray-50">
      {/* Compact header */}
      <header className="bg-gradient-to-r from-orange-500 to-orange-600 shadow-md print:hidden">
        <div className="flex h-14 items-center justify-between px-3 sm:px-4">
          {/* Left: Logo + Title + Mobile menu */}
          <div className="flex items-center gap-2 sm:gap-3">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden bg-white/10 text-white hover:bg-white/20"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 bg-white p-0">
                <div className="flex flex-col h-full">
                  <div className="p-5 border-b bg-gradient-to-r from-orange-500 to-orange-600">
                    <div className="flex items-center gap-3">
                      <Image
                        src="/images/main-logo.png"
                        alt="Logo"
                        width={36}
                        height={36}
                        className="rounded-full shadow"
                      />
                      <div>
                        <h2 className="text-white font-bold">सेवा काउंटर</h2>
                        <p className="text-orange-100 text-xs">
                          श्री त्रिपुरा सुंदरी मंदिर
                        </p>
                      </div>
                    </div>
                  </div>
                  <nav className="flex-1 p-4 space-y-2">
                    {NAV_LINKS.map((link) => {
                      const Icon = link.icon
                      const active = isActive(link.href)
                      return (
                        <Link
                          key={link.href}
                          href={link.href}
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          <Button
                            variant={active ? "default" : "ghost"}
                            className={`w-full justify-start min-h-[44px] font-medium ${
                              active
                                ? "bg-gradient-to-r from-orange-500 to-orange-600 text-white"
                                : "text-gray-700 hover:bg-orange-50"
                            }`}
                          >
                            <Icon className="h-5 w-5 mr-3" />
                            {link.label}
                          </Button>
                        </Link>
                      )
                    })}
                  </nav>
                  <div className="p-4 border-t space-y-2">
                    <Link href="/mandir-admin/mandir" onClick={() => setMobileMenuOpen(false)}>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-orange-700 border-orange-200 hover:bg-orange-50 bg-transparent min-h-[44px]"
                      >
                        <ArrowRightLeft className="h-4 w-4 mr-3" />
                        मंदिर ERP पर जाएं
                      </Button>
                    </Link>
                    <Button
                      onClick={() => { setMobileMenuOpen(false); setShowProfile(true) }}
                      variant="outline"
                      className="w-full justify-start text-orange-700 border-orange-200 hover:bg-orange-50 bg-transparent min-h-[44px]"
                    >
                      <UserCircle className="h-4 w-4 mr-3" />
                      मेरी प्रोफ़ाइल
                    </Button>
                    <Button
                      onClick={() => setShowLogoutConfirm(true)}
                      variant="outline"
                      className="w-full justify-start text-red-600 border-red-200 hover:bg-red-50 bg-transparent min-h-[44px]"
                    >
                      <LogOut className="h-4 w-4 mr-3" />
                      लॉगआउट
                    </Button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>

            <Image
              src="/images/main-logo.png"
              alt="Logo"
              width={36}
              height={36}
              className="rounded-full shadow flex-shrink-0"
            />
            <h1 className="text-white font-bold text-base sm:text-lg truncate">
              सेवा काउंटर
            </h1>
          </div>

          {/* Center: Desktop nav links */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((link) => {
              const Icon = link.icon
              const active = isActive(link.href)
              return (
                <Link key={link.href} href={link.href}>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`min-h-[36px] text-sm font-medium ${
                      active
                        ? "bg-white/20 text-white"
                        : "text-orange-100 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4 mr-1.5" />
                    {link.label}
                  </Button>
                </Link>
              )
            })}
          </nav>

          {/* Right: Switch + Profile dropdown */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <Link href="/mandir-admin/mandir">
              <Button
                variant="ghost"
                size="sm"
                className="bg-white/10 text-white hover:bg-white/20 text-sm"
              >
                <ArrowRightLeft className="h-4 w-4 sm:mr-1.5" />
                <span className="hidden sm:inline">मंदिर ERP</span>
              </Button>
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-white hover:bg-white/20 transition">
                  <UserCircle className="h-4 w-4" />
                  <span className="hidden sm:inline text-sm truncate max-w-[120px]">
                    {session?.user?.name}
                  </span>
                  <ChevronDown className="w-3 h-3 opacity-70" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={() => setShowProfile(true)} className="cursor-pointer">
                  <UserCircle className="w-4 h-4 mr-2" />
                  मेरी प्रोफ़ाइल
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setShowLogoutConfirm(true)} className="cursor-pointer text-red-600 focus:text-red-600">
                  <LogOut className="w-4 h-4 mr-2" />
                  लॉगआउट
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 overflow-auto">{children}</main>

      {/* Logout dialog */}
      <AlertDialog
        open={showLogoutConfirm}
        onOpenChange={setShowLogoutConfirm}
      >
        <AlertDialogContent className="sm:max-w-[420px]">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-orange-700">
              <LogOut className="h-5 w-5" />
              लॉगआउट की पुष्टि करें
            </AlertDialogTitle>
            <AlertDialogDescription className="text-gray-700">
              क्या आप वाकई लॉगआउट करना चाहते हैं? आपको दोबारा लॉगिन करना
              होगा।
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-gray-100 hover:bg-gray-200">
              रद्द करें
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              हां, लॉगआउट करें
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ProfileDialog open={showProfile} onOpenChange={setShowProfile} />
    </div>
  )
}
