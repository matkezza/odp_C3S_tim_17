import axios from "axios";
import { readItem } from "../../helpers/local_storage";

const BASE = `${import.meta.env.VITE_API_URL}/audits/logs`;

export interface AuditLogDto {
  id: number;
  userId: number | null;
  username: string | null;
  action: string;
  entityType: string | null;
  entityId: number | null;
  metadata: unknown | null;
  createdAt: string;
}

export interface AuditLogFilters {
  action?: string;
  userId?: string;
  entityType?: string;
  dateFrom?: string;
  dateTo?: string;
}


const authHeader = () => {
  const token = readItem("authToken");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const auditLogApi = {
  async getAll(filters: AuditLogFilters = {}) {
    const response = await axios.get<{
      success: boolean;
      data: AuditLogDto[];
      message?: string;
    }>(BASE, {
      headers: authHeader(),
      params: filters,
    });

    return response.data;
  },
};
