import { User, FinancialData, Analysis, ApiError, Empresa, Meta, ExcelUploadResponse, Kpi, KpiValue, Perspective } from '../types';

const BASE_URL = 'https://financial-backend-api-687403873134.us-central1.run.app';

const getHeaders = (token?: string | null, isFormData = false) => {
  const currentToken = token || localStorage.getItem('authToken');
  const headers: HeadersInit = {};
  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  if (currentToken) {
    headers['Authorization'] = `Bearer ${currentToken}`;
  }
  return headers;
};

async function handleResponse<T>(response: Response): Promise<T> {
  // For success with no content (e.g. DELETE returns 204)
  if (response.status === 204) {
    return {} as T;
  }
  
  const responseText = await response.text();
  
  if (!response.ok) {
    // Try to parse the error as JSON, but fall back to the raw text if it fails.
    // This handles both structured API errors and unexpected server/proxy errors (like HTML pages).
    try {
        const errorData = JSON.parse(responseText);
        let errorMessage = "Ocurrió un error desconocido.";
        if (errorData && errorData.detail) {
            if (typeof errorData.detail === 'string') {
                errorMessage = errorData.detail;
            } else if (Array.isArray(errorData.detail) && errorData.detail[0]?.msg) {
                errorMessage = errorData.detail.map((d: { msg: string }) => d.msg).join(', ');
            } else {
                errorMessage = JSON.stringify(errorData.detail);
            }
        } else {
             errorMessage = responseText;
        }
        throw new Error(errorMessage);
    } catch (e) {
        // If JSON.parse fails, the error is the raw text response.
        throw new Error(responseText || `Error ${response.status}: ${response.statusText}`);
    }
  }

  // Try to parse a successful response as JSON.
  try {
    return JSON.parse(responseText);
  } catch (e) {
    // If parsing fails but the request was successful, return the raw text.
    // This can happen with endpoints that don't return JSON.
    return responseText as unknown as T;
  }
}


// --- User & Auth ---

export const registerUser = (data: Omit<User, 'id'> & { password: string }): Promise<User> => {
  return fetch(`${BASE_URL}/usuarios/register`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
    mode: 'cors',
    cache: 'no-store',
  }).then(response => handleResponse<User>(response));
};

export const loginUser = (data: URLSearchParams): Promise<{ access_token: string }> => {
  return fetch(`${BASE_URL}/usuarios/token`, {
    method: 'POST',
    headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: data,
    mode: 'cors',
    cache: 'no-store',
  }).then(response => handleResponse<{ access_token: string }>(response));
};

export const getMe = (token: string): Promise<User> => {
  return fetch(`${BASE_URL}/usuarios/me`, {
    headers: getHeaders(token),
    mode: 'cors',
    cache: 'no-store',
  }).then(response => handleResponse<User>(response));
};

// --- Financial Data ---

export const getFinancialData = (): Promise<FinancialData[]> => {
  return fetch(`${BASE_URL}/datos`, {
    headers: getHeaders(),
    mode: 'cors',
    cache: 'no-store',
  }).then(response => handleResponse<FinancialData[]>(response))
  .then(data => {
      if (!Array.isArray(data)) {
        return data;
      }
      const seenIds = new Set<string>();
      return data.filter(item => {
          if (!item || typeof item.id === 'undefined') {
              return true;
          }
          if (seenIds.has(item.id)) {
              console.warn(`Duplicate financial data item with id ${item.id} removed.`);
              return false;
          }
          seenIds.add(item.id);
          return true;
      });
  });
};

export const createFinancialData = (data: Partial<FinancialData>): Promise<FinancialData> => {
  return fetch(`${BASE_URL}/datos`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
    mode: 'cors',
    cache: 'no-store',
  }).then(response => handleResponse<FinancialData>(response));
};

export const updateFinancialData = (id: string, data: Partial<FinancialData>): Promise<FinancialData> => {
  return fetch(`${BASE_URL}/datos/${id}`, {
    method: 'PATCH',
    headers: getHeaders(),
    body: JSON.stringify(data),
    mode: 'cors',
    cache: 'no-store',
  }).then(response => handleResponse<FinancialData>(response));
};

export const deleteFinancialData = (id: string): Promise<{ message: string }> => {
  return fetch(`${BASE_URL}/datos/${id}`, {
    method: 'DELETE',
    headers: getHeaders(),
    mode: 'cors',
    cache: 'no-store',
  }).then(response => handleResponse<{ message: string }>(response));
};

export const uploadExcelData = (data: FormData): Promise<ExcelUploadResponse> => {
    return fetch(`${BASE_URL}/datos/upload/excel`, {
        method: 'POST',
        headers: getHeaders(null, true),
        body: data,
        mode: 'cors',
        cache: 'no-store',
    }).then(response => handleResponse<ExcelUploadResponse>(response));
};


