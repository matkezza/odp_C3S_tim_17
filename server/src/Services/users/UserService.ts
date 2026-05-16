import { IUserService } from "../../Domain/services/users/IUserService";
import { IUserRepository } from "../../Domain/repositories/users/IUserRepository";
import { IAuditRepository } from "../../Domain/repositories/audit/IAuditRepository";
import { UserDto } from "../../Domain/DTOs/users/UserDto";
import { UserRole } from "../../Domain/enums/UserRole";

export class UserService implements IUserService {
  public constructor(
    private readonly userRepo: IUserRepository,
    private readonly auditRepo: IAuditRepository,
  ) {}

  async getAll(): Promise<UserDto[]> {
    const users = await this.userRepo.findAll();

    return users.map(
      (user) =>
        new UserDto(
          user.id,
          user.username,
          user.email,
          user.role,
          user.isActive,
        ),
    );
  }

  async getById(id: number): Promise<UserDto | null> {
    const user = await this.userRepo.findById(id);

    if (user.id === 0) {
      return null;
    }

    return new UserDto(
      user.id,
      user.username,
      user.email,
      user.role,
      user.isActive,
    );
  }

  async updateRole(
    id: number,
    role: UserRole,
    changedByUserId: number,
  ): Promise<boolean> {
    const user = await this.userRepo.findById(id);

    if (user.id === 0) {
      return false;
    }

    const updated = await this.userRepo.updateRole(id, role);

    if (!updated) {
      return false;
    }

    return this.auditRepo.createLog(
      changedByUserId,
      `CHANGE_USER_ROLE_TO_${role.toUpperCase()}`,
      "user",
      id,
    );
  }

  async deactivate(id: number): Promise<boolean> {
    return this.userRepo.deactivate(id);
  }
}