import { IPostService } from "../../Domain/services/post/IPostService";
import { IPostRepository } from "../../Domain/repositories/post/IPostRepository";
import { ICommunityRepository } from "../../Domain/repositories/community/ICommunityRepository";
import { IAuditRepository } from "../../Domain/repositories/audit/IAuditRepository";
import { Result } from "../../Domain/common/Result";
import { PostError } from "../../Domain/enums/PostError";
import { PostDto } from "../../Domain/DTOs/post/PostDto";
import { CreatePostDto } from "../../Domain/DTOs/post/CreatePostDto";
import { UpdatePostDto } from "../../Domain/DTOs/post/UpdatePostDto";
import { GetCommunityPostsQueryDto } from "../../Domain/DTOs/post/GetCommunityPostsQueryDto";
import {
  CommentAccessDto,
  PostDetailsDto,
  PostDetailsWithAccessDto,
} from "../../Domain/DTOs/post/PostDetailsDto";
import { CommunityType } from "../../Domain/enums/CommunityType";

export class PostService implements IPostService {
  public constructor(
    private readonly postRepo: IPostRepository,
    private readonly communityRepo: ICommunityRepository,
    private readonly auditRepo: IAuditRepository,
  ) {}

  async createPost(
    data: CreatePostDto,
    authorId: number,
  ): Promise<Result<number, PostError>> {
    if (
      !this.isValidId(data.communityId) ||
      !this.isValidPostData(data.title, data.content)
    ) {
      return Result.fail(PostError.InvalidPostData);
    }

    const community = await this.communityRepo.findById(data.communityId);

    if (community.id === 0) {
      return Result.fail(PostError.CommunityNotFound);
    }

    const membership = await this.communityRepo.findMembership(
      data.communityId,
      authorId,
    );

    if (membership.userId === 0 || membership.status !== "active") {
      return Result.fail(PostError.NotCommunityMember);
    }

    const postId = await this.postRepo.createPost(
      {
        ...data,
        title: data.title.trim(),
        content: data.content.trim(),
        mediaUrl: data.mediaUrl.trim(),
        tags: this.cleanTags(data.tags),
      },
      authorId,
    );

    if (postId === 0) {
      return Result.fail(PostError.CreateFailed);
    }

    const auditCreated = await this.auditRepo.createLog(
      authorId,
      "CREATE_POST",
      "post",
      postId,
    );

    if (!auditCreated) {
      return Result.fail(PostError.AuditLogFailed);
    }

    return Result.ok(postId);
  }

  async getCommunityPosts(
    communityId: number,
    currentUserId: number,
    query: GetCommunityPostsQueryDto,
  ): Promise<Result<PostDto[], PostError>> {
    if (!this.isValidId(communityId)) {
      return Result.fail(PostError.InvalidCommunityId);
    }

    const community = await this.communityRepo.findById(communityId);

    if (community.id === 0) {
      return Result.fail(PostError.CommunityNotFound);
    }

    if (community.type === CommunityType.PRIVATE) {
      const membership = await this.communityRepo.findMembership(
        communityId,
        currentUserId,
      );

      if (membership.userId === 0 || membership.status !== "active") {
        return Result.fail(PostError.PrivateCommunityAccessDenied);
      }
    }

    const posts = await this.postRepo.findByCommunityId(communityId, query);

    return Result.ok(posts);
  }

  async getPostDetails(
    postId: number,
    currentUserId: number,
  ): Promise<Result<PostDetailsDto, PostError>> {
    if (!this.isValidId(postId)) {
      return Result.fail(PostError.InvalidPostId);
    }

    const post = await this.postRepo.findDetailsById(postId, currentUserId);

    if (post.id === 0) {
      return Result.fail(PostError.PostNotFound);
    }

    if (
      post.communityType === CommunityType.PRIVATE &&
      post.currentMemberStatus !== "active"
    ) {
      return Result.fail(PostError.AccessDenied);
    }

    const { communityType, currentMemberStatus, ...postDetails } = post;

    return Result.ok(postDetails);
  }

  async updatePost(
    postId: number,
    data: UpdatePostDto,
    currentUserId: number,
  ): Promise<Result<boolean, PostError>> {
    if (
      !this.isValidId(postId) ||
      !this.isValidPostData(data.title, data.content)
    ) {
      return Result.fail(PostError.InvalidPostData);
    }

    const post = await this.postRepo.findDetailsById(postId, currentUserId);

    if (post.id === 0) {
      return Result.fail(PostError.PostNotFound);
    }

    if (
      post.communityType === CommunityType.PRIVATE &&
      post.currentMemberStatus !== "active"
    ) {
      return Result.fail(PostError.AccessDenied);
    }

    if (!post.canEdit) {
      return Result.fail(PostError.UpdateForbidden);
    }

    const updated = await this.postRepo.updatePost(postId, {
      ...data,
      title: data.title.trim(),
      content: data.content.trim(),
      mediaUrl: data.mediaUrl.trim(),
      tags: this.cleanTags(data.tags),
    });

    if (!updated) {
      return Result.fail(PostError.UpdateFailed);
    }

    const auditCreated = await this.auditRepo.createLog(
      currentUserId,
      "UPDATE_POST",
      "post",
      postId,
    );

    if (!auditCreated) {
      return Result.fail(PostError.AuditLogFailed);
    }

    return Result.ok(true);
  }

