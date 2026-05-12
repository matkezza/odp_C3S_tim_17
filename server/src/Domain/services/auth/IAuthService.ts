import { AuthUserDto } from "../../DTOs/auth/AuthUserDto";

export interface IAuthService {
  login(identifier: string, password: string): Promise<AuthUserDto>;

  register(
    username: string,
    fullName: string,
    email: string,
    password: string,
    bio: string,
    role: string,
    profilePicture: string,
  ): Promise<AuthUserDto>;
}
