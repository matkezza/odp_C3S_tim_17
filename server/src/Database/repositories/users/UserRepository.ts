import { RowDataPacket, ResultSetHeader } from "mysql2";
import { User } from "../../../Domain/models/User";
import { UserRole } from "../../../Domain/enums/UserRole";
import { DbManager } from "../../connection/DbConnectionPool";
import { ILoggerService } from "../../../Domain/services/logger/ILoggerService";
import {
  IUserRepository,
  CreateRegisteredUserData,
} from "../../../Domain/repositories/users/IUserRepository";
import { UserProfileDto } from "../../../Domain/DTOs/users/UserProfileDto";
import { UserFollowDto } from "../../../Domain/DTOs/users/UserFollowDto";
import { PostDto } from "../../../Domain/DTOs/post/PostDto";
import { UserProfileCommentDto } from "../../../Domain/DTOs/users/UserProfileCommentDto";

type UserRow = RowDataPacket & {
  id: number;
  username: string;
  email: string;
  role: string;
  password_hash?: string | undefined;
  passwordHash?: string | undefined;
  is_active?: number | undefined;
  isActive?: number | undefined;
  profilePicture?: string | undefined;
  profile_picture?: string | undefined;
};

export class UserRepository implements IUserRepository {
  public constructor(
    private readonly db: DbManager,
    private readonly logger: ILoggerService,
  ) {}
  async findPostsByUserId(userId: number): Promise<PostDto[]> {
    const res = await this.db.getWriteConnection();

    if (!res) {
      return [];
    }

    try {
      const [rows] = await res.conn.execute<RowDataPacket[]>(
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
      WHERE p.author_id = ?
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
      `,
        [userId],
      );

      return rows.map(
        (row) =>
          new PostDto(
            Number(row.id),
            Number(row.community_id),
            Number(row.author_id),
            String(row.author_username ?? ""),
            String(row.title ?? ""),
            String(row.content ?? ""),
            row.media_url ?? undefined,
            this.parseTags(row.tags),
            Number(row.like_count ?? 0),
            Number(row.comment_count ?? 0),
            new Date(row.created_at),
            new Date(row.updated_at),
          ),
      );
    } catch (err) {
      this.logger.error("UserRepository", "findPostsByUserId failed", String(err));
      return [];
    } finally {
      res.conn.release();
    }
  }

  async findCommentsByUserId(userId: number): Promise<UserProfileCommentDto[]> {
    const res = await this.db.getWriteConnection();

    if (!res) {
      return [];
    }

    try {
      const [rows] = await res.conn.execute<RowDataPacket[]>(
        `
      SELECT
        c.id,
        c.post_id,
        p.title AS post_title,
        p.community_id,
        co.name AS community_name,
        c.content,
        c.created_at
      FROM comments c
      INNER JOIN posts p
        ON p.id = c.post_id
      INNER JOIN communities co
        ON co.id = p.community_id
      WHERE c.author_id = ?
        AND c.is_deleted = FALSE
      ORDER BY c.created_at DESC
      `,
        [userId],
      );

      return rows.map(
        (row) =>
          new UserProfileCommentDto(
            Number(row.id),
            Number(row.post_id),
            String(row.post_title ?? ""),
            Number(row.community_id),
            String(row.community_name ?? ""),
            String(row.content ?? ""),
            new Date(row.created_at),
          ),
      );
    } catch (err) {
      this.logger.error("UserRepository", "findCommentsByUserId failed", String(err));
      return [];
    } finally {
      res.conn.release();
    }
  }

  async removeFollower(
    profileOwnerId: number,
    followerId: number,
  ): Promise<boolean> {
    const res = await this.db.getWriteConnection();

    if (!res) {
      return false;
    }

    try {
      const [result] = await res.conn.execute<ResultSetHeader>(
        `
      DELETE FROM user_follows
      WHERE follower_id = ?
        AND following_id = ?
      `,
        [followerId, profileOwnerId],
      );

      return result.affectedRows > 0;
    } catch (err) {
      this.logger.error("UserRepository", "removeFollower failed", String(err));
      return false;
    } finally {
      res.conn.release();
    }
  }

  async updateProfile(
    userId: number,
    fullName: string,
    bio: string,
    profilePicture: string,
  ): Promise<boolean> {
    const res = await this.db.getWriteConnection();

    if (!res) {
      return false;
    }

    try {
      const [result] = await res.conn.execute<ResultSetHeader>(
        `
      UPDATE users
      SET fullName = ?,
          bio = ?,
          profilePicture = ?
      WHERE id = ?
        AND isActive = 1
      `,
        [fullName, bio, profilePicture, userId],
      );

      return result.affectedRows > 0;
    } catch (err) {
      this.logger.error("UserRepository", "updateProfile failed", String(err));
      return false;
    } finally {
      res.conn.release();
    }
  }

  async followUser(followerId: number, followingId: number): Promise<boolean> {
    const res = await this.db.getWriteConnection();

    if (!res) return false;

    try {
      const [result] = await res.conn.execute<ResultSetHeader>(
        `
        INSERT INTO user_follows (follower_id, following_id)
        VALUES (?, ?)
        `,
        [followerId, followingId],
      );

      return result.affectedRows > 0;
    } catch (err) {
      if (this.isDuplicateEntryError(err as Error | object)) {
        return true;
      }

      this.logger.error("UserRepository", "followUser failed", String(err));
      return false;
    } finally {
      res.conn.release();
    }
  }

  async unfollowUser(
    followerId: number,
    followingId: number,
  ): Promise<boolean> {
    const res = await this.db.getWriteConnection();

    if (!res) return false;

    try {
      const [result] = await res.conn.execute<ResultSetHeader>(
        `
        DELETE FROM user_follows
        WHERE follower_id = ?
          AND following_id = ?
        `,
        [followerId, followingId],
      );

      return result.affectedRows > 0;
    } catch (err) {
      this.logger.error("UserRepository", "unfollowUser failed", String(err));
      return false;
    } finally {
      res.conn.release();
    }
  }

  async isFollowing(followerId: number, followingId: number): Promise<boolean> {
    const res = await this.db.getWriteConnection();

    if (!res) return false;

    try {
      const [rows] = await res.conn.execute<RowDataPacket[]>(
        `
        SELECT 1
        FROM user_follows
        WHERE follower_id = ?
          AND following_id = ?
        LIMIT 1
        `,
        [followerId, followingId],
      );

      return rows.length > 0;
    } catch (err) {
      this.logger.error("UserRepository", "isFollowing failed", String(err));
      return false;
    } finally {
      res.conn.release();
    }
  }

  async countFollowers(userId: number): Promise<number> {
    const res = await this.db.getWriteConnection();

    if (!res) return 0;

    try {
      const [rows] = await res.conn.execute<RowDataPacket[]>(
        `
        SELECT COUNT(*) AS count
        FROM user_follows
        WHERE following_id = ?
        `,
        [userId],
      );

      return Number(rows[0]?.count ?? 0);
    } catch (err) {
      this.logger.error("UserRepository", "countFollowers failed", String(err));
      return 0;
    } finally {
      res.conn.release();
    }
  }

  async countFollowing(userId: number): Promise<number> {
    const res = await this.db.getWriteConnection();

    if (!res) return 0;

    try {
      const [rows] = await res.conn.execute<RowDataPacket[]>(
        `
        SELECT COUNT(*) AS count
        FROM user_follows
        WHERE follower_id = ?
        `,
        [userId],
      );

      return Number(rows[0]?.count ?? 0);
    } catch (err) {
      this.logger.error("UserRepository", "countFollowing failed", String(err));
      return 0;
    } finally {
      res.conn.release();
    }
  }

  async findProfileById(userId: number): Promise<UserProfileDto | undefined> {
    const res = await this.db.getWriteConnection();

    if (!res) {
      return undefined;
    }

    try {
      const [rows] = await res.conn.execute<RowDataPacket[]>(
        `
        SELECT
          id,
          username,
          fullName,
          email,
          bio,
          profilePicture
        FROM users
        WHERE id = ?
          AND isActive = 1
        LIMIT 1
        `,
        [userId],
      );

      if (rows.length === 0) {
        return undefined;
      }

      const row = rows[0];

      return new UserProfileDto(
        Number(row.id),
        String(row.username ?? ""),
        String(row.fullName ?? ""),
        String(row.email ?? ""),
        String(row.bio ?? ""),
        String(row.profilePicture ?? ""),
      );
    } catch (err) {
      this.logger.error("UserRepository", "findProfileById failed", String(err));
      return undefined;
    } finally {
      res.conn.release();
    }
  }

  async findFollowers(userId: number): Promise<UserFollowDto[]> {
    const res = await this.db.getReadConnection();

    if (!res) {
      return [];
    }

    try {
      const [rows] = await res.conn.execute<RowDataPacket[]>(
        `
        SELECT
          u.id,
          u.username,
          u.fullName,
          u.profilePicture,
          uf.followed_at AS followedAt
        FROM user_follows uf
        INNER JOIN users u ON u.id = uf.follower_id
        WHERE uf.following_id = ?
          AND u.isActive = 1
        ORDER BY uf.followed_at DESC
        `,
        [userId],
      );

      return rows.map((row) => this.mapFollow(row));
    } catch (err) {
      this.logger.error("UserRepository", "findFollowers failed", String(err));
      return [];
    } finally {
      res.conn.release();
    }
  }

  async findFollowing(userId: number): Promise<UserFollowDto[]> {
    const res = await this.db.getReadConnection();

    if (!res) {
      return [];
    }

    try {
      const [rows] = await res.conn.execute<RowDataPacket[]>(
        `
        SELECT
          u.id,
          u.username,
          u.fullName,
          u.profilePicture,
          uf.followed_at AS followedAt
        FROM user_follows uf
        INNER JOIN users u ON u.id = uf.following_id
        WHERE uf.follower_id = ?
          AND u.isActive = 1
        ORDER BY uf.followed_at DESC
        `,
        [userId],
      );

      return rows.map((row) => this.mapFollow(row));
    } catch (err) {
      this.logger.error("UserRepository", "findFollowing failed", String(err));
      return [];
    } finally {
      res.conn.release();
    }
  }

  async searchByUsername(
    username: string,
    currentUserId: number,
  ): Promise<UserFollowDto[]> {
    const res = await this.db.getReadConnection();

    if (!res) {
      return [];
    }

    try {
      const [rows] = await res.conn.execute<RowDataPacket[]>(
        `
        SELECT
          u.id,
          u.username,
          u.fullName,
          u.profilePicture,
          '' AS followedAt,
          COALESCE(uf.follower_id > 0, 0) AS isFollowing
        FROM users u
        LEFT JOIN user_follows uf
          ON uf.follower_id = ?
          AND uf.following_id = u.id
        WHERE u.isActive = 1
          AND u.username LIKE ?
        ORDER BY u.username ASC
        LIMIT 20
        `,
        [currentUserId, `%${username}%`],
      );

      return rows.map((row) => this.mapFollow(row));
    } catch (err) {
      this.logger.error("UserRepository", "searchByUsername failed", String(err));
      return [];
    } finally {
      res.conn.release();
    }
  }

  async countPublishedPosts(userId: number): Promise<number> {
    const res = await this.db.getReadConnection();

    if (!res) {
      return 0;
    }

    try {
      const [rows] = await res.conn.execute<RowDataPacket[]>(
        `
        SELECT COUNT(DISTINCT id) AS count
        FROM posts
        WHERE author_id = ?
        `,
        [userId],
      );

      return Number(rows[0]?.count ?? 0);
    } catch (err) {
      this.logger.error("UserRepository", "countPublishedPosts failed", String(err));
      return 0;
    } finally {
      res.conn.release();
    }
  }

  async countActiveCommunityMemberships(userId: number): Promise<number> {
    const res = await this.db.getReadConnection();

    if (!res) {
      return 0;
    }

    try {
      const [rows] = await res.conn.execute<RowDataPacket[]>(
        `
        SELECT COUNT(DISTINCT cm.community_id) AS count
        FROM community_members cm
        INNER JOIN communities c
          ON c.id = cm.community_id
        WHERE cm.user_id = ?
          AND cm.status = 'active'
        `,
        [userId],
      );

      return Number(rows[0]?.count ?? 0);
    } catch (err) {
      this.logger.error(
        "UserRepository",
        "countActiveCommunityMemberships failed",
        String(err),
      );
      return 0;
    } finally {
      res.conn.release();
    }
  }

  async findByUsernameFromMaster(username: string): Promise<User> {
    const res = await this.db.getWriteConnection();

    if (!res) return new User();

    try {
      const [rows] = await res.conn.execute<UserRow[]>(
        `SELECT * FROM users WHERE username = ? LIMIT 1`,
        [username],
      );

      return rows.length > 0 ? this.map(rows[0]) : new User();
    } catch (err) {
      this.logger.error(
        "UserRepository",
        "findByUsernameFromMaster failed",
        String(err),
      );
      return new User();
    } finally {
      res.conn.release();
    }
  }

  async findByEmailFromMaster(email: string): Promise<User> {
    const res = await this.db.getWriteConnection();

    if (!res) return new User();

    try {
      const [rows] = await res.conn.execute<UserRow[]>(
        `SELECT * FROM users WHERE email = ? LIMIT 1`,
        [email],
      );

      return rows.length > 0 ? this.map(rows[0]) : new User();
    } catch (err) {
      this.logger.error("UserRepository", "findByEmailFromMaster failed", String(err));
      return new User();
    } finally {
      res.conn.release();
    }
  }

  async createRegisteredUser(data: CreateRegisteredUserData): Promise<User> {
    const res = await this.db.getWriteConnection();

    if (!res) {
      console.log("NO WRITE CONNECTION IN createRegisteredUser");
      return new User();
    }

    console.log("INSERTING USER INTO DB:", data);

    try {
      const [result] = await res.conn.execute<ResultSetHeader>(
        `
        INSERT INTO users 
        (
          username,
          fullName,
          email,
          role,
          passwordHash,
          bio,
          profilePicture,
          isActive
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          data.username,
          data.fullName,
          data.email,
          data.role,
          data.passwordHash,
          data.bio,
          data.profilePicture,
          1,
        ],
      );

      if (result.insertId === 0) return new User();

      return new User(
        result.insertId,
        data.username,
        data.email,
        data.role,
        data.passwordHash,
        1,
        data.profilePicture,
      );
    } catch (err) {
      console.error("createRegisteredUser failed:", err);
      this.logger.error("UserRepository", "createRegisteredUser failed", String(err));
      return new User();
    } finally {
      res.conn.release();
    }
  }

