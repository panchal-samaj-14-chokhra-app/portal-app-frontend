import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  getConfig,
  createDonation,
  uploadDonationPhotos,
  listDonations,
  getDonationById,
  listBarcodes,
  getBarcodeBySerial,
  removeDonationItem,
  generateBlankBarcodes,
  listBlankBarcodes,
  getBlankBarcode,
  assignBarcode,
  getPhysicalDashboard,
  getDonationCollectors,
  type DonationFilters,
  type BlankBarcodeFilters,
} from "@/data-hooks/requests/physical-donation"

export const useDonationConfig = () =>
  useQuery({
    queryKey: ["physical-donation-config"],
    queryFn: getConfig,
    staleTime: 5 * 60 * 1000,
  })

export const useCreateDonation = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: createDonation,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["physical-donations"] }),
  })
}

export const useUploadDonationPhotos = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ donationId, photos, itemId }: { donationId: string; photos: File[]; itemId?: string }) =>
      uploadDonationPhotos(donationId, photos, itemId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["physical-donations"] }),
  })
}

export const useDonationList = (filters: DonationFilters) =>
  useQuery({
    queryKey: ["physical-donations", filters],
    queryFn: () => listDonations(filters),
    staleTime: 30 * 1000,
  })

export const useDonationDetail = (id: string | null) =>
  useQuery({
    queryKey: ["physical-donation", id],
    queryFn: () => getDonationById(id!),
    enabled: !!id,
  })

export const useBarcodeList = (filters: DonationFilters) =>
  useQuery({
    queryKey: ["physical-donation-barcodes", filters],
    queryFn: () => listBarcodes(filters),
    staleTime: 30 * 1000,
  })

export const useBarcodeLookup = (serial: string | null) =>
  useQuery({
    queryKey: ["physical-donation-barcode", serial],
    queryFn: () => getBarcodeBySerial(serial!),
    enabled: !!serial,
  })

export const useRemoveDonationItem = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: removeDonationItem,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["physical-donation-barcodes"] })
      qc.invalidateQueries({ queryKey: ["physical-donations"] })
    },
  })
}

// ── Blank Barcodes ──

export const useGenerateBlankBarcodes = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: generateBlankBarcodes,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["blank-barcodes"] }),
  })
}

export const useBlankBarcodeList = (filters: BlankBarcodeFilters) =>
  useQuery({
    queryKey: ["blank-barcodes", filters],
    queryFn: () => listBlankBarcodes(filters),
    staleTime: 30 * 1000,
  })

export const useBlankBarcodeLookup = (serial: string | null) =>
  useQuery({
    queryKey: ["blank-barcode", serial],
    queryFn: () => getBlankBarcode(serial!),
    enabled: !!serial,
  })

export const useAssignBarcode = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: assignBarcode,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["blank-barcodes"] })
      qc.invalidateQueries({ queryKey: ["physical-donation-barcodes"] })
      qc.invalidateQueries({ queryKey: ["physical-donations"] })
    },
  })
}

export const useDonationCollectors = () =>
  useQuery({
    queryKey: ["physical-donation-collectors"],
    queryFn: getDonationCollectors,
    staleTime: 5 * 60 * 1000,
  })

export const usePhysicalDashboard = (filters?: { from?: string; to?: string }) =>
  useQuery({
    queryKey: ["physical-dashboard", filters],
    queryFn: () => getPhysicalDashboard(filters),
    staleTime: 60 * 1000,
  })
