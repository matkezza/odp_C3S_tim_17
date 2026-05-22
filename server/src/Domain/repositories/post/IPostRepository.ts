import { PostDto } from "../../DTOs/post/PostDto";
import { CreatePostDto } from "../../DTOs/post/CreatePostDto";
import { UpdatePostDto } from "../../DTOs/post/UpdatePostDto";
import { GetCommunityPostsQueryDto } from "../../DTOs/post/GetCommunityPostsQueryDto";
import { PostDetailsWithAccessDto } from "../../DTOs/post/PostDetailsDto";

export interface IPostRepository {
  createPost(data: CreatePostDto, authorId: number): Promise<number>;

  findByCommunityId(
    communityId: number,
    query: GetCommunityPostsQueryDto,
  ): Promise<PostDto[]>;

  getFeedPosts(currentUserId: number): Promise<PostDto[]>;

  findDetailsById(
    postId: number,
    currentUserId: number,
  ): Promise<PostDetailsWithAccessDto>;

  updatePost(postId: number, data: UpdatePostDto): Promise<boolean>;

  deletePost(postId: number): Promise<boolean>;

  findExplorePosts(limit: number, offset: number): Promise<PostDto[]>;
}
