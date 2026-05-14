import { Request, Response, Router } from "express";
import { IPostService } from "../../Domain/services/post/IPostService";
import { authenticate } from "../../Middlewares/authentification/AuthMiddleware";
import {
  GetCommunityPostsQueryDto,
  PostSortBy,
  SortDirection,
} from "../../Domain/DTOs/post/GetCommunityPostsQueryDto";
import { PostError } from "../../Domain/enums/PostError";

export class PostController {
  private readonly router = Router();

  public constructor(private readonly postService: IPostService) {
    this.router.get(
      "/community/:communityId",
      authenticate,
      this.getCommunityPosts.bind(this),
    );
  }

  private async getCommunityPosts(
    req: Request,
    res: Response,
  ): Promise<void> {
    try {
      const communityId = Number(req.params.communityId);
      const currentUserId = req.user?.id;

      if (!this.isValidId(communityId)) {
        res.status(400).json({
          success: false,
          message: "Invalid community id",
        });
        return;
      }

      if (!currentUserId) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      const query = this.getPostsQueryDto(req.query);

      const result = await this.postService.getCommunityPosts(
        communityId,
        currentUserId,
        query,
      );

      if (!result.isSuccess) {
        res.status(this.getPostStatusCode(result.error)).json({
          success: false,
          message: this.getPostMessage(result.error),
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: result.value,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Failed to load community posts",
      });
    }
  }

  private getPostsQueryDto(query: Request["query"]): GetCommunityPostsQueryDto {
    const sortBy = this.parseSortBy(query.sortBy);
    const sortDirection = this.parseSortDirection(query.sortDirection);

    return {
      search: this.getOptionalString(query.search),
      authorId: this.getPositiveNumber(query.authorId),
      sortBy,
      sortDirection,
      page: this.getPage(query.page),
      pageSize: this.getPageSize(query.pageSize),
    };
  }

  private parseSortBy(value: unknown): PostSortBy {
    if (
      value === "createdAt" ||
      value === "title" ||
      value === "likes" ||
      value === "comments"
    ) {
      return value;
    }

    return "createdAt";
  }

  private parseSortDirection(value: unknown): SortDirection {
    if (value === "asc" || value === "desc") {
      return value;
    }

    return "desc";
  }

  private getOptionalString(value: unknown): string {
    if (typeof value !== "string") {
      return "";
    }

    return value.trim();
  }

  private getPositiveNumber(value: unknown): number {
    const numberValue = Number(value);

    if (!Number.isInteger(numberValue) || numberValue <= 0) {
      return 0;
    }

    return numberValue;
  }

  private getPage(value: unknown): number {
    const page = Number(value);

    if (!Number.isInteger(page) || page <= 0) {
      return 1;
    }

    return page;
  }

  private getPageSize(value: unknown): number {
    const pageSize = Number(value);

    if (!Number.isInteger(pageSize) || pageSize <= 0) {
      return 20;
    }

    if (pageSize > 100) {
      return 100;
    }

    return pageSize;
  }

  private isValidId(id: number): boolean {
    return Number.isInteger(id) && id > 0;
  }

  private getPostStatusCode(error: PostError): number {
    switch (error) {
      case PostError.CommunityNotFound:
        return 404;

      case PostError.PrivateCommunityAccessDenied:
        return 403;

      case PostError.InvalidCommunityId:
        return 400;

      default:
        return 500;
    }
  }

  private getPostMessage(error: PostError): string {
    switch (error) {
      case PostError.CommunityNotFound:
        return "Community not found";

      case PostError.PrivateCommunityAccessDenied:
        return "You do not have access to this private community";

      case PostError.InvalidCommunityId:
        return "Invalid community id";

      default:
        return "Failed to load community posts";
    }
  }

  public getRouter(): Router {
    return this.router;
  }
}