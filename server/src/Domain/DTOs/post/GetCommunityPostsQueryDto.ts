export type PostSortBy =
  | "createdAt"
  | "title"
  | "likes"
  | "comments";

export type SortDirection = "asc" | "desc";

export interface GetCommunityPostsQueryDto {
  search: string;
  authorId: number;
  sortBy: PostSortBy;
  sortDirection: SortDirection;
  page: number;
  pageSize: number;
}