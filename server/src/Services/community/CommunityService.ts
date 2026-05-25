import {
  CommunityDetailsResult,
  CommunityMemberRole,
  CommunityMemberStatusAction,
  ICommunityService,
  JoinCommunityOutcome,
} from "../../Domain/services/community/ICommunityService";
import { ICommunityRepository } from "../../Domain/repositories/community/ICommunityRepository";
import { IAuditRepository } from "../../Domain/repositories/audit/IAuditRepository";
import { CommunityDto } from "../../Domain/DTOs/community/CommunityDto";
import { CreateCommunityDto } from "../../Domain/DTOs/community/CreateCommunityDto";
import { UpdateCommunityDto } from "../../Domain/DTOs/community/UpdateCommunityDto";
import { CommunityType } from "../../Domain/enums/CommunityType";
import { Result } from "../../Domain/common/Result";
import { CommunityError } from "../../Domain/enums/CommunityError";
import { UserRole } from "../../Domain/enums/UserRole";

export class CommunityService implements ICommunityService {
  public constructor(
    private readonly communityRepo: ICommunityRepository,
    private readonly auditRepo: IAuditRepository,
  ) {}

  async getMyCommunities(
    userId: number,
  ): Promise<Result<CommunityDto[], CommunityError>> {
    const communities = await this.communityRepo.getUserCommunities(userId);

    const communityDtos = communities.map(
      (community) =>
        new CommunityDto(
          community.id,
          community.name,
          community.description,
          community.type,
          community.avatarPicture,
          community.rules,
          community.createdAt,
        ),
    );

    return Result.ok(communityDtos);
  }

  async getPublicCommunities(): Promise<
    Result<CommunityDto[], CommunityError>
  > {
    const communities = await this.communityRepo.findAllPublic();
    return Result.ok(communities);
  }

  async getAllCommunities(): Promise<Result<CommunityDto[], CommunityError>> {
    const communities = await this.communityRepo.findAll();
    return Result.ok(communities);
  }

  async createCommunity(
    data: CreateCommunityDto,
    creatorId: number,
  ): Promise<Result<number, CommunityError>> {
    const validationError = this.validateCommunityData(data);

    if (validationError) {
      return Result.fail(validationError);
    }

    const normalizedData = this.normalizeCommunityData(data);

    const communityId =
      await this.communityRepo.createCommunity(normalizedData);

    if (communityId === 0) {
      return Result.fail(CommunityError.CreateCommunityFailed);
    }

    const addedModerator = await this.communityRepo.addMember(
      communityId,
      creatorId,
      "moderator",
      "active",
    );

    if (!addedModerator) {
      return Result.fail(CommunityError.AssignModeratorFailed);
    }

    const auditCreated = await this.auditRepo.createLog(
      creatorId,
      "CREATE_COMMUNITY",
      "community",
      communityId,
    );

    if (!auditCreated) {
      return Result.fail(CommunityError.AuditLogFailed);
    }

    return Result.ok(communityId);
  }

  async updateCommunity(
    communityId: number,
    data: UpdateCommunityDto,
    userId: number,
    userRole: UserRole,
  ): Promise<Result<boolean, CommunityError>> {
    const validationError = this.validateCommunityData(data);

    if (validationError) {
      return Result.fail(validationError);
    }

    const isAdmin = userRole === UserRole.ADMIN;
    const isModerator = await this.communityRepo.isModerator(
      communityId,
      userId,
    );

    if (!isAdmin && !isModerator) {
      return Result.fail(CommunityError.NotModerator);
    }

    const normalizedData = this.normalizeCommunityData(data);

    const updated = await this.communityRepo.updateCommunity(
      communityId,
      normalizedData,
    );

    if (!updated) {
      return Result.fail(CommunityError.UpdateCommunityFailed);
    }

    const auditCreated = await this.auditRepo.createLog(
      userId,
      "UPDATE_COMMUNITY",
      "community",
      communityId,
    );

    if (!auditCreated) {
      return Result.fail(CommunityError.AuditLogFailed);
    }

    return Result.ok(true);
  }

  async deleteCommunity(
    communityId: number,
    userId: number,
    userRole: UserRole,
  ): Promise<Result<boolean, CommunityError>> {
    const isAdmin = userRole === UserRole.ADMIN;
    const isModerator = await this.communityRepo.isModerator(
      communityId,
      userId,
    );

    if (!isAdmin && !isModerator) {
      return Result.fail(CommunityError.NotModerator);
    }

    const deleted = await this.communityRepo.deleteCommunity(communityId);

    if (!deleted) {
      return Result.fail(CommunityError.DeleteCommunityFailed);
    }

    const auditCreated = await this.auditRepo.createLog(
      userId,
      "DELETE_COMMUNITY",
      "community",
      communityId,
    );

    if (!auditCreated) {
      return Result.fail(CommunityError.AuditLogFailed);
    }

    return Result.ok(true);
  }

