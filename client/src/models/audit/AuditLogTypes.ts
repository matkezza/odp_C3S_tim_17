import type { JsonValue } from "../../types/common/JsonValue";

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

export interface AuditLogResponse {
  success: boolean;
  data: AuditLogDto[];
  message?: string;
}