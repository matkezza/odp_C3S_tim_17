import { CommentPatchPayload, ICommentService, } from "../../Domain/services/comment/ICommentService";
import { ICommentRepository } from "../../Domain/repositories/comment/ICommentRepository";
import { IPostRepository } from "../../Domain/repositories/post/IPostRepository";
import { ICommunityRepository } from "../../Domain/repositories/community/ICommunityRepository";
import { IAuditRepository } from "../../Domain/repositories/audit/IAuditRepository";
import { Result } from "../../Domain/common/Result";
import { CommentError } from "../../Domain/enums/CommentError";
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
    currentUserId: number,
  ): Promise<Result<PostCommentDto[], CommentError>> {
    const postValidation = await this.validatePostAccess(postId, currentUserId);

    if (!postValidation.isSuccess) {
      return postValidation;
    }

    const post = postValidation.value;
    const isModerator = await this.communityRepo.isModerator(
      post.communityId,
      currentUserId,
    );

    const comments = await this.commentRepo.findByPostId(
      postId,
      currentUserId,
      isModerator,
    );

    return Result.ok(comments);
  }

  async addComment(
    postId: number,
    authorId: number,
    content: string,
    parentId: number | null,
  ): Promise<Result<number, CommentError>> {
    const postValidation = await this.validatePostAccess(postId, authorId);

    if (!postValidation.isSuccess) {
      return postValidation;
    }

    const trimmedContent = content.trim();

    if (trimmedContent.length < 1 || trimmedContent.length > 2000) {
      return Result.fail(CommentError.InvalidCommentContent);
    }

    if (parentId !== null) {
      if (!this.isValidId(parentId)) {
        return Result.fail(CommentError.InvalidParentComment);
      }

      const parentCommentExists = await this.commentRepo.isCommentOnPost(
        parentId,
        postId,
      );

      if (!parentCommentExists) {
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

    return Result.ok(commentId);
  }

  async softDeleteComment(
    commentId: number,
    currentUserId: number,
  ): Promise<Result<boolean, CommentError>> {
    const validation = await this.validateCommentAction(
      commentId,
      currentUserId,
    );

    if (!validation.isSuccess) {
      return validation;
    }

    const { comment, post } = validation.value;
    const isModerator = await this.communityRepo.isModerator(
      post.communityId,
      currentUserId,
    );

    if (comment.authorId !== currentUserId && !isModerator) {
      return Result.fail(CommentError.CommentDeleteForbidden);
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

    const trimmedContent = payload.content?.trim() ?? "";

    if (trimmedContent.length < 1 || trimmedContent.length > 2000) {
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

  const isModerator = await this.communityRepo.isModerator(
    post.communityId,
    currentUserId,
  );

  if (!isModerator) {
    return Result.fail(CommentError.CommentMarkForbidden);
  }

  const updated = await this.commentRepo.updateCommentProblematicStatus(
    commentId,
    Boolean(payload.isProblematic),
  );

  if (!updated) {
    return Result.fail(CommentError.CommentMarkFailed);
  }

  const auditCreated = await this.auditRepo.createLog(
    currentUserId,
    Boolean(payload.isProblematic)
      ? "MARK_COMMENT_PROBLEMATIC"
      : "UNMARK_COMMENT_PROBLEMATIC",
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
  ): Promise<Result<boolean, CommentError>> {
    const validation = await this.validateCommentAction(
      commentId,
      currentUserId,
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

    return Result.ok(true);
  }

  async unlikeComment(
    commentId: number,
    currentUserId: number,
  ): Promise<Result<boolean, CommentError>> {
    const validation = await this.validateCommentAction(
      commentId,
      currentUserId,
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

    return Result.ok(true);
  }

  private async validateCommentAction(
    commentId: number,
    currentUserId: number,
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
    );

    if (!postValidation.isSuccess) {
      return postValidation;
    }

    return Result.ok({ post: postValidation.value, comment });
  }

  private async validatePostAccess(
    postId: number,
    currentUserId: number,
  ): Promise<Result<PostDetailsWithAccessDto, CommentError>> {
    if (!this.isValidId(postId)) {
      return Result.fail(CommentError.InvalidPostId);
    }

    const post = await this.postRepo.findDetailsById(postId, currentUserId);

    if (post.id === 0) {
      return Result.fail(CommentError.PostNotFound);
    }

    if (
      post.communityType === CommunityType.PRIVATE &&
      post.currentMemberStatus !== "active"
    ) {
      return Result.fail(CommentError.AccessDenied);
    }

    return Result.ok(post);
  }

  private isValidId(id: number): boolean {
    return Number.isInteger(id) && id > 0;
  }
}
