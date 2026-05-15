import { Request, Response, Router } from "express";
import { IPostRepository } from "../../Domain/repositories/post/IPostRepository";
import { ICommunityRepository } from "../../Domain/repositories/community/ICommunityRepository";
import { IAuditRepository } from "../../Domain/repositories/audit/IAuditRepository";
import { IPostService } from "../../Domain/services/post/IPostService";
import { authenticate } from "../../Middlewares/authentification/AuthMiddleware";
import {
  GetCommunityPostsQueryDto,
  PostSortBy,
  SortDirection,
} from "../../Domain/DTOs/post/GetCommunityPostsQueryDto";
import { CreatePostDto } from "../../Domain/DTOs/post/CreatePostDto";
import { UpdatePostDto } from "../../Domain/DTOs/post/UpdatePostDto";
import { PostError } from "../../Domain/enums/PostError";

export class PostController {
  private readonly router = Router();

  public constructor(private readonly postService: IPostService) {
    this.router.get(
      "/community/:communityId",
      authenticate,
      this.getCommunityPosts.bind(this),
    );

    this.router.post("/", authenticate, this.createPost.bind(this));

    this.router.get("/:id", authenticate, this.getPostDetails.bind(this));

    this.router.put("/:id", authenticate, this.updatePost.bind(this));

    this.router.delete("/:id", authenticate, this.deletePost.bind(this));

    // OVO PROVERITI
    this.router.post("/:id/comments", authenticate, this.addComment.bind(this));

    this.router.delete(
      "/:id/comments/:commentId",
      authenticate,
      this.softDeleteComment.bind(this),
    );

    this.router.patch(
      "/:id/comments/:commentId/problematic",
      authenticate,
      this.markCommentProblematic.bind(this),
    );
  }

  private async createPost(req: Request, res: Response): Promise<void> {
    try {
      const currentUserId = req.user?.id;

      if (!currentUserId) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      const data = this.getCreatePostDto(req.body);

      if (!data || !this.isValidId(data.communityId)) {
        res.status(400).json({
          success: false,
          message: "Invalid post data",
        });
        return;
      }

      const result = await this.postService.createPost(data, currentUserId);

      if (!result.isSuccess) {
        this.sendPostError(res, result.error);
        return;
      }

      res.status(201).json({
        success: true,
        message: "Post created successfully",
        data: {
          postId: result.value,
        },
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Failed to create post",
      });
    }
  }

  private async softDeleteComment(req: Request, res: Response): Promise<void> {
    try {
      const postId = Number(req.params.id);
      const commentId = Number(req.params.commentId);
      const currentUserId = req.user?.id;

      if (!currentUserId) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      const result = await this.postService.softDeleteComment(
        postId,
        commentId,
        currentUserId,
      );

      if (!result.isSuccess) {
        this.sendPostError(res, result.error);
        return;
      }

      res.status(200).json({
        success: true,
        data: result.value,
        message: "Comment deleted successfully",
      });
    } catch {
      res.status(500).json({
        success: false,
        message: "Failed to delete comment",
      });
    }
  }

  private async markCommentProblematic(
    req: Request,
    res: Response,
  ): Promise<void> {
    try {
      const postId = Number(req.params.id);
      const commentId = Number(req.params.commentId);
      const currentUserId = req.user?.id;

      if (!currentUserId) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      const result = await this.postService.markCommentProblematic(
        postId,
        commentId,
        currentUserId,
      );

      if (!result.isSuccess) {
        this.sendPostError(res, result.error);
        return;
      }

      res.status(200).json({
        success: true,
        data: result.value,
        message: "Comment marked as problematic",
      });
    } catch {
      res.status(500).json({
        success: false,
        message: "Failed to mark comment",
      });
    }
  }

