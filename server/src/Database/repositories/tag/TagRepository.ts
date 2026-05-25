import { PoolConnection, RowDataPacket, ResultSetHeader } from "mysql2/promise";
import { DbManager } from "../../connection/DbConnectionPool";
import { ILoggerService } from "../../../Domain/services/logger/ILoggerService";
import { ITagRepository } from "../../../Domain/repositories/tag/ITagRepository";
import { TagDto } from "../../../Domain/DTOs/tag/TagDto";

const DEFAULT_TAGS = [
  "general",
  "help",
  "question",
  "discussion",
  "announcement",
  "project",
  "bug",
  "frontend",
  "backend",
  "database",
];

export class TagRepository implements ITagRepository {
  public constructor(
    private readonly db: DbManager,
    private readonly logger: ILoggerService,
  ) {}

  async existsByName(name: string): Promise<boolean> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return false;
    }

    try {
      const [rows] = await db.conn.execute<RowDataPacket[]>(
        `
        SELECT id
        FROM tags
        WHERE LOWER(name) = LOWER(?)
        LIMIT 1
        `,
        [name],
      );

      return rows.length > 0;
    } catch (error) {
      this.logger.error("TagRepository", "existsByName failed", String(error));
      return false;
    } finally {
      db.conn.release();
    }
  }

  async create(name: string): Promise<TagDto | undefined> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return undefined;
    }

    try {
      const [result] = await db.conn.execute<ResultSetHeader>(
        `
        INSERT INTO tags (name)
        VALUES (?)
        `,
        [name],
      );

      if (result.insertId === 0) {
        return undefined;
      }

      return new TagDto(result.insertId, name);
    } catch (error) {
      this.logger.error("TagRepository", "create failed", String(error));
      return undefined;
    } finally {
      db.conn.release();
    }
  }

  async deleteById(id: number): Promise<boolean> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return false;
    }

    try {
      const [result] = await db.conn.execute<ResultSetHeader>(
        `
        DELETE FROM tags
        WHERE id = ?
        `,
        [id],
      );

      return result.affectedRows > 0;
    } catch (error) {
      this.logger.error("TagRepository", "deleteById failed", String(error));
      return false;
    } finally {
      db.conn.release();
    }
  }

  async findall(): Promise<TagDto[]> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return [];
    }

    try {
      await this.ensureDefaultTags(db.conn);

      const [rows] = await db.conn.query<RowDataPacket[]>(
        `
        SELECT id, name
        FROM tags
        ORDER BY name ASC
        `,
      );

      return rows.map((row) => new TagDto(Number(row.id), row.name));
    } catch (error) {
      this.logger.error("TagRepository", "findAll failed", String(error));
      return [];
    } finally {
      db.conn.release();
    }
  }

  private async ensureDefaultTags(conn: PoolConnection): Promise<void> {
    const [rows] = await conn.query<RowDataPacket[]>(
      `
      SELECT COUNT(*) AS tag_count
      FROM tags
      `,
    );

    const tagCount = Number(rows[0]?.tag_count ?? 0);

    if (tagCount > 0) {
      return;
    }

    await conn.query(
      `
      INSERT IGNORE INTO tags (name)
      VALUES ${DEFAULT_TAGS.map(() => "(?)").join(", ")}
      `,
      DEFAULT_TAGS,
    );
  }
}
