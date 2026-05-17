export class UserProfileDto {
  public constructor(
    public id: number = 0,
    public username: string = "",
    public fullName: string = "",
    public email: string = "",
    public bio: string = "",
    public profilePicture: string = "",
    public followersCount: number = 0,
    public followingCount: number = 0,
    public isFollowing: boolean = false,
    public isOwnProfile: boolean = false,
  ) {}
}
