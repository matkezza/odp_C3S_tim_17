import type { AuthUser } from "./AuthUser";

export type AuthContextType = {
  user: AuthUser | undefined;
  token: string | undefined;
  login: (token: string) => void;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
};
