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
  createdAt: Date;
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
  createdAt: Date;
  updatedAt: Date;
  likeCount: number;
  commentCount: number;
  tags: PostTagDto[];
  comments: PostCommentDto[];
  canEdit: boolean;
  canDelete: boolean;
}

export interface PostDetailsWithAccessDto extends PostDetailsDto {
  communityType: "public" | "private";
  currentMemberStatus: "active" | "pending" | "banned" | null;
}