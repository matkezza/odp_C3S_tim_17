import { Result } from "../../common/Result";
import { CommentError } from "../../enums/CommentError";
import { UserRole } from "../../enums/UserRole";
import { PostCommentDto } from "../../DTOs/post/PostDetailsDto";

export interface CommentPatchPayload {
  content?: string;
  isProblematic?: boolean;
}

export interface ICommentService {
  getPostComments(
    postId: number,
    currentUserId: number | undefined,
    currentUserRole: UserRole | undefined,
  ): Promise<Result<PostCommentDto[], CommentError>>;

  addComment(
    postId: number,
    authorId: number,
    currentUserRole: UserRole,
    content: string,
    parentId: number | undefined,
  ): Promise<Result<number, CommentError>>;

  softDeleteComment(
    commentId: number,
    currentUserId: number,
    currentUserRole: UserRole,
  ): Promise<Result<boolean, CommentError>>;

  patchComment(
    commentId: number,
    currentUserId: number,
    currentUserRole: UserRole,
    payload: CommentPatchPayload,
  ): Promise<Result<boolean, CommentError>>;

  likeComment(
    commentId: number,
    currentUserId: number,
    currentUserRole: UserRole,
  ): Promise<Result<boolean, CommentError>>;

  
  unlikeComment(
    commentId: number,
    currentUserId: number,
    currentUserRole: UserRole,
  ): Promise<Result<boolean, CommentError>>;
}
