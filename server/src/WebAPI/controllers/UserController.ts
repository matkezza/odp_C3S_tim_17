import { Request, Response, Router } from "express";
import { IUserService } from "../../Domain/services/users/IUserService";
import {
  authenticate,
  optionalAuthenticate,
} from "../../Middlewares/authentification/AuthMiddleware";
import { authorize } from "../../Middlewares/authorization/AuthorizeMiddleware";
import { UserRole } from "../../Domain/enums/UserRole";
import { UserError } from "../../Domain/enums/ErrorUser";

type RequestQueryValue = Request["query"][string];

export class UserController {
  private readonly router = Router();

  public constructor(private readonly userService: IUserService) {
    /*
      Bitno:
      /users/search mora da ide PRE /users/:id,
      jer bi Express inače mogao da protumači "search" kao :id.
    */

    this.router.get("/users/search", authenticate, this.searchUsers.bind(this));

    this.router.get(
      "/users/all",
      authenticate,
      authorize(UserRole.ADMIN),
      this.getAll.bind(this),
    );

    this.router.get(
      "/users/me/dashboard-stats",
      authenticate,
      this.getDashboardStats.bind(this),
    );

    this.router.get(
      "/users/:id/followers",
      optionalAuthenticate,
      this.getFollowers.bind(this),
    );

    this.router.get(
      "/users/:id/following",
      optionalAuthenticate,
      this.getFollowing.bind(this),
    );

    this.router.get(
      "/users/:id/profile",
      optionalAuthenticate,
      this.getUserProfile.bind(this),
    );

    this.router.get(
      "/users/admin/:id",
      authenticate,
      authorize(UserRole.ADMIN),
      this.getById.bind(this),
    );

    this.router.get(
      "/users/:id",
      optionalAuthenticate,
      this.getUserProfile.bind(this),
    );

    this.router.post(
      "/users/:id/follow",
      authenticate,
      this.followUser.bind(this),
    );

    this.router.delete(
      "/users/:id/follow",
      authenticate,
      this.unfollowUser.bind(this),
    );

    this.router.put(
      "/users/:id/role",
      authenticate,
      authorize(UserRole.ADMIN),
      this.updateRole.bind(this),
    );

    this.router.patch(
      "/users/:id/deactivate",
      authenticate,
      authorize(UserRole.ADMIN),
      this.deactivate.bind(this),
    );

    this.router.get(
      "/users/:id/posts",
      authenticate,
      this.getUserPosts.bind(this),
    );

    this.router.get(
      "/users/:id/comments",
      authenticate,
      this.getUserComments.bind(this),
    );

    this.router.delete(
      "/users/me/followers/:followerId",
      authenticate,
      this.removeFollower.bind(this),
    );

    this.router.put(
      "/users/me/profile",
      authenticate,
      this.updateOwnProfile.bind(this),
    );
  }

