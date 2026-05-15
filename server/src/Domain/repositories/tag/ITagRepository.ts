import { TagDto } from "../../DTOs/tag/TagDto";

export interface ITagRepository {
  findall(): Promise<TagDto[]>;
}
