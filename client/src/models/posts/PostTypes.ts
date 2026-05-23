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
  parentId: number | null;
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
  mediaUrl: string | null;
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
  mediaUrl: string | null;
  tags: PostTagDto[];
  likeCount: number;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
}
