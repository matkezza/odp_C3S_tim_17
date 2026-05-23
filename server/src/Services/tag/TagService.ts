import {
  ITagService,
  TagActionResult,
} from "../../Domain/services/tag/ITagService";
import { ITagRepository } from "../../Domain/repositories/tag/ITagRepository";
import { TagDto } from "../../Domain/DTOs/tag/TagDto";

export class TagService implements ITagService {
  public constructor(private readonly tagRepository: ITagRepository) {}

  async getAllTags(): Promise<TagDto[]> {
    return await this.tagRepository.findall();
  }

  async createTag(name: string): Promise<TagActionResult> {
    const normalizedName = name.trim().toLowerCase();

    if (!normalizedName) {
      return {
        success: false,
        message: "Tag name is required.",
      };
    }

    if (normalizedName.length > 50) {
      return {
        success: false,
        message: "Tag name must be 50 characters or less.",
      };
    }

    const exists = await this.tagRepository.existsByName(normalizedName);

    if (exists) {
      return {
        success: false,
        message: "Tag name must be unique.",
      };
    }

    const tag = await this.tagRepository.create(normalizedName);

    if (!tag) {
      return {
        success: false,
        message: "Failed to create tag.",
      };
    }

    return {
      success: true,
      message: "Tag created successfully.",
      data: tag,
    };
  }

  async deleteTag(id: number): Promise<TagActionResult> {
    if (!Number.isInteger(id) || id <= 0) {
      return {
        success: false,
        message: "Invalid tag id.",
      };
    }

    const deleted = await this.tagRepository.deleteById(id);

    if (!deleted) {
      return {
        success: false,
        message: "Tag not found.",
      };
    }

    return {
      success: true,
      message: "Tag deleted successfully.",
    };
  }
}
