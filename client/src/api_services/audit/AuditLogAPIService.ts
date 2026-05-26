import type { JsonValue } from "../../types/common/JsonValue";

import axios from "axios";
import { readItem } from "../../helpers/local_storage";

const API_URL = String(import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const BASE = `${API_URL}/audits/logs`;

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

function cleanFilters(filters: AuditLogFilters): AuditLogFilters {
  const cleaned: AuditLogFilters = {};

  if (filters.action?.trim()) {
    cleaned.action = filters.action.trim();
  }

  if (filters.userId?.trim()) {
    cleaned.userId = filters.userId.trim();
  }

  if (filters.entityType?.trim()) {
    cleaned.entityType = filters.entityType.trim();
  }

  if (filters.dateFrom?.trim()) {
    cleaned.dateFrom = filters.dateFrom.trim();
  }

  if (filters.dateTo?.trim()) {
    cleaned.dateTo = filters.dateTo.trim();
  }

  return cleaned;
}

export const auditLogApi = {
  async getAll(filters: AuditLogFilters = {}) {
    const response = await axios.get<{
      success: boolean;
      data: AuditLogDto[];
      message?: string;
    }>(BASE, {
      headers: authHeader(),
      params: cleanFilters(filters),
    });

    return response.data;
  },
};
