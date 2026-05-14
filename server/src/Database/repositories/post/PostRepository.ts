import { RowDataPacket } from "mysql2";
import { DbManager } from "../../connection/DbConnectionPool";
import { ILoggerService } from "../../../Domain/services/logger/ILoggerService";
import { IPostRepository } from "../../../Domain/repositories/post/IPostRepository";
import { PostDto } from "../../../Domain/DTOs/post/PostDto";
import { GetCommunityPostsQueryDto } from "../../../Domain/DTOs/post/GetCommunityPostsQueryDto";

export class PostRepository implements IPostRepository {
  public constructor(
    private readonly db: DbManager,
    private readonly logger: ILoggerService,
  ) {}

  private mapPost(row: RowDataPacket): PostDto {
    return new PostDto(
      row.id,
      row.community_id,
      row.author_id,
      row.author_username ?? "",
      row.title,
      row.content,
      row.media_url ?? "",
      Number(row.like_count ?? 0),
      Number(row.comment_count ?? 0),
      new Date(row.created_at),
      new Date(row.updated_at),
    );
  }

  async findByCommunityId(
    communityId: number,
    query: GetCommunityPostsQueryDto,
  ): Promise<PostDto[]> {
    const db = await this.db.getReadConnection();

    if (!db) {
      return [];
    }

    const orderByMap: Record<string, string> = {
      createdAt: "p.created_at",
      title: "p.title",
      likes: "like_count",
      comments: "comment_count",
    };

    const orderBy = orderByMap[query.sortBy] ?? "p.created_at";
    const direction = query.sortDirection === "asc" ? "ASC" : "DESC";
    const offset = (query.page - 1) * query.pageSize;

    const params: Array<string | number> = [communityId];

    let searchFilter = "";

    if (query.search.trim() !== "") {
      searchFilter = `
        AND (
          p.title LIKE ?
          OR p.content LIKE ?
        )
      `;

      const searchValue = `%${query.search.trim()}%`;
      params.push(searchValue, searchValue);
    }

    let authorFilter = "";

    if (query.authorId > 0) {
      authorFilter = `AND p.author_id = ?`;
      params.push(query.authorId);
    }

    params.push(query.pageSize, offset);

    try {
      const [rows] = await db.conn.execute<RowDataPacket[]>(
        `
        SELECT
          p.id,
          p.community_id,
          p.author_id,
          u.username AS author_username,
          p.title,
          p.content,
          p.media_url,
          p.created_at,
          p.updated_at,
          COUNT(DISTINCT pl.user_id) AS like_count,
          COUNT(DISTINCT c.id) AS comment_count
        FROM posts p
        INNER JOIN users u
          ON u.id = p.author_id
        LEFT JOIN post_likes pl
          ON pl.post_id = p.id
        LEFT JOIN comments c
          ON c.post_id = p.id
          AND c.is_deleted = FALSE
        WHERE p.community_id = ?
        ${searchFilter}
        ${authorFilter}
        GROUP BY
          p.id,
          p.community_id,
          p.author_id,
          u.username,
          p.title,
          p.content,
          p.media_url,
          p.created_at,
          p.updated_at
        ORDER BY ${orderBy} ${direction}
        LIMIT ? OFFSET ?
        `,
        params,
      );

      return rows.map((row) => this.mapPost(row));
    } catch (err) {
      this.logger.error("PostRepository", "findByCommunityId failed", err);
      return [];
    } finally {
      db.conn.release();
    }
  }
}