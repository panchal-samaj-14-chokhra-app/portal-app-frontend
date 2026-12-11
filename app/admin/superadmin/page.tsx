"use client";
import { useState } from "react"
import {
  useAllVillages,
  useAllChokhlas,
  useCreateChokhla,
  useGetAllUserList,
  useToggleUserStatus,
  useRegisterUser,
  useGetPolls,
} from "@/data-hooks/mutation-query/useQueryAndMutation"
import { useSession, signOut } from "next-auth/react"
import Image from "next/image"
import { LogOut, Home, Building2, Users, User, Menu, Vote, FileText, Landmark, Briefcase, Heart, Newspaper, BookOpen, ClipboardList, ArrowRightLeft } from "lucide-react"
import Link from "next/link"
import { useSearchParams, useRouter, usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"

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

// Import components
import VillageManagement from "@/components/superadmin/village-management"
import ChokhlaManagement from "@/components/superadmin/chokhla-management"
import UserManagement from "@/components/superadmin/user-management"
import ReportsView from "@/components/superadmin/reports-view"
import MandirContent from "@/components/superadmin/mandir-content"
import BusinessDirectory from "@/components/superadmin/business-directory"
import MatrimonialManagement from "@/components/superadmin/matrimonial-management"
import ProfileView from "@/components/superadmin/profile-view"
import AddChokhlaForm from "@/components/superadmin/add-chokhla-form"
import SuccessModal from "@/components/superadmin/success-modal"
import ErrorModal from "@/components/superadmin/error-modal"
import AddUserForm from "@/components/superadmin/add-user-form"
import Polls from "@/components/superadmin/polls"
import SamajContentPage from "@/app/admin/superadmin/samaj-content/page"
import NiyamavaliManagement from "@/components/superadmin/niyamavali-management"
import SurveyManagement from "@/components/superadmin/survey-management"


const SIDEBAR_TABS = [
  { key: "chokhla", label: "चोखरा प्रबंधन", icon: Building2, shortLabel: "चोखरा" },
  { key: "village", label: "गांव प्रबंधन", icon: Home, shortLabel: "गांव" },
  { key: "user", label: "यूज़र प्रबंधन", icon: Users, shortLabel: "यूज़र" },
  { key: "polls", label: "पोल्स", icon: Vote, shortLabel: "पोल्स", tab: "polls" },
  { key: "profile", label: "सुपर एडमिन प्रोफ़ाइल", icon: User, shortLabel: "प्रोफ़ाइल" },
  { key: "reports", label: "रिपोर्ट", icon: FileText, shortLabel: "रिपोर्ट" },
  { key: "mandir", label: "मंदिर प्रबंधन", icon: Landmark, shortLabel: "मंदिर" },
  { key: "business", label: "व्यापार निर्देशिका", icon: Briefcase, shortLabel: "व्यापार" },
  { key: "matrimonial", label: "वैवाहिक", icon: Heart, shortLabel: "वैवाहिक" },
  { key: "samaj-portal", label: "समाज पोर्टल", icon: Newspaper, shortLabel: "पोर्टल" },
  { key: "niyamavali", label: "नियमावली", icon: BookOpen, shortLabel: "नियम" },
  { key: "surveys", label: "सर्वे / फॉर्म", icon: ClipboardList, shortLabel: "सर्वे" },
]

interface CreatedData {
  chokhlaId: string
  userId: string
  email: string
  fullName: string
  role: string
  password: string
}

function SuperAdmin() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const { data: userData } = useSession()

  const visibleTabs = SIDEBAR_TABS

  const activeTab = searchParams.get("tab") || "chokhla"

  const [openChokhlaModal, setOpenChokhlaModal] = useState(false)
  const [openAddUserModal, setOpenAddUserModal] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)

  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [showErrorModal, setShowErrorModal] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")
  const [createdData, setCreatedData] = useState<CreatedData | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, limit: 15 });
  const [searchTerm, setSearchTerm] = useState("");
  const [globalRole, setGlobalRole] = useState<string>("")
  const [onlyActive, setOnlyActive] = useState<boolean>(false)
  // Data hooks
  const [villageSearch, setVillageSearch] = useState("");
  const { data: villages, isLoading: isVillagesLoading } = useAllVillages({ selectedId: selectedId ?? "", page, search: villageSearch });
  const { data: chokhlas, isLoading: isChokhlasLoading } = useAllChokhlas()
  const { data: users, isLoading: usersLoading, error: usersError } = useGetAllUserList(pagination, searchTerm, globalRole, onlyActive)
  const { data: pollsData, isLoading: pollsLoading, error: pollsError } = useGetPolls()
  const { mutate: createChokhla } = useCreateChokhla()
  const registerUserMutation = useRegisterUser()
  const registerUser = registerUserMutation.mutate
  const creatingUser = (registerUserMutation as any).isLoading
  const isError = (registerUserMutation as any).isError
  const error = (registerUserMutation as any).error
  const toggleUserStatusMutation = useToggleUserStatus()
  const mutate = toggleUserStatusMutation.mutate
  const loading = (toggleUserStatusMutation as any).isLoading


  const handleChokhlaSubmit = (formData: any) => {
    setIsSubmitting(true)
    createChokhla(formData, {
      onSuccess: (data) => {
        const { chokhla, user } = data
        setCreatedData({
          chokhlaId: chokhla.id,
          userId: user.id,
          password: formData.password,
          email: user.email,
          fullName: user.fullName,
          role: user.globalRole,
        })
        setOpenChokhlaModal(false)
        setShowSuccessModal(true)
        setIsSubmitting(false)
      },
      onError: (error: any) => {
        setErrorMessage(error?.message || "चोखरा जोड़ने में त्रुटि हुई")
        setShowErrorModal(true)
        setIsSubmitting(false)
      },
    })
  }

  const handleUserSubmit = (formData: any) => {
    registerUser(formData, {
      onSuccess: (data) => {
        if (!data?.userId) {
          setErrorMessage("सर्वर से उपयोगकर्ता जानकारी प्राप्त नहीं हुई")
          setShowErrorModal(true)
          return
        }

        setCreatedData({
          chokhlaId: formData.choklaId,
          userId: data.userId,
          password: formData.password,
          email: formData.email,
          fullName: formData.fullName,
          role: formData.globalRole,
        })

        setOpenAddUserModal(false)
        setShowSuccessModal(true)
      },
      onError: (error: any) => {
        console.error("Registration error:", error)
        setErrorMessage(error?.message || "उपयोगकर्ता पंजीकरण में त्रुटि हुई")
        setShowErrorModal(true)
      },
    })
  }

  const handleToggleActive = (userId: string, current: boolean) => {
    const action = current ? "deactivate" : "activate"

    const confirmToggle = window.confirm(`Are you sure you want to ${action} this user?`)
    if (!confirmToggle) return

    mutate(userId, {
      onSuccess: (data) => {
        window.alert(data?.message || `User successfully ${action}d.`)
      },
      onError: (error: any) => {
        const errorMessage = error?.response?.data?.error || error.message || "Something went wrong"
        window.alert(`Error: ${errorMessage}`)
      },
    })
  }

  const handleLogoutClick = () => {
    setShowLogoutConfirm(true)
  }

  const handleLogoutConfirm = () => {
    setShowLogoutConfirm(false)
    signOut({ callbackUrl: "/login" })
  }

  const handleLogoutCancel = () => {
    setShowLogoutConfirm(false)
  }

  const handleTabChange = (tabKey: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("tab", tabKey)
    router.push(`${pathname}?${params.toString()}`, { scroll: false })
    setMobileMenuOpen(false)
  }

  const renderActiveTab = () => {
    switch (activeTab) {
      case "village":
        return <VillageManagement
          summary={villages?.summary}
          villages={villages?.data || []}
          chakolaList={villages?.chakolaList || []}
          isLoading={isVillagesLoading}
          selectedId={selectedId}
          setSelectedId={(id) => {
            setSelectedId(id);
            setPage(1);
          }}
          pagination={villages?.pagination}
          onPageChange={(newPage) => setPage(newPage)}
          userRole={userData?.user?.role as string}
          searchTerm={villageSearch}
          onSearchChange={(term) => { setVillageSearch(term); setPage(1); }}
        />
      case "chokhla":
        return (
          <ChokhlaManagement
            chokhlas={chokhlas || []}
            isLoading={isChokhlasLoading}
            onAddChokhla={() => setOpenChokhlaModal(true)}
          />
        )

      case "user":
        return (
          // When rendering UserManagement
          <UserManagement
            summary={users?.summary}
            setOnlyActive={setOnlyActive}
            onlyActive={onlyActive}
            setGlobalRole={setGlobalRole}
            globalRole={globalRole}
            searchTerm={searchTerm}
            onAddUser={() => setOpenAddUserModal(true)}
            users={users?.data || []}
            isLoading={usersLoading}
            error={usersError ? "डेटा लोड करने में त्रुटि" : null}
            onToggleActive={handleToggleActive}
            pagination={users?.pagination || { page: 1, totalPages: 1, limit: 15 }}
            setPagination={setPagination}
            totalPages={users?.pagination?.totalPages || 1}
            setSearchTerm={setSearchTerm}
          />


        )
      case "profile":
        return <ProfileView userData={userData} />
      case "polls":
        return <Polls polls={pollsData?.data || []} isLoading={pollsLoading} error={pollsError} />
      case "reports":
        return <ReportsView />
      case "mandir":
        return <MandirContent />
      case "business":
        return <BusinessDirectory />
      case "matrimonial":
        return <MatrimonialManagement />
      case "samaj-portal":
        return <SamajContentPage />
      case "niyamavali":
        return <NiyamavaliManagement />
      case "surveys":
        return <SurveyManagement />
      default:
        return null
    }
  }

  const getCurrentTabLabel = () => {
    const currentTab = SIDEBAR_TABS.find((tab) => tab.key === activeTab)
    return currentTab?.label || "सुपर एडमिन पैनल"
  }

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
                            <h2 className="text-white font-bold text-lg">पंचाल समाज</h2>
                            <p className="text-orange-100 text-sm">सुपर एडमिन पैनल</p>
                          </div>
                        </div>
                      </div>
                    </div>
                    <nav className="flex-1 p-4">
                      <div className="space-y-2">
                        {visibleTabs.map((tab) => {
                          const Icon = tab.icon
                          return (
                            <Button
                              key={tab.key}
                              variant={activeTab === tab.key ? "default" : "ghost"}
                              onClick={() => handleTabChange(tab.key)}
                              className={`w-full justify-start text-left font-medium transition-all duration-200 ${activeTab === tab.key
                                ? "bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-lg"
                                : "text-gray-700 hover:bg-orange-50 hover:text-orange-800"
                                }`}
                            >
                              <Icon className="w-5 h-5 mr-3" />
                              {tab.label}
                            </Button>
                          )
                        })}
                      </div>
                    </nav>
                    <div className="p-4 border-t space-y-2">
                      <Link href="/mandir-admin/mandir" onClick={() => setMobileMenuOpen(false)}>
                        <Button variant="outline" className="w-full justify-start text-orange-700 border-orange-200 hover:bg-orange-50 bg-transparent">
                          <ArrowRightLeft className="w-4 h-4 mr-3" />
                          मंदिर एडमिन
                        </Button>
                      </Link>
                      <Link href="/seva-counter" onClick={() => setMobileMenuOpen(false)}>
                        <Button variant="outline" className="w-full justify-start text-orange-700 border-orange-200 hover:bg-orange-50 bg-transparent">
                          <ArrowRightLeft className="w-4 h-4 mr-3" />
                          सेवा काउंटर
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
                  <span className="hidden md:inline">पंचाल समाज 14 चोखरा - सुपर एडमिन</span>
                  <span className="md:hidden">{getCurrentTabLabel()}</span>
                </h1>
                <p className="text-orange-100 text-xs sm:text-sm truncate">स्वागत है, {userData?.user?.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <Button
                onClick={handleLogoutClick}
                variant="outline"
                className="bg-white/10 border-white/20 text-white hover:bg-white/20 hidden md:flex text-sm"
              >
                <LogOut className="w-4 h-4 mr-2" />
                लॉगआउट
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex md:flex-col w-64 shrink-0 bg-white border-r shadow-sm min-h-[calc(100vh-6rem)] sticky top-0">
          <nav className="flex-1 p-4 space-y-1.5">
            {visibleTabs.map((tab) => {
              const Icon = tab.icon
              return (
                <Button
                  key={tab.key}
                  variant={activeTab === tab.key ? "default" : "ghost"}
                  onClick={() => handleTabChange(tab.key)}
                  className={`w-full justify-start text-left font-medium transition-all duration-200 ${activeTab === tab.key
                    ? "bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-lg"
                    : "text-gray-700 hover:bg-orange-50 hover:text-orange-800"
                    }`}
                >
                  <Icon className="w-5 h-5 mr-3" />
                  {tab.label}
                </Button>
              )
            })}
            <div className="pt-3 mt-3 border-t border-orange-200 space-y-1.5">
              <p className="text-xs font-semibold text-gray-400 uppercase px-3 mb-1">Switch Panel</p>
              <Link href="/mandir-admin/mandir">
                <Button variant="ghost" className="w-full justify-start text-gray-700 hover:bg-orange-50 hover:text-orange-800">
                  <ArrowRightLeft className="w-5 h-5 mr-3" />
                  मंदिर एडमिन
                </Button>
              </Link>
              <Link href="/seva-counter">
                <Button variant="ghost" className="w-full justify-start text-gray-700 hover:bg-orange-50 hover:text-orange-800">
                  <ArrowRightLeft className="w-5 h-5 mr-3" />
                  सेवा काउंटर
                </Button>
              </Link>
            </div>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 w-full px-2 sm:px-4 lg:px-6 py-4 sm:py-6 lg:py-8">
          <div className="w-full max-w-full">{renderActiveTab()}</div>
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

      {/* Modals */}
      <AddChokhlaForm
        isOpen={openChokhlaModal}
        onClose={() => setOpenChokhlaModal(false)}
        onSubmit={handleChokhlaSubmit}
        isSubmitting={isSubmitting}
      />

      <AddUserForm
        isOpen={openAddUserModal}
        onClose={() => setOpenAddUserModal(false)}
        onSubmit={handleUserSubmit}
        isSubmitting={creatingUser}
        chokhlaList={chokhlas || []}
      />
      <SuccessModal isOpen={showSuccessModal} onClose={() => setShowSuccessModal(false)} data={createdData} />
      <ErrorModal isOpen={showErrorModal} onClose={() => setShowErrorModal(false)} message={errorMessage} />
    </div>
  )
}

export default SuperAdmin
