import { Community } from "../../models/Community";
import { CommunityDto } from "../../DTOs/community/CommunityDto";
import { CommunityMemberDTO } from "../../DTOs/community/CommunityMemberDTO";
import { CreateCommunityDto } from "../../DTOs/community/CreateCommunityDto";
import { UpdateCommunityDto } from "../../DTOs/community/UpdateCommunityDto";


export interface ICommunityRepository {
  createCommunity(data: CreateCommunityDto): Promise<number>;

  updateCommunity(
    communityId: number,
    data: UpdateCommunityDto,
  ): Promise<boolean>;

  deleteCommunity(communityId: number): Promise<boolean>;

  getUserCommunities(userId: number): Promise<Community[]>;

  isModerator(communityId: number, userId: number): Promise<boolean>;

  updateMemberRole(
    communityId: number,
    userId: number,
    role: "moderator" | "member",
  ): Promise<boolean>;

  findById(id: number): Promise<CommunityDto>;

  findMembership(
    communityId: number,
    userId: number,
  ): Promise<CommunityMemberDTO>;

  addMember(
    communityId: number,
    userId: number,
    role: "moderator" | "member",
    status: "active" | "pending" | "banned",
  ): Promise<boolean>;

  findAllPublic(): Promise<CommunityDto[]>;

  findAll(): Promise<CommunityDto[]>;

  findMembersByCommunityId(communityId: number): Promise<CommunityMemberDTO[]>;

  removeMember(communityId: number, userId: number): Promise<boolean>;

  updateMemberStatus(
    communityId: number,
    userId: number,
    status: "active" | "pending" | "banned",
  ): Promise<boolean>;

  removePendingMember(communityId: number, userId: number): Promise<boolean>;
}