  async create(user: User): Promise<User> {
    const res = await this.db.getWriteConnection();

    if (!res) return new User();

    try {
      const [result] = await res.conn.execute<ResultSetHeader>(
        `
        INSERT INTO users 
        (
          username,
          fullName,
          email,
          role,
          passwordHash,
          bio,
          profilePicture,
          isActive
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          user.username,
          user.username,
          user.email,
          user.role,
          user.passwordHash,
          "",
          "",
          user.isActive,
        ],
      );

      if (result.insertId === 0) return new User();

      return new User(
        result.insertId,
        user.username,
        user.email,
        user.role,
        user.passwordHash,
        user.isActive,
      );
    } catch (err) {
      this.logger.error("UserRepository", "create failed", String(err));
      return new User();
    } finally {
      res.conn.release();
    }
  }

  async findById(id: number): Promise<User> {
    const res = await this.db.getReadConnection();

    if (!res) return new User();

    try {
      const [rows] = await res.conn.execute<UserRow[]>(
        `SELECT * FROM users WHERE id = ?`,
        [id],
      );

      return rows.length > 0 ? this.map(rows[0]) : new User();
    } catch (err) {
      this.logger.error("UserRepository", "findById failed", String(err));
      return new User();
    } finally {
      res.conn.release();
    }
  }

  async findByUsername(username: string): Promise<User> {
    const res = await this.db.getReadConnection();

    if (!res) return new User();

    try {
      const [rows] = await res.conn.execute<UserRow[]>(
        `SELECT * FROM users WHERE username = ?`,
        [username],
      );

      return rows.length > 0 ? this.map(rows[0]) : new User();
    } catch (err) {
      this.logger.error("UserRepository", "findByUsername failed", String(err));
      return new User();
    } finally {
      res.conn.release();
    }
  }

  async findByEmail(email: string): Promise<User> {
    const res = await this.db.getReadConnection();

    if (!res) return new User();

    try {
      const [rows] = await res.conn.execute<UserRow[]>(
        `SELECT * FROM users WHERE email = ?`,
        [email],
      );

      return rows.length > 0 ? this.map(rows[0]) : new User();
    } catch (err) {
      this.logger.error("UserRepository", "findByEmail failed", String(err));
      return new User();
    } finally {
      res.conn.release();
    }
  }

  async findAll(): Promise<User[]> {
    const res = await this.db.getReadConnection();

    if (!res) return [];

    try {
      const [rows] = await res.conn.execute<UserRow[]>(
        `SELECT * FROM users ORDER BY id ASC`,
      );

      return rows.map((row) => this.map(row));
    } catch (err) {
      this.logger.error("UserRepository", "findAll failed", String(err));
      return [];
    } finally {
      res.conn.release();
    }
  }

  async update(user: User): Promise<boolean> {
    const res = await this.db.getWriteConnection();

    if (!res) return false;

    try {
      const [result] = await res.conn.execute<ResultSetHeader>(
        `UPDATE users SET username = ?, email = ?, role = ?, isActive = ? WHERE id = ?`,
        [user.username, user.email, user.role, user.isActive, user.id],
      );

      return result.affectedRows > 0;
    } catch (err) {
      this.logger.error("UserRepository", "update failed", String(err));
      return false;
    } finally {
      res.conn.release();
    }
  }

  async updateRole(id: number, role: UserRole): Promise<boolean> {
    const res = await this.db.getWriteConnection();

    if (!res) return false;

    try {
      const [result] = await res.conn.execute<ResultSetHeader>(
        `UPDATE users SET role = ? WHERE id = ?`,
        [role, id],
      );

      return result.affectedRows > 0;
    } catch (err) {
      this.logger.error("UserRepository", "updateRole failed", String(err));
      return false;
    } finally {
      res.conn.release();
    }
  }

  async deactivate(id: number): Promise<boolean> {
    const res = await this.db.getWriteConnection();

    if (!res) return false;

    try {
      const [result] = await res.conn.execute<ResultSetHeader>(
        `UPDATE users SET isActive = 0 WHERE id = ?`,
        [id],
      );

      return result.affectedRows > 0;
    } catch (err) {
      this.logger.error("UserRepository", "deactivate failed", String(err));
      return false;
    } finally {
      res.conn.release();
    }
  }

  async exists(id: number): Promise<boolean> {
    const res = await this.db.getReadConnection();

    if (!res) return false;

    try {
      const [rows] = await res.conn.execute<RowDataPacket[]>(
        `SELECT COUNT(*) as cnt FROM users WHERE id = ?`,
        [id],
      );

      return Number(rows[0]?.cnt ?? 0) > 0;
    } catch (err) {
      this.logger.error("UserRepository", "exists failed", String(err));
      return false;
    } finally {
      res.conn.release();
    }
  }

  private mapFollow(row: RowDataPacket): UserFollowDto {
    return new UserFollowDto(
      Number(row.id),
      String(row.username ?? ""),
      String(row.fullName ?? ""),
      String(row.profilePicture ?? ""),
      this.normalizeDate(row.followedAt),
      Number(row.isFollowing ?? 0) === 1,
    );
  }

  private map(row: UserRow): User {
    return new User(
      Number(row.id),
      String(row.username ?? ""),
      String(row.email ?? ""),
      row.role as UserRole,
      String(row.password_hash ?? row.passwordHash ?? ""),
      Number(row.is_active ?? row.isActive ?? 1),
      String(row.profilePicture ?? row.profile_picture ?? ""),
    );
  }

  private isDuplicateEntryError(err: Error | object): boolean {
    return (
      typeof err === "object" &&
      err !== undefined &&
      "code" in err &&
      (err as { code?: string }).code === "ER_DUP_ENTRY"
    );
  }

  private normalizeDate(value: Date | string | number | undefined): string {
    if (value instanceof Date) {
      return value.toISOString();
    }

    return value ? String(value) : "";
  }

  private parseTags(rawTags: string | undefined) {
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
}
