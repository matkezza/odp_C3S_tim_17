export interface AuditLogFiltersDto {
  action?: string;
  userId?: number;
  entityType?: string;
  dateFrom?: string;
  dateTo?: string;
}