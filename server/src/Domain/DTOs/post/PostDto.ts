export interface PostTagDto {
  id: number;
  name: string;
}

export class PostDto {
  public constructor(
    public id: number,
    public communityId: number,
    public authorId: number,
    public authorUsername: string,
    public title: string,
    public content: string,
    public mediaUrl: string | undefined,
    public tags: PostTagDto[],
    public likeCount: number,
    public commentCount: number,
    public createdAt: Date,
    public updatedAt: Date,
  ) {}
}