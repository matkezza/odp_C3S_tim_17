import { TagDto } from "../../DTOs/tag/TagDto";

export interface TagActionResult {
  success: boolean;
  message: string;
  data?: TagDto;
}

export interface ITagService {
  getAllTags(): Promise<TagDto[]>;

  createTag(name: string, currentUserId: number): Promise<TagActionResult>;
  deleteTag(id: number, currentUserId: number): Promise<TagActionResult>;
}
