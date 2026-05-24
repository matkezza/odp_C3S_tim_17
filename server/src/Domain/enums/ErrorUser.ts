export enum UserError {
  InvalidUserId = "INVALID_USER_ID",
  UserNotFound = "USER_NOT_FOUND",
  CannotFollowYourself = "CANNOT_FOLLOW_YOURSELF",
  CannotUnfollowYourself = "CANNOT_UNFOLLOW_YOURSELF",
  AlreadyFollowing = "ALREADY_FOLLOWING",
  NotFollowing = "NOT_FOLLOWING",
  FollowFailed = "FOLLOW_FAILED",
  UnfollowFailed = "UNFOLLOW_FAILED",
  AuditLogFailed = "AUDIT_LOG_FAILED",
}
