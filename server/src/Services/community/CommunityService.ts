import {
  ICommunityService,
  JoinCommunityResult,
} from "../../Domain/services/community/ICommunityService";
import { CommunityRepository } from "../../Database/repositories/community/CommunityRepository";
import { CommunityDto } from "../../Domain/DTOs/community/CommunityDto";

export class CommunityService implements ICommunityService {
  public constructor(private readonly communityRepo: CommunityRepository) {}

  async deleteCommunity(communityId: number, userId: number): Promise<any> {
    const isModerator = await this.communityRepo.isModerator(
      communityId,
      userId,
    );

    if (!isModerator) {
      return {
        success: false,
        statusCode: 403,
        message: "Only moderator can delete community",
      };
    }

    const deleted = await this.communityRepo.deleteCommunity(communityId);

    if (!deleted) {
      return {
        success: false,
        statusCode: 404,
        message: "Community not found or failed to delete",
      };
    }

    return {
      success: true,
      statusCode: 200,
      message: "Community deleted successfully",
    };
  }

  async updateCommunity(
    communityId: number,
    data: any,
    userId: number,
  ): Promise<any> {
    if (!data.name || data.name.trim().length < 3) {
      return {
        success: false,
        statusCode: 400,
        message: "Invalid community name",
      };
    }

    const isModerator = await this.communityRepo.isModerator(
      communityId,
      userId,
    );

    if (!isModerator) {
      return {
        success: false,
        statusCode: 403,
        message: "Only moderator can update community",
      };
    }

    const updated = await this.communityRepo.updateCommunity(communityId, data);

    if (!updated) {
      return {
        success: false,
        statusCode: 404,
        message: "Community not found",
      };
    }

    return {
      success: true,
      statusCode: 200,
      message: "Community updated successfully",
    };
  }

  async createCommunity(
    data: any,
    creatorId: number,
  ): Promise<JoinCommunityResult> {
    if (!data.name || data.name.trim().length < 3) {
      return {
        success: false,
        statusCode: 400,
        message: "Invalid community name",
      };
    }

    console.log("CREATE COMMUNITY SERVICE HIT");
    const communnityId = await this.communityRepo.createCommunity(data);

    console.log("CREATED COMMUNITY ID:", communnityId);

    if (!communnityId) {
      return {
        success: false,
        statusCode: 500,
        message: "Failed to create community",
      };
    }

    const addedModerator = await this.communityRepo.addMember(
      communnityId,
      creatorId,
      "moderator",
      "active",
    );

    console.log("ADDED MODERATOR:", addedModerator);

    if (!addedModerator) {
      return {
        success: false,
        statusCode: 500,
        message: "Failed to assign moderator role to community creator",
      };
    }

    return {
      success: true,
      statusCode: 201,
      message: "Community created successfully",
    };
  }

  async getMyCommunities(userId: number) {
    return this.communityRepo.getUserCommunities(userId);
  }

  async changeMemberRole(
    communityId: number,
    currentUserId: number,
    targetUserId: number,
    role: string,
  ): Promise<boolean> {
    const isModerator = await this.communityRepo.isModerator(
      communityId,
      currentUserId,
    );

    if (!isModerator) {
      return false;
    }

    return await this.communityRepo.updateMemberRole(
      communityId,
      targetUserId,
      role,
    );
  }

  async joinCommunity(
    communityId: number,
    userId: number,
  ): Promise<JoinCommunityResult> {
    const community = await this.communityRepo.findById(communityId);

    if (!community) {
      return {
        success: false,
        statusCode: 404,
        message: "Community not found",
      };
    }

    const existingMembership = await this.communityRepo.findMembership(
      communityId,
      userId,
    );

    if (existingMembership) {
      return {
        success: false,
        statusCode: 409,
        message: "You already joined this community or already sent a request",
      };
    }

    const membershipStatus = community.type === "public" ? "active" : "pending";

    const created = await this.communityRepo.addMember(
      communityId,
      userId,
      "member",
      membershipStatus,
    );

    if (!created) {
      return {
        success: false,
        statusCode: 500,
        message: "Failed to join community",
      };
    }

    return {
      success: true,
      statusCode: 200,
      message:
        community.type === "public"
          ? "Joined community successfully"
          : "Join request sent successfully",
    };
  }
  async getPublicCommunities(): Promise<CommunityDto[]> {
    return await this.communityRepo.findAllPublic();
  }

  async getCommunityDetails(
    communityId: number,
    currentUserId?: number,
  ): Promise<any> {
    const community = await this.communityRepo.findById(communityId);

    if (!community) {
      return {
        success: false,
        statusCode: 404,
        message: "Community not found",
      };
    }

    let membership = null;
    let isModerator = false;

    if (currentUserId) {
      membership = await this.communityRepo.findMembership(
        communityId,
        currentUserId,
      );

      isModerator = await this.communityRepo.isModerator(
        communityId,
        currentUserId,
      );
    }

    if (
      community.type === "private" &&
      (!membership || membership.status !== "active")
    ) {
      return {
        success: false,
        statusCode: 403,
        message: "You do not have access to this private community",
      };
    }

    const members =
      await this.communityRepo.findMembersByCommunityId(communityId);

    return {
      success: true,
      statusCode: 200,
      data: {
        community,
        members,
        membership,
        isModerator,
      },
    };
  }

  async leaveCommunity(
    communityId: number,
    userId: number,
  ): Promise<JoinCommunityResult> {
    const membership = await this.communityRepo.findMembership(
      communityId,
      userId,
    );

    if (!membership) {
      return {
        success: false,
        statusCode: 404,
        message: "You are not a member of this community",
      };
    }

    if (membership.role === "moderator") {
      return {
        success: false,
        statusCode: 400,
        message:
          "Moderator cannot leave community before assigning another moderator",
      };
    }

    const removed = await this.communityRepo.removeMember(communityId, userId);

    if (!removed) {
      return {
        success: false,
        statusCode: 500,
        message: "Failed to leave community",
      };
    }

    return {
      success: true,
      statusCode: 200,
      message: "Left community successfully",
    };
  }

  async updateMemberStatus(
    communityId: number,
    targetUserId: number,
    moderatorId: number,
    status: "active" | "pending" | "banned" | "rejected",
  ): Promise<JoinCommunityResult> {
    const isModerator = await this.communityRepo.isModerator(
      communityId,
      moderatorId,
    );

    if (!isModerator) {
      return {
        success: false,
        statusCode: 403,
        message: "Only moderator can update member status",
      };
    }

    if (status === "rejected") {
      const removed = await this.communityRepo.removePendingMember(
        communityId,
        targetUserId,
      );

      if (!removed) {
        return {
          success: false,
          statusCode: 404,
          message: "Pending join request not found",
        };
      }

      return {
        success: true,
        statusCode: 200,
        message: "Join request rejected successfully",
      };
    }

    const updated = await this.communityRepo.updateMemberStatus(
      communityId,
      targetUserId,
      status,
    );

    if (!updated) {
      return {
        success: false,
        statusCode: 404,
        message: "Member request not found",
      };
    }

    return {
      success: true,
      statusCode: 200,
      message: "Member status updated successfully",
    };
  }
}
