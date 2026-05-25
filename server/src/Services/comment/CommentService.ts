import {
  CommentPatchPayload,
  ICommentService,
} from "../../Domain/services/comment/ICommentService";
import { ICommentRepository } from "../../Domain/repositories/comment/ICommentRepository";
import { IPostRepository } from "../../Domain/repositories/post/IPostRepository";
import { ICommunityRepository } from "../../Domain/repositories/community/ICommunityRepository";
import { IAuditRepository } from "../../Domain/repositories/audit/IAuditRepository";
import { Result } from "../../Domain/common/Result";
import { CommentError } from "../../Domain/enums/CommentError";
import { UserRole } from "../../Domain/enums/UserRole";
import {
  CommentAccessDto,
  PostCommentDto,
  PostDetailsWithAccessDto,
} from "../../Domain/DTOs/post/PostDetailsDto";
import { CommunityType } from "../../Domain/enums/CommunityType";

export class CommentService implements ICommentService {
  public constructor(
    private readonly commentRepo: ICommentRepository,
    private readonly postRepo: IPostRepository,
    private readonly communityRepo: ICommunityRepository,
    private readonly auditRepo: IAuditRepository,
  ) {}

  async getPostComments(
    postId: number,
    currentUserId: number | undefined,
    currentUserRole: UserRole | undefined,
  ): Promise<Result<PostCommentDto[], CommentError>> {
    const postValidation = await this.validatePostAccess(
      postId,
      currentUserId,
      currentUserRole,
    );

    if (!postValidation.isSuccess) {
      return postValidation;
    }

    const post = postValidation.value;
    const canModerate = await this.canModerateContent(
      post.communityId,
      currentUserId,
      currentUserRole,
    );

    const comments = await this.commentRepo.findByPostId(
      postId,
      currentUserId ?? 0,
      canModerate,
    );

    return Result.ok(comments);
  }

  async addComment(
    postId: number,
    authorId: number,
    currentUserRole: UserRole,
    content: string,
    parentId: number | undefined,
  ): Promise<Result<number, CommentError>> {
    const postValidation = await this.validatePostAccess(
      postId,
      authorId,
      currentUserRole,
    );

    if (!postValidation.isSuccess) {
      return postValidation;
    }

    const trimmedContent = this.normalizeCommentContent(content);

    if (!this.isValidCommentContent(trimmedContent)) {
      return Result.fail(CommentError.InvalidCommentContent);
    }

    if (parentId !== undefined) {
      if (!this.isValidId(parentId)) {
        return Result.fail(CommentError.InvalidParentComment);
      }

      const parentComment = await this.commentRepo.findCommentById(parentId);

      if (
        parentComment.id === 0 ||
        parentComment.postId !== postId ||
        parentComment.isDeleted ||
        parentComment.parentId !== undefined
      ) {
        return Result.fail(CommentError.InvalidParentComment);
      }
    }

    const commentId = await this.commentRepo.addComment(
      postId,
      authorId,
      trimmedContent,
      parentId,
    );

    if (commentId === 0) {
      return Result.fail(CommentError.CommentCreateFailed);
    }

    const auditCreated = await this.auditRepo.createLog(
      authorId,
      parentId === undefined ? "CREATE_COMMENT" : "CREATE_COMMENT_REPLY",
      "comment",
      commentId,
    );

    if (!auditCreated) {
      return Result.fail(CommentError.AuditLogFailed);
    }

    return Result.ok(commentId);
  }

