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
    parentId: number | undefined,
  ): Promise<number>;

  findCommentById(commentId: number): Promise<CommentAccessDto>;

  isCommentOnPost(commentId: number, postId: number): Promise<boolean>;

  softDeleteComment(commentId: number): Promise<boolean>;

  updateCommentContent(commentId: number, content: string): Promise<boolean>;

  updateCommentProblematicStatus(
    commentId: number,
    isProblematic: boolean,
  ): Promise<boolean>;

  likeComment(commentId: number, userId: number): Promise<boolean>;

  unlikeComment(commentId: number, userId: number): Promise<boolean>;
}
