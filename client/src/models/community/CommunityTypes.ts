export type CommunityType = "public" | "private";
export type CommunityRole = "moderator" | "member";
export type CommunityStatus = "active" | "pending" | "banned";

export interface CommunityDto {
  id: number;
  name: string;
  description?: string;
  type: CommunityType;
  rules?: string;
  avatarPicture?: string;
  createdAt: string;
}

export interface CommunityMemberDto {
  communityId: number;
  userId: number;
  role: CommunityRole;
  status: CommunityStatus;
  joinedAt: string;
  username: string;
  fullName: string;
  profilePicture: string;
}

export interface CommunityDetailsDto {
  community: CommunityDto;
  members: CommunityMemberDto[];
  membership: CommunityMemberDto | undefined;
  isModerator: boolean;
}