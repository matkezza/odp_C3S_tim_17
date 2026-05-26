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
  PostCommentDto,
  PostDetailsDto,
} from "../../Domain/DTOs/post/PostDetailsDto";
import { CommunityType } from "../../Domain/enums/CommunityType";
import { UserRole } from "../../Domain/enums/UserRole";
import { PostActionError } from "../../Domain/enums/PostActionError";

const TAG_NAME_PATTERN = /^(?=.*\p{L})[\p{L}\p{N}_-]{2,50}$/u;

export class PostService implements IPostService {
  public constructor(
    private readonly postRepo: IPostRepository,
    private readonly communityRepo: ICommunityRepository,
    private readonly auditRepo: IAuditRepository,
  ) {}
  async likePost(
    postId: number,
    currentUserId: number,
  ): Promise<Result<boolean, PostActionError>> {
    if (!this.isValidId(postId) || !this.isValidId(currentUserId)) {
      return Result.fail(PostActionError.InvalidId);
    }

    const postExists = await this.postRepo.postExists(postId);

    if (!postExists) {
      return Result.fail(PostActionError.PostNotFound);
    }

    const postAuthorId = await this.postRepo.getPostAuthorId(postId);

    if (postAuthorId === currentUserId) {
      return Result.fail(PostActionError.OwnPostLikeNotAllowed);
    }

    const alreadyLiked = await this.postRepo.isPostLikedByUser(
      postId,
      currentUserId,
    );

    if (alreadyLiked) {
      return Result.fail(PostActionError.AlreadyLiked);
    }

    const liked = await this.postRepo.likePost(postId, currentUserId);

    if (!liked) {
      return Result.fail(PostActionError.LikeFailed);
    }

    const auditCreated = await this.auditRepo.createLog(
      currentUserId,
      "LIKE_POST",
      "post",
      postId,
    );

    if (!auditCreated) {
      return Result.fail(PostActionError.AuditLogFailed);
    }

    return Result.ok(true);
  }

  async unlikePost(
    postId: number,
    currentUserId: number,
  ): Promise<Result<boolean, PostActionError>> {
    if (!this.isValidId(postId) || !this.isValidId(currentUserId)) {
      return Result.fail(PostActionError.InvalidId);
    }

    const postExists = await this.postRepo.postExists(postId);

    if (!postExists) {
      return Result.fail(PostActionError.PostNotFound);
    }

    const isLiked = await this.postRepo.isPostLikedByUser(
      postId,
      currentUserId,
    );

    if (!isLiked) {
      return Result.fail(PostActionError.NotLiked);
    }

    const unliked = await this.postRepo.unlikePost(postId, currentUserId);

    if (!unliked) {
      return Result.fail(PostActionError.UnlikeFailed);
    }

    const auditCreated = await this.auditRepo.createLog(
      currentUserId,
      "UNLIKE_POST",
      "post",
      postId,
    );

    if (!auditCreated) {
      return Result.fail(PostActionError.AuditLogFailed);
    }

    return Result.ok(true);
  }

  async addTagToPost(
    postId: number,
    tagId: number,
    currentUserId: number,
    currentUserRole: UserRole,
  ): Promise<Result<boolean, PostActionError>> {
    if (
      !this.isValidId(postId) ||
      !this.isValidId(tagId) ||
      !this.isValidId(currentUserId)
    ) {
      return Result.fail(PostActionError.InvalidId);
    }

    const postExists = await this.postRepo.postExists(postId);

    if (!postExists) {
      return Result.fail(PostActionError.PostNotFound);
    }

    const isAdmin = currentUserRole === UserRole.ADMIN;
    const canManage =
      isAdmin || (await this.postRepo.canManagePostTags(postId, currentUserId));

    if (!canManage) {
      return Result.fail(PostActionError.Forbidden);
    }

    const tagExists = await this.postRepo.tagExists(tagId);

    if (!tagExists) {
      return Result.fail(PostActionError.TagNotFound);
    }

    const alreadyTagged = await this.postRepo.isTagOnPost(postId, tagId);

    if (alreadyTagged) {
      return Result.fail(PostActionError.AlreadyTagged);
    }

    const added = await this.postRepo.addTagToPost(postId, tagId);

    if (!added) {
      return Result.fail(PostActionError.AddTagFailed);
    }

    const auditCreated = await this.auditRepo.createLog(
      currentUserId,
      "ADD_TAG_TO_POST",
      "post",
      postId,
    );

    if (!auditCreated) {
      return Result.fail(PostActionError.AuditLogFailed);
    }

    return Result.ok(true);
  }

