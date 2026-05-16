export type UserRole = "user" | "admin";

export type UserDto = {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  isActive: number;
};