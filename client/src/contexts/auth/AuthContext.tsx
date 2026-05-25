import React, { createContext, useState, type ReactNode } from "react";
import { jwtDecode } from "jwt-decode";
import type { AuthContextType } from "../../types/auth/AuthContext";
import type { AuthUser } from "../../types/auth/AuthUser";
import type { JwtTokenClaims } from "../../types/auth/JwtTokenClaims";
import { authApi } from "../../api_services/auth/AuthAPIService";

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const KEY = "authToken";

const decode = (token: string): JwtTokenClaims | undefined => {
  try {
    const d = jwtDecode<JwtTokenClaims>(token);
    return d?.id ? d : undefined;
  } catch {
    return undefined;
  }
};


const expired = (token: string): boolean => {
  try {
    const d = jwtDecode<{ exp?: number }>(token);
    return !d?.exp || d.exp < Date.now() / 1000;
  } catch {
    return true;
  }
};

const getInitialAuth = () => {
  const saved = localStorage.getItem(KEY);

  if (saved && !expired(saved)) {
    const claims = decode(saved);
    if (claims) {
      return {
        token: saved,
        user: {
          id: claims.id,
          username: claims.username,
          role: claims.role,
          profilePicture: claims.profilePicture,
        } as AuthUser,
      };
    }
  }

  if (saved) localStorage.removeItem(KEY);

  return { token: undefined, user: undefined };
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const initial = getInitialAuth();

  const [token, setToken] = useState<string | undefined>(initial.token);
  const [user, setUser] = useState<AuthUser | undefined>(initial.user);
  const [isLoading] = useState(false);

  const login = (t: string) => {
    const claims = decode(t);
    if (!claims || expired(t)) return;

    setToken(t);
    setUser({
      id: claims.id,
      username: claims.username,
      role: claims.role,
      profilePicture: claims.profilePicture,
    });
    localStorage.setItem(KEY, t);
  };

  const logout = () => {
    const tokenForAudit = token;

    setToken(undefined);
    setUser(undefined);
    localStorage.removeItem(KEY);

    if (tokenForAudit) {
      void authApi.logout(tokenForAudit);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isAuthenticated: !!user && !!token, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;