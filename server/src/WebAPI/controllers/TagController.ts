import { Request, Response, Router } from "express";
import { ITagService } from "../../Domain/services/tag/ITagService";
import { authenticate } from "../../Middlewares/authentification/AuthMiddleware";
import { authorize } from "../../Middlewares/authorization/AuthorizeMiddleware";
import { UserRole } from "../../Domain/enums/UserRole";

export class TagController {
  private readonly router: Router = Router();

  public constructor(private readonly tagService: ITagService) {
    // Globalni tagovi su javni za čitanje, jer ih koristi i forma za postove.
    this.router.get("/tags", this.getAllTags.bind(this));

    this.router.post(
      "/tags",
      authenticate,
      authorize(UserRole.ADMIN),
      this.createTag.bind(this),
    );

    this.router.delete(
      "/tags/:id",
      authenticate,
      authorize(UserRole.ADMIN),
      this.deleteTag.bind(this),
    );
  }

  public getRouter(): Router {
    return this.router;
  }

  private async getAllTags(req: Request, res: Response): Promise<void> {
    try {
      const tags = await this.tagService.getAllTags();

      res.status(200).json({
        success: true,
        data: tags,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "An error occurred while fetching tags.",
      });
    }
  }

  private async createTag(req: Request, res: Response): Promise<void> {
    const name = String(req.body?.name ?? "");
    const currentUserId = req.user?.id;

    if (!currentUserId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const result = await this.tagService.createTag(name, currentUserId);

    if (!result.success) {
      res.status(400).json(result);
      return;
    }

    res.status(201).json(result);
  }

  
  private async deleteTag(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    const currentUserId = req.user?.id;

    if (!currentUserId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const result = await this.tagService.deleteTag(id, currentUserId);

    if (!result.success) {
      const statusCode = result.message === "Tag not found." ? 404 : 400;
      res.status(statusCode).json(result);
      return;
    }

    res.status(200).json(result);
  }
}