  private async getCommunityPosts(req: Request, res: Response): Promise<void> {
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
        this.sendPostError(res, result.error);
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

  private async getPostDetails(req: Request, res: Response): Promise<void> {
    try {
      const postId = Number(req.params.id);
      const currentUserId = req.user?.id;

      if (!this.isValidId(postId)) {
        res.status(400).json({
          success: false,
          message: "Invalid post id",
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

      const result = await this.postService.getPostDetails(
        postId,
        currentUserId,
      );

      if (!result.isSuccess) {
        this.sendPostError(res, result.error);
        return;
      }

      res.status(200).json({
        success: true,
        data: result.value,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Failed to load post details",
      });
    }
  }

  private async updatePost(req: Request, res: Response): Promise<void> {
    try {
      const postId = Number(req.params.id);
      const currentUserId = req.user?.id;

      if (!this.isValidId(postId)) {
        res.status(400).json({
          success: false,
          message: "Invalid post id",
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

      const data = this.getUpdatePostDto(req.body);

      if (!data) {
        res.status(400).json({
          success: false,
          message: "Invalid post data",
        });
        return;
      }

      const result = await this.postService.updatePost(
        postId,
        data,
        currentUserId,
      );

      if (!result.isSuccess) {
        this.sendPostError(res, result.error);
        return;
      }

      res.status(200).json({
        success: true,
        message: "Post updated successfully",
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Failed to update post",
      });
    }
  }

  private async deletePost(req: Request, res: Response): Promise<void> {
    try {
      const postId = Number(req.params.id);
      const currentUserId = req.user?.id;

      if (!this.isValidId(postId)) {
        res.status(400).json({
          success: false,
          message: "Invalid post id",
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

      const result = await this.postService.deletePost(postId, currentUserId);

      if (!result.isSuccess) {
        this.sendPostError(res, result.error);
        return;
      }

      res.status(200).json({
        success: true,
        data: result.value,
        message: "Post deleted successfully",
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Failed to delete post",
      });
    }
  }

  private async addComment(req: Request, res: Response): Promise<void> {
    try {
      const postId = Number(req.params.id);
      const currentUserId = req.user?.id;
      const content =
        typeof req.body.content === "string" ? req.body.content : "";

      const parentId =
        req.body.parentId === undefined ||
        req.body.parentId === null ||
        req.body.parentId === ""
          ? null
          : Number(req.body.parentId);

      if (!this.isValidId(postId)) {
        res.status(400).json({
          success: false,
          message: "Invalid post id",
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

      if (parentId !== null && !this.isValidId(parentId)) {
        res.status(400).json({
          success: false,
          message: "Invalid parent comment id",
        });
        return;
      }

      const result = await this.postService.addComment(
        postId,
        currentUserId,
        content,
        parentId,
      );

      if (!result.isSuccess) {
        this.sendPostError(res, result.error);
        return;
      }

      res.status(201).json({
        success: true,
        data: {
          commentId: result.value,
        },
        message: "Comment added successfully",
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Failed to add comment",
      });
    }
  }

  private getCreatePostDto(body: unknown): CreatePostDto | null {
    if (!this.isObject(body)) {
      return null;
    }

    return {
      communityId: Number(body.communityId ?? body.community_id),
      title: this.getRequiredString(body.title),
      content: this.getRequiredString(body.content),
      mediaUrl: this.getOptionalString(body.mediaUrl ?? body.media_url),
      tags: this.getStringArray(body.tags),
    };
  }

  private getUpdatePostDto(body: unknown): UpdatePostDto | null {
    if (!this.isObject(body)) {
      return null;
    }

    return {
      title: this.getRequiredString(body.title),
      content: this.getRequiredString(body.content),
      mediaUrl: this.getOptionalString(body.mediaUrl ?? body.media_url),
      tags: this.getStringArray(body.tags),
    };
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

  private isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
  }

  private getRequiredString(value: unknown): string {
    return typeof value === "string" ? value.trim() : "";
  }

  private getOptionalString(value: unknown): string {
    if (typeof value !== "string") {
      return "";
    }

    return value.trim();
  }

  private getStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) {
      return [];
    }

    return value
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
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

  private sendPostError(res: Response, error: PostError): void {
    res.status(this.getPostStatusCode(error)).json({
      success: false,
      message: this.getPostMessage(error),
    });
  }

  private getPostStatusCode(error: PostError): number {
    switch (error) {
      case PostError.CommunityNotFound:
      case PostError.PostNotFound:
      case PostError.CommentNotFound:
        return 404;

      case PostError.PrivateCommunityAccessDenied:
      case PostError.AccessDenied:
      case PostError.NotCommunityMember:
      case PostError.UpdateForbidden:
      case PostError.DeleteForbidden:
      case PostError.CommentDeleteForbidden:
      case PostError.CommentMarkForbidden:
        return 403;

      case PostError.InvalidCommunityId:
      case PostError.InvalidPostId:
      case PostError.InvalidPostData:
      case PostError.InvalidCommentContent:
      case PostError.InvalidParentComment:
        return 400;

      case PostError.CreateFailed:
      case PostError.UpdateFailed:
      case PostError.DeleteFailed:
      case PostError.AuditLogFailed:
      case PostError.CommentCreateFailed:
      case PostError.CommentDeleteFailed:
      case PostError.CommentMarkFailed:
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

      case PostError.InvalidPostId:
        return "Invalid post id";

      case PostError.InvalidPostData:
        return "Post title or content is invalid";

      case PostError.PostNotFound:
        return "Post not found";

      case PostError.AccessDenied:
        return "You do not have access to this post";

      case PostError.NotCommunityMember:
        return "Only active community members can create posts";

      case PostError.UpdateForbidden:
        return "You are not allowed to update this post";

      case PostError.DeleteForbidden:
        return "You are not allowed to delete this post";

      case PostError.CreateFailed:
        return "Failed to create post";

      case PostError.UpdateFailed:
        return "Failed to update post";

      case PostError.DeleteFailed:
        return "Failed to delete post";

      case PostError.AuditLogFailed:
        return "Action completed, but audit log failed";

      case PostError.InvalidCommentContent:
        return "Comment content must be between 1 and 2000 characters";

      case PostError.InvalidParentComment:
        return "Invalid parent comment";

      case PostError.CommentCreateFailed:
        return "Failed to create comment";

      case PostError.InvalidParentComment:
        return "Invalid parent comment. Replies are allowed only on root comments from the same post";

      case PostError.CommentNotFound:
        return "Comment not found";

      case PostError.CommentDeleteForbidden:
        return "You can delete only your own comment";

      case PostError.CommentDeleteFailed:
        return "Failed to delete comment";

      case PostError.CommentMarkForbidden:
        return "Only a moderator can mark a comment as problematic";

      case PostError.CommentMarkFailed:
        return "Failed to mark comment as problematic";

      default:
        return "Post operation failed";
    }
  }

  public getRouter(): Router {
    return this.router;
  }
}
