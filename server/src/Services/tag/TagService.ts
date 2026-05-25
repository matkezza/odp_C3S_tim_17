import {
  ITagService,
  TagActionResult,
} from "../../Domain/services/tag/ITagService";
import { ITagRepository } from "../../Domain/repositories/tag/ITagRepository";
import { IAuditRepository } from "../../Domain/repositories/audit/IAuditRepository";
import { TagDto } from "../../Domain/DTOs/tag/TagDto";

const TAG_NAME_PATTERN = /^(?=.*\p{L})[\p{L}\p{N}_-]{2,50}$/u;

export class TagService implements ITagService {
  public constructor(
    private readonly tagRepository: ITagRepository,
    private readonly auditRepository: IAuditRepository,
  ) {}

  async getAllTags(): Promise<TagDto[]> {
    return await this.tagRepository.findall();
  }

  async createTag(name: string, currentUserId: number): Promise<TagActionResult> {
    const normalizedName = name.trim().toLowerCase();

    if (!Number.isInteger(currentUserId) || currentUserId <= 0) {
      return {
        success: false,
        message: "Invalid user id.",
      };
    }

    if (!normalizedName) {
      return {
        success: false,
        message: "Tag name is required.",
      };
    }

    if (!TAG_NAME_PATTERN.test(normalizedName)) {
      return {
        success: false,
        message:
          "Tag must be 2-50 characters, contain at least one letter, and use only letters, numbers, _ or -.",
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

    const auditCreated = await this.auditRepository.createLog(
      currentUserId,
      "CREATE_TAG",
      "tag",
      tag.id,
    );

    if (!auditCreated) {
      return {
        success: false,
        message: "Tag created, but audit log failed.",
      };
    }

    return {
      success: true,
      message: "Tag created successfully.",
      data: tag,
    };
  }

  async deleteTag(id: number, currentUserId: number): Promise<TagActionResult> {
    if (!Number.isInteger(currentUserId) || currentUserId <= 0) {
      return {
        success: false,
        message: "Invalid user id.",
      };
    }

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

    const auditCreated = await this.auditRepository.createLog(
      currentUserId,
      "DELETE_TAG",
      "tag",
      id,
    );

    if (!auditCreated) {
      return {
        success: false,
        message: "Tag deleted, but audit log failed.",
      };
    }

    return {
      success: true,
      message: "Tag deleted successfully.",
    };
  }
}
