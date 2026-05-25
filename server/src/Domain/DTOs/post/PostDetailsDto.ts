export interface PostTagDto {
  id: number;
  name: string;
}

export interface PostCommentDto {
  id: number;
  postId: number;
  authorId: number;
  authorUsername: string;
  content: string;
  parentId: number | undefined;
  isDeleted: boolean;
  isProblematic: boolean;
  likeCount: number;
  isLiked: boolean;
  canDelete: boolean;
  canMarkProblematic: boolean;
  createdAt: Date;
  canEdit: boolean;
  replies: PostCommentDto[];
}

export interface CommentAccessDto {
  id: number;
  postId: number;
  authorId: number;
  parentId: number | undefined;
  isDeleted: boolean;
  isProblematic: boolean;
}

export interface PostDetailsDto {
  id: number;
  communityId: number;
  communityName: string;
  authorId: number;
  authorUsername: string;
  title: string;
  content: string;
  mediaUrl: string | undefined;
  createdAt: Date;
  updatedAt: Date;
  likeCount: number;
  commentCount: number;
  isLiked: boolean;
  tags: PostTagDto[];
  comments: PostCommentDto[];
  canEdit: boolean;
  canDelete: boolean;
}

export interface PostDetailsWithAccessDto extends PostDetailsDto {
  communityType: "public" | "private";
  currentMemberStatus: "active" | "pending" | "banned" | undefined;
}
