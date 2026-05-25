import { Router, Request, Response } from "express";
import { DbManager } from "../../Database/connection/DbConnectionPool";
import { AuditRepository } from "../../Database/audit/AuditRepository";
import { authenticate } from "../../Middlewares/authentification/AuthMiddleware";
import { authorize } from "../../Middlewares/authorization/AuthorizeMiddleware";
import { UserRole } from "../../Domain/enums/UserRole";

type RequestScalar = string | number | boolean | undefined;
type RequestBodyValue = RequestScalar | RequestScalar[];
type RequestBodyRecord = Record<string, RequestBodyValue>;


export class HealthController {
    private router: Router;

    public constructor(
        private readonly db: DbManager,
        private readonly auditRepository: AuditRepository,
    ) {
        console.log("HealthController loaded");
        this.router = Router();
        this.initRoutes();
    }

    private initRoutes(): void {

        this.router.get("/health", (_req: Request, res: Response) => {
            res.status(200).json({
                status: "ok"
            });
        });

    this.router.get(
        "/health/db",
        authenticate,
        authorize(UserRole.ADMIN),
        (_req: Request, res: Response) => {
            res.status(200).json(
            {
                success: true,
                data: this.db.getClusterState()
            });
        },
    );

        this.router.post(
            "/health/failover",
            authenticate,
            authorize(UserRole.ADMIN),
            this.manualFailover.bind(this),
        );
    }

    private async manualFailover(req: Request, res: Response): Promise<void> {
        const targetNode = this.getTargetNode(req.body);

        if (!targetNode) {
            res.status(400).json({
                success: false,
                message: "targetNode is required",
                data: this.db.getClusterState(),
            });
            return;
        }

        const failoverResult = await this.db.manualFailover(targetNode);

        if (!failoverResult.success) {
            res.status(400).json({
                success: false,
                message: failoverResult.message,
                data: failoverResult.state,
            });
            return;
        }

        const auditSaved = await this.auditRepository.createLog(
            req.user?.id ?? 0,
            `MANUAL_FAILOVER:${failoverResult.previousWriter}->${failoverResult.activeWriter}`,
            "db_cluster",
            0,
        );

        if (!auditSaved) {
            res.status(500).json({
                success: false,
                message: "Failover executed, but audit log failed",
                data: failoverResult.state,
            });
            return;
        }

        res.status(200).json({
            success: true,
            message: failoverResult.message,
            data: failoverResult.state,
        });
    }

    private getTargetNode(body: Request["body"]): string {
        if (Object.prototype.toString.call(body) !== "[object Object]") {
            return "";
        }

        const value = (body as RequestBodyRecord).targetNode;

        if (typeof value !== "string") {
            return "";
        }

        return value.trim();
    }

    public getRouter(): Router {
        return this.router;
    }
}
