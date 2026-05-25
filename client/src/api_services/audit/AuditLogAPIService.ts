import type { JsonValue } from "../../types/common/JsonValue";

import axios from "axios";
import { readItem } from "../../helpers/local_storage";

const BASE = `${import.meta.env.VITE_API_URL}/audits/logs`;

export interface AuditLogDto {
  id: number;
  userId: number | undefined;
  username: string | undefined;
  action: string;
  entityType: string | undefined;
  entityId: number | undefined;
  metadata: JsonValue | undefined;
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
