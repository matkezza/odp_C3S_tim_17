import type { AuthResponse } from "../../types/auth/AuthResponse";

export interface IAuthAPIService {
  login(identifier: string, password: string): Promise<AuthResponse>;

  register(
    username: string,
    fullName: string,
    email: string,
    password: string,
    biography: string,
    role: string,
    profileImage: File | null,
  ): Promise<AuthResponse>;
}