  async deletePost(
    postId: number,
    currentUserId: number,
  ): Promise<Result<boolean, PostError>> {
    if (!this.isValidId(postId)) {
      return Result.fail(PostError.InvalidPostId);
    }

    const post = await this.postRepo.findDetailsById(postId, currentUserId);

    if (post.id === 0) {
      return Result.fail(PostError.PostNotFound);
    }

    if (
      post.communityType === CommunityType.PRIVATE &&
      post.currentMemberStatus !== "active"
    ) {
      return Result.fail(PostError.AccessDenied);
    }

    if (!post.canDelete) {
      return Result.fail(PostError.DeleteForbidden);
    }

    const deleted = await this.postRepo.deletePost(postId);

    if (!deleted) {
      return Result.fail(PostError.DeleteFailed);
    }

    const auditCreated = await this.auditRepo.createLog(
      currentUserId,
      "DELETE_POST",
      "post",
      postId,
    );

    if (!auditCreated) {
      return Result.fail(PostError.AuditLogFailed);
    }

    return Result.ok(true);
  }

  async addComment(
    postId: number,
    authorId: number,
    content: string,
    parentId: number | null,
  ): Promise<Result<number, PostError>> {
    if (!this.isValidId(postId)) {
      return Result.fail(PostError.InvalidPostId);
    }

    const trimmedContent = content.trim();

    if (trimmedContent.length < 1 || trimmedContent.length > 2000) {
      return Result.fail(PostError.InvalidCommentContent);
    }

    const post = await this.postRepo.findDetailsById(postId, authorId);

    if (post.id === 0) {
      return Result.fail(PostError.PostNotFound);
    }

    if (
      post.communityType === CommunityType.PRIVATE &&
      post.currentMemberStatus !== "active"
    ) {
      return Result.fail(PostError.AccessDenied);
    }

    if (parentId !== null) {
      if (!this.isValidId(parentId)) {
        return Result.fail(PostError.InvalidParentComment);
      }

      const parentCommentExists = await this.postRepo.isRootCommentOnPost(
        parentId,
        postId,
      );

      if (!parentCommentExists) {
        return Result.fail(PostError.InvalidParentComment);
      }
    }

    const commentId = await this.postRepo.addComment(
      postId,
      authorId,
      trimmedContent,
      parentId,
    );

    if (commentId === 0) {
      return Result.fail(PostError.CommentCreateFailed);
    }

    return Result.ok(commentId);
  }

  async softDeleteComment(
    postId: number,
    commentId: number,
    currentUserId: number,
  ): Promise<Result<boolean, PostError>> {
    const validation = await this.validateCommentAction(
      postId,
      commentId,
      currentUserId,
    );

    if (!validation.isSuccess) {
      return validation;
    }

    const comment = validation.value.comment;

    if (comment.authorId !== currentUserId) {
      return Result.fail(PostError.CommentDeleteForbidden);
    }

    const deleted = await this.postRepo.softDeleteComment(commentId);

    if (!deleted) {
      return Result.fail(PostError.CommentDeleteFailed);
    }

    const auditCreated = await this.auditRepo.createLog(
      currentUserId,
      "SOFT_DELETE_COMMENT",
      "comment",
      commentId,
    );

    if (!auditCreated) {
      return Result.fail(PostError.AuditLogFailed);
    }

    return Result.ok(true);
  }

  async markCommentProblematic(
    postId: number,
    commentId: number,
    currentUserId: number,
  ): Promise<Result<boolean, PostError>> {
    const validation = await this.validateCommentAction(
      postId,
      commentId,
      currentUserId,
    );

    if (!validation.isSuccess) {
      return validation;
    }

    const post = validation.value.post;
    const isModerator = await this.communityRepo.isModerator(
      post.communityId,
      currentUserId,
    );

    if (!isModerator) {
      return Result.fail(PostError.CommentMarkForbidden);
    }

    const marked = await this.postRepo.markCommentProblematic(commentId);

    if (!marked) {
      return Result.fail(PostError.CommentMarkFailed);
    }

    const auditCreated = await this.auditRepo.createLog(
      currentUserId,
      "MARK_COMMENT_PROBLEMATIC",
      "comment",
      commentId,
    );

    if (!auditCreated) {
      return Result.fail(PostError.AuditLogFailed);
    }

    return Result.ok(true);
  }

  private async validateCommentAction(
    postId: number,
    commentId: number,
    currentUserId: number,
  ): Promise<
    Result<
      { post: PostDetailsWithAccessDto; comment: CommentAccessDto },
      PostError
    >
  > {
    if (!this.isValidId(postId)) {
      return Result.fail(PostError.InvalidPostId);
    }

    if (!this.isValidId(commentId)) {
      return Result.fail(PostError.CommentNotFound);
    }

    const post = await this.postRepo.findDetailsById(postId, currentUserId);

    if (post.id === 0) {
      return Result.fail(PostError.PostNotFound);
    }

    if (
      post.communityType === CommunityType.PRIVATE &&
      post.currentMemberStatus !== "active"
    ) {
      return Result.fail(PostError.AccessDenied);
    }

    const comment = await this.postRepo.findCommentById(commentId);

    if (!comment || comment.postId !== postId) {
      return Result.fail(PostError.CommentNotFound);
    }

    return Result.ok({ post, comment });
  }

  private isValidId(id: number): boolean {
    return Number.isInteger(id) && id > 0;
  }

  private isValidPostData(title: string, content: string): boolean {
    return (
      title.trim().length >= 3 &&
      title.trim().length <= 200 &&
      content.trim().length >= 1 &&
      content.trim().length <= 2000
    );
  }

  private cleanTags(tags: string[]): string[] {
    return Array.from(
      new Set(
        tags
          .map((tag) => tag.trim().toLowerCase())
          .filter((tag) => tag.length > 0 && tag.length <= 50),
      ),
    );
  }
}
