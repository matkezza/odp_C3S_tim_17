import { Result } from "../../Domain/common/Result";
import { PostError } from "../../Domain/enums/PostError";
import { PostDto } from "../../Domain/DTOs/post/PostDto";
import { GetCommunityPostsQueryDto } from "../../Domain/DTOs/post/GetCommunityPostsQueryDto";

export interface IPostService {
  getCommunityPosts(
    communityId: number,
    currentUserId: number,
    query: GetCommunityPostsQueryDto,
  ): Promise<Result<PostDto[], PostError>>;
}