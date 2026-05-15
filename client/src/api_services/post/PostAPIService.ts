import axios from "axios";
import { readItem } from "../../helpers/local_storage";
import type { PostDetailsDto, PostDto } from "../../models/posts/PostTypes";

const BASE = import.meta.env.VITE_API_URL + "/posts";

const authHeader = () => {
  const token = readItem("authToken");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export interface PostFormData {
  communityId: number;
  title: string;
  content: string;
  mediaUrl: string;
  tags: string[];
}

export const postApi = {
  async create(data: PostFormData) {
    const response = await axios.post<{
      success: boolean;
      data?: {
        postId: number;
      };
      message?: string;
    }>(BASE, data, {
      headers: authHeader(),
    });

    return response.data;
  },

  async update(id: number, data: Omit<PostFormData, "communityId">) {
    const response = await axios.put<{
      success: boolean;
      message?: string;
    }>(`${BASE}/${id}`, data, {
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

  async addComment(postId: number, content: string, parentId: number | null) {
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
  async deleteComment(postId: number, commentId: number) {
    const response = await axios.delete<{
      success: boolean;
      data?: boolean;
      message?: string;
    }>(`${BASE}/${postId}/comments/${commentId}`, {
      headers: authHeader(),
    });

    return response.data;
  },

  async markCommentProblematic(postId: number, commentId: number) {
    const response = await axios.patch<{
      success: boolean;
      data?: boolean;
      message?: string;
    }>(
      `${BASE}/${postId}/comments/${commentId}/problematic`,
      {},
      {
        headers: authHeader(),
      },
    );

    return response.data;
  },
};