  async changeMemberRole(
    communityId: number,
    currentUserId: number,
    targetUserId: number,
    role: CommunityMemberRole,
    currentUserRole: UserRole,
  ): Promise<Result<boolean, CommunityError>> {
    if (!this.isValidMemberRole(role)) {
      return Result.fail(CommunityError.InvalidMemberRole);
    }

    const isAdmin = currentUserRole === UserRole.ADMIN;
    const isModerator = await this.communityRepo.isModerator(
      communityId,
      currentUserId,
    );

    if (!isAdmin && !isModerator) {
      return Result.fail(CommunityError.NotModerator);
    }

    const updated = await this.communityRepo.updateMemberRole(
      communityId,
      targetUserId,
      role,
    );

    if (!updated) {
      return Result.fail(CommunityError.MemberRoleUpdateFailed);
    }

    const auditCreated = await this.auditRepo.createLog(
      currentUserId,
      `CHANGE_COMMUNITY_MEMBER_ROLE_TO_${role.toUpperCase()}`,
      "community",
      communityId,
    );

    if (!auditCreated) {
      return Result.fail(CommunityError.AuditLogFailed);
    }

    return Result.ok(true);
  }

  async joinCommunity(
    communityId: number,
    userId: number,
  ): Promise<Result<JoinCommunityOutcome, CommunityError>> {
    const community = await this.communityRepo.findById(communityId);

    if (community.id === 0) {
      return Result.fail(CommunityError.CommunityNotFound);
    }

    const existingMembership = await this.communityRepo.findMembership(
      communityId,
      userId,
    );

    if (existingMembership.userId !== 0) {
      return Result.fail(CommunityError.AlreadyMember);
    }

    const membershipStatus =
      community.type === CommunityType.PUBLIC ? "active" : "pending";

    const created = await this.communityRepo.addMember(
      communityId,
      userId,
      "member",
      membershipStatus,
    );

    if (!created) {
      return Result.fail(CommunityError.JoinFailed);
    }

    const outcome =
      community.type === CommunityType.PUBLIC ? "JOINED" : "REQUEST_SENT";

    const auditCreated = await this.auditRepo.createLog(
      userId,
      outcome === "JOINED" ? "JOIN_COMMUNITY" : "REQUEST_JOIN_COMMUNITY",
      "community",
      communityId,
    );

    if (!auditCreated) {
      return Result.fail(CommunityError.AuditLogFailed);
    }

    return Result.ok(outcome);
  }

  async getCommunityDetails(
    communityId: number,
    currentUserId: number | undefined,
    currentUserRole: UserRole | undefined,
  ): Promise<Result<CommunityDetailsResult, CommunityError>> {
    const community = await this.communityRepo.findById(communityId);

    if (community.id === 0) {
      return Result.fail(CommunityError.CommunityNotFound);
    }

    const safeUserId = currentUserId ?? 0;
    const isLoggedIn = this.isValidId(safeUserId);
    const isAdmin = currentUserRole === UserRole.ADMIN;

    const membership = isLoggedIn
      ? await this.communityRepo.findMembership(communityId, safeUserId)
      : undefined;

    if (
      community.type === CommunityType.PRIVATE &&
      !isAdmin &&
      membership?.status !== "active"
    ) {
      return Result.fail(CommunityError.PrivateCommunityAccessDenied);
    }

    const isModerator = isLoggedIn
      ? await this.communityRepo.isModerator(communityId, safeUserId)
      : false;

    const canSeeMembers =
      isAdmin || isModerator || membership?.status === "active";

    const members = canSeeMembers
      ? await this.communityRepo.findMembersByCommunityId(communityId)
      : [];

    return Result.ok({
      community,
      members,
      membership,
      isModerator: isAdmin || isModerator,
    });
  }

  async leaveCommunity(
    communityId: number,
    userId: number,
  ): Promise<Result<boolean, CommunityError>> {
    const membership = await this.communityRepo.findMembership(
      communityId,
      userId,
    );

    if (membership.userId === 0) {
      return Result.fail(CommunityError.NotMember);
    }

    if (membership.role === "moderator") {
      return Result.fail(CommunityError.ModeratorCannotLeave);
    }

    const removed = await this.communityRepo.removeMember(communityId, userId);

    if (!removed) {
      return Result.fail(CommunityError.LeaveFailed);
    }

    const auditCreated = await this.auditRepo.createLog(
      userId,
      "LEAVE_COMMUNITY",
      "community",
      communityId,
    );

    if (!auditCreated) {
      return Result.fail(CommunityError.AuditLogFailed);
    }

    return Result.ok(true);
  }

