import { Request, Response, Router } from "express";
import {
  authenticate,
  optionalAuthenticate,
} from "../../Middlewares/authentification/AuthMiddleware";
import {
  CommunityMemberRole,
  CommunityMemberStatusAction,
  ICommunityService,
} from "../../Domain/services/community/ICommunityService";
import { CommunityError } from "../../Domain/enums/CommunityError";
import { CommunityType } from "../../Domain/enums/CommunityType";
import { CreateCommunityDto } from "../../Domain/DTOs/community/CreateCommunityDto";
import { UpdateCommunityDto } from "../../Domain/DTOs/community/UpdateCommunityDto";
import { authorize } from "../../Middlewares/authorization/AuthorizeMiddleware";
import { UserRole } from "../../Domain/enums/UserRole";

type RequestScalar = string | number | boolean | undefined;
type RequestBodyValue = RequestScalar | RequestScalar[];
type RequestBodyRecord = Record<string, RequestBodyValue>;

export class CommunityController {
  private readonly router = Router();

  public constructor(private readonly communityService: ICommunityService) {
    this.router.get(
      "/communities/mine",
      authenticate,
      this.getMyCommunities.bind(this),
    );

    this.router.patch(
      "/communities/:id/members/:userId/role",
      authenticate,
      this.changeMemberRole.bind(this),
    );

    this.router.get("/communities", this.getCommunities.bind(this));

    this.router.get(
      "/communities/all",
      authenticate,
      authorize(UserRole.ADMIN),
      this.getAllCommunities.bind(this),
    );

    this.router.get(
      "/communities/:id",
      optionalAuthenticate,
      this.getCommunityDetails.bind(this),
    );

    this.router.post(
      "/communities/:id/join",
      authenticate,
      this.joinCommunity.bind(this),
    );

    this.router.patch(
      "/communities/:id/members/:userId/status",
      authenticate,
      this.updateMemberStatus.bind(this),
    );

    this.router.post(
      "/communities",
      authenticate,
      this.createCommunity.bind(this),
    );

    this.router.put(
      "/communities/:id",
      authenticate,
      this.updateCommunity.bind(this),
    );

    this.router.delete(
      "/communities/:id",
      authenticate,
      this.deleteCommunity.bind(this),
    );

    this.router.delete(
      "/communities/:id/leave",
      authenticate,
      this.leaveCommunity.bind(this),
    );

    this.router.delete(
      "/communities/:id/members/:userId",
      authenticate,
      this.removeMemberFromCommunity.bind(this),
    );
  }