  async removeTagFromPost(
    postId: number,
    tagId: number,
    currentUserId: number,
    currentUserRole: UserRole,
  ): Promise<Result<boolean, PostActionError>> {
    if (
      !this.isValidId(postId) ||
      !this.isValidId(tagId) ||
      !this.isValidId(currentUserId)
    ) {
      return Result.fail(PostActionError.InvalidId);
    }

    const postExists = await this.postRepo.postExists(postId);

    if (!postExists) {
      return Result.fail(PostActionError.PostNotFound);
    }

    const isAdmin = currentUserRole === UserRole.ADMIN;
    const canManage =
      isAdmin || (await this.postRepo.canManagePostTags(postId, currentUserId));

    if (!canManage) {
      return Result.fail(PostActionError.Forbidden);
    }

    const tagExists = await this.postRepo.tagExists(tagId);

    if (!tagExists) {
      return Result.fail(PostActionError.TagNotFound);
    }

    const isTagged = await this.postRepo.isTagOnPost(postId, tagId);

    if (!isTagged) {
      return Result.fail(PostActionError.TagNotOnPost);
    }

    const removed = await this.postRepo.removeTagFromPost(postId, tagId);

    if (!removed) {
      return Result.fail(PostActionError.RemoveTagFailed);
    }

    const auditCreated = await this.auditRepo.createLog(
      currentUserId,
      "REMOVE_TAG_FROM_POST",
      "post",
      postId,
    );

    if (!auditCreated) {
      return Result.fail(PostActionError.AuditLogFailed);
    }

    return Result.ok(true);
  }

