import { Router, Request, Response } from "express";
import { DbManager } from "../../Database/connection/DbConnectionPool";

export class HealthController {
    private router: Router;

    public constructor(private db: DbManager) {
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

        this.router.get("/health/db", (_req: Request, res: Response) => {
            res.status(200).json({
                nodes: this.db.getNodes()
            });
        });
    }

    public getRouter(): Router {
        return this.router;
    }
}