  private async getUserPosts(req: Request, res: Response): Promise<void> {
    const userId = Number(req.params.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      res.status(400).json({
        success: false,
        message: "Invalid user id.",
      });
      return;
    }

    const result = await this.userService.getUserPosts(userId);

    if (!result.isSuccess) {
      res.status(this.getUserErrorStatus(result.error)).json({
        success: false,
        message: this.getUserErrorMessage(result.error),
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: result.value,
    });
  }

  private async getUserComments(req: Request, res: Response): Promise<void> {
    const userId = Number(req.params.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      res.status(400).json({
        success: false,
        message: "Invalid user id.",
      });
      return;
    }

    const result = await this.userService.getUserComments(userId);

    if (!result.isSuccess) {
      res.status(this.getUserErrorStatus(result.error)).json({
        success: false,
        message: this.getUserErrorMessage(result.error),
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: result.value,
    });
  }

  private async removeFollower(req: Request, res: Response): Promise<void> {
    const currentUserId = req.user?.id;
    const followerId = Number(req.params.followerId);

    if (!currentUserId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const result = await this.userService.removeFollower(
      currentUserId,
      followerId,
    );

    if (!result.isSuccess) {
      res.status(this.getUserErrorStatus(result.error)).json({
        success: false,
        message: this.getUserErrorMessage(result.error),
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Follower removed successfully.",
    });
  }

  private async updateOwnProfile(req: Request, res: Response): Promise<void> {
    const currentUserId = req.user?.id;

    if (!currentUserId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const fullName = String(req.body?.fullName ?? "");
    const bio = String(req.body?.bio ?? "");
    const profilePicture = String(req.body?.profilePicture ?? "");

    const result = await this.userService.updateOwnProfile(
      currentUserId,
      fullName,
      bio,
      profilePicture,
    );

    if (!result.isSuccess) {
      res.status(this.getUserErrorStatus(result.error)).json({
        success: false,
        message: this.getUserErrorMessage(result.error),
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
    });
  }

  private async getDashboardStats(req: Request, res: Response): Promise<void> {
    const currentUserId = req.user?.id;

    if (!currentUserId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const result = await this.userService.getDashboardStats(currentUserId);

    if (!result.isSuccess) {
      res.status(this.getUserErrorStatus(result.error)).json({
        success: false,
        message: this.getUserErrorMessage(result.error),
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: result.value,
    });
  }

  private async searchUsers(req: Request, res: Response): Promise<void> {
    const currentUserId = req.user?.id;
    const username = this.getQueryString(req.query.q ?? req.query.username);

    if (!currentUserId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    if (!username) {
      res.status(200).json({
        success: true,
        data: [],
      });
      return;
    }

    const users = await this.userService.searchUsers(username, currentUserId);

    res.status(200).json({
      success: true,
      data: users,
    });
  }

  private async getFollowers(req: Request, res: Response): Promise<void> {
    const userId = Number(req.params.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      res.status(400).json({
        success: false,
        message: "Invalid user id.",
      });
      return;
    }

    const result = await this.userService.getFollowers(userId);

    if (!result.isSuccess) {
      res.status(this.getUserErrorStatus(result.error)).json({
        success: false,
        message: this.getUserErrorMessage(result.error),
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: result.value,
    });
  }

  private async getFollowing(req: Request, res: Response): Promise<void> {
    const userId = Number(req.params.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      res.status(400).json({
        success: false,
        message: "Invalid user id.",
      });
      return;
    }

    const result = await this.userService.getFollowing(userId);

    if (!result.isSuccess) {
      res.status(this.getUserErrorStatus(result.error)).json({
        success: false,
        message: this.getUserErrorMessage(result.error),
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: result.value,
    });
  }

  private async getUserProfile(req: Request, res: Response): Promise<void> {
    const currentUserId = req.user?.id ?? undefined;
    const targetUserId = Number(req.params.id);

    if (!Number.isInteger(targetUserId) || targetUserId <= 0) {
      res.status(400).json({
        success: false,
        message: "Invalid user id.",
      });
      return;
    }

    const result = await this.userService.getUserProfile(
      currentUserId,
      targetUserId,
    );

    if (!result.isSuccess) {
      res.status(this.getUserErrorStatus(result.error)).json({
        success: false,
        message: this.getUserErrorMessage(result.error),
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: result.value,
    });
  }

  private async followUser(req: Request, res: Response): Promise<void> {
    const currentUserId = req.user?.id;
    const targetUserId = Number(req.params.id);

    if (!currentUserId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const result = await this.userService.followUser(
      currentUserId,
      targetUserId,
    );

    if (!result.isSuccess) {
      res.status(this.getFollowErrorStatus(result.error)).json({
        success: false,
        message: this.getFollowErrorMessage(result.error),
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "User followed successfully.",
    });
  }

  private async unfollowUser(req: Request, res: Response): Promise<void> {
    const currentUserId = req.user?.id;
    const targetUserId = Number(req.params.id);

    if (!currentUserId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const result = await this.userService.unfollowUser(
      currentUserId,
      targetUserId,
    );

    if (!result.isSuccess) {
      res.status(this.getFollowErrorStatus(result.error)).json({
        success: false,
        message: this.getFollowErrorMessage(result.error),
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "User unfollowed successfully.",
    });
  }

  private async getAll(_req: Request, res: Response): Promise<void> {
    const users = await this.userService.getAll();

    res.status(200).json({
      success: true,
      data: users,
    });
  }

  private async getById(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({
        success: false,
        message: "Invalid user id",
      });
      return;
    }

    const result = await this.userService.getById(id);

    if (!result.isSuccess) {
      res.status(this.getUserErrorStatus(result.error)).json({
        success: false,
        message: this.getUserErrorMessage(result.error),
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: result.value,
    });
  }

  private async updateRole(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    const currentUserId = req.user?.id;
    const role = req.body?.role;

    if (!currentUserId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({
        success: false,
        message: "Invalid user id",
      });
      return;
    }

    if (role !== UserRole.USER && role !== UserRole.ADMIN) {
      res.status(400).json({
        success: false,
        message: "Role must be user or admin",
      });
      return;
    }

    if (id === currentUserId && role === UserRole.USER) {
      res.status(400).json({
        success: false,
        message: "You cannot remove your own admin role",
      });
      return;
    }

    const updated = await this.userService.updateRole(id, role, currentUserId);

    if (!updated) {
      res.status(500).json({
        success: false,
        message: "Failed to update user role",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "User role updated successfully",
    });
  }

  private async deactivate(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({
        success: false,
        message: "Invalid user id",
      });
      return;
    }

    const ok = await this.userService.deactivate(id);

    res.status(ok ? 200 : 500).json({
      success: ok,
      message: ok ? "User deactivated" : "Failed to deactivate user",
    });
  }

  public getRouter(): Router {
    return this.router;
  }

  private getQueryString(value: RequestQueryValue): string {
    return typeof value === "string" ? value.trim() : "";
  }

  private getFollowErrorStatus(error: UserError): number {
    switch (error) {
      case UserError.InvalidUserId:
        return 400;

      case UserError.CannotFollowYourself:
      case UserError.CannotUnfollowYourself:
      case UserError.AlreadyFollowing:
      case UserError.NotFollowing:
        return 400;

      case UserError.UserNotFound:
        return 404;

      case UserError.FollowFailed:
      case UserError.UnfollowFailed:
      case UserError.AuditLogFailed:
        return 500;

      default:
        return 500;
    }
  }

  private getFollowErrorMessage(error: UserError): string {
    switch (error) {
      case UserError.InvalidUserId:
        return "Invalid user id.";

      case UserError.UserNotFound:
        return "User not found.";

      case UserError.CannotFollowYourself:
        return "You cannot follow yourself.";

      case UserError.CannotUnfollowYourself:
        return "You cannot unfollow yourself.";

      case UserError.AlreadyFollowing:
        return "You already follow this user.";

      case UserError.NotFollowing:
        return "You are not following this user.";

      case UserError.FollowFailed:
        return "Failed to follow user.";

      case UserError.UnfollowFailed:
        return "Failed to unfollow user.";

      case UserError.AuditLogFailed:
        return "Action completed, but audit log failed.";

      default:
        return "Something went wrong.";
    }
  }


  private getUserErrorStatus(error: UserError): number {
    switch (error) {
      case UserError.InvalidUserId:
      case UserError.InvalidFollowerId:
      case UserError.InvalidProfileData:
      case UserError.CannotFollowYourself:
      case UserError.CannotUnfollowYourself:
      case UserError.AlreadyFollowing:
      case UserError.NotFollowing:
        return 400;

      case UserError.UserNotFound:
        return 404;

      case UserError.RemoveFollowerFailed:
        return 404;

      case UserError.FollowFailed:
      case UserError.UnfollowFailed:
      case UserError.UpdateProfileFailed:
        return 500;

      default:
        return 500;
    }
  }

  private getUserErrorMessage(error: UserError): string {
    switch (error) {
      case UserError.InvalidUserId:
        return "Invalid user id.";

      case UserError.InvalidFollowerId:
        return "Invalid follower id.";

      case UserError.InvalidProfileData:
        return "Invalid profile data.";

      case UserError.UserNotFound:
        return "User not found.";

      case UserError.CannotFollowYourself:
        return "You cannot follow yourself.";

      case UserError.CannotUnfollowYourself:
        return "You cannot unfollow yourself.";

      case UserError.AlreadyFollowing:
        return "You already follow this user.";

      case UserError.NotFollowing:
        return "You are not following this user.";

      case UserError.RemoveFollowerFailed:
        return "Follower not found.";

      case UserError.FollowFailed:
        return "Failed to follow user.";

      case UserError.UnfollowFailed:
        return "Failed to unfollow user.";

      case UserError.UpdateProfileFailed:
        return "Failed to update profile.";

      default:
        return "Something went wrong.";
    }
  }
}
