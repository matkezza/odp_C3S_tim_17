export class PostCommentDto {
  public constructor(
    public id: number,
    public postId: number,
    public authorId: number,
    public authorUsername: string,
    public content: string,
    public parentId: number,
    public createdAt: Date,
  ) {}
}