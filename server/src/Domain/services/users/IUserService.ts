import { UserDto } from "../../DTOs/users/UserDto";
import { UserRole } from "../../enums/UserRole";
import { Result } from "../../common/Result";
import { UserError } from "../../enums/ErrorUser";
import { UserProfileDto } from "../../DTOs/users/UserProfileDto";
import { UserFollowDto } from "../../DTOs/users/UserFollowDto";
import { UserDashboardStatsDto } from "../../DTOs/users/UserDashboardDto";
import { PostDto } from "../../DTOs/post/PostDto";
import { UserProfileCommentDto } from "../../DTOs/users/UserProfileCommentDto";

export interface IUserService {
  getUserPosts(userId: number): Promise<Result<PostDto[], UserError>>;

  getUserComments(
    userId: number,
  ): Promise<Result<UserProfileCommentDto[], UserError>>;

  removeFollower(
    currentUserId: number,
    followerId: number,
  ): Promise<Result<boolean, UserError>>;

  updateOwnProfile(
    currentUserId: number,
    fullName: string,
    bio: string,
    profilePicture: string,
  ): Promise<Result<boolean, UserError>>;

  getAll(): Promise<UserDto[]>;

  getById(id: number): Promise<Result<UserDto, UserError>>;

  getDashboardStats(
    userId: number,
  ): Promise<Result<UserDashboardStatsDto, UserError>>;

  updateRole(
    id: number,
    role: UserRole,
    changedByUserId: number,
  ): Promise<boolean>;

  deactivate(id: number): Promise<boolean>;

  followUser(
    currentUserId: number,
    targetUserId: number,
  ): Promise<Result<boolean, UserError>>;

  unfollowUser(
    currentUserId: number,
    targetUserId: number,
  ): Promise<Result<boolean, UserError>>;

  getUserProfile(
    currentUserId: number | undefined,
    targetUserId: number,
  ): Promise<Result<UserProfileDto, UserError>>;

  getFollowers(userId: number): Promise<Result<UserFollowDto[], UserError>>;

  getFollowing(userId: number): Promise<Result<UserFollowDto[], UserError>>;

  searchUsers(
    username: string,
    currentUserId: number,
  ): Promise<UserFollowDto[]>;
}
