export class UserProfileCommentDto {
  public constructor(
    public id: number = 0,
    public postId: number = 0,
    public postTitle: string = "",
    public communityId: number = 0,
    public communityName: string = "",
    public contect: string = "",
    public createdAt: Date = new Date(0),
  ) {}
}
