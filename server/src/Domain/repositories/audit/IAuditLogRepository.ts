import { AuditLogDto } from "../../DTOs/audit/AuditLogDto";
import { AuditLogFiltersDto } from "../../DTOs/audit/AuditLogFiltersDto";

export interface IAuditLogRepository {
  findAll(filters: AuditLogFiltersDto): Promise<AuditLogDto[]>;
}