  async createPost(
    data: CreatePostDto,
    authorId: number,
    currentUserRole: UserRole,
  ): Promise<Result<number, PostError>> {
    if (
      !this.isValidId(data.communityId) ||
      !this.isValidPostData(data.title, data.content) ||
      !this.isValidMediaUrl(data.mediaUrl) ||
      !this.areTagsValid(data.tags)
    ) {
      return Result.fail(PostError.InvalidPostData);
    }

    const cleanTags = this.cleanTags(data.tags);

    if (!(await this.postRepo.tagsExistByNames(cleanTags))) {
      return Result.fail(PostError.InvalidPostTags);
    }

    const community = await this.communityRepo.findById(data.communityId);

    if (community.id === 0) {
      return Result.fail(PostError.CommunityNotFound);
    }

    const isAdmin = currentUserRole === UserRole.ADMIN;

    if (!isAdmin) {
      const membership = await this.communityRepo.findMembership(
        data.communityId,
        authorId,
      );

      if (membership.userId === 0 || membership.status !== "active") {
        return Result.fail(PostError.NotCommunityMember);
      }
    }

    const postId = await this.postRepo.createPost(
      {
        ...data,
        title: data.title.trim(),
        content: data.content.trim(),
        mediaUrl: data.mediaUrl.trim(),
        tags: cleanTags,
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
    currentUserId: number | undefined,
    currentUserRole: UserRole | undefined,
    query: GetCommunityPostsQueryDto,
  ): Promise<Result<PostDto[], PostError>> {
    if (!this.isValidId(communityId)) {
      return Result.fail(PostError.InvalidCommunityId);
    }

    const community = await this.communityRepo.findById(communityId);

    if (community.id === 0) {
      return Result.fail(PostError.CommunityNotFound);
    }

    const safeUserId = currentUserId ?? 0;
    const isAdmin = currentUserRole === UserRole.ADMIN;

    if (community.type === CommunityType.PRIVATE && !isAdmin) {
      if (!this.isValidId(safeUserId)) {
        return Result.fail(PostError.PrivateCommunityAccessDenied);
      }

      const membership = await this.communityRepo.findMembership(
        communityId,
        safeUserId,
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
    currentUserId: number | undefined,
    currentUserRole: UserRole | undefined,
  ): Promise<Result<PostDetailsDto, PostError>> {
    if (!this.isValidId(postId)) {
      return Result.fail(PostError.InvalidPostId);
    }

    const safeUserId = currentUserId ?? 0;
    const post = await this.postRepo.findDetailsById(postId, safeUserId);

    if (post.id === 0) {
      return Result.fail(PostError.PostNotFound);
    }

    const isAdmin = currentUserRole === UserRole.ADMIN;

    if (
      post.communityType === CommunityType.PRIVATE &&
      (!this.isValidId(safeUserId) || post.currentMemberStatus !== "active") &&
      !isAdmin
    ) {
      return Result.fail(PostError.AccessDenied);
    }

    const { communityType, currentMemberStatus, ...postDetails } = post;

    return Result.ok({
      ...postDetails,
      comments: isAdmin
        ? this.applyAdminCommentPermissions(postDetails.comments)
        : postDetails.comments,
      canEdit: isAdmin || postDetails.canEdit,
      canDelete: isAdmin || postDetails.canDelete,
    });
  }

  async updatePost(
    postId: number,
    data: UpdatePostDto,
    currentUserId: number,
    currentUserRole: UserRole,
  ): Promise<Result<boolean, PostError>> {
    if (
      !this.isValidId(postId) ||
      !this.isValidPostData(data.title, data.content) ||
      !this.isValidMediaUrl(data.mediaUrl) ||
      !this.areTagsValid(data.tags)
    ) {
      return Result.fail(PostError.InvalidPostData);
    }

    const cleanTags = this.cleanTags(data.tags);

    if (!(await this.postRepo.tagsExistByNames(cleanTags))) {
      return Result.fail(PostError.InvalidPostTags);
    }

    const safeUserId = currentUserId ?? 0;
    const post = await this.postRepo.findDetailsById(postId, safeUserId);

    if (post.id === 0) {
      return Result.fail(PostError.PostNotFound);
    }

    const isAdmin = currentUserRole === UserRole.ADMIN;

    if (
      post.communityType === CommunityType.PRIVATE &&
      (!this.isValidId(safeUserId) || post.currentMemberStatus !== "active") &&
      !isAdmin
    ) {
      return Result.fail(PostError.AccessDenied);
    }

    if (!isAdmin && !post.canEdit) {
      return Result.fail(PostError.UpdateForbidden);
    }

    const updated = await this.postRepo.updatePost(postId, {
      ...data,
      title: data.title.trim(),
      content: data.content.trim(),
      mediaUrl: data.mediaUrl.trim(),
      tags: cleanTags,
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
    currentUserRole: UserRole,
  ): Promise<Result<boolean, PostError>> {
    if (!this.isValidId(postId)) {
      return Result.fail(PostError.InvalidPostId);
    }

    const safeUserId = currentUserId ?? 0;
    const post = await this.postRepo.findDetailsById(postId, safeUserId);

    if (post.id === 0) {
      return Result.fail(PostError.PostNotFound);
    }

    const isAdmin = currentUserRole === UserRole.ADMIN;

    if (
      post.communityType === CommunityType.PRIVATE &&
      (!this.isValidId(safeUserId) || post.currentMemberStatus !== "active") &&
      !isAdmin
    ) {
      return Result.fail(PostError.AccessDenied);
    }

    if (!isAdmin && !post.canDelete) {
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

  private applyAdminCommentPermissions(
    comments: PostCommentDto[],
  ): PostCommentDto[] {
    return comments.map((comment) => ({
      ...comment,
      canDelete: !comment.isDeleted,
      canMarkProblematic: !comment.isDeleted,
      replies: this.applyAdminCommentPermissions(comment.replies),
    }));
  }

  private isValidId(id: number): boolean {
    return Number.isInteger(id) && id > 0;
  }

  private isValidPostData(title: string, content: string): boolean {
    const cleanTitle = title.trim();
    const cleanContent = content.trim();

    return (
      cleanTitle.length >= 3 &&
      cleanTitle.length <= 200 &&
      cleanContent.length >= 10 &&
      cleanContent.length <= 10000
    );
  }

  private isValidMediaUrl(mediaUrl: string): boolean {
    const cleanMediaUrl = mediaUrl.trim();

    if (!cleanMediaUrl) {
      return true;
    }

    if (cleanMediaUrl.length > 500) {
      return false;
    }

    return (
      cleanMediaUrl.startsWith("http://") ||
      cleanMediaUrl.startsWith("https://") ||
      cleanMediaUrl.startsWith("/uploads/")
    );
  }

  private cleanTags(tags: string[]): string[] {
    return Array.from(
      new Set(
        tags
          .map((tag) => tag.trim().toLowerCase().replace(/^#/, ""))
          .filter(
            (tag) =>
              TAG_NAME_PATTERN.test(tag),
          ),
      ),
    ).slice(0, 10);
  }

  private areTagsValid(tags: string[]): boolean {
    if (!Array.isArray(tags)) {
      return false;
    }

    if (tags.length > 10) {
      return false;
    }

    return tags.every((tag) => {
      const cleanTag = tag.trim().toLowerCase().replace(/^#/, "");

      return (
        TAG_NAME_PATTERN.test(cleanTag)
      );
    });
  }

  async getFeedPosts(
    currentUserId: number,
  ): Promise<Result<PostDto[], PostError>> {
    if (!this.isValidId(currentUserId)) {
      return Result.fail(PostError.AccessDenied);
    }

    const posts = await this.postRepo.getFeedPosts(currentUserId);

    return Result.ok(posts);
  }

  async getExplorePosts(
    limit: number,
    offset: number,
  ): Promise<Result<PostDto[], PostError>> {
    const safeLimit =
      Number.isInteger(limit) && limit > 0 ? Math.min(limit, 100) : 20;

    const safeOffset = Number.isInteger(offset) && offset >= 0 ? offset : 0;

    const posts = await this.postRepo.findExplorePosts(safeLimit, safeOffset);

    return Result.ok(posts);
  }

  async getAllPostsForAdmin(
    limit: number,
    offset: number,
  ): Promise<Result<PostDto[], PostError>> {
    const safeLimit =
      Number.isInteger(limit) && limit > 0 ? Math.min(limit, 100) : 50;

    const safeOffset = Number.isInteger(offset) && offset >= 0 ? offset : 0;

    const posts = await this.postRepo.findAllForAdmin(safeLimit, safeOffset);

    return Result.ok(posts);
  }
}
