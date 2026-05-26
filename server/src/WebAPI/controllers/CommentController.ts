import { Request, Response, Router } from "express";
import { ICommentService } from "../../Domain/services/comment/ICommentService";
import {
  authenticate,
  optionalAuthenticate,
} from "../../Middlewares/authentification/AuthMiddleware";
import { CommentError } from "../../Domain/enums/CommentError";

type RequestScalar = string | number | boolean | undefined;
type RequestBodyValue = RequestScalar | RequestScalar[];

export class CommentController {
  private readonly router = Router();

  public constructor(private readonly commentService: ICommentService) {
    this.router.get(
      "/post/:postId",
      optionalAuthenticate,
      this.getPostComments.bind(this),
    );

    this.router.post("/", authenticate, this.addComment.bind(this));

    this.router.delete("/:id", authenticate, this.softDeleteComment.bind(this));

    this.router.patch("/:id", authenticate, this.patchComment.bind(this));

    this.router.post("/:id/like", authenticate, this.likeComment.bind(this));

    this.router.delete(
      "/:id/like",
      authenticate,
      this.unlikeComment.bind(this),
    );
  }

  private async getPostComments(req: Request, res: Response): Promise<void> {
    try {
      const postId = Number(req.params.postId);
      const currentUserId = req.user?.id ?? undefined;
      const currentUserRole = req.user?.role ?? undefined;

      if (!this.isValidId(postId)) {
        res.status(400).json({
          success: false,
          message: "Invalid post id",
        });
        return;
      }

      const result = await this.commentService.getPostComments(
        postId,
        currentUserId,
        currentUserRole,
      );

      if (!result.isSuccess) {
        this.sendCommentError(res, result.error);
        return;
      }

      res.status(200).json({
        success: true,
        data: result.value,
      });
    } catch {
      res.status(500).json({
        success: false,
        message: "Failed to load comments",
      });
    }
  }

  private async addComment(req: Request, res: Response): Promise<void> {
    try {
      const currentUserId = req.user?.id;
      const postId = Number(req.body.postId ?? req.body.post_id);
      const content =
        typeof req.body.content === "string" ? req.body.content : "";
      const parentId = this.getParentId(
        req.body.parentId ?? req.body.parent_id,
      );

      if (!currentUserId || !req.user) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      if (!this.isValidId(postId)) {
        res.status(400).json({
          success: false,
          message: "Invalid post id",
        });
        return;
      }

      if (parentId !== undefined && !this.isValidId(parentId)) {
        res.status(400).json({
          success: false,
          message: "Invalid parent comment id",
        });
        return;
      }

      const result = await this.commentService.addComment(
        postId,
        currentUserId,
        req.user.role,
        content,
        parentId,
      );

      if (!result.isSuccess) {
        this.sendCommentError(res, result.error);
        return;
      }

      res.status(201).json({
        success: true,
        data: {
          id: result.value,
          communityId: result.value,
        },
        message: "Comment added successfully",
      });
    } catch {
      res.status(500).json({
        success: false,
        message: "Failed to add comment",
      });
    }
  }

