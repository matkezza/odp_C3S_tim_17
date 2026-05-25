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
  likeCount: number;
  isLiked: boolean;
  createdAt: string;
  replies: PostCommentDto[];
  isProblematic: boolean;
  canDelete: boolean;
  canMarkProblematic: boolean;
  canEdit: boolean;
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
  createdAt: string;
  updatedAt: string;
  likeCount: number;
  commentCount: number;
  isLiked?: boolean;
  tags: PostTagDto[];
  comments: PostCommentDto[];
  canEdit: boolean;
  canDelete: boolean;
}

export interface PostDto {
  id: number;
  communityId: number;
  authorId: number;
  authorUsername: string;
  title: string;
  content: string;
  mediaUrl: string | undefined;
  tags: PostTagDto[];
  likeCount: number;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
}