  async softDeleteComment(
    commentId: number,
    currentUserId: number,
    currentUserRole: UserRole,
  ): Promise<Result<boolean, CommentError>> {
    const validation = await this.validateCommentAction(
      commentId,
      currentUserId,
      currentUserRole,
    );

    if (!validation.isSuccess) {
      return validation;
    }

    const { comment, post } = validation.value;
    const canModerate = await this.canModerateContent(
      post.communityId,
      currentUserId,
      currentUserRole,
    );

    if (comment.authorId !== currentUserId && !canModerate) {
      return Result.fail(CommentError.CommentDeleteForbidden);
    }

    if (comment.isDeleted) {
      return Result.fail(CommentError.CommentNotFound);
    }

    const deleted = await this.commentRepo.softDeleteComment(commentId);

    if (!deleted) {
      return Result.fail(CommentError.CommentDeleteFailed);
    }

    const auditCreated = await this.auditRepo.createLog(
      currentUserId,
      "SOFT_DELETE_COMMENT",
      "comment",
      commentId,
    );

    if (!auditCreated) {
      return Result.fail(CommentError.AuditLogFailed);
    }

    return Result.ok(true);
  }

  async patchComment(
    commentId: number,
    currentUserId: number,
    currentUserRole: UserRole,
    payload: CommentPatchPayload,
  ): Promise<Result<boolean, CommentError>> {
    const wantsContentUpdate = payload.content !== undefined;
    const wantsProblematicUpdate = payload.isProblematic !== undefined;

    if (wantsContentUpdate === wantsProblematicUpdate) {
      return Result.fail(CommentError.InvalidCommentPatch);
    }

    const validation = await this.validateCommentAction(
      commentId,
      currentUserId,
      currentUserRole,
    );

    if (!validation.isSuccess) {
      return validation;
    }

    const { comment, post } = validation.value;

    if (comment.isDeleted) {
      return Result.fail(CommentError.CommentNotFound);
    }

    if (wantsContentUpdate) {
      if (comment.authorId !== currentUserId) {
        return Result.fail(CommentError.CommentEditForbidden);
      }

      const trimmedContent = this.normalizeCommentContent(
        payload.content ?? "",
      );

      if (!this.isValidCommentContent(trimmedContent)) {
        return Result.fail(CommentError.InvalidCommentContent);
      }

      const updated = await this.commentRepo.updateCommentContent(
        commentId,
        trimmedContent,
      );

      if (!updated) {
        return Result.fail(CommentError.CommentUpdateFailed);
      }

      const auditCreated = await this.auditRepo.createLog(
        currentUserId,
        "UPDATE_COMMENT_CONTENT",
        "comment",
        commentId,
      );

      if (!auditCreated) {
        return Result.fail(CommentError.AuditLogFailed);
      }

      return Result.ok(true);
    }

    const canModerate = await this.canModerateContent(
      post.communityId,
      currentUserId,
      currentUserRole,
    );

    if (!canModerate) {
      return Result.fail(CommentError.CommentMarkForbidden);
    }

    const isProblematic = Boolean(payload.isProblematic);
    const updated = await this.commentRepo.updateCommentProblematicStatus(
      commentId,
      isProblematic,
    );

    if (!updated) {
      return Result.fail(CommentError.CommentMarkFailed);
    }

    const auditCreated = await this.auditRepo.createLog(
      currentUserId,
      isProblematic ? "MARK_COMMENT_PROBLEMATIC" : "UNMARK_COMMENT_PROBLEMATIC",
      "comment",
      commentId,
    );

    if (!auditCreated) {
      return Result.fail(CommentError.AuditLogFailed);
    }

    return Result.ok(true);
  }

  async likeComment(
    commentId: number,
    currentUserId: number,
    currentUserRole: UserRole,
  ): Promise<Result<boolean, CommentError>> {
    const validation = await this.validateCommentAction(
      commentId,
      currentUserId,
      currentUserRole,
    );

    if (!validation.isSuccess) {
      return validation;
    }

    if (validation.value.comment.isDeleted) {
      return Result.fail(CommentError.CommentNotFound);
    }

    const liked = await this.commentRepo.likeComment(commentId, currentUserId);

    if (!liked) {
      return Result.fail(CommentError.CommentLikeFailed);
    }

    const auditCreated = await this.auditRepo.createLog(
      currentUserId,
      "LIKE_COMMENT",
      "comment",
      commentId,
    );

    if (!auditCreated) {
      return Result.fail(CommentError.AuditLogFailed);
    }

    return Result.ok(true);
  }

