export type BankName = 'HDFC Bank' | 'SBI' | 'ICICI Bank' | 'Axis Bank';

export type VerificationType = 'Residence' | 'Office';

export type RecommendedStatus = 'Positive' | 'Negative' | 'Refer to Credit';

export type ApplicationStatus = 'Pending' | RecommendedStatus;

export type VoiceEngineMode = 'gemini' | 'local';

export type MicLanguageHint = 'auto' | 'en-IN' | 'te-IN' | 'hi-IN';

export interface Executive {
  id: string;
  name: string;
  areas: string[];
  pincodes: string[];
}

export interface Application {
  id: string;
  bankName: BankName;
  verificationType: VerificationType;
  customerName: string;
  phone: string;
  address: string;
  area: string;
  pincode: string;
  dateReceived: string;
  assignedExecutiveId: string | null;
  assignedExecutiveName: string;
  status: ApplicationStatus;
  findings: string;
  rawTranscript: string;
  updatedAt: string;
}

export type RoleSession =
  | { role: 'manager' }
  | { role: 'executive'; executive: Executive };

export interface HealthResponse {
  ok: boolean;
  engineMode: VoiceEngineMode;
  geminiConfigured: boolean;
  counts: {
    total: number;
    pending: number;
    verified: number;
    unassigned: number;
  };
}

export interface ApplicationsResponse {
  applications: Application[];
  stats: {
    total: number;
    pending: number;
    verified: number;
  };
}

export interface AutoAssignResponse {
  assignedCount: number;
  assignedIds: string[];
  applications: Application[];
}

export interface VoiceProcessRequest {
  transcript?: string;
  audioBase64?: string;
  audioMimeType?: string;
  preferredMode?: VoiceEngineMode;
  verificationType?: VerificationType;
  area?: string;
  customerName?: string;
}

export interface VoiceProcessResponse {
  cleanFindings: string;
  recommendedStatus: RecommendedStatus;
  detectedLanguage: string;
  rawTranscript: string;
  mode: VoiceEngineMode;
}
