import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFamily, deleteFamilyWithId, getFamilyDetails, getVillageDetails, updateFamily, getAllVillages, createVillage, updateVillage, deleteVillage, getVillageCascadeCount, getChokhlaDetails, updateChokhla, getAllChokhlas, createChokhla, getAllVillagesWithChokhlaID, getAlluserList, fetchMemberDetails, updatePerson, toggleUserStatus, registerUser, getPolls, createPoll, updatePoll, submitVote, getPollsByVillage, getPollResultsById, getStaticData, getExcelData, getPdfData, getReportFile, getReportDashboard, getReportAnalytics, getPublicChokhlas, } from '../requests/village-family';
import { createMember } from '../requests/village-family';
import { removeMember as removeMemberRequest } from '../requests/village-family';
import { deletePoll } from '../requests/village-family';
import { useState } from 'react';

export const useCreateFamily = (onSuccess: any, onError: { (): void; (arg0: Error): void; }) => {
  const mutation = useMutation({
    mutationFn: (payload): any => createFamily(payload),
    onSuccess,
    onError: (err) => {
      if (onError) onError(err);
      else console.log(err);
    },
  });
  return { mutation };
};

export const useUpdateFamily = (onSuccess: any, onError: (arg0: Error) => void) => {
  const mutation = useMutation({
    mutationFn: ({ familyId, submitData }: { familyId: any, submitData: any }) => updateFamily(familyId, submitData),
    onSuccess,
    onError: (err) => {
      if (onError) onError(err);
      else console.log(err);
    },
  });

  return { mutation };
};


export const useGetFamilyDetails = (familyId: string) => {
  return useQuery({
    queryKey: ["family-detail", familyId],
    queryFn: () => getFamilyDetails(familyId),
  });
};



export const useDeleteFamilyUsingID = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (familyId: string) => deleteFamilyWithId(familyId),
    onSuccess: () => {
      // Optional: Refetch or clean up any queries
      queryClient.invalidateQueries({ queryKey: ["family-list"] });
    },
    onError: (error) => {
      console.error("Delete failed:", error);
    },
  });
};


export const useVillageDetails = (villageId: string) => {
  return useQuery({
    queryKey: ['village-details', villageId],
    queryFn: () => getVillageDetails(villageId),
  })
}


export const useAllVillages = ({ selectedId, page, search }: { selectedId?: string | null; page?: number; search?: string }) => {
  return useQuery({
    queryKey: ['all-villages', selectedId, page, search],
    queryFn: () => getAllVillages({ selectedId: selectedId ?? '', page: page ?? 1, search }),
    placeholderData: (prev: any) => prev,
  });
};

export const useGetAllVillageswithChokhlaID = (chokhlaID: string) => {
  return useQuery({
    queryKey: ['all-villages-with-chokhla-id', chokhlaID],
    queryFn: async () => await getAllVillagesWithChokhlaID(chokhlaID),
    enabled: !!chokhlaID,
  });
}

export const useCreateVillage = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: any) => createVillage(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-villages', 'all-villages-with-chokhla-id'] });
    },
  });
}

export const useUpdateVillage = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ villageId, payload }: { villageId: string; payload: any }) => updateVillage(villageId, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['all-villages'] });
      queryClient.invalidateQueries({ queryKey: ['all-villages-with-chokhla-id'] });
      queryClient.invalidateQueries({ queryKey: ['village-details', variables.villageId] });
    },
  });
}

export const useVillageCascadeCount = (villageId: string) => {
  return useQuery({
    queryKey: ['village-cascade-count', villageId],
    queryFn: () => getVillageCascadeCount(villageId),
    enabled: !!villageId,
  });
};

export const useDeleteVillage = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (villageId: string) => deleteVillage(villageId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-villages'] });
      queryClient.invalidateQueries({ queryKey: ['all-villages-with-chokhla-id'] });
    },
  });
};

export const useChokhlaDetails = (chokhlaId: string) => {
  return useQuery({
    queryKey: ['chokhla-details', chokhlaId],
    queryFn: () => getChokhlaDetails(chokhlaId),
    enabled: !!chokhlaId,
  });
}

export const useUpdateChokhla = (chokhlaId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: any) => updateChokhla(chokhlaId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chokhla-details', chokhlaId] });
    },
  });
}

export const useAllChokhlas = () => {
  return useQuery({
    queryKey: ['all-chokhlas'],
    queryFn: getAllChokhlas,
  });
}

