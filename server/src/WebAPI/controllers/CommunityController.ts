import { Request, Response, Router } from "express";
import { authenticate } from "../../Middlewares/authentification/AuthMiddleware";
import { ICommunityService } from "../../Domain/services/community/ICommunityService";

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
      "/communities/:id",
      authenticate,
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
  }

  private async createCommunity(req: Request, res: Response): Promise<void> {
    console.log("CREATE COMMUNITY ROUTE HIT");
    console.log("REQ USER:", req.user);
    console.log("REQ BODY:", req.body);
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const result = await this.communityService.createCommunity(
      req.body,
      userId,
    );

    res.status(result.statusCode).json({
      success: result.success,
      message: result.message,
    });
  }

  private async updateCommunity(req: Request, res: Response): Promise<void> {
    const communityId = Number(req.params.id);
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    if (Number.isNaN(communityId)) {
      res.status(400).json({
        success: false,
        message: "Invalid community id",
      });
      return;
    }

    const result = await this.communityService.updateCommunity(
      communityId,
      req.body,
      userId,
    );

    res.status(result.statusCode).json({
      success: result.success,
      message: result.message,
    });
  }

  private async deleteCommunity(req: Request, res: Response): Promise<void> {
    const communityId = Number(req.params.id);
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    if (Number.isNaN(communityId)) {
      res.status(400).json({
        success: false,
        message: "Invalid community id",
      });
      return;
    }

    const result = await this.communityService.deleteCommunity(
      communityId,
      userId,
    );

    res.status(result.statusCode).json({
      success: result.success,
      message: result.message,
    });
  }

  private async getMyCommunities(req: Request, res: Response): Promise<void> {
    const userId = (req as any).user.id;
    const communities = await this.communityService.getMyCommunities(userId);

    res.status(200).json({
      success: true,
      data: communities,
    });
  }

  private async changeMemberRole(req: Request, res: Response): Promise<void> {
    const communityId = Number(req.params.id);

    const targetUserId = Number(req.params.userId);

    const { role } = req.body;

    const currentUserId = (req as any).user.id;

    const success = await this.communityService.changeMemberRole(
      communityId,
      currentUserId,
      targetUserId,
      role,
    );

    if (!success) {
      res.status(403).json({
        success: false,
        message: "Not allowed",
      });

      return;
    }

    res.status(200).json({
      success: true,
    });
  }

  private async getCommunities(req: Request, res: Response): Promise<void> {
    try {
      const communities = await this.communityService.getPublicCommunities();

      res.status(200).json({
        success: true,
        data: communities,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Failed to load communities",
      });
    }
  }

  private async getCommunityDetails(
    req: Request,
    res: Response,
  ): Promise<void> {
    try {
      const communityId = Number(req.params.id);

      if (Number.isNaN(communityId)) {
        res.status(400).json({
          success: false,
          message: "Invalid community id",
        });
        return;
      }

      const userId = req.user?.id;

      if (!userId) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      const result = await this.communityService.getCommunityDetails(
        communityId,
        userId,
      );

      res.status(result.statusCode).json(result);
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

      if (Number.isNaN(communityId)) {
        res.status(400).json({
          success: false,
          message: "Invalid community id",
        });
        return;
      }

      const userId = req.user?.id;

      if (!userId) {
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

      res.status(result.statusCode).json({
        success: result.success,
        message: result.message,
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
      const { status } = req.body;

      if (Number.isNaN(communityId) || Number.isNaN(targetUserId)) {
        res.status(400).json({
          success: false,
          message: "Invalid ids",
        });
        return;
      }

      if (!moderatorId) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      if (!["active", "pending", "banned", "rejected"].includes(status)) {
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
      );

      res.status(result.statusCode).json({
        success: result.success,
        message: result.message,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Failed to update member status",
      });
    }
  }

  public getRouter(): Router {
    return this.router;
  }
}
