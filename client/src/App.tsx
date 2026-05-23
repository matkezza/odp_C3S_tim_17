import { Routes, Route, Navigate } from "react-router-dom";
import { ProtectedRoute } from "./components/protected_route/ProtectedRoute";
import CommunitiesPage from "./pages/communities/CommunitiesPage";
import CommunityDetailsPage from "./pages/communities/CommunityDetailsPage";
import PostDetailsPage from "./pages/posts/PostDetailsPage";
import CreatePostPage from "./pages/posts/CreatePostPage";
import EditPostPage from "./pages/posts/EditPostPage";
import AdminAuditLogsPage from "./pages/admin/AdminAuditLogsPage";

import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import NotFoundPage from "./pages/not_found/NotFoundPage";

import UserDashboard from "./pages/user/UserDashboard";
import AdminDashboard from "./pages/admin/AdminDashboard";
import UsersPage from "./pages/admin/UsersPage";

import CreateCommunityPage from "./pages/communities/CreateCommunityPage";
import EditCommunityPage from "./pages/communities/EditCommunityPage";
import FeedPage from "./pages/posts/FeedPage";

import UserProfilePage from "./pages/user/UserProfilePage";
import UserConnectionsPage from "./pages/user/UserConnectionsPage";

import AdminTagsPage from "./pages/admin/AdminTagsPage";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute requiredRole="user">
            <UserDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/feed"
        element={
          <ProtectedRoute requiredRole="user">
            <FeedPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/users/:id"
        element={
          <ProtectedRoute requiredRole="user">
            <UserProfilePage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/users/:id/followers"
        element={
          <ProtectedRoute requiredRole="user">
            <UserConnectionsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/users/:id/following"
        element={
          <ProtectedRoute requiredRole="user">
            <UserConnectionsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/communities"
        element={
          <ProtectedRoute requiredRole="user">
            <CommunitiesPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/communities/create"
        element={
          <ProtectedRoute requiredRole="user">
            <CreateCommunityPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/communities/:id/edit"
        element={
          <ProtectedRoute requiredRole="user">
            <EditCommunityPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/communities/:id"
        element={
          <ProtectedRoute requiredRole="user">
            <CommunityDetailsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/communities/:communityId/posts/create"
        element={
          <ProtectedRoute requiredRole="user">
            <CreatePostPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/posts/:id/edit"
        element={
          <ProtectedRoute requiredRole="user">
            <EditPostPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/posts/:id"
        element={
          <ProtectedRoute requiredRole="user">
            <PostDetailsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin"
        element={
          <ProtectedRoute requiredRole="admin">
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/audit-logs"
        element={
          <ProtectedRoute requiredRole="admin">
            <AdminAuditLogsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/users"
        element={
          <ProtectedRoute requiredRole="admin">
            <UsersPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/explore"
        element={
          <ProtectedRoute requiredRole="user">
            <FeedPage mode="explore" />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/tags"
        element={
          <ProtectedRoute requiredRole="admin">
            <AdminTagsPage />
          </ProtectedRoute>
        }
      />

      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/404" element={<NotFoundPage />} />
      <Route path="*" element={<Navigate to="/404" replace />} />
    </Routes>
  );
}
