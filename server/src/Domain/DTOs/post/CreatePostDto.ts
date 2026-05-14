export interface CreatePostDto {
  communityId: number;
  title: string;
  content: string;
  mediaUrl: string;
  tags: string[];
}