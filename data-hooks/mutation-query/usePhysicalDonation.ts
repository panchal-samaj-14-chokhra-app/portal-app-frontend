import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  getConfig,
  createDonation,
  uploadDonationPhotos,
  listDonations,
  getDonationById,
  listBarcodes,
  type DonationFilters,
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
