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

export const tagApi = {
  async getAll() {
    const response = await axios.get<{
      success: boolean;
      data: TagDto[];
      message?: string;
    }>(BASE, {
      headers: authHeader(),
    });

    return response.data;
  },
};
