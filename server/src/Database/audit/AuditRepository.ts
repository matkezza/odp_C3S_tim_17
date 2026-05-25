import { ResultSetHeader } from "mysql2";
import { DbManager } from "../connection/DbConnectionPool";
import { ILoggerService } from "../../Domain/services/logger/ILoggerService";
import { IAuditRepository } from "../../Domain/repositories/audit/IAuditRepository";

export class AuditRepository implements IAuditRepository {
  public constructor(
    private readonly db: DbManager,
    private readonly logger: ILoggerService,
  ) {}

  async createLog(
    userId: number,
    action: string,
    entityType: string,
    entityId: number,
  ): Promise<boolean> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return false;
    }

    try {
      const [result] = await db.conn.execute<ResultSetHeader>(
        `
        INSERT INTO audit_logs
        (user_id, action, entity_type, entity_id, created_at)
        VALUES (?, ?, ?, ?, NOW())
        `,
        [userId, action, entityType, entityId],
      );

      return result.affectedRows > 0;
    } catch (err) {
      this.logger.error("AuditRepository", "createLog failed", String(err));
      return false;
    } finally {
      db.conn.release();
    }
  }
}
