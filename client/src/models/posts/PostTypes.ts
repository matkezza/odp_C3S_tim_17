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
  createdAt: string;
  replies: PostCommentDto[];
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
  tags: PostTagDto[];
  comments: PostCommentDto[];
  canEdit: boolean;
  canDelete: boolean;
}