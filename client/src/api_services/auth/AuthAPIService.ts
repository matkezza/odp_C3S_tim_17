import axios from "axios";
import type { AuthResponse } from "../../types/auth/AuthResponse";
import type { IAuthAPIService } from "./IAuthAPIService";

const BASE = `${import.meta.env.VITE_API_URL}/auth`;

const err = (e: unknown, fallback: string): AuthResponse => ({
  success: false,
  message: axios.isAxiosError(e)
    ? ((e.response?.data as { message?: string })?.message ?? fallback)
    : fallback,
});

export const authApi: IAuthAPIService = {
  async login(identifier, password) {
    return axios
      .post<AuthResponse>(`${BASE}/login`, {
        _username: identifier,
        _email: identifier,
        _password: password,
      })
      .then((r) => r.data)
      .catch((e) => err(e, "Login failed"));
  },


  async logout(token) {
    return axios
      .post<{ success: boolean; message?: string }>(
        `${BASE}/logout`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      )
      .then((r) => r.data)
      .catch(() => ({
        success: false,
        message: "Logout audit failed",
      }));
  },

  async register(
    username,
    fullName,
    email,
    password,
    biography,
    role,
    profileImage,
  ) {
    const data = new FormData();

    data.append("_username", username.trim());
    data.append("_fullName", fullName.trim());
    data.append("_email", email.trim());
    data.append("_password", password);
    data.append("_bio", biography.trim());
    data.append("_role", role);

    if (profileImage) {
      data.append("_profileImage", profileImage);
    }

    
    return axios
      .post<AuthResponse>(`${BASE}/register`, data)
      .then((r) => r.data)
      .catch((e) => err(e, "Registration failed"));
  },
};
