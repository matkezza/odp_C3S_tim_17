import { ITagService } from "../../Domain/services/tag/ITagService";
import { ITagRepository } from "../../Domain/repositories/tag/ITagRepository";
import { TagDto } from "../../Domain/DTOs/tag/TagDto";

export class TagService implements ITagService {
  public constructor(private readonly tagRepository: ITagRepository) {}

  async getAllTags(): Promise<TagDto[]> {
    return await this.tagRepository.findall();
  }
}
