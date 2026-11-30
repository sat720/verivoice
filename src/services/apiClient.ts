import type {
  ApplicationsResponse,
  AutoAssignResponse,
  Executive,
  HealthResponse,
  VoiceProcessRequest,
  VoiceProcessResponse,
  Application,
} from '../types/cpv';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.error) message = errBody.error;
    } catch {
      // keep status message
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export function fetchHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>('/api/health');
}

export async function fetchExecutives(): Promise<Executive[]> {
  const data = await requestJson<{ executives: Executive[] }>('/api/executives');
  return data.executives;
}

export interface ApplicationFilters {
  executiveId?: string;
  bankName?: string;
  status?: string;
  area?: string;
  q?: string;
}

export function fetchApplications(filters: ApplicationFilters = {}): Promise<ApplicationsResponse> {
  const params = new URLSearchParams();
  if (filters.executiveId) params.set('executiveId', filters.executiveId);
  if (filters.bankName && filters.bankName !== 'All') params.set('bankName', filters.bankName);
  if (filters.status && filters.status !== 'All') params.set('status', filters.status);
  if (filters.area && filters.area !== 'All') params.set('area', filters.area);
  if (filters.q && filters.q.trim()) params.set('q', filters.q.trim());

  const query = params.toString();
  return requestJson<ApplicationsResponse>(`/api/applications${query ? `?${query}` : ''}`);
}

export function autoAssignApplications(): Promise<AutoAssignResponse> {
  return requestJson<AutoAssignResponse>('/api/applications/auto-assign', {
    method: 'POST',
  });
}

export async function updateApplicationFindings(
  id: string,
  payload: {
    status?: Application['status'];
    findings?: string;
    rawTranscript?: string;
    assignedExecutiveId?: string | null;
    assignedExecutiveName?: string;
  }
): Promise<Application> {
  const data = await requestJson<{ application: Application }>(
    `/api/applications/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
  return data.application;
}

export function processVoice(payload: VoiceProcessRequest): Promise<VoiceProcessResponse> {
  return requestJson<VoiceProcessResponse>('/api/voice/process', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
