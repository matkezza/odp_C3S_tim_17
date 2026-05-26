import axios from "axios";
import { readItem } from "../../helpers/local_storage";
import type {
  AuditLogFilters,
  AuditLogResponse,
} from "../../models/audit/AuditLogTypes";

const API_URL = String(import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const BASE = `${API_URL}/audits/logs`;

const authHeader = (): Record<string, string> => {
  const token = readItem("authToken");

  if (!token) {
    return {};
  }

  return { Authorization: `Bearer ${token}` };
};

function cleanFilters(filters: AuditLogFilters): AuditLogFilters {
  const cleaned: AuditLogFilters = {};

  const action = filters.action?.trim();
  const userId = filters.userId?.trim();
  const entityType = filters.entityType?.trim();
  const dateFrom = filters.dateFrom?.trim();
  const dateTo = filters.dateTo?.trim();

  if (action) {
    cleaned.action = action;
  }

  if (userId) {
    cleaned.userId = userId;
  }

  if (entityType) {
    cleaned.entityType = entityType;
  }

  if (dateFrom) {
    cleaned.dateFrom = dateFrom;
  }

  if (dateTo) {
    cleaned.dateTo = dateTo;
  }

  return cleaned;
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