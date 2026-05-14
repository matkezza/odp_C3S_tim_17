import { IPostService } from "../../Domain/services/post/IPostService";
import { IPostRepository } from "../../Domain/repositories/post/IPostRepository";
import { ICommunityRepository } from "../../Domain/repositories/community/ICommunityRepository";
import { Result } from "../../Domain/common/Result";
import { PostError } from "../../Domain/enums/PostError";
import { PostDto } from "../../Domain/DTOs/post/PostDto";
import { GetCommunityPostsQueryDto } from "../../Domain/DTOs/post/GetCommunityPostsQueryDto";
import { PostDetailsDto } from "../../Domain/DTOs/post/PostDetailsDto";
import { CommunityType } from "../../Domain/enums/CommunityType";

export class PostService implements IPostService {
  public constructor(
    private readonly postRepo: IPostRepository,
    private readonly communityRepo: ICommunityRepository,
  ) {}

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

    if (!post) {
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

  async deletePost(
    postId: number,
    currentUserId: number,
  ): Promise<Result<boolean, PostError>> {
    if (!this.isValidId(postId)) {
      return Result.fail(PostError.InvalidPostId);
    }

    const post = await this.postRepo.findDetailsById(postId, currentUserId);

    if (!post) {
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

    if (!post) {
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

  private isValidId(id: number): boolean {
    return Number.isInteger(id) && id > 0;
  }
}