  async unlikeComment(
    commentId: number,
    currentUserId: number,
    currentUserRole: UserRole,
  ): Promise<Result<boolean, CommentError>> {
    const validation = await this.validateCommentAction(
      commentId,
      currentUserId,
      currentUserRole,
    );

    if (!validation.isSuccess) {
      return validation;
    }

    const unliked = await this.commentRepo.unlikeComment(
      commentId,
      currentUserId,
    );

    if (!unliked) {
      return Result.fail(CommentError.CommentUnlikeFailed);
    }

    const auditCreated = await this.auditRepo.createLog(
      currentUserId,
      "UNLIKE_COMMENT",
      "comment",
      commentId,
    );

    if (!auditCreated) {
      return Result.fail(CommentError.AuditLogFailed);
    }

    return Result.ok(true);
  }

  private async validateCommentAction(
    commentId: number,
    currentUserId: number,
    currentUserRole: UserRole,
  ): Promise<
    Result<
      { post: PostDetailsWithAccessDto; comment: CommentAccessDto },
      CommentError
    >
  > {
    if (!this.isValidId(commentId)) {
      return Result.fail(CommentError.InvalidCommentId);
    }

    const comment = await this.commentRepo.findCommentById(commentId);

    if (comment.id === 0) {
      return Result.fail(CommentError.CommentNotFound);
    }

    const postValidation = await this.validatePostAccess(
      comment.postId,
      currentUserId,
      currentUserRole,
    );

    if (!postValidation.isSuccess) {
      return postValidation;
    }

    return Result.ok({ post: postValidation.value, comment });
  }

  private async validatePostAccess(
    postId: number,
    currentUserId: number | undefined,
    currentUserRole: UserRole | undefined,
  ): Promise<Result<PostDetailsWithAccessDto, CommentError>> {
    if (!this.isValidId(postId)) {
      return Result.fail(CommentError.InvalidPostId);
    }

    const safeUserId = currentUserId ?? 0;
    const post = await this.postRepo.findDetailsById(postId, safeUserId);

    if (post.id === 0) {
      return Result.fail(CommentError.PostNotFound);
    }

    const isAdmin = currentUserRole === UserRole.ADMIN;

    if (
      post.communityType === CommunityType.PRIVATE &&
      (!this.isValidId(safeUserId) || post.currentMemberStatus !== "active") &&
      !isAdmin
    ) {
      return Result.fail(CommentError.AccessDenied);
    }

    return Result.ok(post);
  }

  private async canModerateContent(
    communityId: number,
    currentUserId: number | undefined,
    currentUserRole: UserRole | undefined,
  ): Promise<boolean> {
    if (currentUserRole === UserRole.ADMIN) {
      return true;
    }

    if (!this.isValidId(currentUserId ?? 0)) {
      return false;
    }

    return this.communityRepo.isModerator(communityId, currentUserId ?? 0);
  }

  private normalizeCommentContent(content: string): string {
    return content
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      .split("\n")
      .map((line) => line.replace(/[ \t]+/g, " ").trim())
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  private isValidCommentContent(content: string): boolean {
    if (content.length < 3 || content.length > 1000) {
      return false;
    }

    if (!/[a-zA-Z0-9čćžšđČĆŽŠĐ]/.test(content)) {
      return false;
    }

    if (/(.)\1{9,}/.test(content)) {
      return false;
    }

    if (/<\s*script|<\s*iframe|javascript:/i.test(content)) {
      return false;
    }

    if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(content)) {
      return false;
    }

    const words = content.split(/\s+/).filter(Boolean);

    if (words.length >= 4) {
      const uniqueWords = new Set(words.map((word) => word.toLowerCase()));

      if (uniqueWords.size <= 2) {
        return false;
      }
    }

    return true;
  }

  private isValidId(id: number): boolean {
    return Number.isInteger(id) && id > 0;
  }
}
