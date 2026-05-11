import axios from "axios";
import { readItem } from "../../helpers/local_storage";
import type {
  CommunityDto,
  CommunityDetailsDto,
  CommunityStatus,
} from "../../models/community/CommunityTypes";

const BASE = import.meta.env.VITE_API_URL + "/communities";

const authHeader = () => {
  const token = readItem("authToken");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const communityApi = {
  async getAll() {
    const response = await axios.get<{
      success: boolean;
      data: CommunityDto[];
      message?: string;
    }>(BASE, {
      headers: authHeader(),
    });

    return response.data;
  },

  async getById(id: number) {
    const response = await axios.get<{
      success: boolean;
      data: CommunityDetailsDto;
      message?: string;
    }>(`${BASE}/${id}`, {
      headers: authHeader(),
    });

    return response.data;
  },

  async join(id: number) {
    const response = await axios.post<{
      success: boolean;
      message: string;
    }>(
      `${BASE}/${id}/join`,
      {},
      {
        headers: authHeader(),
      }
    );

    return response.data;
  },

  async leave(id: number) {
    const response = await axios.delete<{
      success: boolean;
      message: string;
    }>(`${BASE}/${id}/leave`, {
      headers: authHeader(),
    });

    return response.data;
  },

  async updateMemberStatus(
    communityId: number,
    userId: number,
    status: CommunityStatus
  ) {
    const response = await axios.patch<{
      success: boolean;
      message: string;
    }>(
      `${BASE}/${communityId}/members/${userId}/status`,
      { status },
      {
        headers: authHeader(),
      }
    );

    return response.data;
  },
};