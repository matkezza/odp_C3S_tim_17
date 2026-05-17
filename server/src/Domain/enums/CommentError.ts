export enum CommentError {
  InvalidPostId = "INVALID_POST_ID",
  PostNotFound = "POST_NOT_FOUND",
  AccessDenied = "ACCESS_DENIED",

  InvalidCommentId = "INVALID_COMMENT_ID",
  InvalidCommentContent = "INVALID_COMMENT_CONTENT",
  InvalidParentComment = "INVALID_PARENT_COMMENT",
  CommentCreateFailed = "COMMENT_CREATE_FAILED",
  CommentNotFound = "COMMENT_NOT_FOUND",
  CommentDeleteForbidden = "COMMENT_DELETE_FORBIDDEN",
  CommentDeleteFailed = "COMMENT_DELETE_FAILED",
  CommentMarkForbidden = "COMMENT_MARK_FORBIDDEN",
  CommentMarkFailed = "COMMENT_MARK_FAILED",
  CommentLikeFailed = "COMMENT_LIKE_FAILED",
  CommentUnlikeFailed = "COMMENT_UNLIKE_FAILED",
  InvalidCommentPatch = "INVALID_COMMENT_PATCH",
  CommentEditForbidden = "COMMENT_EDIT_FORBIDDEN",
  CommentUpdateFailed = "COMMENT_UPDATE_FAILED",

  AuditLogFailed = "AUDIT_LOG_FAILED",
}
