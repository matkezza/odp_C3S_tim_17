import { UserDto } from "../../DTOs/users/UserDto";
import { UserRole } from "../../enums/UserRole";
import { Result } from "../../common/Result";
import { UserError } from "../../enums/ErrorUser";

export interface IUserService {
  getAll(): Promise<UserDto[]>;
  getById(id: number): Promise<UserDto | null>;

  updateRole(
    id: number,
    role: UserRole,
    changedByUserId: number,
  ): Promise<boolean>;

  deactivate(id: number): Promise<boolean>;

  followUser(
    currentUserId: number,
    targetUserId: number,
  ): Promise<Result<boolean, UserError>>;

  unfollowUser(
    currentUserId: number,
    targetUserId: number,
  ): Promise<Result<boolean, UserError>>;
}
