import { TagDto } from "../../DTOs/tag/TagDto";

export interface ITagService {
  getAllTags(): Promise<TagDto[]>;
}
