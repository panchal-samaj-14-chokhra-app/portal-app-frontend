"use client"
import type React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Eye, MapPin, Users, Building2, Loader2, Pencil, Trash2, Search, AlertTriangle, X } from "lucide-react"
import { useRouter } from "next/navigation"
import { useUpdateVillage, useDeleteVillage, useVillageCascadeCount } from "@/data-hooks/mutation-query/useQueryAndMutation"
import { useToast } from "@/hooks/use-toast"
import EditVillageForm from "./edit-village-form"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface Village {
  id: string
  name: string
  villageMemberName: string
  mobileNumber: string
  email: string
  tehsil: string
  district: string
  state: string
  families: any[]
  chakolaName: string
  familyCount: number
  memberCount: number
  createdDate: string
}

interface VillageManagementProps {
  villages: Village[]
  isLoading: boolean,
  chakolaList: chakolaList[],
  selectedId: string | null,
  setSelectedId: (id: string | null) => void
  pagination?: { page: number; totalPages: number };
  onPageChange?: (page: number) => void;
  summary: {
    totalVillages: number
    totalFamilies: number
    totalPersons: number
    activeVillages: number
  }
  userRole?: string
  searchTerm?: string
  onSearchChange?: (term: string) => void
}

interface chakolaList {
  id: string, name: string
}
const VillageManagement: React.FC<VillageManagementProps> = ({ villages, isLoading, chakolaList, selectedId, setSelectedId, pagination, onPageChange, summary, userRole, searchTerm = '', onSearchChange }) => {
  const router = useRouter()
  const { toast } = useToast()
  const updateVillageMutation = useUpdateVillage()
  const deleteVillageMutation = useDeleteVillage()
  const [editVillage, setEditVillage] = useState<Village | null>(null)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [deleteVillageId, setDeleteVillageId] = useState<string | null>(null)
  const [deleteVillageName, setDeleteVillageName] = useState("")
  const [localSearch, setLocalSearch] = useState(searchTerm)

  const isSuperAdmin = userRole === "SUPER_ADMIN"

  const { data: cascadeData } = useVillageCascadeCount(deleteVillageId || '')

  useEffect(() => {
    setLocalSearch(searchTerm)
  }, [searchTerm])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localSearch !== searchTerm) {
        onSearchChange?.(localSearch)
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [localSearch])

  const handleViewVillage = (villageId: string) => {
    router.push(`/admin/village/${villageId}`)
  }
  const handleBadgeClick = (id: string) => {
    setSelectedId(selectedId === id ? null : id);
  };

  const handleEditVillage = (village: Village) => {
    setEditVillage(village)
    setIsEditOpen(true)
  }

  const handleDeleteClick = (village: Village) => {
    setDeleteVillageId(village.id)
    setDeleteVillageName(village.name)
  }

  const handleDeleteConfirm = () => {
    if (!deleteVillageId) return
    deleteVillageMutation.mutate(deleteVillageId, {
      onSuccess: () => {
        toast({ title: "गांव हटाया गया", description: `"${deleteVillageName}" सफलतापूर्वक हटा दिया गया।`, variant: "success" })
        setDeleteVillageId(null)
        setDeleteVillageName("")
      },
      onError: (err: any) => {
        toast({ title: "हटाने में त्रुटि", description: err?.message || "गांव हटाने में समस्या हुई।", variant: "destructive" })
      },
    })
  }

  const handleEditSubmit = (villageId: string, data: any) => {
    updateVillageMutation.mutate(
      { villageId, payload: data },
      {
        onSuccess: () => {
          toast({ title: "गांव अपडेट हुआ", description: "गांव की जानकारी सफलतापूर्वक अपडेट कर दी गई।", variant: "success" })
          setIsEditOpen(false)
          setEditVillage(null)
        },
        onError: (err: any) => {
          toast({ title: "अपडेट त्रुटि", description: err?.message || "गांव अपडेट करने में समस्या हुई।", variant: "destructive" })
        },
      },
    )
  }

  if (isLoading) {
    return (
      <div className="w-full">
        <Card className="bg-white/90 backdrop-blur-sm shadow-lg border-orange-200/50">
          <CardHeader>
            <CardTitle className="flex items-center text-orange-700">
              <Building2 className="w-5 h-5 mr-2" />
              गांव प्रबंधन
            </CardTitle>
            <CardDescription>सभी गांवों की जानकारी और प्रबंधन</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <Loader2 className="w-8 h-8 animate-spin text-orange-600 mx-auto mb-4" />
                <p className="text-gray-600">गांवों की जानकारी लोड हो रही है...</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="w-full space-y-6">
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-600 text-sm font-medium">कुल गांव</p>
                <p className="text-xl sm:text-2xl font-bold text-blue-700">{summary?.totalVillages || 0}</p>
              </div>
              <Building2 className="w-6 h-6 sm:w-8 sm:h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-600 text-sm font-medium">कुल परिवार</p>
                <p className="text-xl sm:text-2xl font-bold text-green-700">
                  {summary?.totalFamilies || 0}
                </p>
              </div>
              <Users className="w-6 h-6 sm:w-8 sm:h-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-600 text-sm font-medium">कुल सदस्य</p>
                <p className="text-xl sm:text-2xl font-bold text-purple-700">
                  {summary?.totalPersons || 0}
                </p>
              </div>
              <Users className="w-6 h-6 sm:w-8 sm:h-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-orange-600 text-sm font-medium">सक्रिय गांव</p>
                <p className="text-xl sm:text-2xl font-bold text-orange-700">{summary?.activeVillages || 0}</p>
              </div>
              <MapPin className="w-6 h-6 sm:w-8 sm:h-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Villages Table/Cards */}
      <Card className="bg-white/90 backdrop-blur-sm shadow-lg border-orange-200/50">
        <CardHeader>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <CardTitle className="flex items-center text-orange-700">
                  <Building2 className="w-5 h-5 mr-2" />
                  गांवों की सूची
                </CardTitle>
                <CardDescription>
                  सभी पंजीकृत गांवों की विस्तृत जानकारी
                </CardDescription>
              </div>

              <div className="flex flex-wrap gap-2 sm:justify-end">
                {chakolaList?.map((chakola) => (
                  <Badge
                    key={chakola.id}
                    onClick={() => handleBadgeClick(chakola.id)}
                    className={`cursor-pointer transition-all ${selectedId === chakola.id
                      ? "bg-orange-600 text-white border-orange-600"
                      : "border border-orange-600 text-orange-600 bg-transparent"}`}
                  >
                    {chakola.name}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Search & Filter Row */}
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="गांव खोजें (नाम, सदस्य, जिला...)"
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  className="pl-9 border-orange-200 focus:border-orange-400 focus:ring-orange-400"
                />
                {localSearch && (
                  <button onClick={() => { setLocalSearch(''); onSearchChange?.(''); }} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <Select value={selectedId || "all"} onValueChange={(val) => { setSelectedId(val === "all" ? null : val); }}>
                <SelectTrigger className="w-full sm:w-[200px] border-orange-200">
                  <SelectValue placeholder="चोखरा चुनें" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">सभी चोखरा</SelectItem>
                  {chakolaList?.map((chakola) => (
                    <SelectItem key={chakola.id} value={chakola.id}>{chakola.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>



        <CardContent className="p-0 sm:p-6">
          {/* Mobile Card Layout */}
          <div className="block md:hidden">
            {villages?.length > 0 ? (
              <div className="space-y-4 p-4">
                {villages.map((village, index) => (
                  <Card key={village.id} className="border border-gray-200 hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Badge className="bg-orange-100 text-orange-700 border-orange-200">#{index + 1}</Badge>
                          <h3 className="font-semibold text-gray-900 text-sm">{village.name}</h3>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleViewVillage(village.id)}
                            className="bg-transparent border-orange-200 text-orange-600 hover:bg-orange-50"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditVillage(village)}
                            className="bg-transparent border-blue-200 text-blue-600 hover:bg-blue-50"
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          {isSuperAdmin && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDeleteClick(village)}
                              className="bg-transparent border-red-200 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">गांव सदस्य:</span>
                          <span className="font-medium">{village.villageMemberName}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">मोबाइल:</span>
                          <span className="font-medium">{village.mobileNumber}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">चोखरा:</span>
                          <span className="font-medium">{village.chakolaName}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">स्थान:</span>
                          <span className="font-medium text-xs">
                            {village.tehsil}, {village.district}
                          </span>
                        </div>
                        <div className="flex justify-between pt-2 border-t">
                          <div className="text-center">
                            <div className="text-lg font-bold text-blue-600">{village.familyCount || 0}</div>
                            <div className="text-xs text-gray-500">परिवार</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-bold text-green-600">{village.memberCount || 0}</div>
                            <div className="text-xs text-gray-500">सदस्य</div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 px-4">
                <Building2 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-700 mb-2">कोई गांव नहीं मिला</h3>
                <p className="text-gray-600">अभी तक कोई गांव पंजीकृत नहीं है</p>
              </div>
            )}
          </div>

          {/* Desktop Table Layout */}
          <div className="hidden md:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">क्र.सं.</TableHead>
                  <TableHead>गांव का नाम</TableHead>
                  <TableHead>गांव सदस्य</TableHead>
                  <TableHead>संपर्क</TableHead>
                  <TableHead>चोखरा</TableHead>
                  <TableHead>स्थान</TableHead>
                  <TableHead className="text-center">परिवार</TableHead>
                  <TableHead className="text-center">सदस्य</TableHead>
                  <TableHead className="text-center">कार्य</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {villages?.length > 0 ? (
                  villages.map((village, index) => (
                    <TableRow key={village.id} className="hover:bg-gray-50">
                      <TableCell>
                        <Badge className="bg-orange-100 text-orange-700 border-orange-200">{index + 1}</Badge>
                      </TableCell>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-orange-600" />
                          {village.name}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{village.villageMemberName}</div>
                          <div className="text-sm text-gray-500">{village.email}</div>
                        </div>
                      </TableCell>
                      <TableCell>{village.mobileNumber}</TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{village.chakolaName}</div>

                        </div>
                      </TableCell>
                      <TableCell>{village.mobileNumber}</TableCell>

                      <TableCell>
                        <div className="text-sm">
                          <div>{village.tehsil}</div>
                          <div className="text-gray-500">
                            {village.district}, {village.state}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className="bg-green-50 text-green-700">
                          {village?.familyCount || 0}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className="bg-purple-50 text-purple-700">
                          {village.memberCount || 0}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleViewVillage(village.id)}
                            className="bg-transparent border-orange-200 text-orange-600 hover:bg-orange-50"
                          >
                            <Eye className="w-4 h-4 mr-1" />
                            देखें
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditVillage(village)}
                            className="bg-transparent border-blue-200 text-blue-600 hover:bg-blue-50"
                          >
                            <Pencil className="w-4 h-4 mr-1" />
                            संपादित करें
                          </Button>
                          {isSuperAdmin && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDeleteClick(village)}
                              className="bg-transparent border-red-200 text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4 mr-1" />
                              हटाएं
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-12">
                      <Building2 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-gray-700 mb-2">कोई गांव नहीं मिला</h3>
                      <p className="text-gray-600">अभी तक कोई गांव पंजीकृत नहीं है</p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>


      {/* Pagination Footer */}
      {pagination && pagination.totalPages > 1 && (
        <Card className="mt-4 shadow-md border-orange-200/50 bg-white/90 backdrop-blur-sm">
          <CardContent className="flex items-center justify-center sm:justify-between px-4 sm:px-6 py-3">
            {/* --- Mobile View (< > only) --- */}
            <div className="flex items-center justify-center gap-6 sm:hidden">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange?.(pagination.page - 1)}
                disabled={pagination.page === 1}
                className="border-orange-300 text-orange-700 hover:bg-orange-50 disabled:opacity-50"
              >
                &lt;
              </Button>

              <span className="text-gray-700 text-sm font-medium">
                {pagination.page} / {pagination.totalPages}
              </span>

              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange?.(pagination.page + 1)}
                disabled={pagination.page === pagination.totalPages}
                className="border-orange-300 text-orange-700 hover:bg-orange-50 disabled:opacity-50"
              >
                &gt;
              </Button>
            </div>

            {/* --- Desktop View --- */}
            <div className="hidden sm:flex items-center justify-between w-full">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange?.(pagination.page - 1)}
                disabled={pagination.page === 1}
                className="border-orange-300 text-orange-700 hover:bg-orange-50 hover:text-orange-800 disabled:opacity-50"
              >
                ◀ पिछला
              </Button>

              <div className="text-sm text-gray-700">
                पेज <span className="text-orange-700 font-semibold">{pagination.page}</span> /
                <span className="text-gray-600"> {pagination.totalPages}</span>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange?.(pagination.page + 1)}
                disabled={pagination.page === pagination.totalPages}
                className="border-orange-300 text-orange-700 hover:bg-orange-50 hover:text-orange-800 disabled:opacity-50"
              >
                अगला ▶
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {editVillage && (
        <EditVillageForm
          isOpen={isEditOpen}
          onClose={() => {
            setIsEditOpen(false)
            setEditVillage(null)
          }}
          onSubmit={handleEditSubmit}
          isSubmitting={(updateVillageMutation as any).isLoading || (updateVillageMutation as any).isPending}
          villageId={editVillage.id}
          chakolaList={chakolaList}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteVillageId} onOpenChange={(open) => { if (!open) { setDeleteVillageId(null); setDeleteVillageName(""); } }}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-700">
              <AlertTriangle className="w-5 h-5" />
              गांव हटाने की पुष्टि करें
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p>क्या आप <strong className="text-red-700">&quot;{deleteVillageName}&quot;</strong> गांव को हटाना चाहते हैं?</p>
                {cascadeData?.data && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3 space-y-1.5 text-sm">
                    <p className="font-semibold text-red-700">इस गांव के साथ यह डेटा भी हटाया जाएगा:</p>
                    <div className="grid grid-cols-2 gap-1 text-red-600">
                      <span>👨‍👩‍👧‍👦 परिवार: <strong>{cascadeData.data.families}</strong></span>
                      <span>👥 सदस्य: <strong>{cascadeData.data.persons}</strong></span>
                      <span>👤 उपयोगकर्ता: <strong>{cascadeData.data.users}</strong></span>
                      <span>🗳️ वोट: <strong>{cascadeData.data.votes}</strong></span>
                      <span>📋 सर्वे: <strong>{cascadeData.data.surveyResponses}</strong></span>
                    </div>
                  </div>
                )}
                <p className="text-red-600 font-medium text-sm">⚠️ यह कार्य पूर्ववत नहीं किया जा सकता!</p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-gray-300">रद्द करें</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-red-600 hover:bg-red-700 text-white"
              disabled={(deleteVillageMutation as any).isPending}
            >
              {(deleteVillageMutation as any).isPending ? (
                <><Loader2 className="w-4 h-4 mr-1 animate-spin" /> हटा रहे हैं...</>
              ) : (
                <><Trash2 className="w-4 h-4 mr-1" /> हां, हटाएं</>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  )
}

export default VillageManagement
