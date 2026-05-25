import { RowDataPacket, ResultSetHeader } from "mysql2";
import { DbManager } from "../../connection/DbConnectionPool";
import { ILoggerService } from "../../../Domain/services/logger/ILoggerService";
import { ICommunityRepository } from "../../../Domain/repositories/community/ICommunityRepository";
import { Community } from "../../../Domain/models/Community";
import { CommunityType } from "../../../Domain/enums/CommunityType";
import { CommunityDto } from "../../../Domain/DTOs/community/CommunityDto";
import { CommunityMemberDTO } from "../../../Domain/DTOs/community/CommunityMemberDTO";
import { CreateCommunityDto } from "../../../Domain/DTOs/community/CreateCommunityDto";
import { UpdateCommunityDto } from "../../../Domain/DTOs/community/UpdateCommunityDto";

export class CommunityRepository implements ICommunityRepository {
  public constructor(
    private readonly db: DbManager,
    private readonly logger: ILoggerService,
  ) {}

  private map(row: RowDataPacket): Community {
    return new Community(
      row.id,
      row.name,
      row.description,
      row.type as CommunityType,
      row.avatar_picture,
      row.rules,
      row.created_at,
    );
  }

  private mapCommunity(row: RowDataPacket): CommunityDto {
    return new CommunityDto(
      row.id,
      row.name,
      row.description,
      row.type as CommunityType,
      row.avatar_picture,
      row.rules,
      new Date(row.created_at),
    );
  }

  private mapMember(row: RowDataPacket): CommunityMemberDTO {
    return new CommunityMemberDTO(
      row.community_id,
      row.user_id,
      row.role,
      row.status,
      new Date(row.joined_at),
      String(row.username ?? ""),
      String(row.fullName ?? row.full_name ?? ""),
      String(row.profilePicture ?? row.profile_picture ?? ""),
    );
  }

  private emptyCommunity(): CommunityDto {
    return new CommunityDto(
      0,
      "",
      "",
      "public" as CommunityType,
      "",
      "",
      new Date(0),
    );
  }

  private emptyMember(): CommunityMemberDTO {
    return new CommunityMemberDTO(0, 0, "member", "banned", new Date(0));
  }

