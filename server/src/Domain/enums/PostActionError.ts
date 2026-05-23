export enum PostActionError {
  InvalidId = "INVALID_ID",
  PostNotFound = "POST_NOT_FOUND",
  TagNotFound = "TAG_NOT_FOUND",
  AlreadyLiked = "ALREADY_LIKED",
  NotLiked = "NOT_LIKED",
  AlreadyTagged = "ALREADY_TAGGED",
  TagNotOnPost = "TAG_NOT_ON_POST",
  Forbidden = "FORBIDDEN",
  LikeFailed = "LIKE_FAILED",
  UnlikeFailed = "UNLIKE_FAILED",
  AddTagFailed = "ADD_TAG_FAILED",
  RemoveTagFailed = "REMOVE_TAG_FAILED",
}
