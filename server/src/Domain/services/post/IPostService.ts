import { Result } from "../../common/Result";
import { PostError } from "../../enums/PostError";
import { PostDto } from "../../DTOs/post/PostDto";
import { CreatePostDto } from "../../DTOs/post/CreatePostDto";
import { UpdatePostDto } from "../../DTOs/post/UpdatePostDto";
import { GetCommunityPostsQueryDto } from "../../DTOs/post/GetCommunityPostsQueryDto";
import { PostDetailsDto } from "../../DTOs/post/PostDetailsDto";

export interface IPostService {
  createPost(
    data: CreatePostDto,
    authorId: number,
  ): Promise<Result<number, PostError>>;

  getCommunityPosts(
    communityId: number,
    currentUserId: number,
    query: GetCommunityPostsQueryDto,
  ): Promise<Result<PostDto[], PostError>>;

  getPostDetails(
    postId: number,
    currentUserId: number,
  ): Promise<Result<PostDetailsDto, PostError>>;

  updatePost(
    postId: number,
    data: UpdatePostDto,
    currentUserId: number,
  ): Promise<Result<boolean, PostError>>;

  deletePost(
    postId: number,
    currentUserId: number,
  ): Promise<Result<boolean, PostError>>;

  addComment(
    postId: number,
    authorId: number,
    content: string,
    parentId: number | null,
  ): Promise<Result<number, PostError>>;

  softDeleteComment(
    postId: number,
    commentId: number,
    currentUserId: number,
  ): Promise<Result<boolean, PostError>>;

  markCommentProblematic(
    postId: number,
    commentId: number,
    currentUserId: number,
  ): Promise<Result<boolean, PostError>>;
}
