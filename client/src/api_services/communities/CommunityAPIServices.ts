import axios from "axios";
import { readItem } from "../../helpers/local_storage";
import type {
  CommunityDto,
  CommunityDetailsDto,
  CommunityRole,
  CommunityStatus,
  CommunityType,
} from "../../models/community/CommunityTypes";

const BASE = import.meta.env.VITE_API_URL + "/communities";

const authHeader = () => {
  const token = readItem("authToken");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export interface CommunityFormData {
  name: string;
  description: string;
  rules: string;
  type: CommunityType;
  avatarPicture: string;
}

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

  async getAllForAdmin() {
    const response = await axios.get<{
      success: boolean;
      data: CommunityDto[];
      message?: string;
    }>(`${BASE}/all`, {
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

  async create(data: CommunityFormData) {
    const response = await axios.post<{
      success: boolean;
      message: string;
      data?: { id?: number; communityId?: number };
    }>(BASE, data, {
      headers: authHeader(),
    });

    return response.data;
  },

  async update(id: number, data: CommunityFormData) {
    const response = await axios.put<{
      success: boolean;
      message: string;
    }>(`${BASE}/${id}`, data, {
      headers: authHeader(),
    });

    return response.data;
  },

  async delete(id: number) {
    const response = await axios.delete<{
      success: boolean;
      message: string;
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
      },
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
    status: CommunityStatus,
  ) {
    const response = await axios.patch<{
      success: boolean;
      message: string;
    }>(
      `${BASE}/${communityId}/members/${userId}/status`,
      { status },
      {
        headers: authHeader(),
      },
    );

    return response.data;
  },

  async updateMemberRole(
    communityId: number,
    userId: number,
    role: CommunityRole,
  ) {
    const response = await axios.patch<{
      success: boolean;
      message: string;
    }>(
      `${BASE}/${communityId}/members/${userId}/role`,
      { role },
      {
        headers: authHeader(),
      },
    );

    return response.data;
  },

  async getMine() {
    const response = await axios.get<{
      success: boolean;
      data: CommunityDto[];
      message?: string;
    }>(`${BASE}/mine`, {
      headers: authHeader(),
    });

    return response.data;
  },

  async removeMember(communityId: number, userId: number) {
    const response = await axios.delete(
      `${BASE}/${communityId}/members/${userId}`,
      {
        headers: authHeader(),
      },
    );

    return response.data;
  },
};
 