  async updateMemberStatus(
    communityId: number,
    targetUserId: number,
    moderatorId: number,
    status: CommunityMemberStatusAction,
    moderatorRole: UserRole,
  ): Promise<Result<boolean, CommunityError>> {
    const isAdmin = moderatorRole === UserRole.ADMIN;
    const isModerator = await this.communityRepo.isModerator(
      communityId,
      moderatorId,
    );

    if (!isAdmin && !isModerator) {
      return Result.fail(CommunityError.NotModerator);
    }

    if (status === "rejected") {
      const removed = await this.communityRepo.removePendingMember(
        communityId,
        targetUserId,
      );

      if (!removed) {
        return Result.fail(CommunityError.PendingRequestNotFound);
      }

      const auditCreated = await this.auditRepo.createLog(
        moderatorId,
        "REJECT_COMMUNITY_JOIN_REQUEST",
        "community",
        communityId,
      );

      if (!auditCreated) {
        return Result.fail(CommunityError.AuditLogFailed);
      }

      return Result.ok(true);
    }

    const updated = await this.communityRepo.updateMemberStatus(
      communityId,
      targetUserId,
      status,
    );

    if (!updated) {
      return Result.fail(CommunityError.MemberStatusUpdateFailed);
    }

    const action =
      status === "active"
        ? "ACCEPT_COMMUNITY_JOIN_REQUEST"
        : `UPDATE_COMMUNITY_MEMBER_STATUS_TO_${status.toUpperCase()}`;

    const auditCreated = await this.auditRepo.createLog(
      moderatorId,
      action,
      "community",
      communityId,
    );

    if (!auditCreated) {
      return Result.fail(CommunityError.AuditLogFailed);
    }

    return Result.ok(true);
  }

  private validateCommunityData(
    data: CreateCommunityDto | UpdateCommunityDto,
  ): CommunityError | undefined {
    if (!this.isValidCommunityName(data.name)) {
      return CommunityError.InvalidCommunityName;
    }

    if (!this.isValidCommunityDescription(data.description)) {
      return CommunityError.InvalidCommunityDescription;
    }

    if (!this.isValidCommunityRules(data.rules)) {
      return CommunityError.InvalidCommunityRules;
    }

    if (!this.isValidAvatarPicture(data.avatarPicture)) {
      return CommunityError.InvalidCommunityAvatar;
    }

    return undefined;
  }

  private normalizeCommunityData<
    T extends CreateCommunityDto | UpdateCommunityDto,
  >(data: T): T {
    return {
      ...data,
      name: data.name.trim(),
      description: data.description?.trim() || undefined,
      rules: data.rules?.trim() || undefined,
      avatarPicture: data.avatarPicture?.trim() || undefined,
    };
  }

  private isValidCommunityName(name: string): boolean {
    const trimmedName = name.trim();

    return trimmedName.length >= 3 && trimmedName.length <= 80;
  }

  private isValidCommunityDescription(description: string | undefined): boolean {
    if (description === undefined) {
      return true;
    }

    return description.trim().length <= 500;
  }

  private isValidCommunityRules(rules: string | undefined): boolean {
    if (rules === undefined) {
      return true;
    }

    return rules.trim().length <= 1000;
  }

  private isValidAvatarPicture(avatarPicture: string | undefined): boolean {
    if (avatarPicture === undefined) {
      return true;
    }

    const trimmedAvatar = avatarPicture.trim();

    if (trimmedAvatar.length > 500) {
      return false;
    }

    return (
      trimmedAvatar.startsWith("http://") ||
      trimmedAvatar.startsWith("https://") ||
      trimmedAvatar.startsWith("/uploads/")
    );
  }

  private isValidMemberRole(role: string): role is CommunityMemberRole {
    return role === "moderator" || role === "member";
  }

  private isValidId(id: number): boolean {
    return Number.isInteger(id) && id > 0;
  }

  async removeMemberFromCommunity(
    communityId: number,
    targetUserId: number,
    moderatorId: number,
    moderatorRole: UserRole,
  ): Promise<Result<boolean, CommunityError>> {
    const isAdmin = moderatorRole === UserRole.ADMIN;
    const isModerator = await this.communityRepo.isModerator(
      communityId,
      moderatorId,
    );

    if (!isAdmin && !isModerator) {
      return Result.fail(CommunityError.NotModerator);
    }

    const targetMembership = await this.communityRepo.findMembership(
      communityId,
      targetUserId,
    );

    if (targetMembership.userId === 0) {
      return Result.fail(CommunityError.NotMember);
    }

    if (targetMembership.role === "moderator" && !isAdmin) {
      return Result.fail(CommunityError.CannotRemoveModerator);
    }

    const removed = await this.communityRepo.removeMember(
      communityId,
      targetUserId,
    );

    if (!removed) {
      return Result.fail(CommunityError.MemberRemoveFailed);
    }

    const auditCreated = await this.auditRepo.createLog(
      moderatorId,
      "REMOVE_COMMUNITY_MEMBER",
      "community",
      communityId,
    );

    if (!auditCreated) {
      return Result.fail(CommunityError.AuditLogFailed);
    }

    return Result.ok(true);
  }
}
