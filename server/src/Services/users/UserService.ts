import { IUserService } from "../../Domain/services/users/IUserService";
import { IUserRepository } from "../../Domain/repositories/users/IUserRepository";
import { IAuditRepository } from "../../Domain/repositories/audit/IAuditRepository";
import { UserDto } from "../../Domain/DTOs/users/UserDto";
import { UserRole } from "../../Domain/enums/UserRole";
import { Result } from "../../Domain/common/Result";
import { UserError } from "../../Domain/enums/ErrorUser";
import { UserProfileDto } from "../../Domain/DTOs/users/UserProfileDto";
import { UserFollowDto } from "../../Domain/DTOs/users/UserFollowDto";
import { UserDashboardStatsDto } from "../../Domain/DTOs/users/UserDashboardDto";
import { PostDto } from "../../Domain/DTOs/post/PostDto";
import { UserProfileCommentDto } from "../../Domain/DTOs/users/UserProfileCommentDto";

export class UserService implements IUserService {
  public constructor(
    private readonly userRepo: IUserRepository,
    private readonly auditRepo: IAuditRepository,
  ) {}

  async getUserPosts(
    userId: number,
  ): Promise<Result<PostDto[], UserError>> {
    if (!this.isValidId(userId)) {
      return Result.fail(UserError.InvalidUserId);
    }

    const user = await this.userRepo.findById(userId);

    if (user.id === 0 || user.isActive === 0) {
      return Result.fail(UserError.UserNotFound);
    }

    const posts = await this.userRepo.findPostsByUserId(userId);

    return Result.ok(posts);
  }

  async getUserComments(
    userId: number,
  ): Promise<Result<UserProfileCommentDto[], UserError>> {
    if (!this.isValidId(userId)) {
      return Result.fail(UserError.InvalidUserId);
    }

    const user = await this.userRepo.findById(userId);

    if (user.id === 0 || user.isActive === 0) {
      return Result.fail(UserError.UserNotFound);
    }

    const comments = await this.userRepo.findCommentsByUserId(userId);

    return Result.ok(comments);
  }

  async removeFollower(
    currentUserId: number,
    followerId: number,
  ): Promise<Result<boolean, UserError>> {
    if (!this.isValidId(currentUserId) || !this.isValidId(followerId)) {
      return Result.fail(UserError.InvalidFollowerId);
    }

    const removed = await this.userRepo.removeFollower(
      currentUserId,
      followerId,
    );

    if (!removed) {
      return Result.fail(UserError.RemoveFollowerFailed);
    }

    await this.auditRepo.createLog(
      currentUserId,
      "REMOVE_FOLLOWER",
      "user",
      followerId,
    );

    return Result.ok(true);
  }

  async updateOwnProfile(
    currentUserId: number,
    fullName: string,
    bio: string,
    profilePicture: string,
  ): Promise<Result<boolean, UserError>> {
    if (!this.isValidId(currentUserId)) {
      return Result.fail(UserError.InvalidUserId);
    }

    const cleanFullName = fullName.trim();
    const cleanBio = bio.trim();
    const cleanProfilePicture = profilePicture.trim();

    if (cleanFullName.length < 2 || cleanFullName.length > 80) {
      return Result.fail(UserError.InvalidProfileData);
    }

    if (cleanBio.length > 500) {
      return Result.fail(UserError.InvalidProfileData);
    }

    if (cleanProfilePicture.length > 500) {
      return Result.fail(UserError.InvalidProfileData);
    }

    const updated = await this.userRepo.updateProfile(
      currentUserId,
      cleanFullName,
      cleanBio,
      cleanProfilePicture,
    );

    if (!updated) {
      return Result.fail(UserError.UpdateProfileFailed);
    }

    await this.auditRepo.createLog(
      currentUserId,
      "UPDATE_PROFILE",
      "user",
      currentUserId,
    );

    return Result.ok(true);
  }

  async getDashboardStats(
    userId: number,
  ): Promise<Result<UserDashboardStatsDto, UserError>> {
    if (!this.isValidId(userId)) {
      return Result.fail(UserError.InvalidUserId);
    }

    const user = await this.userRepo.findById(userId);

    if (user.id === 0 || user.isActive === 0) {
      return Result.fail(UserError.UserNotFound);
    }

    const [publishedPostsCount, joinedCommunitiesCount] = await Promise.all([
      this.userRepo.countPublishedPosts(userId),
      this.userRepo.countActiveCommunityMemberships(userId),
    ]);

    return Result.ok(
      new UserDashboardStatsDto(
        publishedPostsCount,
        joinedCommunitiesCount,
      ),
    );
  }

  async getUserProfile(
    currentUserId: number | undefined,
    targetUserId: number,
  ): Promise<Result<UserProfileDto, UserError>> {
    if (!this.isValidId(targetUserId)) {
      return Result.fail(UserError.InvalidUserId);
    }

    const safeCurrentUserId = currentUserId ?? 0;

    const profile = await this.userRepo.findProfileById(targetUserId);

    if (!profile) {
      return Result.fail(UserError.UserNotFound);
    }

    profile.followersCount = await this.userRepo.countFollowers(targetUserId);
    profile.followingCount = await this.userRepo.countFollowing(targetUserId);
    profile.isOwnProfile = safeCurrentUserId === targetUserId;

    profile.isFollowing =
      this.isValidId(safeCurrentUserId) && !profile.isOwnProfile
        ? await this.userRepo.isFollowing(safeCurrentUserId, targetUserId)
        : false;

    return Result.ok(profile);
  }

