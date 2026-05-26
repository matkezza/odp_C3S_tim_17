import { Request, Response, Router } from "express";
import { authenticate } from "../../Middlewares/authentification/AuthMiddleware";
import { authorize } from "../../Middlewares/authorization/AuthorizeMiddleware";
import { UserRole } from "../../Domain/enums/UserRole";
import { IAuditLogService } from "../../Domain/services/audit/IAuditLogService";
import { AuditLogFiltersDto } from "../../Domain/DTOs/audit/AuditLogFiltersDto";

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
    return trimmed !== "" ? trimmed : undefined;
  }

  private buildDateToFilter(value: string): string {
    return value.length === 10 ? `${value} 23:59:59` : value;
  }

  private buildFilters(req: Request): AuditLogFiltersDto {
    const filters: AuditLogFiltersDto = {};

    const action = this.getQueryString(req, "action");
    if (action) {
      filters.action = action;
    }

    const userId = this.getQueryString(req, "userId");
    if (userId && !Number.isNaN(Number(userId))) {
      filters.userId = Number(userId);
    }

    const entityType = this.getQueryString(req, "entityType");
    if (entityType) {
      filters.entityType = entityType;
    }

    const dateFrom = this.getQueryString(req, "dateFrom");
    if (dateFrom) {
      filters.dateFrom = dateFrom;
    }

    const dateTo = this.getQueryString(req, "dateTo");
    if (dateTo) {
      filters.dateTo = this.buildDateToFilter(dateTo);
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
