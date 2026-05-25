import { Result } from "../../common/Result";
import { PostError } from "../../enums/PostError";
import { PostDto } from "../../DTOs/post/PostDto";
import { CreatePostDto } from "../../DTOs/post/CreatePostDto";
import { UpdatePostDto } from "../../DTOs/post/UpdatePostDto";
import { GetCommunityPostsQueryDto } from "../../DTOs/post/GetCommunityPostsQueryDto";
import { PostDetailsDto } from "../../DTOs/post/PostDetailsDto";
import { UserRole } from "../../enums/UserRole";
import { PostActionError } from "../../enums/PostActionError";

export interface IPostService {
  createPost(
    data: CreatePostDto,
    authorId: number,
    currentUserRole: UserRole,
  ): Promise<Result<number, PostError>>;

  getFeedPosts(currentUserId: number): Promise<Result<PostDto[], PostError>>;

  likePost(
    postId: number,
    currentUserId: number,
  ): Promise<Result<boolean, PostActionError>>;

  unlikePost(
    postId: number,
    currentUserId: number,
  ): Promise<Result<boolean, PostActionError>>;

  addTagToPost(
    postId: number,
    tagId: number,
    currentUserId: number,
    currentUserRole: UserRole,
  ): Promise<Result<boolean, PostActionError>>;

  removeTagFromPost(
    postId: number,
    tagId: number,
    currentUserId: number,
    currentUserRole: UserRole,
  ): Promise<Result<boolean, PostActionError>>;

  getCommunityPosts(
    communityId: number,
    currentUserId: number | undefined,
    currentUserRole: UserRole | undefined,
    query: GetCommunityPostsQueryDto,
  ): Promise<Result<PostDto[], PostError>>;

  
  getPostDetails(
    postId: number,
    currentUserId: number | undefined,
    currentUserRole: UserRole | undefined,
  ): Promise<Result<PostDetailsDto, PostError>>;

  updatePost(
    postId: number,
    data: UpdatePostDto,
    currentUserId: number,
    currentUserRole: UserRole,
  ): Promise<Result<boolean, PostError>>;

  deletePost(
    postId: number,
    currentUserId: number,
    currentUserRole: UserRole,
  ): Promise<Result<boolean, PostError>>;

  getExplorePosts(
    limit: number,
    offset: number,
  ): Promise<Result<PostDto[], PostError>>;

  getAllPostsForAdmin(
    limit: number,
    offset: number,
  ): Promise<Result<PostDto[], PostError>>;
}
