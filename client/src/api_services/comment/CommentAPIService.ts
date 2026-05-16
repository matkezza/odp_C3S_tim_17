import axios from "axios";
import { readItem } from "../../helpers/local_storage";
import type { PostCommentDto } from "../../models/posts/PostTypes";

const BASE = import.meta.env.VITE_API_URL + "/comments";

const authHeader = () => {
  const token = readItem("authToken");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const commentApi = {
  async getByPost(postId: number) {
    const response = await axios.get<{
      success: boolean;
      data: PostCommentDto[];
      message?: string;
    }>(`${BASE}/post/${postId}`, {
      headers: authHeader(),
    });

    return response.data;
  },

  async add(postId: number, content: string, parentId: number | null) {
    const response = await axios.post<{
      success: boolean;
      data: {
        commentId: number;
      };
      message?: string;
    }>(
      BASE,
      {
        postId,
        content,
        parentId,
      },
      {
        headers: authHeader(),
      },
    );

    return response.data;
  },

  async delete(commentId: number) {
    const response = await axios.delete<{
      success: boolean;
      data?: boolean;
      message?: string;
    }>(`${BASE}/${commentId}`, {
      headers: authHeader(),
    });

    return response.data;
  },

  async patch(
    commentId: number,
    payload: { content?: string; isProblematic?: boolean },
  ) {
    const response = await axios.patch<{
      success: boolean;
      data?: boolean;
      message?: string;
    }>(`${BASE}/${commentId}`, payload, {
      headers: authHeader(),
    });

    return response.data;
  },

  async updateContent(commentId: number, content: string) {
    return commentApi.patch(commentId, { content });
  },

  async markProblematic(commentId: number) {
    return commentApi.patch(commentId, { isProblematic: true });
  },

  async unmarkProblematic(commentId: number) {
    return commentApi.patch(commentId, { isProblematic: false });
  },
  async like(commentId: number) {
    const response = await axios.post<{
      success: boolean;
      data?: boolean;
      message?: string;
    }>(
      `${BASE}/${commentId}/like`,
      {},
      {
        headers: authHeader(),
      },
    );

    return response.data;
  },

  async unlike(commentId: number) {
    const response = await axios.delete<{
      success: boolean;
      data?: boolean;
      message?: string;
    }>(`${BASE}/${commentId}/like`, {
      headers: authHeader(),
    });

    return response.data;
  },
};
