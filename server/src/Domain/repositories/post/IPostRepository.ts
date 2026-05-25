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

  findAllForAdmin(limit: number, offset: number): Promise<PostDto[]>;

  postExists(postId: number): Promise<boolean>;

  getPostAuthorId(postId: number): Promise<number>;

  isPostLikedByUser(postId: number, userId: number): Promise<boolean>;

  likePost(postId: number, userId: number): Promise<boolean>;

  unlikePost(postId: number, userId: number): Promise<boolean>;

  tagExists(tagId: number): Promise<boolean>;

  tagsExistByNames(names: string[]): Promise<boolean>;

  isTagOnPost(postId: number, tagId: number): Promise<boolean>;

  addTagToPost(postId: number, tagId: number): Promise<boolean>;

  removeTagFromPost(postId: number, tagId: number): Promise<boolean>;

  canManagePostTags(postId: number, userId: number): Promise<boolean>;
}
