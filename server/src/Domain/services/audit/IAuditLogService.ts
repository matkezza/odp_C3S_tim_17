import { AuditLogDto } from "../../DTOs/audit/AuditLogDto";
import { AuditLogFiltersDto } from "../../DTOs/audit/AuditLogFiltersDto";

export interface IAuditLogService {
  getAuditLogs(filters: AuditLogFiltersDto): Promise<AuditLogDto[]>;
}