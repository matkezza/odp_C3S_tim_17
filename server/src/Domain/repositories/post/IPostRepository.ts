import { PostDto } from "../../DTOs/post/PostDto";
import { CreatePostDto } from "../../DTOs/post/CreatePostDto";
import { UpdatePostDto } from "../../DTOs/post/UpdatePostDto";
import { GetCommunityPostsQueryDto } from "../../DTOs/post/GetCommunityPostsQueryDto";
import {
  CommentAccessDto,
  PostDetailsWithAccessDto,
} from "../../DTOs/post/PostDetailsDto";

export interface IPostRepository {
  createPost(data: CreatePostDto, authorId: number): Promise<number>;

  findByCommunityId(
    communityId: number,
    query: GetCommunityPostsQueryDto,
  ): Promise<PostDto[]>;

  findDetailsById(
    postId: number,
    currentUserId: number,
  ): Promise<PostDetailsWithAccessDto | null>;

  updatePost(postId: number, data: UpdatePostDto): Promise<boolean>;

  deletePost(postId: number): Promise<boolean>;

  addComment(
    postId: number,
    authorId: number,
    content: string,
    parentId: number | null,
  ): Promise<number>;

  findCommentById(commentId: number): Promise<CommentAccessDto | null>;

  isRootCommentOnPost(commentId: number, postId: number): Promise<boolean>;

  softDeleteComment(commentId: number): Promise<boolean>;

  markCommentProblematic(commentId: number): Promise<boolean>;

}
