import type { UserDto, UserRole } from "../../models/user/UserTypes";

export type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data?: T;
};

export interface IUsersAPIService {
  getAll(): Promise<ApiResponse<UserDto[]>>;
  getById(id: number): Promise<ApiResponse<UserDto>>;
  updateRole(id: number, role: UserRole): Promise<ApiResponse<void>>;
  deactivate(id: number): Promise<ApiResponse<void>>;
}