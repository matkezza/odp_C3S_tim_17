import { Community } from "../../models/Community";
import { CommunityDto } from "../../DTOs/community/CommunityDto";
import { CommunityMemberDTO } from "../../DTOs/community/CommunityMemberDTO";

export interface ICommunityRepository {
    getUserCommunities(
        userId: number
    ): Promise<Community[]>;

    isModerator(
        communityId: number,
        userId: number
    ): Promise<boolean>;

    updateMemberRole(
        communityId: number,
        userId: number,
        role: string
    ): Promise<boolean>;

    findById(id:number): Promise<CommunityDto | null>;

    findMembership(
        communityId:number,
        userId:number,
    ):Promise<CommunityMemberDTO|null>;

    addMember(
        communityId:number,
        userId:number,
        role:"moderator"|"member",
        status:"active"|"pending"|"banned"
    ):Promise<boolean>;

    findAllPublic(): Promise<CommunityDto[]>;

    findMembersByCommunityId(
        communityId: number
    ): Promise<CommunityMemberDTO[]>;

    removeMember(
        communityId: number,
        userId: number
    ): Promise<boolean>;

    updateMemberStatus(
        communityId: number,
        userId: number,
        status: "active" | "pending" | "banned"
    ): Promise<boolean>;

    removePendingMember(
        communityId: number,
        userId: number
    ): Promise<boolean>;
}