// --- Dashboard & Analysis ---

export const calculateRatios = (dato_ids: string[]): Promise<FinancialData[]> => {
  return fetch(`${BASE_URL}/dashboard/calculate`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ dato_ids }),
    mode: 'cors',
    cache: 'no-store',
  }).then(response => handleResponse<FinancialData[]>(response));
};

export const generateAnalysis = (dato_ids: string[], prompt: string): Promise<Analysis> => {
  return fetch(`${BASE_URL}/analysis/generate`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ dato_ids, prompt }),
    mode: 'cors',
    cache: 'no-store',
  }).then(response => handleResponse<Analysis>(response));
};

export const getAnalysisHistory = (): Promise<Analysis[]> => {
  return fetch(`${BASE_URL}/analysis`, {
    headers: getHeaders(),
    mode: 'cors',
    cache: 'no-store',
  }).then(response => handleResponse<Analysis[]>(response));
};

// --- Company Management ---

export const getEmpresas = (): Promise<Empresa[]> => {
  return fetch(`${BASE_URL}/empresas`, {
    headers: getHeaders(),
    mode: 'cors',
    cache: 'no-store',
  }).then(response => handleResponse<Empresa[]>(response));
};

export const createEmpresa = (data: { nombre: string, industria: string }): Promise<Empresa> => {
  return fetch(`${BASE_URL}/empresas`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
    mode: 'cors',
    cache: 'no-store',
  }).then(response => handleResponse<Empresa>(response));
};

export const joinEmpresa = (empresa_id: string): Promise<User> => {
  return fetch(`${BASE_URL}/empresas/join`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ empresa_id }),
    mode: 'cors',
    cache: 'no-store',
  }).then(response => handleResponse<User>(response));
};

// --- Metas (Goals) Management ---

export const getMetasByEmpresa = (empresa_id: string): Promise<Meta[]> => {
  return fetch(`${BASE_URL}/metas/empresa/${empresa_id}`, {
    headers: getHeaders(),
    mode: 'cors',
    cache: 'no-store',
  }).then(response => handleResponse<Meta[]>(response));
};

export const createMeta = (data: Omit<Meta, 'id' | 'fecha_registro'>): Promise<Meta> => {
  return fetch(`${BASE_URL}/metas`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
    mode: 'cors',
    cache: 'no-store',
  }).then(response => handleResponse<Meta>(response));
};

export const updateMeta = (meta_id: string, data: { valor: number }): Promise<Meta> => {
  return fetch(`${BASE_URL}/metas/${meta_id}`, {
    method: 'PATCH',
    headers: getHeaders(),
    body: JSON.stringify(data),
    mode: 'cors',
    cache: 'no-store',
  }).then(response => handleResponse<Meta>(response));
};

// --- KPIs ---

export const getKpis = (empresa_id: string): Promise<Kpi[]> => {
  return fetch(`${BASE_URL}/kpis?empresa_id=${empresa_id}`, {
    headers: getHeaders(),
    mode: 'cors',
    cache: 'no-store',
  }).then(response => handleResponse<Kpi[]>(response));
};

export const createKpi = (data: Omit<Kpi, 'id' | 'fecha_registro' | 'es_predeterminado' | 'empresa_id'> & { empresa_id: string } ): Promise<Kpi> => {
  return fetch(`${BASE_URL}/kpis`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
    mode: 'cors',
    cache: 'no-store',
  }).then(response => handleResponse<Kpi>(response));
};

export const getKpiValues = (kpi_id: string): Promise<KpiValue[]> => {
    return fetch(`${BASE_URL}/datos_kpi?kpi_id=${kpi_id}`, {
      headers: getHeaders(),
      mode: 'cors',
      cache: 'no-store',
    }).then(response => handleResponse<KpiValue[]>(response));
};

export const createKpiValue = (data: { kpi_id: string; empresa_id: string; valor: number; fecha_valor: string; }): Promise<KpiValue> => {
    const payload = {
        kpi_id: data.kpi_id,
        empresa_id: data.empresa_id,
        valor_real: data.valor,
        fecha: new Date(data.fecha_valor).toISOString().split('T')[0],
    };

    return fetch(`${BASE_URL}/datos_kpi/manual`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
      mode: 'cors',
      cache: 'no-store',
    }).then(response => handleResponse<KpiValue>(response));
};

export const getLatestKpiValues = (empresa_id: string): Promise<KpiValue[]> => {
  return fetch(`${BASE_URL}/datos_kpi?empresa_id=${empresa_id}`, {
    headers: getHeaders(),
    mode: 'cors',
    cache: 'no-store',
  }).then(response => handleResponse<KpiValue[]>(response));
};