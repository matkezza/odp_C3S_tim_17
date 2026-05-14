export enum PostError {
  CommunityNotFound = "COMMUNITY_NOT_FOUND",
  PrivateCommunityAccessDenied = "PRIVATE_COMMUNITY_ACCESS_DENIED",
  InvalidCommunityId = "INVALID_COMMUNITY_ID",
  InvalidPostId = "INVALID_POST_ID",
  PostNotFound = "POST_NOT_FOUND",
  AccessDenied = "ACCESS_DENIED",
  DeleteForbidden = "DELETE_FORBIDDEN",
  DeleteFailed = "DELETE_FAILED",
  InvalidCommentContent = "INVALID_COMMENT_CONTENT",
  InvalidParentComment = "INVALID_PARENT_COMMENT",
  CommentCreateFailed = "COMMENT_CREATE_FAILED",
}