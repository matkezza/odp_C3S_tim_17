import { ResultSetHeader, RowDataPacket } from "mysql2";
import { PoolConnection } from "mysql2/promise";
import { DbManager } from "../../connection/DbConnectionPool";
import { ILoggerService } from "../../../Domain/services/logger/ILoggerService";
import { IPostRepository } from "../../../Domain/repositories/post/IPostRepository";
import { PostDto } from "../../../Domain/DTOs/post/PostDto";
import { CreatePostDto } from "../../../Domain/DTOs/post/CreatePostDto";
import { UpdatePostDto } from "../../../Domain/DTOs/post/UpdatePostDto";
import { GetCommunityPostsQueryDto } from "../../../Domain/DTOs/post/GetCommunityPostsQueryDto";

import {
  CommentAccessDto,
  PostCommentDto,
  PostDetailsWithAccessDto,
  PostTagDto,
} from "../../../Domain/DTOs/post/PostDetailsDto";

export class PostRepository implements IPostRepository {
  public constructor(
    private readonly db: DbManager,
    private readonly logger: ILoggerService,
  ) {}
  async postExists(postId: number): Promise<boolean> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return false;
    }

    try {
      const [rows] = await db.conn.execute<RowDataPacket[]>(
        `
      SELECT id
      FROM posts
      WHERE id = ?
      LIMIT 1
      `,
        [postId],
      );

      return rows.length > 0;
    } catch (err) {
      this.logger.error("PostRepository", "postExists failed", String(err));
      return false;
    } finally {
      db.conn.release();
    }
  }

  async getPostAuthorId(postId: number): Promise<number> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return 0;
    }

    try {
      const [rows] = await db.conn.execute<RowDataPacket[]>(
        `
      SELECT author_id
      FROM posts
      WHERE id = ?
      LIMIT 1
      `,
        [postId],
      );

      return Number(rows[0]?.author_id ?? 0);
    } catch (err) {
      this.logger.error("PostRepository", "getPostAuthorId failed", String(err));
      return 0;
    } finally {
      db.conn.release();
    }
  }

  async isPostLikedByUser(postId: number, userId: number): Promise<boolean> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return false;
    }

    try {
      const [rows] = await db.conn.execute<RowDataPacket[]>(
        `
      SELECT post_id
      FROM post_likes
      WHERE post_id = ?
        AND user_id = ?
      LIMIT 1
      `,
        [postId, userId],
      );

      return rows.length > 0;
    } catch (err) {
      this.logger.error("PostRepository", "isPostLikedByUser failed", String(err));
      return false;
    } finally {
      db.conn.release();
    }
  }

  async likePost(postId: number, userId: number): Promise<boolean> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return false;
    }

    try {
      const [result] = await db.conn.execute<ResultSetHeader>(
        `
  INSERT INTO post_likes (post_id, user_id)
  SELECT ?, ?
  WHERE NOT EXISTS (
    SELECT 1
    FROM posts
    WHERE id = ?
      AND author_id = ?
  )
  `,
        [postId, userId, postId, userId],
      );

      return result.affectedRows > 0;
    } catch (err) {
      this.logger.error("PostRepository", "likePost failed", String(err));
      return false;
    } finally {
      db.conn.release();
    }
  }

  async unlikePost(postId: number, userId: number): Promise<boolean> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return false;
    }

    try {
      const [result] = await db.conn.execute<ResultSetHeader>(
        `
      DELETE FROM post_likes
      WHERE post_id = ?
        AND user_id = ?
      `,
        [postId, userId],
      );

      return result.affectedRows > 0;
    } catch (err) {
      this.logger.error("PostRepository", "unlikePost failed", String(err));
      return false;
    } finally {
      db.conn.release();
    }
  }

  async tagExists(tagId: number): Promise<boolean> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return false;
    }

    try {
      const [rows] = await db.conn.execute<RowDataPacket[]>(
        `
      SELECT id
      FROM tags
      WHERE id = ?
      LIMIT 1
      `,
        [tagId],
      );

      return rows.length > 0;
    } catch (err) {
      this.logger.error("PostRepository", "tagExists failed", String(err));
      return false;
    } finally {
      db.conn.release();
    }
  }



  async tagsExistByNames(names: string[]): Promise<boolean> {
    const cleanNames = Array.from(
      new Set(names.map((name) => name.trim().toLowerCase())),
    ).filter((name) => name.length > 0);

    if (cleanNames.length === 0) {
      return true;
    }

    const db = await this.db.getWriteConnection();

    if (!db) {
      return false;
    }

    try {
      const placeholders = cleanNames.map(() => "?").join(", ");
      const [rows] = await db.conn.execute<RowDataPacket[]>(
        `
        SELECT LOWER(name) AS name
        FROM tags
        WHERE LOWER(name) IN (${placeholders})
        `,
        cleanNames,
      );

      const foundNames = new Set(rows.map((row) => String(row.name)));

      return cleanNames.every((name) => foundNames.has(name));
    } catch (err) {
      this.logger.error("PostRepository", "tagsExistByNames failed", String(err));
      return false;
    } finally {
      db.conn.release();
    }
  }

  async isTagOnPost(postId: number, tagId: number): Promise<boolean> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return false;
    }

    try {
      const [rows] = await db.conn.execute<RowDataPacket[]>(
        `
      SELECT post_id
      FROM post_tags
      WHERE post_id = ?
        AND tag_id = ?
      LIMIT 1
      `,
        [postId, tagId],
      );

      return rows.length > 0;
    } catch (err) {
      this.logger.error("PostRepository", "isTagOnPost failed", String(err));
      return false;
    } finally {
      db.conn.release();
    }
  }

  async addTagToPost(postId: number, tagId: number): Promise<boolean> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return false;
    }

    try {
      const [result] = await db.conn.execute<ResultSetHeader>(
        `
      INSERT INTO post_tags (post_id, tag_id)
      VALUES (?, ?)
      `,
        [postId, tagId],
      );

      return result.affectedRows > 0;
    } catch (err) {
      this.logger.error("PostRepository", "addTagToPost failed", String(err));
      return false;
    } finally {
      db.conn.release();
    }
  }

  async removeTagFromPost(postId: number, tagId: number): Promise<boolean> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return false;
    }

    try {
      const [result] = await db.conn.execute<ResultSetHeader>(
        `
      DELETE FROM post_tags
      WHERE post_id = ?
        AND tag_id = ?
      `,
        [postId, tagId],
      );

      return result.affectedRows > 0;
    } catch (err) {
      this.logger.error("PostRepository", "removeTagFromPost failed", String(err));
      return false;
    } finally {
      db.conn.release();
    }
  }

  async canManagePostTags(postId: number, userId: number): Promise<boolean> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return false;
    }

    try {
      const [rows] = await db.conn.execute<RowDataPacket[]>(
        `
      SELECT
        CASE
          WHEN p.author_id = ? THEN 1
          WHEN cm.role = 'moderator' AND cm.status = 'active' THEN 1
          ELSE 0
        END AS can_manage
      FROM posts p
      INNER JOIN communities c
        ON c.id = p.community_id
      LEFT JOIN community_members cm
        ON cm.community_id = p.community_id
        AND cm.user_id = ?
      WHERE p.id = ?
      LIMIT 1
      `,
        [userId, userId, postId],
      );

      return Number(rows[0]?.can_manage ?? 0) === 1;
    } catch (err) {
      this.logger.error("PostRepository", "canManagePostTags failed", String(err));
      return false;
    } finally {
      db.conn.release();
    }
  }

  private emptyPostDetails(): PostDetailsWithAccessDto {
    return {
      id: 0,
      communityId: 0,
      communityName: "",
      communityType: "public",
      currentMemberStatus: undefined,
      authorId: 0,
      authorUsername: "",
      title: "",
      content: "",
      mediaUrl: undefined,
      createdAt: new Date(0),
      updatedAt: new Date(0),
      likeCount: 0,
      commentCount: 0,
      isLiked: false,
      tags: [],
      comments: [],
      canEdit: false,
      canDelete: false,
    };
  }

  private mapPost(row: RowDataPacket): PostDto {
    return new PostDto(
      Number(row.id),
      Number(row.community_id),
      Number(row.author_id),
      row.author_username ?? "",
      row.title,
      row.content,
      row.media_url ?? undefined,
      this.parseTags(row.tags),
      Number(row.like_count ?? 0),
      Number(row.comment_count ?? 0),
      new Date(row.created_at),
      new Date(row.updated_at),
    );
  }

  async createPost(data: CreatePostDto, authorId: number): Promise<number> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return 0;
    }

    try {
      await db.conn.beginTransaction();

      const [postResult] = await db.conn.execute<ResultSetHeader>(
        `
      INSERT INTO posts
      (community_id, author_id, title, content, media_url, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, NOW(), NOW())
      `,
        [
          data.communityId,
          authorId,
          data.title,
          data.content,
          data.mediaUrl || "",
        ],
      );

      const postId = postResult.insertId;

      if (postId === 0) {
        await db.conn.rollback();
        return 0;
      }

      await this.savePostTags(db.conn, postId, data.tags);
      await db.conn.commit();

      return postId;
    } catch (err) {
      await db.conn.rollback();
      this.logger.error("PostRepository", "createPost failed", String(err));
      return 0;
    } finally {
      db.conn.release();
    }
  }

  async findByCommunityId(
    communityId: number,
    query: GetCommunityPostsQueryDto,
  ): Promise<PostDto[]> {
    const db = await this.db.getWriteConnection();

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

    const pageNumber = Number(query.page);
    const pageSizeNumber = Number(query.pageSize);
    const authorIdNumber = Number(query.authorId);

    const page =
      Number.isInteger(pageNumber) && pageNumber > 0 ? pageNumber : 1;

    const pageSize =
      Number.isInteger(pageSizeNumber) && pageSizeNumber > 0
        ? Math.min(pageSizeNumber, 100)
        : 20;

    const offset = (page - 1) * pageSize;

    const search = typeof query.search === "string" ? query.search.trim() : "";

    const authorId =
      Number.isInteger(authorIdNumber) && authorIdNumber > 0
        ? authorIdNumber
        : 0;

    const params: Array<string | number> = [communityId];

    let searchFilter = "";

    if (search !== "") {
      searchFilter = `
      AND (
        p.title LIKE ?
        OR p.content LIKE ?
      )
    `;

      const searchValue = `%${search}%`;
      params.push(searchValue, searchValue);
    }

    let authorFilter = "";

    if (authorId > 0) {
      authorFilter = `AND p.author_id = ?`;
      params.push(authorId);
    }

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
        COUNT(DISTINCT c.id) AS comment_count,
        COALESCE(
          GROUP_CONCAT(
            DISTINCT CONCAT(t.id, ':', t.name)
            ORDER BY t.name
            SEPARATOR ','
          ),
          ''
        ) AS tags
      FROM posts p
      INNER JOIN users u
        ON u.id = p.author_id
      LEFT JOIN post_likes pl
        ON pl.post_id = p.id
      LEFT JOIN comments c
        ON c.post_id = p.id
        AND c.is_deleted = FALSE
      LEFT JOIN post_tags pt
        ON pt.post_id = p.id
      LEFT JOIN tags t
        ON t.id = pt.tag_id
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
      LIMIT ${pageSize} OFFSET ${offset}
      `,
        params,
      );

      return rows.map((row) => this.mapPost(row));
    } catch (err) {
      this.logger.error("PostRepository", "findByCommunityId failed", String(err));
      return [];
    } finally {
      db.conn.release();
    }
  }
  async getFeedPosts(currentUserId: number): Promise<PostDto[]> {
    const db = await this.db.getReadConnection();

    if (!db) {
      return [];
    }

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
        COUNT(DISTINCT c.id) AS comment_count,
        COALESCE(
          GROUP_CONCAT(
            DISTINCT CONCAT(t.id, ':', t.name)
            ORDER BY t.name
            SEPARATOR ','
          ),
          ''
        ) AS tags
      FROM posts p
      INNER JOIN users u
        ON u.id = p.author_id
      INNER JOIN communities co
        ON co.id = p.community_id
      LEFT JOIN community_members cm
        ON cm.community_id = p.community_id
        AND cm.user_id = ?
      LEFT JOIN post_likes pl
        ON pl.post_id = p.id
      LEFT JOIN comments c
        ON c.post_id = p.id
        AND c.is_deleted = FALSE
      LEFT JOIN post_tags pt
        ON pt.post_id = p.id
      LEFT JOIN tags t
        ON t.id = pt.tag_id
      WHERE (
        cm.status = 'active'
        OR (
          co.type = 'public'
          AND p.author_id IN (
            SELECT uf.following_id
            FROM user_follows uf
            WHERE uf.follower_id = ?
          )
        )
      )
        AND u.isActive = 1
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
      ORDER BY p.created_at DESC
      LIMIT 50
      `,
        [currentUserId, currentUserId],
      );

      return rows.map((row) => this.mapPost(row));
    } catch (err) {
      this.logger.error("PostRepository", "getFeedPosts failed", String(err));
      return [];
    } finally {
      db.conn.release();
    }
  }

  async findDetailsById(
    postId: number,
    currentUserId: number,
  ): Promise<PostDetailsWithAccessDto> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return this.emptyPostDetails();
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
        (
          SELECT COUNT(*)
          FROM comments c
          WHERE c.post_id = p.id
            AND c.is_deleted = FALSE
        ) AS comment_count,
        EXISTS(
          SELECT 1
          FROM post_likes pl2
          WHERE pl2.post_id = p.id
            AND pl2.user_id = ?
        ) AS is_liked,
        cm.status AS current_member_status,
        cm.role AS current_member_role,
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
        [currentUserId, currentUserId, currentUserId, postId],
      );

      if (rows.length === 0) {
        return this.emptyPostDetails();
      }

      const row = rows[0];

      const tags = await this.findTagsByPostId(db.conn, postId);
      const isModerator =
        row.current_member_status === "active" &&
        row.current_member_role === "moderator";

      const comments = await this.findCommentsByPostId(
        db.conn,
        postId,
        currentUserId,
        isModerator,
      );

      const likeCount = await this.countPostLikes(db.conn, postId);
      const commentCount = this.countComments(comments);
      const canManage = Number(row.can_manage) === 1;

      return {
        id: Number(row.id),
        communityId: Number(row.community_id),
        communityName: row.community_name,
        communityType: row.community_type,
        currentMemberStatus: row.current_member_status ?? undefined,
        authorId: Number(row.author_id),
        authorUsername: row.author_username ?? "",
        title: row.title,
        content: row.content,
        mediaUrl: row.media_url ?? undefined,
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at),
        likeCount,
        commentCount,
        isLiked: Boolean(row.is_liked),
        tags,
        comments,
        canEdit: canManage,
        canDelete: canManage,
      };
    } catch (err) {
      this.logger.error("PostRepository", "findDetailsById failed", String(err));
      return this.emptyPostDetails();
    } finally {
      db.conn.release();
    }
  }

  async updatePost(postId: number, data: UpdatePostDto): Promise<boolean> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return false;
    }

    try {
      await db.conn.beginTransaction();

      const [postResult] = await db.conn.execute<ResultSetHeader>(
        `
        UPDATE posts
        SET title = ?,
            content = ?,
            media_url = ?,
            updated_at = NOW()
        WHERE id = ?
        `,
        [data.title, data.content, data.mediaUrl || "", postId],
      );

      if (postResult.affectedRows === 0) {
        await db.conn.rollback();
        return false;
      }

      await db.conn.execute<ResultSetHeader>(
        `
        DELETE FROM post_tags
        WHERE post_id = ?
        `,
        [postId],
      );

      await this.savePostTags(db.conn, postId, data.tags);
      await db.conn.commit();

      return true;
    } catch (err) {
      await db.conn.rollback();
      this.logger.error("PostRepository", "updatePost failed", String(err));
      return false;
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
      this.logger.error("PostRepository", "deletePost failed", String(err));
      return false;
    } finally {
      db.conn.release();
    }
  }

  async addComment(
    postId: number,
    authorId: number,
    content: string,
    parentId: number | undefined,
  ): Promise<number> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return 0;
    }

    try {
      const hasParent = parentId !== undefined && parentId > 0;
      const [result] = hasParent
        ? await db.conn.execute<ResultSetHeader>(
            `
            INSERT INTO comments
            (post_id, author_id, content, parent_id, is_deleted, is_problematic, created_at)
            VALUES (?, ?, ?, ?, FALSE, FALSE, NOW())
            `,
            [postId, authorId, content, parentId],
          )
        : await db.conn.execute<ResultSetHeader>(
            `
            INSERT INTO comments
            (post_id, author_id, content, is_deleted, is_problematic, created_at)
            VALUES (?, ?, ?, FALSE, FALSE, NOW())
            `,
            [postId, authorId, content],
          );

      return result.insertId;
    } catch (err) {
      this.logger.error("PostRepository", "addComment failed", String(err));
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
          AND COALESCE(parent_id, 0) = 0
        LIMIT 1
        `,
        [commentId, postId],
      );

      return rows.length > 0;
    } catch (err) {
      this.logger.error("PostRepository", "isRootCommentOnPost failed", String(err));
      return false;
    } finally {
      db.conn.release();
    }
  }

  async findCommentById(commentId: number): Promise<CommentAccessDto | undefined> {
    const db = await this.db.getReadConnection();

    if (!db) {
      return undefined;
    }

    try {
      const [rows] = await db.conn.execute<RowDataPacket[]>(
        `
        SELECT
          id,
          post_id,
          author_id,
          parent_id,
          is_deleted,
          is_problematic
        FROM comments
        WHERE id = ?
        LIMIT 1
        `,
        [commentId],
      );

      if (rows.length === 0) {
        return undefined;
      }

      const row = rows[0];

      return {
        id: Number(row.id),
        postId: Number(row.post_id),
        authorId: Number(row.author_id),
        parentId: row.parent_id == undefined ? undefined : Number(row.parent_id),
        isDeleted: Boolean(row.is_deleted),
        isProblematic: Boolean(row.is_problematic),
      };
    } catch (err) {
      this.logger.error("PostRepository", "findCommentById failed", String(err));
      return undefined;
    } finally {
      db.conn.release();
    }
  }

  async softDeleteComment(commentId: number): Promise<boolean> {
    const db = await this.db.getReadConnection();

    if (!db) {
      return false;
    }

    try {
      const [result] = await db.conn.execute<ResultSetHeader>(
        `
        UPDATE comments
        SET content = '[komentar obrisan]',
            is_deleted = TRUE
        WHERE id = ?
          AND is_deleted = FALSE
        `,
        [commentId],
      );

      return result.affectedRows > 0;
    } catch (err) {
      this.logger.error("PostRepository", "softDeleteComment failed", String(err));
      return false;
    } finally {
      db.conn.release();
    }
  }

  async markCommentProblematic(commentId: number): Promise<boolean> {
    const db = await this.db.getReadConnection();

    if (!db) {
      return false;
    }

    try {
      const [result] = await db.conn.execute<ResultSetHeader>(
        `
        UPDATE comments
        SET is_problematic = TRUE
        WHERE id = ?
        `,
        [commentId],
      );

      return result.affectedRows > 0;
    } catch (err) {
      this.logger.error("PostRepository", "markCommentProblematic failed", String(err));
      return false;
    } finally {
      db.conn.release();
    }
  }

  private async savePostTags(
    conn: PoolConnection,
    postId: number,
    tags: string[],
  ): Promise<void> {
    const cleanTags = Array.from(
      new Set(
        tags
          .map((tag) => tag.trim().toLowerCase())
          .filter((tag) => tag.length > 0 && tag.length <= 50),
      ),
    );

    for (const tag of cleanTags) {
      const [tagRows] = await conn.execute<RowDataPacket[]>(
        `
        SELECT id
        FROM tags
        WHERE LOWER(name) = LOWER(?)
        LIMIT 1
        `,
        [tag],
      );

      const tagId = Number(tagRows[0]?.id ?? 0);

      if (tagId === 0) {
        continue;
      }

      await conn.execute<ResultSetHeader>(
        `
        INSERT IGNORE INTO post_tags
        (post_id, tag_id)
        VALUES (?, ?)
        `,
        [postId, tagId],
      );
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
    currentUserId: number,
    isModerator: boolean,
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
        c.is_problematic,
        c.created_at,
        COUNT(DISTINCT cl.user_id) AS like_count,
        MAX(COALESCE(current_like.user_id > 0, 0)) AS is_liked
      FROM comments c
      INNER JOIN users u
        ON u.id = c.author_id
      LEFT JOIN comment_likes cl
        ON cl.comment_id = c.id
      LEFT JOIN comment_likes current_like
        ON current_like.comment_id = c.id
        AND current_like.user_id = ?
      WHERE c.post_id = ?
      GROUP BY
        c.id,
        c.post_id,
        c.author_id,
        u.username,
        c.content,
        c.parent_id,
        c.is_deleted,
        c.is_problematic,
        c.created_at
      ORDER BY c.created_at ASC
      `,
      [currentUserId, postId],
    );

    const flatComments: PostCommentDto[] = rows.map((row) => {
      const authorId = Number(row.author_id);
      const isDeleted = Boolean(row.is_deleted);
      const isProblematic = Boolean(row.is_problematic);

      return {
        id: Number(row.id),
        postId: Number(row.post_id),
        authorId,
        authorUsername: row.author_username ?? "",
        content: isDeleted ? "[komentar obrisan]" : row.content,
        parentId: row.parent_id == undefined ? undefined : Number(row.parent_id),
        isDeleted,
        isProblematic,
        likeCount: Number(row.like_count ?? 0),
        isLiked: Number(row.is_liked ?? 0) === 1,
        canDelete: (authorId === currentUserId || isModerator) && !isDeleted,
        canEdit: authorId === currentUserId && !isDeleted,
        canMarkProblematic: isModerator && !isDeleted,
        createdAt: new Date(row.created_at),
        replies: [],
      };
    });

    return this.buildCommentTree(flatComments);
  }

  private buildCommentTree(comments: PostCommentDto[]): PostCommentDto[] {
    const byId = new Map<number, PostCommentDto>();
    const rootComments: PostCommentDto[] = [];

    for (const comment of comments) {
      byId.set(comment.id, comment);
    }

    for (const comment of comments) {
      if (comment.parentId === undefined) {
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

  private parseTags(rawTags: string | undefined): PostTagDto[] {
    if (typeof rawTags !== "string" || rawTags.trim() === "") {
      return [];
    }

    return rawTags
      .split(",")
      .map((tag) => {
        const [id, name] = tag.split(":");

        return {
          id: Number(id),
          name: name ?? "",
        };
      })
      .filter((tag) => tag.id > 0 && tag.name.length > 0);
  }

  async findExplorePosts(limit: number, offset: number): Promise<PostDto[]> {
    const db = await this.db.getReadConnection();

    if (!db) {
      return [];
    }

    const safeLimit =
      Number.isInteger(limit) && limit > 0 ? Math.min(limit, 100) : 20;

    const safeOffset = Number.isInteger(offset) && offset >= 0 ? offset : 0;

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
        COUNT(DISTINCT c.id) AS comment_count,
        COALESCE(
          GROUP_CONCAT(
            DISTINCT CONCAT(t.id, ':', t.name)
            ORDER BY t.name
            SEPARATOR ','
          ),
          ''
        ) AS tags
      FROM posts p
      INNER JOIN users u
        ON u.id = p.author_id
      INNER JOIN communities co
        ON co.id = p.community_id
      LEFT JOIN post_likes pl
        ON pl.post_id = p.id
      LEFT JOIN comments c
        ON c.post_id = p.id
        AND c.is_deleted = FALSE
      LEFT JOIN post_tags pt
        ON pt.post_id = p.id
      LEFT JOIN tags t
        ON t.id = pt.tag_id
      WHERE co.type = 'public'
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
      ORDER BY p.created_at DESC, p.id DESC
      LIMIT ${safeLimit} OFFSET ${safeOffset}
      `,
      );

      return rows.map((row) => this.mapPost(row));
    } catch (err) {
      this.logger.error("PostRepository", "findExplorePosts failed", String(err));
      return [];
    } finally {
      db.conn.release();
    }
  }


  async findAllForAdmin(limit: number, offset: number): Promise<PostDto[]> {
    const db = await this.db.getReadConnection();

    if (!db) {
      return [];
    }

    const safeLimit =
      Number.isInteger(limit) && limit > 0 ? Math.min(limit, 100) : 50;

    const safeOffset = Number.isInteger(offset) && offset >= 0 ? offset : 0;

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
        COUNT(DISTINCT c.id) AS comment_count,
        COALESCE(
          GROUP_CONCAT(
            DISTINCT CONCAT(t.id, ':', t.name)
            ORDER BY t.name
            SEPARATOR ','
          ),
          ''
        ) AS tags
      FROM posts p
      INNER JOIN users u
        ON u.id = p.author_id
      INNER JOIN communities co
        ON co.id = p.community_id
      LEFT JOIN post_likes pl
        ON pl.post_id = p.id
      LEFT JOIN comments c
        ON c.post_id = p.id
        AND c.is_deleted = FALSE
      LEFT JOIN post_tags pt
        ON pt.post_id = p.id
      LEFT JOIN tags t
        ON t.id = pt.tag_id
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
      ORDER BY p.created_at DESC, p.id DESC
      LIMIT ${safeLimit} OFFSET ${safeOffset}
      `,
      );

      return rows.map((row) => this.mapPost(row));
    } catch (err) {
      this.logger.error("PostRepository", "findAllForAdmin failed", String(err));
      return [];
    } finally {
      db.conn.release();
    }
  }

}
