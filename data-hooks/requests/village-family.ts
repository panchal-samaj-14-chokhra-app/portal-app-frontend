import Chokhla from "@/app/admin/chokhla/[chokhlaId]/page";
import request from "@/config/request";
import publicRequest from "@/config/public-request";

export const getApiCall = async () => {
  const { data } = await request.get('/')

  return { data }
}


export const createFamily = async (payload: void) => {
  const { data } = await request.post('/family/create', payload)

  return { data }
}

export const updateFamily = async (id: string, payload: any) => {
  const { data } = await request.put(`/family/update/${id}`, payload)
  return { data }
}


export const getFamilyDetails = async (id: string) => {
  const { data } = await request.get(`/family/${id}`)
  return data
}

export const deleteFamilyWithId = async (id: string) => {
  const { data } = await request.delete(`/family/delete/${id}`)
  return data
}


export const getVillageDetails = async (id: string) => {
  const { data } = await request.get(`/village/${id}`)
  return data
}

export const getAllVillages = async ({ selectedId, page = 1, search = '' }: { selectedId: string, page: number, search?: string }) => {
  const params = new URLSearchParams();
  if (selectedId) params.set('chakolaId', selectedId);
  params.set('page', String(page));
  if (search) params.set('search', search);
  const { data } = await request.get(`/village?${params.toString()}`);
  return data;
};

export const getAllVillagesWithChokhlaID = async (chokhlaID: string) => {
  const { data } = await request.get(`chokhla/getvillage/${chokhlaID}`);
  return data;
}

export const createVillage = async (payload: any) => {
  const { data } = await request.post('/village/create', payload);
  return data;
}

export const updateVillage = async (id: string, payload: any) => {
  const { data } = await request.put(`/village/${id}`, payload);
  return data;
}

export const getVillageCascadeCount = async (id: string) => {
  const { data } = await request.get(`/village/${id}/cascade-count`);
  return data;
}

export const deleteVillage = async (id: string) => {
  const { data } = await request.delete(`/village/${id}`);
  return data;
}

export const getChokhlaDetails = async (id: string) => {
  const { data } = await request.get(`/chokhla/${id}`);
  return data;
}

export const updateChokhla = async (id: string, payload: any) => {
  const { data } = await request.put(`/chokhla/${id}`, payload);
  return data;
}

export const getAllChokhlas = async () => {
  const { data } = await request.get('/chokhla');
  return data;
}

// Public endpoint — no auth required, safe to call from public pages
export const getPublicChokhlas = async (): Promise<{ id: string; name: string }[]> => {
  const { data } = await publicRequest.get('/chokhla/public/summary');
  return data;
}

export const createChokhla = async (payload: any) => {
  const { data } = await request.post('/chokhla/create', payload);
  return data;
}

export const getAlluserList = async ({ page, searchTerm, globalRole, onlyActive }: { page: string, searchTerm: string, globalRole: string, onlyActive: boolean }) => {
  const { data } = await request.get(`/api/auth/users?page=${page}&search=${searchTerm}&globalRole=${globalRole}&onlyActive=${onlyActive}`);
  return data;
}

export const getStaticData = async () => {
  const { data } = await request.get('/static/statistics');
  return data;
}

export const createMember = async (payload: any) => {
  const { data } = await request.post('/person/create', payload);
  return { data };
}


export const fetchMemberDetails = async (memberId: string) => {
  const { data } = await request.get(`/person/${memberId}`);
  return data;
};

export const removeMember = async (id: any) => {
  const { data } = await request.delete(`/person/${id}`);
  return { data };
}

// toggleUserStatus.ts
export const toggleUserStatus = async (userId: string) => {
  const { data } = await request.put(`/api/auth/${userId}/toggle-status`);
  return data;
};


export const registerUser = async (payload: any) => {
  const { data } = await request.post(`/api/auth/register`, payload);
  return data;
};


export const updatePerson = async ({ id, payload }: { id: string; payload: any }) => {
  const { data } = await request.put(`/person/update/${id}`, payload);
  return data;
}

// polls (the API client adds the logged-in user's token to every call)
export const getPolls = async () => {
  const { data } = await request.get('/polls/getpolls');
  return data;
}

export const getPollsByVillage = async (villageId: string) => {
  const { data } = await request.get(`/polls/getpolls/${villageId}`)
  return data
}

export const createPoll = async (payload: any) => {
  const { data } = await request.post('/polls/create', payload);
  return data;
}
export const updatePoll = async (pollId: string, payload: any) => {
  const { data } = await request.put(`/polls/edit/${pollId}`, payload)
  return data
}

// payload: { villageId, pollId, answers: [{ questionId, optionIds: string[] }] } — one request saves the whole ballot
export const submitVote = async (payload: any) => {
  const { data } = await request.post('/polls/vote', payload)
  return data
}

export const deletePoll = async (pollId: string) => {
  const { data } = await request.delete(`/polls/delete/${pollId}`)
  return data
}

export const getPollResultsById = async (pollId: string) => {
  const { data } = await request.get(`/polls/results/${pollId}`)
  return data
}


export const getExcelData = async (chokhlaId: string) => {
  try {
    const response = await request.get(
      `/export/family-excel/${chokhlaId}`,
      { responseType: "blob" }
    );
    return response.data;
  } catch (error) {
    console.error("Excel download failed", error);
    throw error;
  }
};

export const getReportDashboard = async () => {
  const { data } = await request.get(`/reports/dashboard`);
  return data;
};

export const getReportAnalytics = async (params?: { chokhlaId?: string; villageId?: string }) => {
  const p = new URLSearchParams()
  if (params?.villageId) p.set("villageId", params.villageId)
  else if (params?.chokhlaId && params.chokhlaId !== "all") p.set("chokhlaId", params.chokhlaId)
  const qs = p.toString()
  const { data } = await request.get(`/reports/analytics${qs ? `?${qs}` : ""}`);
  return data;
};

export const getReportFile = async (
  reportType: string,
  chokhlaId: string,
  format: "pdf" | "excel" = "pdf",
  query?: string
) => {
  const response = await request.get(
    `/reports/${reportType}/${chokhlaId}/${format}${query ? `?${query}` : ""}`,
    { responseType: "blob" }
  );
  return response.data;
};

export const getPdfData = async (chokhlaId: string) => {
  try {
    const response = await request.get(
      `/export/family-pdf/${chokhlaId}`,
      { responseType: "blob" }
    );
    return response.data;
  } catch (error) {
    console.error("PDF download failed", error);
    throw error;
  }
};