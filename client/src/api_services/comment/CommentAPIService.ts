import axios from "axios";
import { readItem } from "../../helpers/local_storage";
import type { PostCommentDto } from "../../models/posts/PostTypes";

const BASE = import.meta.env.VITE_API_URL + "/comments";

const authHeader = () => {
  const token = readItem("authToken");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export interface CommentApiResponse<T = boolean> {
  success: boolean;
  data?: T;
  message?: string;
}


const getErrorMessage = (error: Error, fallback: string) => {
  if (!axios.isAxiosError(error)) {
    return fallback;
  }

  const responseData = error.response?.data as { message?: string } | undefined;
  return responseData?.message ?? fallback;
};

const fail = <T>(error: Error, fallback: string): CommentApiResponse<T> => ({
  success: false,
  message: getErrorMessage(error, fallback),
});

export const commentApi = {
  async getByPost(postId: number): Promise<CommentApiResponse<PostCommentDto[]>> {
    try {
      const response = await axios.get<CommentApiResponse<PostCommentDto[]>>(
        `${BASE}/post/${postId}`,
        {
          headers: authHeader(),
        },
      );

      return response.data;
    } catch (error) {
      return fail<PostCommentDto[]>(error as Error, "Failed to load comments");
    }
  },

  async add(
    postId: number,
    content: string,
    parentId?: number,
  ): Promise<CommentApiResponse<{ commentId: number }>> {
    try {
      const response = await axios.post<CommentApiResponse<{ commentId: number }>>(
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
    } catch (error) {
      return fail<{ commentId: number }>(error as Error, "Failed to add comment");
    }
  },

  async delete(commentId: number): Promise<CommentApiResponse<boolean>> {
    try {
      const response = await axios.delete<CommentApiResponse<boolean>>(
        `${BASE}/${commentId}`,
        {
          headers: authHeader(),
        },
      );

      return response.data;
    } catch (error) {
      return fail<boolean>(error as Error, "Failed to delete comment");
    }
  },

  async patch(
    commentId: number,
    payload: { content?: string; isProblematic?: boolean },
  ): Promise<CommentApiResponse<boolean>> {
    try {
      const response = await axios.patch<CommentApiResponse<boolean>>(
        `${BASE}/${commentId}`,
        payload,
        {
          headers: authHeader(),
        },
      );

      return response.data;
    } catch (error) {
      return fail<boolean>(error as Error, "Failed to update comment");
    }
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

  async like(commentId: number): Promise<CommentApiResponse<boolean>> {
    try {
      const response = await axios.post<CommentApiResponse<boolean>>(
        `${BASE}/${commentId}/like`,
        {},
        {
          headers: authHeader(),
        },
      );

      return response.data;
    } catch (error) {
      return fail<boolean>(error as Error, "Failed to like comment");
    }
  },

  async unlike(commentId: number): Promise<CommentApiResponse<boolean>> {
    try {
      const response = await axios.delete<CommentApiResponse<boolean>>(
        `${BASE}/${commentId}/like`,
        {
          headers: authHeader(),
        },
      );

      return response.data;
    } catch (error) {
      return fail<boolean>(error as Error, "Failed to remove comment like");
    }
  },
};
