import { Result } from "../../common/Result";
import { CommentError } from "../../enums/CommentError";
import { PostCommentDto } from "../../DTOs/post/PostDetailsDto";

export interface ICommentService {
  getPostComments(
    postId: number,
    currentUserId: number,
  ): Promise<Result<PostCommentDto[], CommentError>>;

  addComment(
    postId: number,
    authorId: number,
    content: string,
    parentId: number | null,
  ): Promise<Result<number, CommentError>>;

  softDeleteComment(
    commentId: number,
    currentUserId: number,
  ): Promise<Result<boolean, CommentError>>;

  markCommentProblematic(
    commentId: number,
    currentUserId: number,
  ): Promise<Result<boolean, CommentError>>;

  likeComment(
    commentId: number,
    currentUserId: number,
  ): Promise<Result<boolean, CommentError>>;

  unlikeComment(
    commentId: number,
    currentUserId: number,
  ): Promise<Result<boolean, CommentError>>;
}
