// ============================================================
//  src/api/integrations.api.ts
//  API client for WhatsApp Business API, SMTP Email, and Google Maps.
// ============================================================

import { apiClient, unwrap } from './axiosInstance';

export interface IntegrationStatusResponse {
  whatsapp: {
    enabled: boolean;
    isConfigured: boolean;
    mode: 'LIVE' | 'SIMULATION';
    phoneNumberId: string;
    apiUrl: string;
  };
  smtp: {
    isConfigured: boolean;
    mode: 'LIVE' | 'SIMULATION';
    host: string;
    port: number;
    from: string;
    secure: boolean;
  };
  googleMaps: {
    isConfigured: boolean;
    mode: 'LIVE_KEY' | 'FALLBACK_EMBED';
    hasApiKey: boolean;
    defaultCenter: {
      latitude: number;
      longitude: number;
    };
  };
}

export interface BranchMapInfo {
  id: string;
  name: string;
  code: string;
  address?: string | null;
  city: string;
  state: string;
  phone?: string | null;
  email?: string | null;
  latitude: number;
  longitude: number;
  mapLinks: {
    embedUrl: string;
    directionsUrl: string;
    externalSearchUrl: string;
  };
}

export const integrationsApi = {
  getStatus: async (): Promise<IntegrationStatusResponse> => {
    return unwrap(apiClient.get('/integrations/status'));
  },

  testWhatsApp: async (data: {
    phone: string;
    message?: string;
    templateName?: string;
    branchId?: string;
  }): Promise<any> => {
    return unwrap(apiClient.post('/integrations/whatsapp/test', data));
  },

  testEmail: async (data: {
    email: string;
    subject?: string;
    branchId?: string;
  }): Promise<any> => {
    return unwrap(apiClient.post('/integrations/email/test', data));
  },

  getAllBranchesMap: async (): Promise<BranchMapInfo[]> => {
    return unwrap(apiClient.get('/integrations/branches/map'));
  },

  getBranchMap: async (branchId: string): Promise<{ branch: any; mapLinks: any }> => {
    return unwrap(apiClient.get(`/integrations/branches/${branchId}/map`));
  },

  testAdmissionTrigger: async (data: { studentId?: string; branchId?: string }): Promise<any> => {
    return unwrap(apiClient.post('/integrations/triggers/admission', data));
  },

  testReceiptTrigger: async (data: { receiptId?: string; branchId?: string }): Promise<any> => {
    return unwrap(apiClient.post('/integrations/triggers/receipt', data));
  },

  testReminderTrigger: async (data: { studentId?: string; amountDue?: string | number; dueDate?: string }): Promise<any> => {
    return unwrap(apiClient.post('/integrations/triggers/reminder', data));
  },

  saveConfig: async (section: 'whatsapp' | 'smtp' | 'branch_rules', settings: Record<string, any>): Promise<any> => {
    return unwrap(apiClient.put('/integrations/config', { section, settings }));
  },
};
