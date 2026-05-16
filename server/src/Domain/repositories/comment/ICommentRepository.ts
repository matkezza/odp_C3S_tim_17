import {
  CommentAccessDto,
  PostCommentDto,
} from "../../DTOs/post/PostDetailsDto";

export interface ICommentRepository {
  findByPostId(
    postId: number,
    currentUserId: number,
    isModerator: boolean,
  ): Promise<PostCommentDto[]>;

  addComment(
    postId: number,
    authorId: number,
    content: string,
    parentId: number | null,
  ): Promise<number>;

  findCommentById(commentId: number): Promise<CommentAccessDto>;

  isRootCommentOnPost(commentId: number, postId: number): Promise<boolean>;

  softDeleteComment(commentId: number): Promise<boolean>;

  markCommentProblematic(commentId: number): Promise<boolean>;

  likeComment(commentId: number, userId: number): Promise<boolean>;

  unlikeComment(commentId: number, userId: number): Promise<boolean>;
}
