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

export interface AuditLogResponse {
  success: boolean;
  data: AuditLogDto[];
  message?: string;
}