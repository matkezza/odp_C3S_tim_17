import { IPostService } from "../../Domain/services/post/IPostService";
import { IPostRepository } from "../../Domain/repositories/post/IPostRepository";
import { ICommunityRepository } from "../../Domain/repositories/community/ICommunityRepository";
import { Result } from "../../Domain/common/Result";
import { PostError } from "../../Domain/enums/PostError";
import { PostDto } from "../../Domain/DTOs/post/PostDto";
import { GetCommunityPostsQueryDto } from "../../Domain/DTOs/post/GetCommunityPostsQueryDto";
import { CommunityType } from "../../Domain/enums/CommunityType";

export class PostService implements IPostService {
  public constructor(
    private readonly postRepo: IPostRepository,
    private readonly communityRepo: ICommunityRepository,
  ) {}

  async getCommunityPosts(
    communityId: number,
    currentUserId: number,
    query: GetCommunityPostsQueryDto,
  ): Promise<Result<PostDto[], PostError>> {
    const community = await this.communityRepo.findById(communityId);

    if (community.id === 0) {
      return Result.fail(PostError.CommunityNotFound);
    }

    if (community.type === CommunityType.PRIVATE) {
      const membership = await this.communityRepo.findMembership(
        communityId,
        currentUserId,
      );

      if (membership.userId === 0 || membership.status !== "active") {
        return Result.fail(PostError.PrivateCommunityAccessDenied);
      }
    }

    const posts = await this.postRepo.findByCommunityId(communityId, query);

    return Result.ok(posts);
  }
}