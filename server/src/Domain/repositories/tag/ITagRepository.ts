import { TagDto } from "../../DTOs/tag/TagDto";

export interface ITagRepository {
  findall(): Promise<TagDto[]>;

  create(name: string): Promise<TagDto | undefined>;
  deleteById(id: number): Promise<boolean>;
  existsByName(name: string): Promise<boolean>;
}
