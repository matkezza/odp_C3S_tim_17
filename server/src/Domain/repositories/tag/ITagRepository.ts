import { TagDto } from "../../DTOs/tag/TagDto";

export interface ITagRepository {
  findall(): Promise<TagDto[]>;

  create(name: string): Promise<TagDto | null>;
  deleteById(id: number): Promise<boolean>;
  existsByName(name: string): Promise<boolean>;
}
