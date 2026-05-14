import { PostDto } from "../../DTOs/post/PostDto";
import { GetCommunityPostsQueryDto } from "../../DTOs/post/GetCommunityPostsQueryDto";
import { PostDetailsWithAccessDto } from "../../DTOs/post/PostDetailsDto";

export interface IPostRepository {
  findByCommunityId(
    communityId: number,
    query: GetCommunityPostsQueryDto,
  ): Promise<PostDto[]>;

  findDetailsById(
    postId: number,
    currentUserId: number,
  ): Promise<PostDetailsWithAccessDto | null>;

  deletePost(postId: number): Promise<boolean>;

  addComment(
    postId: number,
    authorId: number,
    content: string,
    parentId: number | null,
  ): Promise<number>;

  isRootCommentOnPost(commentId: number, postId: number): Promise<boolean>;
}
