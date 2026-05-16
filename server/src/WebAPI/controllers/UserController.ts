import { Request, Response, Router } from "express";
import { IUserService } from "../../Domain/services/users/IUserService";
import { authenticate } from "../../Middlewares/authentification/AuthMiddleware";
import { authorize } from "../../Middlewares/authorization/AuthorizeMiddleware";
import { UserRole } from "../../Domain/enums/UserRole";

export class UserController {
  private readonly router = Router();

  public constructor(private readonly userService: IUserService) {
    this.router.get(
      "/users/all",
      authenticate,
      authorize(UserRole.ADMIN),
      this.getAll.bind(this),
    );

    this.router.get(
      "/users/:id",
      authenticate,
      authorize(UserRole.ADMIN),
      this.getById.bind(this),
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
  }

  private async getAll(req: Request, res: Response): Promise<void> {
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

    const user = await this.userService.getById(id);

    if (!user) {
      res.status(404).json({
        success: false,
        message: "User not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: user,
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

    const updated = await this.userService.updateRole(
      id,
      role,
      currentUserId,
    );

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
}