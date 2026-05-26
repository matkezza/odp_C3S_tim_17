import { Request, Response, Router } from "express";
import { IPostService } from "../../Domain/services/post/IPostService";
import {
  authenticate,
  optionalAuthenticate,
  authorize,
} from "../../Middlewares/authentification/AuthMiddleware";
import {
  GetCommunityPostsQueryDto,
  PostSortBy,
  SortDirection,
} from "../../Domain/DTOs/post/GetCommunityPostsQueryDto";
import { CreatePostDto } from "../../Domain/DTOs/post/CreatePostDto";
import { UpdatePostDto } from "../../Domain/DTOs/post/UpdatePostDto";
import { PostError } from "../../Domain/enums/PostError";
import { PostActionError } from "../../Domain/enums/PostActionError";
import { UserRole } from "../../Domain/enums/UserRole";
import {
  getPostImagePath,
  uploadPostImage,
} from "../../Middlewares/upload/PostImageUploadMiddleware";

type RequestScalar = string | number | boolean | undefined;
type RequestBodyValue = RequestScalar | RequestScalar[];
type RequestBodyRecord = Record<string, RequestBodyValue>;
type RequestQueryValue = Request["query"][string];

export class PostController {
  private readonly router = Router();

  public constructor(private readonly postService: IPostService) {
    this.router.get(
      "/community/:communityId",
      optionalAuthenticate,
      this.getCommunityPosts.bind(this),
    );

    this.router.post("/:id/like", authenticate, this.likePost.bind(this));

    this.router.delete("/:id/like", authenticate, this.unlikePost.bind(this));

    this.router.post("/:id/tags", authenticate, this.addTagToPost.bind(this));

    this.router.delete(
      "/:id/tags/:tagId",
      authenticate,
      this.removeTagFromPost.bind(this),
    );

    this.router.get("/feed", authenticate, this.getFeedPosts.bind(this));

    this.router.get(
      "/all",
      authenticate,
      authorize(UserRole.ADMIN),
      this.getAllPostsForAdmin.bind(this),
    );

    this.router.post(
      "/",
      authenticate,
      uploadPostImage,
      this.createPost.bind(this),
    );

    this.router.get(
      "/explore",
      optionalAuthenticate,
      this.getExplorePosts.bind(this),
    );

    this.router.get(
      "/:id",
      optionalAuthenticate,
      this.getPostDetails.bind(this),
    );

    this.router.put(
      "/:id",
      authenticate,
      uploadPostImage,
      this.updatePost.bind(this),
    );

    this.router.delete("/:id", authenticate, this.deletePost.bind(this));
  }

  private async likePost(req: Request, res: Response): Promise<void> {
    const currentUserId = req.user?.id;
    const postId = Number(req.params.id);

    if (!currentUserId || !req.user) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const result = await this.postService.likePost(postId, currentUserId);

    if (!result.isSuccess) {
      res.status(this.getPostActionErrorStatus(result.error)).json({
        success: false,
        message: this.getPostActionErrorMessage(result.error),
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Post liked successfully.",
    });
  }

  private async unlikePost(req: Request, res: Response): Promise<void> {
    const currentUserId = req.user?.id;
    const postId = Number(req.params.id);

    if (!currentUserId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });

      return;
    }

    const result = await this.postService.unlikePost(postId, currentUserId);

    if (!result.isSuccess) {
      res.status(this.getPostActionErrorStatus(result.error)).json({
        success: false,
        message: this.getPostActionErrorMessage(result.error),
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Post unliked successfully.",
    });
  }

