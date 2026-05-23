export class UserFollowDto {
  public constructor(
    public id: number = 0,
    public username: string = "",
    public fullName: string = "",
    public profilePicture: string = "",
    public followedAt: string = "",
    public isFollowing: boolean = false,
  ) {}
}
