import { Request, Response, Router } from "express";
import { AuditLogFiltersDto } from "../../Domain/DTOs/audit/AuditLogFiltersDto";
import { UserRole } from "../../Domain/enums/UserRole";
import { IAuditLogService } from "../../Domain/services/audit/IAuditLogService";
import { authenticate } from "../../Middlewares/authentification/AuthMiddleware";
import { authorize } from "../../Middlewares/authorization/AuthorizeMiddleware";

export class AuditLogController {
  private readonly router = Router();

  public constructor(private readonly auditLogService: IAuditLogService) {
    this.router.get(
      "/audit-logs",
      authenticate,
      authorize(UserRole.ADMIN),
      this.getAuditLogs.bind(this),
    );

    this.router.get(
      "/audits/logs",
      authenticate,
      authorize(UserRole.ADMIN),
      this.getAuditLogs.bind(this),
    );
  }

  private getQueryString(req: Request, key: string): string | undefined {
    const value = req.query[key];

    if (typeof value !== "string") {
      return undefined;
    }

    const trimmed = value.trim();

    if (trimmed.length === 0) {
      return undefined;
    }

    return trimmed;
  }

  private isDateFilter(value: string): boolean {
    return /^\d{4}-\d{2}-\d{2}$/.test(value.trim());
  }

  private buildFilters(req: Request): AuditLogFiltersDto {
    const filters: AuditLogFiltersDto = {};

    const action = this.getQueryString(req, "action");

    if (action) {
      filters.action = action;
    }

    const userId = this.getQueryString(req, "userId");

    if (userId) {
      const parsedUserId = Number(userId);

      if (Number.isInteger(parsedUserId) && parsedUserId > 0) {
        filters.userId = parsedUserId;
      }
    }

    const entityType = this.getQueryString(req, "entityType");

    if (entityType) {
      filters.entityType = entityType;
    }

    const dateFrom = this.getQueryString(req, "dateFrom");

    if (dateFrom && this.isDateFilter(dateFrom)) {
      filters.dateFrom = dateFrom;
    }

    const dateTo = this.getQueryString(req, "dateTo");

    if (dateTo && this.isDateFilter(dateTo)) {
      filters.dateTo = dateTo;
    }

    return filters;
  }

  private async getAuditLogs(req: Request, res: Response): Promise<void> {
    try {
      const auditLogs = await this.auditLogService.getAuditLogs(
        this.buildFilters(req),
      );

      res.status(200).json({
        success: true,
        data: auditLogs,
      });
    } catch {
      res.status(500).json({
        success: false,
        message: "Failed to load audit logs",
      });
    }
  }

  public getRouter(): Router {
    return this.router;
  }
}