  async getFollowers(
    userId: number,
  ): Promise<Result<UserFollowDto[], UserError>> {
    if (!this.isValidId(userId)) {
      return Result.fail(UserError.InvalidUserId);
    }

    const user = await this.userRepo.findById(userId);

    if (user.id === 0 || user.isActive === 0) {
      return Result.fail(UserError.UserNotFound);
    }

    const followers = await this.userRepo.findFollowers(userId);

    return Result.ok(followers);
  }

  async getFollowing(
    userId: number,
  ): Promise<Result<UserFollowDto[], UserError>> {
    if (!this.isValidId(userId)) {
      return Result.fail(UserError.InvalidUserId);
    }

    const user = await this.userRepo.findById(userId);

    if (user.id === 0 || user.isActive === 0) {
      return Result.fail(UserError.UserNotFound);
    }

    const following = await this.userRepo.findFollowing(userId);

    return Result.ok(following);
  }

  async searchUsers(
    username: string,
    currentUserId: number,
  ): Promise<UserFollowDto[]> {
    const normalizedUsername = username.trim();

    if (normalizedUsername.length === 0 || !this.isValidId(currentUserId)) {
      return [];
    }

    return this.userRepo.searchByUsername(normalizedUsername, currentUserId);
  }

  async followUser(
    currentUserId: number,
    targetUserId: number,
  ): Promise<Result<boolean, UserError>> {
    if (!this.isValidId(currentUserId) || !this.isValidId(targetUserId)) {
      return Result.fail(UserError.InvalidUserId);
    }

    if (currentUserId === targetUserId) {
      return Result.fail(UserError.CannotFollowYourself);
    }

    const targetUser = await this.userRepo.findById(targetUserId);

    if (targetUser.id === 0 || targetUser.isActive === 0) {
      return Result.fail(UserError.UserNotFound);
    }

    const followed = await this.userRepo.followUser(
      currentUserId,
      targetUserId,
    );

    if (!followed) {
      return Result.fail(UserError.FollowFailed);
    }

    const auditCreated = await this.auditRepo.createLog(
      currentUserId,
      "FOLLOW_USER",
      "user",
      targetUserId,
    );

    if (!auditCreated) {
      return Result.fail(UserError.AuditLogFailed);
    }

    return Result.ok(true);
  }

  async unfollowUser(
    currentUserId: number,
    targetUserId: number,
  ): Promise<Result<boolean, UserError>> {
    if (!this.isValidId(currentUserId) || !this.isValidId(targetUserId)) {
      return Result.fail(UserError.InvalidUserId);
    }

    if (currentUserId === targetUserId) {
      return Result.fail(UserError.CannotUnfollowYourself);
    }

    const targetUser = await this.userRepo.findById(targetUserId);

    if (targetUser.id === 0 || targetUser.isActive === 0) {
      return Result.fail(UserError.UserNotFound);
    }

    const isFollowing = await this.userRepo.isFollowing(
      currentUserId,
      targetUserId,
    );

    if (!isFollowing) {
      return Result.fail(UserError.NotFollowing);
    }

    const unfollowed = await this.userRepo.unfollowUser(
      currentUserId,
      targetUserId,
    );

    if (!unfollowed) {
      return Result.fail(UserError.UnfollowFailed);
    }

    const auditCreated = await this.auditRepo.createLog(
      currentUserId,
      "UNFOLLOW_USER",
      "user",
      targetUserId,
    );

    if (!auditCreated) {
      return Result.fail(UserError.AuditLogFailed);
    }

    return Result.ok(true);
  }

  async getAll(): Promise<UserDto[]> {
    const users = await this.userRepo.findAll();

    return users.map(
      (user) =>
        new UserDto(
          user.id,
          user.username,
          user.email,
          user.role,
          user.isActive,
        ),
    );
  }

  async getById(id: number): Promise<Result<UserDto, UserError>> {
    if (!this.isValidId(id)) {
      return Result.fail(UserError.InvalidUserId);
    }

    const user = await this.userRepo.findById(id);

    if (user.id === 0) {
      return Result.fail(UserError.UserNotFound);
    }

    return Result.ok(
      new UserDto(
        user.id,
        user.username,
        user.email,
        user.role,
        user.isActive,
      ),
    );
  }

  async updateRole(
    id: number,
    role: UserRole,
    changedByUserId: number,
  ): Promise<boolean> {
    const user = await this.userRepo.findById(id);

    if (user.id === 0) {
      return false;
    }

    const updated = await this.userRepo.updateRole(id, role);

    if (!updated) {
      return false;
    }

    return this.auditRepo.createLog(
      changedByUserId,
      `CHANGE_USER_ROLE_TO_${role.toUpperCase()}`,
      "user",
      id,
    );
  }

  async deactivate(id: number): Promise<boolean> {
    return this.userRepo.deactivate(id);
  }

  private isValidId(id: number): boolean {
    return Number.isInteger(id) && id > 0;
  }
}
