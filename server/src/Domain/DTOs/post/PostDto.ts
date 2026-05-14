export class PostDto {
  constructor(
    public id: number,
    public communityId: number,
    public authorId: number,
    public authorUsername: string,
    public title: string,
    public content: string,
    public mediaUrl: string,
    public likeCount: number,
    public commentCount: number,
    public createdAt: Date,
    public updatedAt: Date,
  ) {}
}