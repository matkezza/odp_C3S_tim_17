import { ResultSetHeader, RowDataPacket } from "mysql2";
import { DbManager } from "../../connection/DbConnectionPool";
import { ILoggerService } from "../../../Domain/services/logger/ILoggerService";
import { ICommentRepository } from "../../../Domain/repositories/comment/ICommentRepository";
import {
  CommentAccessDto,
  PostCommentDto,
} from "../../../Domain/DTOs/post/PostDetailsDto";

export class CommentRepository implements ICommentRepository {
  public constructor(
    private readonly db: DbManager,
    private readonly logger: ILoggerService,
  ) {}

  private emptyCommentAccess(): CommentAccessDto {
    return {
      id: 0,
      postId: 0,
      authorId: 0,
      parentId: undefined,
      isDeleted: false,
      isProblematic: false,
    };
  }

  async findByPostId(
    postId: number,
    currentUserId: number,
    isModerator: boolean,
  ): Promise<PostCommentDto[]> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return [];
    }

    try {
      const [rows] = await db.conn.execute<RowDataPacket[]>(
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
        ORDER BY c.created_at ASC, c.id ASC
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
    } catch (err) {
      this.logger.error("CommentRepository", "findByPostId failed", String(err));
      return [];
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
      this.logger.error("CommentRepository", "addComment failed", String(err));
      return 0;
    } finally {
      db.conn.release();
    }
  }

  async findCommentById(commentId: number): Promise<CommentAccessDto> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return this.emptyCommentAccess();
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
        return this.emptyCommentAccess();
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
      this.logger.error("CommentRepository", "findCommentById failed", String(err));
      return this.emptyCommentAccess();
    } finally {
      db.conn.release();
    }
  }

  async isCommentOnPost(commentId: number, postId: number): Promise<boolean> {
    const db = await this.db.getWriteConnection();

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
        AND is_deleted = FALSE
      LIMIT 1
      `,
        [commentId, postId],
      );

      return rows.length > 0;
    } catch (err) {
      this.logger.error("CommentRepository", "isCommentOnPost failed", String(err));
      return false;
    } finally {
      db.conn.release();
    }
  }

  async softDeleteComment(commentId: number): Promise<boolean> {
    const db = await this.db.getWriteConnection();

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
      this.logger.error("CommentRepository", "softDeleteComment failed", String(err));
      return false;
    } finally {
      db.conn.release();
    }
  }

  async updateCommentContent(
    commentId: number,
    content: string,
  ): Promise<boolean> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return false;
    }

    try {
      const [result] = await db.conn.execute<ResultSetHeader>(
        `
      UPDATE comments
      SET content = ?
      WHERE id = ?
        AND is_deleted = FALSE
      `,
        [content, commentId],
      );

      return result.affectedRows > 0;
    } catch (err) {
      this.logger.error(
        "CommentRepository",
        "updateCommentContent failed",
        String(err),
      );
      return false;
    } finally {
      db.conn.release();
    }
  }

  async updateCommentProblematicStatus(
    commentId: number,
    isProblematic: boolean,
  ): Promise<boolean> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return false;
    }

    try {
      const [result] = await db.conn.execute<ResultSetHeader>(
        `
      UPDATE comments
      SET is_problematic = ?
      WHERE id = ?
        AND is_deleted = FALSE
      `,
        [isProblematic, commentId],
      );

      return result.affectedRows > 0;
    } catch (err) {
      this.logger.error(
        "CommentRepository",
        "updateCommentProblematicStatus failed",
        String(err),
      );
      return false;
    } finally {
      db.conn.release();
    }
  }

  async likeComment(commentId: number, userId: number): Promise<boolean> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return false;
    }

    try {
      await db.conn.execute<ResultSetHeader>(
        `
        INSERT IGNORE INTO comment_likes
        (comment_id, user_id)
        VALUES (?, ?)
        `,
        [commentId, userId],
      );

      return true;
    } catch (err) {
      this.logger.error("CommentRepository", "likeComment failed", String(err));
      return false;
    } finally {
      db.conn.release();
    }
  }

  async unlikeComment(commentId: number, userId: number): Promise<boolean> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return false;
    }

    try {
      await db.conn.execute<ResultSetHeader>(
        `
        DELETE FROM comment_likes
        WHERE comment_id = ?
          AND user_id = ?
        `,
        [commentId, userId],
      );

      return true;
    } catch (err) {
      this.logger.error("CommentRepository", "unlikeComment failed", String(err));
      return false;
    } finally {
      db.conn.release();
    }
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
}
