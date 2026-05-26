import axios from "axios";
import { readItem } from "../../helpers/local_storage";
import type { PostDetailsDto, PostDto } from "../../models/posts/PostTypes";

const API_URL = String(import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const BASE = `${API_URL}/posts`;

const authHeader = (): Record<string, string> => {
  const token = readItem("authToken");

  if (!token) {
    return {};
  }

  return { Authorization: `Bearer ${token}` };
};

export interface PostFormData {
  communityId: number;
  title: string;
  content: string;
  mediaUrl: string;
  tags: string[];
  imageFile?: File;
}

type PostUpdateFormData = Omit<PostFormData, "communityId">;

function buildPostFormData(data: PostFormData | PostUpdateFormData): FormData {
  const formData = new FormData();

  if ("communityId" in data) {
    formData.append("communityId", String(data.communityId));
  }

  formData.append("title", data.title);
  formData.append("content", data.content);
  formData.append("mediaUrl", data.mediaUrl);

  data.tags.forEach((tag) => {
    formData.append("tags", tag);
  });

  if (data.imageFile instanceof File) {
    formData.append("_postImage", data.imageFile);
  }

  return formData;
}

export const postApi = {
  async create(data: PostFormData) {
    const response = await axios.post<{
      success: boolean;
      data?: {
        postId: number;
      };
      message?: string;
    }>(BASE, buildPostFormData(data), {
      headers: authHeader(),
    });

    return response.data;
  },

  async update(id: number, data: PostUpdateFormData) {
    const response = await axios.put<{
      success: boolean;
      message?: string;
    }>(`${BASE}/${id}`, buildPostFormData(data), {
      headers: authHeader(),
    });

    return response.data;
  },

  async getByCommunity(communityId: number) {
    const response = await axios.get<{
      success: boolean;
      data: PostDto[];
      message?: string;
    }>(`${BASE}/community/${communityId}`, {
      headers: authHeader(),
    });

    return response.data;
  },

  async getById(id: number) {
    const response = await axios.get<{
      success: boolean;
      data: PostDetailsDto;
      message?: string;
    }>(`${BASE}/${id}`, {
      headers: authHeader(),
    });

    return response.data;
  },

  async getFeed() {
    const response = await axios.get<{
      success: boolean;
      data: PostDto[];
      message?: string;
    }>(`${BASE}/feed`, {
      headers: authHeader(),
    });

    return response.data;
  },

  async getExplore(limit = 20, offset = 0) {
    const response = await axios.get<{
      success: boolean;
      data: PostDto[];
      message?: string;
    }>(`${BASE}/explore?limit=${limit}&offset=${offset}`, {
      headers: authHeader(),
    });

    return response.data;
  },

  async getAllForAdmin(limit = 50, offset = 0) {
    const response = await axios.get<{
      success: boolean;
      data: PostDto[];
      message?: string;
    }>(`${BASE}/all?limit=${limit}&offset=${offset}`, {
      headers: authHeader(),
    });

    return response.data;
  },

  async like(id: number) {
    const response = await axios.post<{
      success: boolean;
      message?: string;
    }>(
      `${BASE}/${id}/like`,
      {},
      {
        headers: authHeader(),
      },
    );

    return response.data;
  },

  async unlike(id: number) {
    const response = await axios.delete<{
      success: boolean;
      message?: string;
    }>(`${BASE}/${id}/like`, {
      headers: authHeader(),
    });

    return response.data;
  },

  async addTag(postId: number, tagId: number) {
    const response = await axios.post<{
      success: boolean;
      message?: string;
    }>(
      `${BASE}/${postId}/tags`,
      {
        tagId,
      },
      {
        headers: authHeader(),
      },
    );

    return response.data;
  },

  async removeTag(postId: number, tagId: number) {
    const response = await axios.delete<{
      success: boolean;
      message?: string;
    }>(`${BASE}/${postId}/tags/${tagId}`, {
      headers: authHeader(),
    });

    return response.data;
  },

  async delete(id: number) {
    const response = await axios.delete<{
      success: boolean;
      data?: boolean;
      message?: string;
    }>(`${BASE}/${id}`, {
      headers: authHeader(),
    });

    return response.data;
  },

  async addComment(postId: number, content: string, parentId?: number) {
    const response = await axios.post<{
      success: boolean;
      data: {
        commentId: number;
      };
      message?: string;
    }>(
      `${BASE}/${postId}/comments`,
      {
        content,
        parentId,
      },
      {
        headers: authHeader(),
      },
    );

    return response.data;
  },
};