  private async createCommunity(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;

      if (!userId || !req.user) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      const data = this.getCreateCommunityDto(req.body);

      if (!data) {
        res.status(400).json({
          success: false,
          message: "Invalid community data",
        });
        return;
      }

      const result = await this.communityService.createCommunity(data, userId);

      if (!result.isSuccess) {
        this.sendCommunityError(res, result.error);
        return;
      }

      res.status(201).json({
        success: true,
        message: "Community created successfully",
        data: {
          communityId: result.value,
        },
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Failed to create community",
      });
    }
  }

  private async updateCommunity(req: Request, res: Response): Promise<void> {
    try {
      const communityId = Number(req.params.id);
      const userId = req.user?.id;

      if (!userId || !req.user) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      if (!this.isValidId(communityId)) {
        res.status(400).json({
          success: false,
          message: "Invalid community id",
        });
        return;
      }

      const data = this.getUpdateCommunityDto(req.body);

      if (!data) {
        res.status(400).json({
          success: false,
          message: "Invalid community data",
        });
        return;
      }

      const result = await this.communityService.updateCommunity(
        communityId,
        data,
        userId,
        req.user.role,
      );

      if (!result.isSuccess) {
        this.sendCommunityError(res, result.error);
        return;
      }

      res.status(200).json({
        success: true,
        message: "Community updated successfully",
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Failed to update community",
      });
    }
  }

  private async deleteCommunity(req: Request, res: Response): Promise<void> {
    try {
      const communityId = Number(req.params.id);
      const userId = req.user?.id;

      if (!userId || !req.user) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      if (!this.isValidId(communityId)) {
        res.status(400).json({
          success: false,
          message: "Invalid community id",
        });
        return;
      }

      const result = await this.communityService.deleteCommunity(
        communityId,
        userId,
        req.user.role,
      );

      if (!result.isSuccess) {
        this.sendCommunityError(res, result.error);
        return;
      }

      res.status(200).json({
        success: true,
        message: "Community deleted successfully",
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Failed to delete community",
      });
    }
  }

  private async getMyCommunities(req: Request, res: Response): Promise<void> {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const result = await this.communityService.getMyCommunities(userId);

    if (!result.isSuccess) {
      res.status(500).json({
        success: false,
        message: "Failed to load communities",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: result.value,
    });
  }

  private async changeMemberRole(req: Request, res: Response): Promise<void> {
    try {
      const communityId = Number(req.params.id);
      const targetUserId = Number(req.params.userId);
      const currentUserId = req.user?.id;
      const role = String(req.body.role ?? "").trim() as CommunityMemberRole;

      if (!currentUserId || !req.user) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      if (!this.isValidId(communityId) || !this.isValidId(targetUserId)) {
        res.status(400).json({
          success: false,
          message: "Invalid ids",
        });
        return;
      }

      if (!this.isValidMemberRole(role)) {
        res.status(400).json({
          success: false,
          message: "Invalid role",
        });
        return;
      }

      const result = await this.communityService.changeMemberRole(
        communityId,
        currentUserId,
        targetUserId,
        role,
        req.user.role,
      );

      if (!result.isSuccess) {
        this.sendCommunityError(res, result.error);
        return;
      }

      res.status(200).json({
        success: true,
        message: "Member role updated successfully",
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Failed to update member role",
      });
    }
  }

  private async getCommunities(req: Request, res: Response): Promise<void> {
    try {
      const result = await this.communityService.getPublicCommunities();

      if (!result.isSuccess) {
        this.sendCommunityError(res, result.error);
        return;
      }

      res.status(200).json({
        success: true,
        data: result.value,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Failed to load communities",
      });
    }
  }

  private async getAllCommunities(req: Request, res: Response): Promise<void> {
    try {
      const result = await this.communityService.getAllCommunities();

      if (!result.isSuccess) {
        this.sendCommunityError(res, result.error);
        return;
      }

      res.status(200).json({
        success: true,
        data: result.value,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Failed to load all communities",
      });
    }
  }

  private async getCommunityDetails(
    req: Request,
    res: Response,
  ): Promise<void> {
    try {
      const communityId = Number(req.params.id);
      const userId = req.user?.id ?? undefined;
      const userRole = req.user?.role ?? undefined;

      if (!this.isValidId(communityId)) {
        res.status(400).json({
          success: false,
          message: "Invalid community id",
        });
        return;
      }

      const result = await this.communityService.getCommunityDetails(
        communityId,
        userId,
        userRole,
      );

      if (!result.isSuccess) {
        this.sendCommunityError(res, result.error);
        return;
      }

      res.status(200).json({
        success: true,
        data: result.value,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Failed to load community details",
      });
    }
  }

  private async joinCommunity(req: Request, res: Response): Promise<void> {
    try {
      const communityId = Number(req.params.id);
      const userId = req.user?.id;

      if (!this.isValidId(communityId)) {
        res.status(400).json({
          success: false,
          message: "Invalid community id",
        });
        return;
      }

      if (!userId || !req.user) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      const result = await this.communityService.joinCommunity(
        communityId,
        userId,
      );

      if (!result.isSuccess) {
        this.sendCommunityError(res, result.error);
        return;
      }

      res.status(200).json({
        success: true,
        message:
          result.value === "JOINED"
            ? "Joined community successfully"
            : "Join request sent successfully",
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Failed to join community",
      });
    }
  }

  private async updateMemberStatus(req: Request, res: Response): Promise<void> {
    try {
      const communityId = Number(req.params.id);
      const targetUserId = Number(req.params.userId);
      const moderatorId = req.user?.id;
      const status = String(req.body.status ?? "")
        .trim()
        .toLowerCase() as CommunityMemberStatusAction;

      if (!this.isValidId(communityId) || !this.isValidId(targetUserId)) {
        res.status(400).json({
          success: false,
          message: "Invalid ids",
        });
        return;
      }

      if (!moderatorId || !req.user) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      if (!this.isValidMemberStatusAction(status)) {
        res.status(400).json({
          success: false,
          message: "Invalid status",
        });
        return;
      }

      const result = await this.communityService.updateMemberStatus(
        communityId,
        targetUserId,
        moderatorId,
        status,
        req.user.role,
      );

      if (!result.isSuccess) {
        this.sendCommunityError(res, result.error);
        return;
      }

      res.status(200).json({
        success: true,
        message:
          status === "rejected"
            ? "Join request rejected successfully"
            : "Member status updated successfully",
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Failed to update member status",
      });
    }
  }

  private async leaveCommunity(req: Request, res: Response): Promise<void> {
    try {
      const communityId = Number(req.params.id);
      const userId = req.user?.id;

      if (Number.isNaN(communityId)) {
        res.status(400).json({
          success: false,
          message: "Invalid community id",
        });
        return;
      }

      if (!userId) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      const result = await this.communityService.leaveCommunity(
        communityId,
        userId,
      );

      if (!result.isSuccess) {
        res.status(this.getCommunityStatusCode(result.error)).json({
          success: false,
          message: this.getCommunityMessage(result.error),
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: "Left community successfully",
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Failed to leave community",
      });
    }
  }

  private async removeMemberFromCommunity(
    req: Request,
    res: Response,
  ): Promise<void> {
    try {
      const communityId = Number(req.params.id);
      const targetUserId = Number(req.params.userId);
      const moderatorId = req.user?.id;

      if (!this.isValidId(communityId) || !this.isValidId(targetUserId)) {
        res.status(400).json({
          success: false,
          message: "Invalid ids",
        });
        return;
      }

      if (!moderatorId || !req.user) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      const result = await this.communityService.removeMemberFromCommunity(
        communityId,
        targetUserId,
        moderatorId,
        req.user.role,
      );

      if (!result.isSuccess) {
        this.sendCommunityError(res, result.error);
        return;
      }

      res.status(200).json({
        success: true,
        message: "Member removed from community successfully",
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Failed to remove member from community",
      });
    }
  }

  private getCreateCommunityDto(body: Request["body"]): CreateCommunityDto | undefined {
    if (!this.isObject(body)) return undefined;

    const type = this.parseCommunityType(body.type);
    if (!type) return undefined;

    return {
      name: this.getRequiredString(body.name),
      description: this.getOptionalString(body.description),
      type,
      avatarPicture: this.getOptionalString(
        body.avatarPicture ?? body.avatar_picture,
      ),
      rules: this.getOptionalString(body.rules),
    };
  }

  private getUpdateCommunityDto(body: Request["body"]): UpdateCommunityDto | undefined {
    if (!this.isObject(body)) return undefined;

    const type = this.parseCommunityType(body.type);
    if (!type) return undefined;

    return {
      name: this.getRequiredString(body.name),
      description: this.getOptionalString(body.description),
      type,
      avatarPicture: this.getOptionalString(
        body.avatarPicture ?? body.avatar_picture,
      ),
      rules: this.getOptionalString(body.rules),
    };
  }

  private parseCommunityType(value: RequestBodyValue): CommunityType | undefined {
    const type = String(value ?? "public")
      .trim()
      .toLowerCase();

    if (type === CommunityType.PUBLIC) return CommunityType.PUBLIC;
    if (type === CommunityType.PRIVATE) return CommunityType.PRIVATE;

    return undefined;
  }

  private getRequiredString(value: RequestBodyValue): string {
    return typeof value === "string" ? value.trim() : "";
  }

  private getOptionalString(value: RequestBodyValue): string | undefined {
    if (typeof value !== "string") return undefined;

    const trimmedValue = value.trim();
    return trimmedValue.length > 0 ? trimmedValue : undefined;
  }

  private isObject(value: Request["body"]): value is RequestBodyRecord {
    return Object.prototype.toString.call(value) === "[object Object]";
  }

  private isValidId(id: number): boolean {
    return Number.isInteger(id) && id > 0;
  }

  private isValidMemberRole(role: string): role is CommunityMemberRole {
    return role === "moderator" || role === "member";
  }

  private isValidMemberStatusAction(
    status: string,
  ): status is CommunityMemberStatusAction {
    return (
      status === "active" ||
      status === "pending" ||
      status === "banned" ||
      status === "rejected"
    );
  }

  private sendCommunityError(res: Response, error: CommunityError): void {
    res.status(this.getCommunityStatusCode(error)).json({
      success: false,
      message: this.getCommunityMessage(error),
    });
  }

  private getCommunityStatusCode(error: CommunityError): number {
    switch (error) {
      case CommunityError.InvalidCommunityName:
      case CommunityError.InvalidCommunityDescription:
      case CommunityError.InvalidCommunityRules:
      case CommunityError.InvalidCommunityAvatar:
      case CommunityError.InvalidMemberRole:
      case CommunityError.ModeratorCannotLeave:
      case CommunityError.CannotRemoveModerator:
        return 400;

      case CommunityError.NotModerator:
      case CommunityError.PrivateCommunityAccessDenied:
        return 403;

      case CommunityError.CommunityNotFound:
      case CommunityError.NotMember:
      case CommunityError.PendingRequestNotFound:
        return 404;

      case CommunityError.AlreadyMember:
        return 409;

      case CommunityError.AuditLogFailed:
        return 500;

      default:
        return 500;
    }
  }

  private getCommunityMessage(error: CommunityError): string {
    switch (error) {
      case CommunityError.InvalidCommunityName:
        return "Community name must contain between 3 and 80 characters";

      case CommunityError.InvalidCommunityDescription:
        return "Community description must be 500 characters or less";

      case CommunityError.InvalidCommunityRules:
        return "Community rules must be 1000 characters or less";

      case CommunityError.InvalidCommunityAvatar:
        return "Community avatar picture must be a valid URL or uploaded image path";

      case CommunityError.InvalidMemberRole:
        return "Invalid member role";

      case CommunityError.CommunityNotFound:
        return "Community not found";

      case CommunityError.AlreadyMember:
        return "You already joined this community or already sent a request";

      case CommunityError.JoinFailed:
        return "Failed to join community";

      case CommunityError.NotModerator:
        return "Only moderator can perform this action";

      case CommunityError.NotMember:
        return "You are not a member of this community";

      case CommunityError.ModeratorCannotLeave:
        return "Moderator cannot leave community before assigning another moderator";

      case CommunityError.LeaveFailed:
        return "Failed to leave community";

      case CommunityError.PrivateCommunityAccessDenied:
        return "You do not have access to this private community";

      case CommunityError.CreateCommunityFailed:
        return "Failed to create community";

      case CommunityError.AssignModeratorFailed:
        return "Failed to assign moderator role to community creator";

      case CommunityError.UpdateCommunityFailed:
        return "Community not found or failed to update";

      case CommunityError.DeleteCommunityFailed:
        return "Community not found or failed to delete";

      case CommunityError.PendingRequestNotFound:
        return "Pending join request not found";

      case CommunityError.MemberStatusUpdateFailed:
        return "Member request not found or failed to update";

      case CommunityError.MemberRoleUpdateFailed:
        return "Member not found or failed to update role";

      case CommunityError.CannotRemoveModerator:
        return "Moderator cannot be removed from community";

      case CommunityError.MemberRemoveFailed:
        return "Failed to remove member from community";

      case CommunityError.AuditLogFailed:
        return "Action completed, but audit log failed";

      default:
        return "Community operation failed";
    }
  }

  public getRouter(): Router {
    return this.router;
  }
}
