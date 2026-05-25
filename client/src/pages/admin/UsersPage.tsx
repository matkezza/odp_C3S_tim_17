import { useCallback, useEffect, useState } from "react";
import {
  Empty,
  ErrorBox,
  PageHeader,
  RoleBadge,
  Spinner,
  SuccessBox,
  Table,
  TableHead,
} from "../../components/ui/UI";
import { usersApi } from "../../api_services/users/UsersAPIService";
import type { UserDto, UserRole } from "../../models/user/UserTypes";
import { useAuth } from "../../hooks/auth/useAuthHook";

export default function UsersPage() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState<UserDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingUserId, setSavingUserId] = useState<number | undefined>(undefined);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await usersApi.getAll();

      if (!response.success) {
        setError(response.message ?? "Failed to load users");
        return;
      }

      setUsers(response.data ?? []);
    } catch {
      setError("Failed to load users");
    } finally {
      setLoading(false);
    }
  }, []);

 useEffect(() => {
  const timeoutId = window.setTimeout(() => {
    void loadUsers();
  }, 0);

  return () => {
    window.clearTimeout(timeoutId);
  };
}, [loadUsers]);

  const handleRoleChange = async (userId: number, role: UserRole) => {
    const previousUsers = users;

    try {
      setSavingUserId(userId);
      setError("");
      setSuccess("");

      setUsers((currentUsers) =>
        currentUsers.map((user) =>
          user.id === userId ? { ...user, role } : user,
        ),
      );

      const response = await usersApi.updateRole(userId, role);

      if (!response.success) {
        setUsers(previousUsers);
        setError(response.message ?? "Failed to update user role");
        return;
      }

      setSuccess("User role updated successfully");
    } catch {
      setUsers(previousUsers);
      setError("Failed to update user role");
    } finally {
      setSavingUserId(undefined);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Users"
        action={
          <button
            type="button"
            onClick={loadUsers}
            disabled={loading}
            className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/60 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Refresh
          </button>
        }
      />

      <div className="mb-5 space-y-3">
        {error && <ErrorBox message={error} />}
        {success && <SuccessBox message={success} />}
      </div>

      {loading ? (
        <div className="flex items-center gap-3 text-sm text-white/40">
          <Spinner /> Loading users...
        </div>
      ) : users.length === 0 ? (
        <Empty message="No users found" />
      ) : (
        <Table>
          <TableHead
            columns={[
              "ID",
              "Username",
              "Email",
              "Current role",
              "Change role",
              "Status",
            ]}
          />

          <tbody>
            {users.map((user) => {
              const isCurrentUser = user.id === currentUser?.id;
              const isSaving = savingUserId === user.id;

              return (
                <tr
                  key={user.id}
                  className="border-t border-white/4 transition-colors hover:bg-white/2"
                >
                  <td className="px-5 py-3.5 font-mono text-xs text-white/30">
                    {user.id}
                  </td>

                  <td className="px-5 py-3.5 text-sm text-white/80">
                    @{user.username}

                    {isCurrentUser && (
                      <span className="ml-2 rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-300">
                        you
                      </span>
                    )}
                  </td>

                  <td className="px-5 py-3.5 text-sm text-white/40">
                    {user.email}
                  </td>

                  <td className="px-5 py-3.5">
                    <RoleBadge role={user.role} />
                  </td>

                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <select
                        value={user.role}
                        disabled={isSaving || isCurrentUser}
                        onChange={(event) =>
                          handleRoleChange(
                            user.id,
                            event.target.value as UserRole,
                          )
                        }
                        className="rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-white outline-none hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <option value="user">user</option>
                        <option value="admin">admin</option>
                      </select>

                      {isSaving && <Spinner />}
                    </div>

                    {isCurrentUser && (
                      <p className="mt-1 text-[11px] text-white/25">
                        You cannot demote yourself.
                      </p>
                    )}
                  </td>

                  <td className="px-5 py-3.5 text-xs text-white/30">
                    {user.isActive ? "Active" : "Inactive"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
    </div>
  );
}