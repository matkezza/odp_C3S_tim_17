export enum CommunityError {
  InvalidCommunityName = "INVALID_COMMUNITY_NAME",
  InvalidMemberRole = "INVALID_MEMBER_ROLE",

  CommunityNotFound = "COMMUNITY_NOT_FOUND",
  AlreadyMember = "ALREADY_MEMBER",
  JoinFailed = "JOIN_FAILED",

  NotModerator = "NOT_MODERATOR",
  NotMember = "NOT_MEMBER",
  ModeratorCannotLeave = "MODERATOR_CANNOT_LEAVE",
  LeaveFailed = "LEAVE_FAILED",

  CannotRemoveModerator = "CANNOT_REMOVE_MODERATOR",
  MemberRemoveFailed = "MEMBER_REMOVE_FAILED",

  PrivateCommunityAccessDenied = "PRIVATE_COMMUNITY_ACCESS_DENIED",

  CreateCommunityFailed = "CREATE_COMMUNITY_FAILED",
  AssignModeratorFailed = "ASSIGN_MODERATOR_FAILED",
  UpdateCommunityFailed = "UPDATE_COMMUNITY_FAILED",
  DeleteCommunityFailed = "DELETE_COMMUNITY_FAILED",

  PendingRequestNotFound = "PENDING_REQUEST_NOT_FOUND",
  MemberStatusUpdateFailed = "MEMBER_STATUS_UPDATE_FAILED",
  MemberRoleUpdateFailed = "MEMBER_ROLE_UPDATE_FAILED",

  AuditLogFailed = "AUDIT_LOG_FAILED",

  InvalidCommunityDescription = "INVALID_COMMUNITY_DESCRIPTION",
  InvalidCommunityRules = "INVALID_COMMUNITY_RULES",
  InvalidCommunityAvatar = "INVALID_COMMUNITY_AVATAR",
}
