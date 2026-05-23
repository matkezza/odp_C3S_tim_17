import axios from "axios";
import { readItem } from "../../helpers/local_storage";

const BASE = import.meta.env.VITE_API_URL + "/tags";

const authHeader = () => {
  const token = readItem("authToken");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export interface TagDto {
  id: number;
  name: string;
}

export interface TagResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

const err = <T>(e: unknown, fallback: string): TagResponse<T> => ({
  success: false,
  message: axios.isAxiosError(e)
    ? ((e.response?.data as { message?: string })?.message ?? fallback)
    : fallback,
});

export const tagApi = {
  async getAll() {
    return axios
      .get<TagResponse<TagDto[]>>(BASE, {
        headers: authHeader(),
      })
      .then((r) => r.data)
      .catch((e) => err<TagDto[]>(e, "Failed to load tags"));
  },

  async create(name: string) {
    return axios
      .post<TagResponse<TagDto>>(
        BASE,
        { name },
        {
          headers: authHeader(),
        },
      )
      .then((r) => r.data)
      .catch((e) => err<TagDto>(e, "Failed to create tag"));
  },

  async delete(id: number) {
    return axios
      .delete<TagResponse<void>>(`${BASE}/${id}`, {
        headers: authHeader(),
      })
      .then((r) => r.data)
      .catch((e) => err<void>(e, "Failed to delete tag"));
  },
};
