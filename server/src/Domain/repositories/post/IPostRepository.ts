import { PostDto } from "../../DTOs/post/PostDto";
import { GetCommunityPostsQueryDto } from "../../DTOs/post/GetCommunityPostsQueryDto";

export interface IPostRepository {
  findByCommunityId(
    communityId: number,
    query: GetCommunityPostsQueryDto,
  ): Promise<PostDto[]>;
}