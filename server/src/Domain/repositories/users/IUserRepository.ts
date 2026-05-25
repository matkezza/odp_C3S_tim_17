import { User } from "../../models/User";
import { UserRole } from "../../enums/UserRole";
import { UserProfileDto } from "../../DTOs/users/UserProfileDto";
import { UserFollowDto } from "../../DTOs/users/UserFollowDto";
import { PostDto } from "../../DTOs/post/PostDto";
import { UserProfileCommentDto } from "../../DTOs/users/UserProfileCommentDto";

export type CreateRegisteredUserData = {
  username: string;
  fullName: string;
  email: string;
  role: UserRole;
  passwordHash: string;
  bio: string;
  profilePicture: string;
};

export interface IUserRepository {
  create(user: User): Promise<User>;
  createRegisteredUser(data: CreateRegisteredUserData): Promise<User>;

  //reads -> slave
  findByUsername(username: string): Promise<User>;
  findByEmail(email: string): Promise<User>;

  findById(id: number): Promise<User>;
  findAll(): Promise<User[]>;

  update(user: User): Promise<boolean>;
  updateRole(id: number, role: UserRole): Promise<boolean>;
  deactivate(id: number): Promise<boolean>;
  exists(id: number): Promise<boolean>;

  //reads -> slave
  findByUsernameFromMaster(username: string): Promise<User>;
  findByEmailFromMaster(email: string): Promise<User>;

  followUser(followerId: number, followingId: number): Promise<boolean>;
  unfollowUser(followerId: number, followingId: number): Promise<boolean>;
  isFollowing(followerId: number, followingId: number): Promise<boolean>;
  countFollowers(userId: number): Promise<number>;
  countFollowing(userId: number): Promise<number>;
  countPublishedPosts(userId: number): Promise<number>;
  countActiveCommunityMemberships(userId: number): Promise<number>;
  findProfileById(userId: number): Promise<UserProfileDto | undefined>;
  findFollowers(userId: number): Promise<UserFollowDto[]>;
  findFollowing(userId: number): Promise<UserFollowDto[]>;
  searchByUsername(
    username: string,
    currentUserId: number,
  ): Promise<UserFollowDto[]>;

  findPostsByUserId(userId: number): Promise<PostDto[]>;

  findCommentsByUserId(userId: number): Promise<UserProfileCommentDto[]>;

  removeFollower(profileOwnerId: number, followerId: number): Promise<boolean>;

  updateProfile(
    userId: number,
    fullName: string,
    bio: string,
    profilePicture: string,
  ): Promise<boolean>;
}
