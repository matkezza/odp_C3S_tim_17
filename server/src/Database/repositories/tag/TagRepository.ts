import { RowDataPacket } from "mysql2";
import { DbManager } from "../../connection/DbConnectionPool";
import { ILoggerService } from "../../../Domain/services/logger/ILoggerService";
import { ITagRepository } from "../../../Domain/repositories/tag/ITagRepository";
import { TagDto } from "../../../Domain/DTOs/tag/TagDto";

export class TagRepository implements ITagRepository {
  public constructor(
    private readonly db: DbManager,
    private readonly logger: ILoggerService,
  ) {}

  async findall(): Promise<TagDto[]> {
    const db = await this.db.getReadConnection();

    if (!db) {
      return [];
    }
    try {
      const [rows] = await db.conn.query<RowDataPacket[]>(
        `
            select id, name
            from tags
            order by name asc
            `,
      );

      return rows.map((row) => new TagDto(Number(row.id), row.name));
    } catch (error) {
      this.logger.error("TagRepository", "findAll failed", error);
      return [];
    } finally {
      db.conn.release();
    }
  }
}
