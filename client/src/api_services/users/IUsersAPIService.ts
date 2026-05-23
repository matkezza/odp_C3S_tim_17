import type { UserDto, UserRole } from "../../models/user/UserTypes";

export type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data?: T;
};

export interface UserProfileDto {
  id: number;
  username: string;
  fullName: string;
  email: string;
  bio: string;
  profilePicture: string;
  followersCount: number;
  followingCount: number;
  isFollowing: boolean;
  isOwnProfile: boolean;
}

export interface UserDashboardStatsDto {
  publishedPostsCount: number;
  joinedCommunitiesCount: number;
}

export interface UserFollowDto {
  id: number;
  username: string;
  fullName: string;
  profilePicture: string;
  followedAt: string;
  isFollowing: boolean;
}

export interface IUsersAPIService {
  getAll(): Promise<ApiResponse<UserDto[]>>;
  getById(id: number): Promise<ApiResponse<UserDto>>;
  getProfile(id: number): Promise<ApiResponse<UserProfileDto>>;
  getDashboardStats(): Promise<ApiResponse<UserDashboardStatsDto>>;
  getFollowers(id: number): Promise<ApiResponse<UserFollowDto[]>>;
  getFollowing(id: number): Promise<ApiResponse<UserFollowDto[]>>;
  search(username: string): Promise<ApiResponse<UserFollowDto[]>>;

  follow(id: number): Promise<ApiResponse<void>>;
  unfollow(id: number): Promise<ApiResponse<void>>;

  
  updateRole(id: number, role: UserRole): Promise<ApiResponse<void>>;
  deactivate(id: number): Promise<ApiResponse<void>>;
}
