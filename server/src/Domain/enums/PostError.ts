export enum PostError {
  CommunityNotFound = "COMMUNITY_NOT_FOUND",
  PrivateCommunityAccessDenied = "PRIVATE_COMMUNITY_ACCESS_DENIED",
  InvalidCommunityId = "INVALID_COMMUNITY_ID",

  InvalidPostId = "INVALID_POST_ID",
  InvalidPostData = "INVALID_POST_DATA",
  InvalidPostTags = "INVALID_POST_TAGS",
  PostNotFound = "POST_NOT_FOUND",
  AccessDenied = "ACCESS_DENIED",

  NotCommunityMember = "NOT_COMMUNITY_MEMBER",
  UpdateForbidden = "UPDATE_FORBIDDEN",
  DeleteForbidden = "DELETE_FORBIDDEN",

  CreateFailed = "CREATE_FAILED",
  UpdateFailed = "UPDATE_FAILED",
  DeleteFailed = "DELETE_FAILED",
  AuditLogFailed = "AUDIT_LOG_FAILED",

  InvalidCommentContent = "INVALID_COMMENT_CONTENT",
  InvalidParentComment = "INVALID_PARENT_COMMENT",
  CommentCreateFailed = "COMMENT_CREATE_FAILED",
  CommentNotFound = "COMMENT_NOT_FOUND",
  CommentDeleteForbidden = "COMMENT_DELETE_FORBIDDEN",
  CommentDeleteFailed = "COMMENT_DELETE_FAILED",
  CommentMarkForbidden = "COMMENT_MARK_FORBIDDEN",
  CommentMarkFailed = "COMMENT_MARK_FAILED",
}
