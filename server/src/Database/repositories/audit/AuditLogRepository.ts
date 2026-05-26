import { RowDataPacket } from "mysql2";
import { DbManager } from "../../connection/DbConnectionPool";
import { ILoggerService } from "../../../Domain/services/logger/ILoggerService";
import { IAuditLogRepository } from "../../../Domain/repositories/audit/IAuditLogRepository";
import { AuditLogDto } from "../../../Domain/DTOs/audit/AuditLogDto";
import { AuditLogFiltersDto } from "../../../Domain/DTOs/audit/AuditLogFiltersDto";
import type { JsonValue } from "../../../Domain/types/JsonValue";

export class AuditLogRepository implements IAuditLogRepository {
  public constructor(
    private readonly db: DbManager,
    private readonly logger: ILoggerService,
  ) {}

  private mapAuditLog(row: RowDataPacket): AuditLogDto {
    let metadata: JsonValue | undefined = row.metadata ?? undefined;

    if (typeof metadata === "string") {
      try {
        metadata = JSON.parse(metadata) as JsonValue;
      } catch {
        metadata = row.metadata;
      }
    }

    return new AuditLogDto(
      row.id,
      row.user_id ?? undefined,
      row.username ?? undefined,
      row.action,
      row.entity_type ?? undefined,
      row.entity_id ?? undefined,
      metadata,
      new Date(row.created_at),
    );
  }

  public async findAll(filters: AuditLogFiltersDto): Promise<AuditLogDto[]> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return [];
    }

    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (filters.action) {
      conditions.push("al.action LIKE ?");
      params.push(`%${filters.action}%`);
    }

    if (filters.userId) {
      conditions.push("al.user_id = ?");
      params.push(filters.userId);
    }

    if (filters.entityType) {
      conditions.push("al.entity_type = ?");
      params.push(filters.entityType);
    }

    if (filters.dateFrom) {
      conditions.push("DATE(al.created_at) >= ?");
      params.push(filters.dateFrom);
    }

    if (filters.dateTo) {
      conditions.push("DATE(al.created_at) <= ?");
      params.push(filters.dateTo);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    try {
      const [rows] = await db.conn.execute<RowDataPacket[]>(
        `
        SELECT
          al.id,
          al.user_id,
          u.username,
          al.action,
          al.entity_type,
          al.entity_id,
          '' AS metadata,
          al.created_at
        FROM audit_logs al
        LEFT JOIN users u ON u.id = al.user_id
        ${whereClause}
        ORDER BY al.created_at DESC
        LIMIT 200
        `,
        params,
      );

      return rows.map((row) => this.mapAuditLog(row));
    } catch (err) {
      this.logger.error("AuditLogRepository", "findAll failed", String(err));
      return [];
    } finally {
      db.conn.release();
    }
  }
}