  private async softDeleteComment(req: Request, res: Response): Promise<void> {
    try {
      const commentId = Number(req.params.id);
      const currentUserId = req.user?.id;

      if (!currentUserId || !req.user) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      if (!this.isValidId(commentId)) {
        res.status(400).json({
          success: false,
          message: "Invalid comment id",
        });
        return;
      }

      const result = await this.commentService.softDeleteComment(
        commentId,
        currentUserId,
        req.user.role,
      );

      if (!result.isSuccess) {
        this.sendCommentError(res, result.error);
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

  private async patchComment(req: Request, res: Response): Promise<void> {
    try {
      const commentId = Number(req.params.id);
      const currentUserId = req.user?.id;

      const payload = {
        content:
          typeof req.body.content === "string" ? req.body.content : undefined,
        isProblematic:
          typeof req.body.isProblematic === "boolean"
            ? req.body.isProblematic
            : undefined,
      };

      if (!currentUserId || !req.user) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      if (!this.isValidId(commentId)) {
        res.status(400).json({
          success: false,
          message: "Invalid comment id",
        });
        return;
      }

      const result = await this.commentService.patchComment(
        commentId,
        currentUserId,
        req.user.role,
        payload,
      );

      if (!result.isSuccess) {
        this.sendCommentError(res, result.error);
        return;
      }

      const message =
        payload.content !== undefined
          ? "Comment updated successfully"
          : "Comment problematic status updated";

      res.status(200).json({
        success: true,
        data: result.value,
        message,
      });
    } catch {
      res.status(500).json({
        success: false,
        message: "Failed to patch comment",
      });
    }
  }

  private async likeComment(req: Request, res: Response): Promise<void> {
    try {
      const commentId = Number(req.params.id);
      const currentUserId = req.user?.id;

      if (!currentUserId || !req.user) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      if (!this.isValidId(commentId)) {
        res.status(400).json({
          success: false,
          message: "Invalid comment id",
        });
        return;
      }

      const result = await this.commentService.likeComment(
        commentId,
        currentUserId,
        req.user.role,
      );

      if (!result.isSuccess) {
        this.sendCommentError(res, result.error);
        return;
      }

      res.status(200).json({
        success: true,
        data: result.value,
        message: "Comment liked successfully",
      });
    } catch {
      res.status(500).json({
        success: false,
        message: "Failed to like comment",
      });
    }
  }

  private async unlikeComment(req: Request, res: Response): Promise<void> {
    try {
      const commentId = Number(req.params.id);
      const currentUserId = req.user?.id;

      if (!currentUserId || !req.user) {
        res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
        return;
      }

      if (!this.isValidId(commentId)) {
        res.status(400).json({
          success: false,
          message: "Invalid comment id",
        });
        return;
      }

      const result = await this.commentService.unlikeComment(
        commentId,
        currentUserId,
        req.user.role,
      );

      if (!result.isSuccess) {
        this.sendCommentError(res, result.error);
        return;
      }

      res.status(200).json({
        success: true,
        data: result.value,
        message: "Comment like removed successfully",
      });
    } catch {
      res.status(500).json({
        success: false,
        message: "Failed to remove comment like",
      });
    }
  }

  private getParentId(value: RequestBodyValue): number | undefined {
    if (value === undefined || value === "") {
      return undefined;
    }

    return Number(value);
  }

  private isValidId(id: number): boolean {
    return Number.isInteger(id) && id > 0;
  }

  private sendCommentError(res: Response, error: CommentError): void {
    res.status(this.getCommentStatusCode(error)).json({
      success: false,
      message: this.getCommentMessage(error),
    });
  }

  private getCommentStatusCode(error: CommentError): number {
    switch (error) {
      case CommentError.PostNotFound:
      case CommentError.CommentNotFound:
        return 404;

      case CommentError.AccessDenied:
      case CommentError.CommentDeleteForbidden:
      case CommentError.CommentEditForbidden:
      case CommentError.CommentMarkForbidden:
        return 403;

      case CommentError.InvalidPostId:
      case CommentError.InvalidCommentId:
      case CommentError.InvalidCommentContent:
      case CommentError.InvalidParentComment:
      case CommentError.InvalidCommentPatch:
        return 400;

      case CommentError.CommentCreateFailed:
      case CommentError.CommentDeleteFailed:
      case CommentError.CommentMarkFailed:
      case CommentError.CommentUpdateFailed:
      case CommentError.CommentLikeFailed:
      case CommentError.CommentUnlikeFailed:
      case CommentError.AuditLogFailed:
      default:
        return 500;
    }
  }

  private getCommentMessage(error: CommentError): string {
    switch (error) {
      case CommentError.InvalidPostId:
        return "Invalid post id";

      case CommentError.PostNotFound:
        return "Post not found";

      case CommentError.AccessDenied:
        return "You do not have access to this post";

      case CommentError.InvalidCommentId:
        return "Invalid comment id";

      case CommentError.InvalidCommentContent:
        return "Comment must be 1-2000 characters and contain meaningful text";

      case CommentError.InvalidParentComment:
        return "Invalid parent comment. Parent comment must belong to the same post";

      case CommentError.CommentCreateFailed:
        return "Failed to create comment";

      case CommentError.CommentNotFound:
        return "Comment not found";

      case CommentError.CommentDeleteForbidden:
        return "Only comment author, community moderator or admin can delete this comment";

      case CommentError.CommentDeleteFailed:
        return "Failed to delete comment";

      case CommentError.InvalidCommentPatch:
        return "Send exactly one patch field: content or isProblematic";

      case CommentError.CommentEditForbidden:
        return "Only comment author can edit this comment";

      case CommentError.CommentUpdateFailed:
        return "Failed to update comment";

      case CommentError.CommentMarkForbidden:
        return "Only a community moderator or admin can mark a comment as problematic";

      case CommentError.CommentMarkFailed:
        return "Failed to mark comment as problematic";

      case CommentError.CommentLikeFailed:
        return "Failed to like comment";

      case CommentError.CommentUnlikeFailed:
        return "Failed to remove comment like";

      case CommentError.AuditLogFailed:
        return "Action completed, but audit log failed";

      default:
        return "Comment operation failed";
    }
  }

  public getRouter(): Router {
    return this.router;
  }
}