// Public hook — no auth, safe on public pages like the homepage
export const usePublicChokhlas = () => {
  return useQuery({
    queryKey: ['public-chokhlas'],
    queryFn: getPublicChokhlas,
    staleTime: 300_000,
  });
}

export const useCreateChokhla = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: any) => createChokhla(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-chokhlas'] });
    },
  });
}

export const useCreatePoll = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: any) => createPoll(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['polls'] });
    },
  });
}

export const useUpdatePoll = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) => updatePoll(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['polls'] });
    },
  });
}

export const useDeletePoll = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (pollId: string) => deletePoll(pollId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['polls'] });
    },
    onError: (err) => console.error('Delete poll failed', err),
  });
}

export const useSubmitVote = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: any) => submitVote(payload),
    onSuccess: () => {
      // optionally refresh polls or other queries
      queryClient.invalidateQueries({ queryKey: ['polls'] })
    },
  })
}


export const useCreateMember = () => {
  return useMutation({
    mutationFn: (payload: any) => createMember(payload),

  });
};


export const useGetMemberDetails = (memberId: string) => {
  return useQuery({
    queryKey: ["memberDetails", memberId],
    queryFn: () => fetchMemberDetails(memberId),
  });
};
export const useDeleteMember = () => {
  return useMutation({
    mutationFn: (id: any) => removeMemberRequest(id),
  });
};

export const useUpdatePerson = () => {
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) => updatePerson({ id, payload }),
  });
};
export const useToggleUserStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => toggleUserStatus(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-users'] });
    },
  });
};

export const useGetAllUserList = ({ page, totalPages, limit, }: any, searchTerm: string, globalRole: string, onlyActive: boolean) => {
  return useQuery({
    queryKey: ['all-users', page, searchTerm, globalRole, onlyActive],
    queryFn: () => getAlluserList({ page, searchTerm, globalRole, onlyActive: onlyActive ? true : false })
  });
};

export const useStaticData = () => {
  return useQuery({
    queryKey: ['static-data'],
    queryFn: getStaticData,
  });
};


export const useRegisterUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: registerUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-users'] });
    },
  })
}

export const useGetPolls = () => {
  return useQuery({
    queryKey: ['polls'],
    queryFn: getPolls,
  });
}

export const useGetPollsByVillage = (villageId?: string) => {
  return useQuery({
    queryKey: ['polls', villageId],
    queryFn: () => getPollsByVillage(villageId!),
    enabled: !!villageId,
  })
}

//polls app integration
export const useGetPollResultsById = (pollId?: string) => {
  return useQuery({
    queryKey: ['pollResults', pollId],
    queryFn: () => getPollResultsById(pollId!),
    enabled: !!pollId,
  })
}


export const useDownloadFamilyData = () => {
  const [loadingType, setLoadingType] = useState<"excel" | "pdf" | null>(null);

  const downloadExcel = async (chokhlaId: string) => {
    try {
      setLoadingType("excel");

      const data = await getExcelData(chokhlaId);

      const url = window.URL.createObjectURL(new Blob([data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "family_list.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
    } finally {
      setLoadingType(null);
    }
  };

  const downloadPdf = async (chokhlaId: string) => {
    try {
      setLoadingType("pdf");

      const data = await getPdfData(chokhlaId);

      const url = window.URL.createObjectURL(new Blob([data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "family_list.pdf");
      document.body.appendChild(link);
      link.click();
      link.remove();
    } finally {
      setLoadingType(null);
    }
  };

  return {
    downloadExcel,
    downloadPdf,
    loadingType,
  };
};

export const useReportDashboard = () => {
  return useQuery({
    queryKey: ["report-dashboard"],
    queryFn: getReportDashboard,
  });
};

export const useReportAnalytics = (params?: { chokhlaId?: string; villageId?: string }) => {
  return useQuery({
    queryKey: ["report-analytics", params?.villageId || params?.chokhlaId || "all"],
    queryFn: () => getReportAnalytics(params),
  });
};

export const useDownloadReport = () => {
  const [loadingReport, setLoadingReport] = useState<string | null>(null);

  const download = async (
    reportType: string,
    chokhlaId: string,
    filename: string,
    format: "pdf" | "excel" = "pdf",
    query?: string
  ) => {
    try {
      setLoadingReport(`${reportType}:${format}`);
      const data = await getReportFile(reportType, chokhlaId, format, query);
      const mime =
        format === "excel"
          ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          : "application/pdf";
      const url = window.URL.createObjectURL(new Blob([data], { type: mime }));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } finally {
      setLoadingReport(null);
    }
  };

  return { download, loadingReport };
};