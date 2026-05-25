import { CommunityDto } from "../../DTOs/community/CommunityDto";
import { CommunityMemberDTO } from "../../DTOs/community/CommunityMemberDTO";
import { CreateCommunityDto } from "../../DTOs/community/CreateCommunityDto";
import { UpdateCommunityDto } from "../../DTOs/community/UpdateCommunityDto";
import { Result } from "../../common/Result";
import { CommunityError } from "../../enums/CommunityError";
import { UserRole } from "../../enums/UserRole";

export type CommunityMemberRole = "moderator" | "member";
export type CommunityMemberStatus = "active" | "pending" | "banned";
export type CommunityMemberStatusAction = CommunityMemberStatus | "rejected";
export type JoinCommunityOutcome = "JOINED" | "REQUEST_SENT";

export interface CommunityDetailsResult {
  community: CommunityDto;
  members: CommunityMemberDTO[];
  membership: CommunityMemberDTO | undefined;
  isModerator: boolean;
}

export interface ICommunityService {
  getMyCommunities(
    userId: number,
  ): Promise<Result<CommunityDto[], CommunityError>>;

  changeMemberRole(
    communityId: number,
    currentUserId: number,
    targetUserId: number,
    role: CommunityMemberRole,
    currentUserRole: UserRole,
  ): Promise<Result<boolean, CommunityError>>;

  joinCommunity(
    communityId: number,
    userId: number,
  ): Promise<Result<JoinCommunityOutcome, CommunityError>>;

  getPublicCommunities(): Promise<Result<CommunityDto[], CommunityError>>;

  getAllCommunities(): Promise<Result<CommunityDto[], CommunityError>>;

  getCommunityDetails(
    communityId: number,
    currentUserId: number | undefined,
    currentUserRole: UserRole | undefined,
  ): Promise<Result<CommunityDetailsResult, CommunityError>>;

  leaveCommunity(
    communityId: number,
    userId: number,
  ): Promise<Result<boolean, CommunityError>>;

  updateMemberStatus(
    communityId: number,
    targetUserId: number,
    moderatorId: number,
    status: CommunityMemberStatusAction,
    moderatorRole: UserRole,
  ): Promise<Result<boolean, CommunityError>>;

  createCommunity(
    data: CreateCommunityDto,
    creatorId: number,
  ): Promise<Result<number, CommunityError>>;

  updateCommunity(
    communityId: number,
    data: UpdateCommunityDto,
    userId: number,
    userRole: UserRole,
  ): Promise<Result<boolean, CommunityError>>;

  deleteCommunity(
    communityId: number,
    userId: number,
    userRole: UserRole,
  ): Promise<Result<boolean, CommunityError>>;

  
  removeMemberFromCommunity(
    communityId: number,
    targetUserId: number,
    moderatorId: number,
    moderatorRole: UserRole,
  ): Promise<Result<boolean, CommunityError>>;
}