  private async addTagToPost(req: Request, res: Response): Promise<void> {
    const currentUserId = req.user?.id;
    const postId = Number(req.params.id);
    const tagId = Number(req.body?.tagId);

    if (!currentUserId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const result = await this.postService.addTagToPost(
      postId,
      tagId,
      currentUserId,
      req.user.role,
    );

    if (!result.isSuccess) {
      res.status(this.getPostActionErrorStatus(result.error)).json({
        success: false,
        message: this.getPostActionErrorMessage(result.error),
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Tag added to post successfully.",
    });
  }

  private async removeTagFromPost(req: Request, res: Response): Promise<void> {
    const currentUserId = req.user?.id;
    const postId = Number(req.params.id);
    const tagId = Number(req.params.tagId);

    if (!currentUserId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const result = await this.postService.removeTagFromPost(
      postId,
      tagId,
      currentUserId,
      req.user.role,
    );

    if (!result.isSuccess) {
      res.status(this.getPostActionErrorStatus(result.error)).json({
        success: false,
        message: this.getPostActionErrorMessage(result.error),
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Tag removed from post successfully.",
    });
  }

  private async createPost(req: Request, res: Response): Promise<void> {
    try {
      const currentUserId = req.user?.id;

      if (!currentUserId || !req.user) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      const data = this.getCreatePostDto(req.body, getPostImagePath(req));

      if (!data || !this.isValidId(data.communityId)) {
        res.status(400).json({
          success: false,
          message: "Invalid post data",
        });
        return;
      }

      const result = await this.postService.createPost(
        data,
        currentUserId,
        req.user.role,
      );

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

  private async getFeedPosts(req: Request, res: Response): Promise<void> {
    try {
      const currentUserId = req.user?.id;

      if (!currentUserId || !req.user) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      const result = await this.postService.getFeedPosts(currentUserId);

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
        message: "Failed to load feed posts",
      });
    }
  }

  private async getCommunityPosts(req: Request, res: Response): Promise<void> {
    try {
      const communityId = Number(req.params.communityId);
      const currentUserId = req.user?.id ?? undefined;
      const currentUserRole = req.user?.role ?? undefined;

      if (!this.isValidId(communityId)) {
        res.status(400).json({
          success: false,
          message: "Invalid community id",
        });
        return;
      }

      const query = this.getPostsQueryDto(req.query);

      const result = await this.postService.getCommunityPosts(
        communityId,
        currentUserId,
        currentUserRole,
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
      const currentUserId = req.user?.id ?? undefined;
      const currentUserRole = req.user?.role ?? undefined;

      if (!this.isValidId(postId)) {
        res.status(400).json({
          success: false,
          message: "Invalid post id",
        });
        return;
      }

      const result = await this.postService.getPostDetails(
        postId,
        currentUserId,
        currentUserRole,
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

      if (!currentUserId || !req.user) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      const data = this.getUpdatePostDto(req.body, getPostImagePath(req));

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
        req.user.role,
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

      if (!currentUserId || !req.user) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      const result = await this.postService.deletePost(
        postId,
        currentUserId,
        req.user.role,
      );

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

  private async getAllPostsForAdmin(req: Request, res: Response): Promise<void> {
    try {
      const limit = this.getPageSize(req.query.limit);
      const offset = this.getOffset(req.query.offset);

      const result = await this.postService.getAllPostsForAdmin(limit, offset);

      if (!result.isSuccess) {
        this.sendPostError(res, result.error);
        return;
      }

      res.status(200).json({
        success: true,
        data: result.value,
      });
    } catch {
      res.status(500).json({
        success: false,
        message: "Failed to load all posts",
      });
    }
  }

  private getCreatePostDto(
    body: Request["body"],
    uploadedImagePath: string,
  ): CreatePostDto | undefined {
    if (!this.isObject(body)) {
      return undefined;
    }

    return {
      communityId: Number(body.communityId ?? body.community_id),
      title: this.getRequiredString(body.title),
      content: this.getRequiredString(body.content),
      mediaUrl: this.getUploadedOrTypedMediaUrl(body, uploadedImagePath),
      tags: this.getStringArray(body.tags),
    };
  }

  private getUpdatePostDto(
    body: Request["body"],
    uploadedImagePath: string,
  ): UpdatePostDto | undefined {
    if (!this.isObject(body)) {
      return undefined;
    }

    return {
      title: this.getRequiredString(body.title),
      content: this.getRequiredString(body.content),
      mediaUrl: this.getUploadedOrTypedMediaUrl(body, uploadedImagePath),
      tags: this.getStringArray(body.tags),
    };
  }

  private getUploadedOrTypedMediaUrl(
    body: RequestBodyRecord,
    uploadedImagePath: string,
  ): string {
    if (uploadedImagePath) {
      return uploadedImagePath;
    }

    return this.getOptionalString(body.mediaUrl ?? body.media_url);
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

  private parseSortBy(value: RequestQueryValue): PostSortBy {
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

  private parseSortDirection(value: RequestQueryValue): SortDirection {
    if (value === "asc" || value === "desc") {
      return value;
    }

    return "desc";
  }

  private isObject(value: Request["body"]): value is RequestBodyRecord {
    return Object.prototype.toString.call(value) === "[object Object]";
  }

  private getRequiredString(value: RequestBodyValue | RequestQueryValue): string {
    return typeof value === "string" ? value.trim() : "";
  }

  private getOptionalString(value: RequestBodyValue | RequestQueryValue): string {
    if (typeof value !== "string") {
      return "";
    }

    return value.trim();
  }

  private getStringArray(value: RequestBodyValue): string[] {
    if (typeof value === "string") {
      const trimmedValue = value.trim();
      return trimmedValue ? [trimmedValue] : [];
    }

    if (!Array.isArray(value)) {
      return [];
    }

    return value
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
  }

  private getPositiveNumber(value: RequestBodyValue | RequestQueryValue): number {
    const numberValue = Number(value);

    if (!Number.isInteger(numberValue) || numberValue <= 0) {
      return 0;
    }

    return numberValue;
  }

  private async getExplorePosts(req: Request, res: Response): Promise<void> {
    try {
      const limit = this.getPageSize(req.query.limit);
      const offset = this.getOffset(req.query.offset);
      const result = await this.postService.getExplorePosts(limit, offset);

      if (!result.isSuccess) {
        this.sendPostError(res, result.error);
        return;
      }

      res.status(200).json({
        success: true,
        data: result.value,
      });
    } catch {
      res.status(500).json({
        success: false,
        message: "Failed to load explore posts",
      });
    }
  }

  private getOffset(value: RequestQueryValue): number {
    const offset = Number(value);

    if (!Number.isInteger(offset) || offset < 0) {
      return 0;
    }

    return offset;
  }

  private getPage(value: RequestQueryValue): number {
    const page = Number(value);

    if (!Number.isInteger(page) || page <= 0) {
      return 1;
    }

    return page;
  }

  private getPageSize(value: RequestQueryValue): number {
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
        return 404;

      case PostError.PrivateCommunityAccessDenied:
      case PostError.AccessDenied:
      case PostError.NotCommunityMember:
      case PostError.UpdateForbidden:
      case PostError.DeleteForbidden:
        return 403;

      case PostError.InvalidCommunityId:
      case PostError.InvalidPostId:
      case PostError.InvalidPostData:
      case PostError.InvalidPostTags:
        return 400;

      case PostError.CreateFailed:
      case PostError.UpdateFailed:
      case PostError.DeleteFailed:
      case PostError.AuditLogFailed:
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
        return "Post title, content, media URL or tags are invalid";

      case PostError.InvalidPostTags:
        return "Only existing global tags can be assigned to posts";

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

      default:
        return "Post operation failed";
    }
  }

  private getPostActionErrorStatus(error: PostActionError): number {
    switch (error) {
      case PostActionError.InvalidId:
        return 400;

      case PostActionError.PostNotFound:
      case PostActionError.TagNotFound:
        return 404;

      case PostActionError.AlreadyLiked:
      case PostActionError.NotLiked:
      case PostActionError.AlreadyTagged:
      case PostActionError.TagNotOnPost:
        return 400;

      case PostActionError.Forbidden:
        return 403;

      case PostActionError.LikeFailed:
      case PostActionError.UnlikeFailed:
      case PostActionError.AddTagFailed:
      case PostActionError.RemoveTagFailed:
      case PostActionError.AuditLogFailed:
        return 500;

      default:
        return 500;
    }
  }

  private getPostActionErrorMessage(error: PostActionError): string {
    switch (error) {
      case PostActionError.InvalidId:
        return "Invalid id.";

      case PostActionError.PostNotFound:
        return "Post not found.";

      case PostActionError.TagNotFound:
        return "Tag not found.";

      case PostActionError.AlreadyLiked:
        return "You already liked this post.";

      case PostActionError.NotLiked:
        return "You have not liked this post.";

      case PostActionError.AlreadyTagged:
        return "Post already has this tag.";

      case PostActionError.TagNotOnPost:
        return "Post does not have this tag.";

      case PostActionError.Forbidden:
        return "You are not allowed to manage this post.";

      case PostActionError.LikeFailed:
        return "Failed to like post.";

      case PostActionError.UnlikeFailed:
        return "Failed to unlike post.";

      case PostActionError.AddTagFailed:
        return "Failed to add tag to post.";

      case PostActionError.RemoveTagFailed:
        return "Failed to remove tag from post.";

      case PostActionError.AuditLogFailed:
        return "Action was completed, but audit log could not be saved.";

      default:
        return "Something went wrong.";
    }
  }

  public getRouter(): Router {
    return this.router;
  }
}
