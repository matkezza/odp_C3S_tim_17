import type { AuthResponse } from "../../types/auth/AuthResponse";

export interface IAuthAPIService {
  login(identifier: string, password: string): Promise<AuthResponse>;

  logout(token: string): Promise<{ success: boolean; message?: string }>;

  
  register(
    username: string,
    fullName: string,
    email: string,
    password: string,
    biography: string,
    role: string,
    profileImage: File | undefined,
  ): Promise<AuthResponse>;
}
