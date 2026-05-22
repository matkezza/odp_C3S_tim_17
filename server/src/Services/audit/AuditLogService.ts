import { AuditLogDto } from "../../Domain/DTOs/audit/AuditLogDto";
import { AuditLogFiltersDto } from "../../Domain/DTOs/audit/AuditLogFiltersDto";
import { IAuditLogRepository } from "../../Domain/repositories/audit/IAuditLogRepository";
import { IAuditLogService } from "../../Domain/services/audit/IAuditLogService";

export class AuditLogService implements IAuditLogService {
  public constructor(
    private readonly auditLogRepository: IAuditLogRepository,
  ) {}

  public async getAuditLogs(
    filters: AuditLogFiltersDto,
  ): Promise<AuditLogDto[]> {
    return await this.auditLogRepository.findAll(filters);
  }
}