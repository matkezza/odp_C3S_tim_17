export class UserDashboardStatsDto {
  public constructor(
    public publishedPostsCount: number = 0,
    public joinedCommunitiesCount: number = 0,
  ) {}
}
