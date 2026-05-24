import axios from "axios";
import type {
  IUsersAPIService,
  ApiResponse,
  UserProfileDto,
  UserFollowDto,
  UserDashboardStatsDto,
  UserProfileCommentDto,
  UpdateProfileData,
} from "./IUsersAPIService";
import type { UserDto, UserRole } from "../../models/user/UserTypes";
import { readItem } from "../../helpers/local_storage";
import type { PostDto } from "../../models/posts/PostTypes";

const BASE = import.meta.env.VITE_API_URL + "/users";

const authHeader = () => {
  const token = readItem("authToken");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const err = <T>(e: unknown, fallback: string): ApiResponse<T> => ({
  success: false,
  message: axios.isAxiosError(e)
    ? ((e.response?.data as { message?: string })?.message ?? fallback)
    : fallback,
});

export const usersApi: IUsersAPIService = {
  async getAll() {
    return axios
      .get<ApiResponse<UserDto[]>>(`${BASE}/all`, {
        headers: authHeader(),
      })
      .then((r) => r.data)
      .catch((e) => err(e, "Failed to load users"));
  },

  async getById(id: number) {
    return axios
      .get<ApiResponse<UserDto>>(`${BASE}/admin/${id}`, {
        headers: authHeader(),
      })
      .then((r) => r.data)
      .catch((e) => err(e, "Failed to load user"));
  },

  async getDashboardStats() {
    return axios
      .get<ApiResponse<UserDashboardStatsDto>>(`${BASE}/me/dashboard-stats`, {
        headers: authHeader(),
      })
      .then((r) => r.data)
      .catch((e) => err(e, "Failed to load dashboard statistics"));
  },

  async getProfile(id: number) {
    return axios
      .get<ApiResponse<UserProfileDto>>(`${BASE}/${id}/profile`, {
        headers: authHeader(),
      })
      .then((r) => r.data)
      .catch((e) => err(e, "Failed to load user profile"));
  },

  async getFollowers(id: number) {
    return axios
      .get<ApiResponse<UserFollowDto[]>>(`${BASE}/${id}/followers`, {
        headers: authHeader(),
      })
      .then((r) => r.data)
      .catch((e) => err(e, "Failed to load followers"));
  },

  async getFollowing(id: number) {
    return axios
      .get<ApiResponse<UserFollowDto[]>>(`${BASE}/${id}/following`, {
        headers: authHeader(),
      })
      .then((r) => r.data)
      .catch((e) => err(e, "Failed to load following"));
  },

  async search(username: string) {
    const query = encodeURIComponent(username.trim());

    return axios
      .get<ApiResponse<UserFollowDto[]>>(`${BASE}/search?q=${query}`, {
        headers: authHeader(),
      })
      .then((r) => r.data)
      .catch((e) => err(e, "Failed to search users"));
  },

  async follow(id: number) {
    return axios
      .post<ApiResponse<void>>(
        `${BASE}/${id}/follow`,
        {},
        {
          headers: authHeader(),
        },
      )
      .then((r) => r.data)
      .catch((e) => err(e, "Failed to follow user"));
  },

  async unfollow(id: number) {
    return axios
      .delete<ApiResponse<void>>(`${BASE}/${id}/follow`, {
        headers: authHeader(),
      })
      .then((r) => r.data)
      .catch((e) => err(e, "Failed to unfollow user"));
  },

  async updateRole(id: number, role: UserRole) {
    return axios
      .put<ApiResponse<void>>(
        `${BASE}/${id}/role`,
        { role },
        {
          headers: authHeader(),
        },
      )
      .then((r) => r.data)
      .catch((e) => err(e, "Failed to update user role"));
  },

  async deactivate(id: number) {
    return axios
      .patch<ApiResponse<void>>(
        `${BASE}/${id}/deactivate`,
        {},
        {
          headers: authHeader(),
        },
      )
      .then((r) => r.data)
      .catch((e) => err(e, "Failed to deactivate user"));
  },

  async getUserPosts(id: number) {
    return axios
      .get<ApiResponse<PostDto[]>>(`${BASE}/${id}/posts`, {
        headers: authHeader(),
      })
      .then((r) => r.data)
      .catch((e) => err(e, "Failed to load user posts"));
  },

  async getUserComments(id: number) {
    return axios
      .get<ApiResponse<UserProfileCommentDto[]>>(`${BASE}/${id}/comments`, {
        headers: authHeader(),
      })
      .then((r) => r.data)
      .catch((e) => err(e, "Failed to load user comments"));
  },

  async updateOwnProfile(data: UpdateProfileData) {
    return axios
      .put<ApiResponse<void>>(`${BASE}/me/profile`, data, {
        headers: authHeader(),
      })
      .then((r) => r.data)
      .catch((e) => err(e, "Failed to update profile"));
  },

  async removeFollower(followerId: number) {
    return axios
      .delete<ApiResponse<void>>(`${BASE}/me/followers/${followerId}`, {
        headers: authHeader(),
      })
      .then((r) => r.data)
      .catch((e) => err(e, "Failed to remove follower"));
  },
};
