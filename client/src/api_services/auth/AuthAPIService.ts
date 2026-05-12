import axios from "axios";
import type { AuthResponse } from "../../types/auth/AuthResponse";
import type { IAuthAPIService } from "./IAuthAPIService";

const API_URL = String(import.meta.env.VITE_API_URL).replace(/\/$/, "");
const BASE = `${API_URL}/auth`;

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

    console.log("REGISTER FORMDATA:");
    for (const [key, value] of data.entries()) {
      console.log(key, value);
    }

    return axios
      .post<AuthResponse>(`${BASE}/register`, data)
      .then((r) => r.data)
      .catch((e) => err(e, "Registration failed"));
  },
};
