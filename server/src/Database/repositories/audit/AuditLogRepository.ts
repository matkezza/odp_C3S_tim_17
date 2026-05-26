import { RowDataPacket } from "mysql2";
import { DbManager } from "../../connection/DbConnectionPool";
import { ILoggerService } from "../../../Domain/services/logger/ILoggerService";
import { IAuditLogRepository } from "../../../Domain/repositories/audit/IAuditLogRepository";
import { AuditLogDto } from "../../../Domain/DTOs/audit/AuditLogDto";
import { AuditLogFiltersDto } from "../../../Domain/DTOs/audit/AuditLogFiltersDto";
import type { JsonValue } from "../../../Domain/types/JsonValue";

interface AuditLogRow extends RowDataPacket {
  id: number;
  user_id: number;
  username: string;
  action: string;
  entity_type: string;
  entity_id: number;
  metadata: string | JsonValue;
  created_at: Date | string;
}

export class AuditLogRepository implements IAuditLogRepository {
  public constructor(
    private readonly db: DbManager,
    private readonly logger: ILoggerService,
  ) {}

  private parseMetadata(metadata: string | JsonValue): JsonValue | undefined {
    if (typeof metadata !== "string") {
      return metadata;
    }

    if (metadata.trim() === "") {
      return undefined;
    }

    try {
      return JSON.parse(metadata) as JsonValue;
    } catch {
      return metadata;
    }
  }

  private mapAuditLog(row: AuditLogRow): AuditLogDto {
    const userId = row.user_id > 0 ? row.user_id : undefined;
    const username = row.username.trim() !== "" ? row.username : undefined;
    const entityType =
      row.entity_type.trim() !== "" ? row.entity_type : undefined;
    const entityId = row.entity_id > 0 ? row.entity_id : undefined;

    return new AuditLogDto(
      row.id,
      userId,
      username,
      row.action,
      entityType,
      entityId,
      this.parseMetadata(row.metadata),
      new Date(row.created_at),
    );
  }

  public async findAll(filters: AuditLogFiltersDto): Promise<AuditLogDto[]> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      this.logger.warn(
        "AuditLogRepository",
        "Audit log read skipped because writer connection is unavailable",
      );
      return [];
    }

    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (filters.action) {
      conditions.push("al.action LIKE ?");
      params.push(`%${filters.action}%`);
    }

    if (filters.userId !== undefined) {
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
      const [rows] = await db.conn.execute<AuditLogRow[]>(
        `
        SELECT
          al.id,
          COALESCE(al.user_id, 0) AS user_id,
          COALESCE(u.username, '') AS username,
          al.action,
          COALESCE(al.entity_type, '') AS entity_type,
          COALESCE(al.entity_id, 0) AS entity_id,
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
