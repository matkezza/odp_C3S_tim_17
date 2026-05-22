import axios from "axios";
import { readItem } from "../../helpers/local_storage";
import type {
  AuditLogFilters,
  AuditLogResponse,
} from "../../models/audit/AuditLogTypes";

const BASE = import.meta.env.VITE_API_URL + "/audit-logs";

const authHeader = () => {
  const token = readItem("authToken");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const auditLogApi = {
  async getAll(filters: AuditLogFilters = {}) {
    const params = new URLSearchParams();

    if (filters.action) {
      params.append("action", filters.action);
    }

    if (filters.userId) {
      params.append("userId", filters.userId);
    }

    if (filters.entityType) {
      params.append("entityType", filters.entityType);
    }

    if (filters.dateFrom) {
      params.append("dateFrom", filters.dateFrom);
    }

    if (filters.dateTo) {
      params.append("dateTo", filters.dateTo);
    }

    const queryString = params.toString();
    const url = queryString ? `${BASE}?${queryString}` : BASE;

    const response = await axios.get<AuditLogResponse>(url, {
      headers: authHeader(),
    });

    return response.data;
  },
};