import { Result } from "../../common/Result";
import { PostError } from "../../enums/PostError";
import { PostDto } from "../../DTOs/post/PostDto";
import { GetCommunityPostsQueryDto } from "../../DTOs/post/GetCommunityPostsQueryDto";
import { PostDetailsDto } from "../../DTOs/post/PostDetailsDto";

export interface IPostService {
  getCommunityPosts(
    communityId: number,
    currentUserId: number,
    query: GetCommunityPostsQueryDto,
  ): Promise<Result<PostDto[], PostError>>;

  getPostDetails(
    postId: number,
    currentUserId: number,
  ): Promise<Result<PostDetailsDto, PostError>>;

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

}