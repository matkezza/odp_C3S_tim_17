import { Request, Response, Router } from "express";
import { ITagService } from "../../Domain/services/tag/ITagService";
import { authenticate } from "../../Middlewares/authentification/AuthMiddleware";

export class TagController {
  private readonly router: Router = Router();

  public constructor(private readonly tagService: ITagService) {
    this.router.get("/tags", authenticate, this.getAllTags.bind(this));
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
}
