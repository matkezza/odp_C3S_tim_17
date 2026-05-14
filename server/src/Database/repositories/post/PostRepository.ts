import { ResultSetHeader, RowDataPacket } from "mysql2";
import { PoolConnection } from "mysql2/promise";
import { DbManager } from "../../connection/DbConnectionPool";
import { ILoggerService } from "../../../Domain/services/logger/ILoggerService";
import { IPostRepository } from "../../../Domain/repositories/post/IPostRepository";
import { PostDto } from "../../../Domain/DTOs/post/PostDto";
import { GetCommunityPostsQueryDto } from "../../../Domain/DTOs/post/GetCommunityPostsQueryDto";
import {
  PostCommentDto,
  PostDetailsWithAccessDto,
  PostTagDto,
} from "../../../Domain/DTOs/post/PostDetailsDto";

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

  async findDetailsById(
    postId: number,
    currentUserId: number,
  ): Promise<PostDetailsWithAccessDto | null> {
    const db = await this.db.getReadConnection();

    if (!db) {
      return null;
    }

    try {
      const [rows] = await db.conn.execute<RowDataPacket[]>(
        `
        SELECT
          p.id,
          p.community_id,
          co.name AS community_name,
          co.type AS community_type,
          p.author_id,
          u.username AS author_username,
          p.title,
          p.content,
          p.media_url,
          p.created_at,
          p.updated_at,
          cm.status AS current_member_status,
          CASE
            WHEN p.author_id = ? THEN 1
            WHEN cm.role = 'moderator' AND cm.status = 'active' THEN 1
            ELSE 0
          END AS can_manage
        FROM posts p
        INNER JOIN users u
          ON u.id = p.author_id
        INNER JOIN communities co
          ON co.id = p.community_id
        LEFT JOIN community_members cm
          ON cm.community_id = p.community_id
          AND cm.user_id = ?
        WHERE p.id = ?
        LIMIT 1
        `,
        [currentUserId, currentUserId, postId],
      );

      if (rows.length === 0) {
        return null;
      }

      const row = rows[0];

      const tags = await this.findTagsByPostId(db.conn, postId);
      const comments = await this.findCommentsByPostId(db.conn, postId);
      const likeCount = await this.countPostLikes(db.conn, postId);
      const commentCount = this.countComments(comments);

      const canManage = Number(row.can_manage) === 1;

      return {
        id: Number(row.id),
        communityId: Number(row.community_id),
        communityName: row.community_name,
        communityType: row.community_type,
        currentMemberStatus: row.current_member_status ?? null,
        authorId: Number(row.author_id),
        authorUsername: row.author_username ?? "",
        title: row.title,
        content: row.content,
        mediaUrl: row.media_url ?? null,
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at),
        likeCount,
        commentCount,
        tags,
        comments,
        canEdit: canManage,
        canDelete: canManage,
      };
    } catch (err) {
      this.logger.error("PostRepository", "findDetailsById failed", err);
      return null;
    } finally {
      db.conn.release();
    }
  }

  async deletePost(postId: number): Promise<boolean> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return false;
    }

    try {
      const [result] = await db.conn.execute<ResultSetHeader>(
        `DELETE FROM posts WHERE id = ?`,
        [postId],
      );

      return result.affectedRows > 0;
    } catch (err) {
      this.logger.error("PostRepository", "deletePost failed", err);
      return false;
    } finally {
      db.conn.release();
    }
  }

  async addComment(
    postId: number,
    authorId: number,
    content: string,
    parentId: number | null,
  ): Promise<number> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return 0;
    }

    try {
      const [result] = await db.conn.execute<ResultSetHeader>(
        `
        INSERT INTO comments (post_id, author_id, content, parent_id)
        VALUES (?, ?, ?, ?)
        `,
        [postId, authorId, content, parentId],
      );

      return result.insertId;
    } catch (err) {
      this.logger.error("PostRepository", "addComment failed", err);
      return 0;
    } finally {
      db.conn.release();
    }
  }

  async isRootCommentOnPost(
    commentId: number,
    postId: number,
  ): Promise<boolean> {
    const db = await this.db.getReadConnection();

    if (!db) {
      return false;
    }

    try {
      const [rows] = await db.conn.execute<RowDataPacket[]>(
        `
        SELECT id
        FROM comments
        WHERE id = ?
          AND post_id = ?
          AND parent_id IS NULL
        LIMIT 1
        `,
        [commentId, postId],
      );

      return rows.length > 0;
    } catch (err) {
      this.logger.error("PostRepository", "isRootCommentOnPost failed", err);
      return false;
    } finally {
      db.conn.release();
    }
  }

  private async findTagsByPostId(
    conn: PoolConnection,
    postId: number,
  ): Promise<PostTagDto[]> {
    const [rows] = await conn.execute<RowDataPacket[]>(
      `
      SELECT t.id, t.name
      FROM tags t
      INNER JOIN post_tags pt
        ON pt.tag_id = t.id
      WHERE pt.post_id = ?
      ORDER BY t.name ASC
      `,
      [postId],
    );

    return rows.map((row) => ({
      id: Number(row.id),
      name: row.name,
    }));
  }

  private async countPostLikes(
    conn: PoolConnection,
    postId: number,
  ): Promise<number> {
    const [rows] = await conn.execute<RowDataPacket[]>(
      `
      SELECT COUNT(*) AS like_count
      FROM post_likes
      WHERE post_id = ?
      `,
      [postId],
    );

    return Number(rows[0]?.like_count ?? 0);
  }

  private async findCommentsByPostId(
    conn: PoolConnection,
    postId: number,
  ): Promise<PostCommentDto[]> {
    const [rows] = await conn.execute<RowDataPacket[]>(
      `
      SELECT
        c.id,
        c.post_id,
        c.author_id,
        u.username AS author_username,
        c.content,
        c.parent_id,
        c.is_deleted,
        c.created_at,
        COUNT(cl.user_id) AS like_count
      FROM comments c
      INNER JOIN users u
        ON u.id = c.author_id
      LEFT JOIN comment_likes cl
        ON cl.comment_id = c.id
      WHERE c.post_id = ?
      GROUP BY
        c.id,
        c.post_id,
        c.author_id,
        u.username,
        c.content,
        c.parent_id,
        c.is_deleted,
        c.created_at
      ORDER BY c.created_at ASC
      `,
      [postId],
    );

    const flatComments: PostCommentDto[] = rows.map((row) => ({
      id: Number(row.id),
      postId: Number(row.post_id),
      authorId: Number(row.author_id),
      authorUsername: row.author_username ?? "",
      content: Boolean(row.is_deleted) ? "[komentar obrisan]" : row.content,
      parentId: row.parent_id === null ? null : Number(row.parent_id),
      isDeleted: Boolean(row.is_deleted),
      likeCount: Number(row.like_count ?? 0),
      createdAt: new Date(row.created_at),
      replies: [],
    }));

    return this.buildCommentTree(flatComments);
  }

  private buildCommentTree(comments: PostCommentDto[]): PostCommentDto[] {
    const byId = new Map<number, PostCommentDto>();
    const rootComments: PostCommentDto[] = [];

    for (const comment of comments) {
      byId.set(comment.id, comment);
    }

    for (const comment of comments) {
      if (comment.parentId === null) {
        rootComments.push(comment);
        continue;
      }

      const parent = byId.get(comment.parentId);

      if (parent) {
        parent.replies.push(comment);
      } else {
        rootComments.push(comment);
      }
    }

    return rootComments;
  }

  private countComments(comments: PostCommentDto[]): number {
    return comments.reduce((total, comment) => {
      return total + 1 + this.countComments(comment.replies);
    }, 0);
  }
}