import type { UserDto, UserRole } from "../../models/user/UserTypes";
import type { PostDto } from "../../models/posts/PostTypes";
export type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data?: T;
};

export interface UserProfileCommentDto {
  id: number;
  postId: number;
  postTitle: string;
  communityId: number;
  communityName: string;
  content: string;
  createdAt: string;
}

export interface UpdateProfileData {
  fullName: string;
  bio: string;
  profilePicture: string;
}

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

  getUserPosts(id: number): Promise<ApiResponse<PostDto[]>>;

  getUserComments(id: number): Promise<ApiResponse<UserProfileCommentDto[]>>;

  updateOwnProfile(data: UpdateProfileData): Promise<ApiResponse<void>>;

  removeFollower(followerId: number): Promise<ApiResponse<void>>;
}
