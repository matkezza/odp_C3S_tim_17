import {
  CommunityDetailsResult,
  CommunityMemberRole,
  CommunityMemberStatusAction,
  ICommunityService,
  JoinCommunityOutcome,
} from "../../Domain/services/community/ICommunityService";
import { ICommunityRepository } from "../../Domain/repositories/community/ICommunityRepository";
import { CommunityDto } from "../../Domain/DTOs/community/CommunityDto";
import { CreateCommunityDto } from "../../Domain/DTOs/community/CreateCommunityDto";
import { UpdateCommunityDto } from "../../Domain/DTOs/community/UpdateCommunityDto";
import { CommunityType } from "../../Domain/enums/CommunityType";
import { Result } from "../../Domain/common/Result";
import { CommunityError } from "../../Domain/enums/CommunityError";
import { UserRole } from "../../Domain/enums/UserRole";

export class CommunityService implements ICommunityService {
  public constructor(private readonly communityRepo: ICommunityRepository) { }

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
    const communities = await this.communityRepo.findAll();
    return Result.ok(communities);
  }

  async createCommunity(
    data: CreateCommunityDto,
    creatorId: number,
  ): Promise<Result<number, CommunityError>> {
    if (!this.isValidCommunityName(data.name)) {
      return Result.fail(CommunityError.InvalidCommunityName);
    }

    const communityId = await this.communityRepo.createCommunity({
      ...data,
      name: data.name.trim(),
    });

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

    return Result.ok(communityId);
  }

  async updateCommunity(
    communityId: number,
    data: UpdateCommunityDto,
    userId: number,
    userRole: UserRole,
  ): Promise<Result<boolean, CommunityError>> {
    if (!this.isValidCommunityName(data.name)) {
      return Result.fail(CommunityError.InvalidCommunityName);
    }

    const isAdmin = userRole === UserRole.ADMIN;
    const isModerator = await this.communityRepo.isModerator(
      communityId,
      userId,
    );

    if (!isAdmin && !isModerator) {
      return Result.fail(CommunityError.NotModerator);
    }

    const updated = await this.communityRepo.updateCommunity(communityId, {
      ...data,
      name: data.name.trim(),
    });

    if (!updated) {
      return Result.fail(CommunityError.UpdateCommunityFailed);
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

    return Result.ok(
      community.type === CommunityType.PUBLIC ? "JOINED" : "REQUEST_SENT",
    );
  }

  async getCommunityDetails(
    communityId: number,
    currentUserId: number,
    currentUserRole: UserRole,
  ): Promise<Result<CommunityDetailsResult, CommunityError>> {
    const community = await this.communityRepo.findById(communityId);

    if (community.id === 0) {
      return Result.fail(CommunityError.CommunityNotFound);
    }

    const membership = await this.communityRepo.findMembership(
      communityId,
      currentUserId,
    );

    const isAdmin = currentUserRole === UserRole.ADMIN;
    const isModerator = await this.communityRepo.isModerator(
      communityId,
      currentUserId,
    );

    const canSeeMembers =
      isAdmin || isModerator || membership.status === "active";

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

    return Result.ok(true);
  }

  private isValidCommunityName(name: string): boolean {
    const trimmedName = name.trim();
    return trimmedName.length >= 3 && trimmedName.length <= 80;
  }

  private isValidMemberRole(role: string): role is CommunityMemberRole {
    return role === "moderator" || role === "member";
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

    return Result.ok(true);
  }
}