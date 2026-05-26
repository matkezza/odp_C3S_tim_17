import axios from "axios";
import { readItem } from "../../helpers/local_storage";
import type {
  AuditLogFilters,
  AuditLogResponse,
} from "../../models/audit/AuditLogTypes";

const API_URL = import.meta.env.VITE_API_URL ?? "";
const BASE = `${API_URL.replace(/\/$/, "")}/audits/logs`;

const authHeader = (): Record<string, string> => {
  const token = readItem("authToken");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

function cleanFilters(filters: AuditLogFilters): AuditLogFilters {
  return {
    action: filters.action?.trim() || undefined,
    userId: filters.userId?.trim() || undefined,
    entityType: filters.entityType?.trim() || undefined,
    dateFrom: filters.dateFrom?.trim() || undefined,
    dateTo: filters.dateTo?.trim() || undefined,
  };
}

export const auditLogApi = {
  async getAll(filters: AuditLogFilters = {}): Promise<AuditLogResponse> {
    const response = await axios.get<AuditLogResponse>(BASE, {
      headers: authHeader(),
      params: cleanFilters(filters),
    });

    return response.data;
  },
};
