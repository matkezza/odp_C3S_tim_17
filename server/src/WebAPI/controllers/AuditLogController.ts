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

  private async getAuditLogs(req: Request, res: Response): Promise<void> {
    try {
      const filters: AuditLogFiltersDto = {};

      if (typeof req.query.action === "string" && req.query.action.trim()) {
        filters.action = req.query.action.trim();
      }

      if (
        typeof req.query.userId === "string" &&
        !Number.isNaN(Number(req.query.userId))
      ) {
        filters.userId = Number(req.query.userId);
      }

      if (
        typeof req.query.entityType === "string" &&
        req.query.entityType.trim()
      ) {
        filters.entityType = req.query.entityType.trim();
      }

      if (this.isDateFilter(req.query.dateFrom)) {
        filters.dateFrom = req.query.dateFrom.trim();
      }

      if (this.isDateFilter(req.query.dateTo)) {
        filters.dateTo = req.query.dateTo.trim();
      }

      const auditLogs = await this.auditLogService.getAuditLogs(filters);

      res.status(200).json({
        success: true,
        data: auditLogs,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Failed to load audit logs",
      });
    }
  }

  private isDateFilter(value: Request["query"][string]): value is string {
    return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.trim());
  }

  public getRouter(): Router {
    return this.router;
  }
}
