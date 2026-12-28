import api from "./api";

export interface SystemInfo {
  environment: string;
  databaseStatus: string;
  cloudinaryConfigured: boolean;
  emailConfigured: boolean;
  aiConfigured: boolean;
  uptimeSeconds: number;
  nodeVersion: string;
  timestamp: string;
}

export const getAdminSystemInfo = async (): Promise<SystemInfo> => {
  const response = await api.get<{ success: boolean; data: SystemInfo }>("/admin/system-info");
  return response.data.data;
};
