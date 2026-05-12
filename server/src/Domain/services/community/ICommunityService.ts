import { CommunityDto } from "../../DTOs/community/CommunityDto";

export interface ICommunityService {
  getMyCommunities(userId: number): Promise<CommunityDto[]>;

  changeMemberRole(
    communityId: number,
    currentUserId: number,
    targetUserId: number,
    role: string,
  ): Promise<boolean>;

  joinCommunity(
    communityId: number,
    userId: number,
  ): Promise<JoinCommunityResult>;

  getPublicCommunities(): Promise<CommunityDto[]>;

  getCommunityDetails(
    communityId: number,
    currentUserId?: number,
  ): Promise<any>;

  leaveCommunity(
    communityId: number,
    userId: number,
  ): Promise<JoinCommunityResult>;

  updateMemberStatus(
    communityId: number,
    targetUserId: number,
    moderatorId: number,
    status: "active" | "pending" | "banned" | "rejected",
  ): Promise<JoinCommunityResult>;

  createCommunity(data: any, creatorId: number): Promise<JoinCommunityResult>;

  updateCommunity(communityId: number, data: any, userId: number): Promise<any>;

  deleteCommunity(communityId: number, userId: number): Promise<any>;
}

export interface JoinCommunityResult {
  success: boolean;
  statusCode: number;
  message: string;
}