  async createCommunity(data: CreateCommunityDto): Promise<number> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return 0;
    }

    try {
      const [result] = await db.conn.execute<ResultSetHeader>(
        `
                INSERT INTO communities
                (name, description, type, avatar_picture, rules)` +
          ` VALUES (?, ?, ?, ?, ?)`,
        [
          data.name,
          data.description || "",
          data.type,
          data.avatarPicture || "",
          data.rules || "",
        ],
      );

      return result.insertId;
    } catch (err) {
      this.logger.error("CommunityRepository", "createCommunity failed", String(err));
      return 0;
    } finally {
      db.conn.release();
    }
  }

  async deleteCommunity(communityId: number): Promise<boolean> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return false;
    }

    try {
      const [result] = await db.conn.execute<ResultSetHeader>(
        `
      DELETE FROM communities
      WHERE id = ?
      `,
        [communityId],
      );

      return result.affectedRows > 0;
    } catch (err) {
      this.logger.error("CommunityRepository", "deleteCommunity failed", String(err));
      return false;
    } finally {
      db.conn.release();
    }
  }

  async getUserCommunities(userId: number): Promise<Community[]> {
    const res = await this.db.getWriteConnection();

    if (!res) {
      return [];
    }

    try {
      const [rows] = await res.conn.execute<RowDataPacket[]>(
        `
      SELECT DISTINCT
        c.id,
        c.name,
        c.description,
        c.type,
        c.avatar_picture,
        c.rules,
        c.created_at
      FROM communities c
      INNER JOIN community_members cm
        ON cm.community_id = c.id
      WHERE cm.user_id = ?
        AND cm.status = 'active'
      ORDER BY c.name ASC
      `,
        [userId],
      );

      return rows.map((row) => this.map(row));
    } catch (err) {
      this.logger.error(
        "CommunityRepository",
        "getUserCommunities failed",
        String(err),
      );
      return [];
    } finally {
      res.conn.release();
    }
  }

  async isModerator(communityId: number, userId: number): Promise<boolean> {
    const res = await this.db.getReadConnection();

    if (!res) {
      return false;
    }

    try {
      const [rows] = await res.conn.execute<RowDataPacket[]>(
        `
                    SELECT *
                    FROM community_members
                    WHERE community_id = ?
                    AND user_id = ?
                    AND role = 'moderator'
                    AND status = 'active'
                    `,
        [communityId, userId],
      );
      return rows.length > 0;
    } catch (err) {
      this.logger.error("CommunityRepository", "isModerator failed", String(err));
      return false;
    } finally {
      res.conn.release();
    }
  }

  async updateCommunity(
    communityId: number,
    data: UpdateCommunityDto,
  ): Promise<boolean> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return false;
    }

    try {
      const [result] = await db.conn.execute<ResultSetHeader>(
        `
            UPDATE communities
            SET name = ?,
                description = ?,
                rules = ?,
                type = ?,
                avatar_picture = ?
            WHERE id = ?
            `,
        [
          data.name,
          data.description ?? "",
          data.rules ?? "",
          data.type,
          data.avatarPicture ?? "",
          communityId,
        ],
      );

      return result.affectedRows > 0;
    } catch (err) {
      this.logger.error("CommunityRepository", "updateCommunity failed", String(err));
      return false;
    } finally {
      db.conn.release();
    }
  }

  async updateMemberRole(
    communityId: number,
    userId: number,
    role: "moderator" | "member",
  ): Promise<boolean> {
    const res = await this.db.getWriteConnection();
    if (!res) {
      return false;
    }
    try {
      const [result] = await res.conn.execute<ResultSetHeader>(
        `
                    UPDATE community_members
                    SET role = ?
                    WHERE community_id = ?
                    AND user_id = ?
                    `,
        [role, communityId, userId],
      );
      return result.affectedRows > 0;
    } catch (err) {
      this.logger.error("CommunityRepository", "updateMemberRole failed", String(err));
      return false;
    } finally {
      res.conn.release();
    }
  }

  async findById(id: number): Promise<CommunityDto> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return this.emptyCommunity();
    }

    try {
      const [rows] = await db.conn.execute<RowDataPacket[]>(
        `
        SELECT *
        FROM communities
        WHERE id = ?
        `,
        [id],
      );

      if (rows.length === 0) {
        return this.emptyCommunity();
      }

      return this.mapCommunity(rows[0]);
    } catch (err) {
      this.logger.error("CommunityRepository", "findById failed", String(err));
      return this.emptyCommunity();
    } finally {
      db.conn.release();
    }
  }

  async findMembership(
    communityId: number,
    userId: number,
  ): Promise<CommunityMemberDTO> {
    const db = await this.db.getWriteConnection();

    if (!db) {
      return this.emptyMember();
    }

    try {
      const [rows] = await db.conn.execute<RowDataPacket[]>(
        `
      SELECT *
      FROM community_members
      WHERE community_id = ? AND user_id = ?
      `,
        [communityId, userId],
      );

      if (rows.length === 0) {
        return this.emptyMember();
      }

      return this.mapMember(rows[0]);
    } catch (err) {
      this.logger.error("CommunityRepository", "findMembership failed", String(err));
      return this.emptyMember();
    } finally {
      db.conn.release();
    }
  }

  async addMember(
    communityId: number,
    userId: number,
    role: "moderator" | "member",
    status: "active" | "pending" | "banned",
  ): Promise<boolean> {
    const db = await this.db.getWriteConnection();
    if (!db) return false;

    try {
      const [result] = await db.conn.execute<ResultSetHeader>(
        `
            INSERT INTO community_members
            (community_id, user_id, role, status, joined_at)
            VALUES (?, ?, ?, ?, NOW())
            `,
        [communityId, userId, role, status],
      );

      return result.affectedRows > 0;
    } catch (err) {
      this.logger.error("CommunityRepository", "addMember failed", String(err));
      return false;
    } finally {
      db.conn.release();
    }
  }

  async findAllPublic(): Promise<CommunityDto[]> {
    const db = await this.db.getReadConnection();
    if (!db) return [];

    try {
      const [rows] = await db.conn.execute<RowDataPacket[]>(
        `
            SELECT *
            FROM communities
            WHERE type = 'public'
            ORDER BY created_at DESC
            `,
      );

      return rows.map((row) => this.mapCommunity(row));
    } catch (err) {
      this.logger.error("CommunityRepository", "findAllPublic failed", String(err));
      return [];
    } finally {
      db.conn.release();
    }
  }

  async findAll(): Promise<CommunityDto[]> {
    const db = await this.db.getReadConnection();

    if (!db) {
      return [];
    }

    try {
      const [rows] = await db.conn.execute<RowDataPacket[]>(
        `
        SELECT *
        FROM communities
        ORDER BY created_at DESC
        `,
      );

      return rows.map((row) => this.mapCommunity(row));
    } catch (err) {
      this.logger.error("CommunityRepository", "findAll failed", String(err));
      return [];
    } finally {
      db.conn.release();
    }
  }

  async findMembersByCommunityId(
    communityId: number,
  ): Promise<CommunityMemberDTO[]> {
    const db = await this.db.getWriteConnection();
    if (!db) return [];

    try {
      const [rows] = await db.conn.execute<RowDataPacket[]>(
        `
            SELECT
              cm.community_id,
              cm.user_id,
              cm.role,
              cm.status,
              cm.joined_at,
              u.username,
              u.fullName,
              u.profilePicture
            FROM community_members cm
            INNER JOIN users u
              ON u.id = cm.user_id
            WHERE cm.community_id = ?
            ORDER BY cm.joined_at DESC
            `,
        [communityId],
      );

      return rows.map((row) => this.mapMember(row));
    } catch (err) {
      this.logger.error(
        "CommunityRepository",
        "findMembersByCommunityId failed",
        String(err),
      );
      return [];
    } finally {
      db.conn.release();
    }
  }

  async removeMember(communityId: number, userId: number): Promise<boolean> {
    const db = await this.db.getWriteConnection();
    if (!db) return false;

    try {
      const [result] = await db.conn.execute<ResultSetHeader>(
        `
            DELETE FROM community_members
            WHERE community_id = ? AND user_id = ?
            `,
        [communityId, userId],
      );

      return result.affectedRows > 0;
    } catch (err) {
      this.logger.error("CommunityRepository", "removeMember failed", String(err));
      return false;
    } finally {
      db.conn.release();
    }
  }

  async updateMemberStatus(
    communityId: number,
    userId: number,
    status: "active" | "pending" | "banned",
  ): Promise<boolean> {
    const db = await this.db.getWriteConnection();
    if (!db) return false;

    try {
      const [result] = await db.conn.execute<ResultSetHeader>(
        `
            UPDATE community_members
            SET status = ?
            WHERE community_id = ? AND user_id = ?
            `,
        [status, communityId, userId],
      );

      return result.affectedRows > 0;
    } catch (err) {
      this.logger.error(
        "CommunityRepository",
        "updateMemberStatus failed",
        String(err),
      );
      return false;
    } finally {
      db.conn.release();
    }
  }

  async removePendingMember(
    communityId: number,
    userId: number,
  ): Promise<boolean> {
    const db = await this.db.getWriteConnection();
    if (!db) return false;

    try {
      const [result] = await db.conn.execute<ResultSetHeader>(
        `
            DELETE FROM community_members
            WHERE community_id = ?
            AND user_id = ?
            AND status = 'pending'
            `,
        [communityId, userId],
      );

      return result.affectedRows > 0;
    } catch (err) {
      this.logger.error(
        "CommunityRepository",
        "removePendingMember failed",
        String(err),
      );
      return false;
    } finally {
      db.conn.release();
    }
  }
}
