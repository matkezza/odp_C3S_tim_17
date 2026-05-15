import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { Layout } from "../../components/layout/Layout";
import { communityApi } from "../../api_services/communities/CommunityAPIServices";
import type {
  CommunityDetailsDto,
  CommunityMemberDto,
} from "../../models/community/CommunityTypes";

export default function CommunityDetailsPage() {
  const { id } = useParams();
  const communityId = Number(id);
  const navigate = useNavigate();

  const [details, setDetails] = useState<CommunityDetailsDto | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadDetails = async () => {
    if (Number.isNaN(communityId)) return;

    setLoading(true);

    try {
      const res = await communityApi.getById(communityId);

      if (res.success) {
        setDetails(res.data);
      } else {
        setMessage(res.message || "Failed to load community.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetails();
  }, [communityId]);

  const handleDelete = async () => {
    setDeleting(true);

    const res = await communityApi.delete(communityId);

    setDeleting(false);

    if (!res.success) {
      setMessage(res.message || "Failed to delete community.");
      setShowDeleteConfirm(false);
      return;
    }

    navigate("/communities", {
      replace: true,
      state: {
        deletedCommunityId: communityId,
      },
    });
  };

  const handleJoin = async () => {
    const res = await communityApi.join(communityId);
    setMessage(res.message);
    await loadDetails();
  };

  const handleLeave = async () => {
    const res = await communityApi.leave(communityId);
    setMessage(res.message);
    await loadDetails();
  };

  const handleAccept = async (member: CommunityMemberDto) => {
    const res = await communityApi.updateMemberStatus(
      communityId,
      member.userId,
      "active",
    );

    setMessage(res.message);
    await loadDetails();
  };

  const handleReject = async (member: CommunityMemberDto) => {
    const res = await communityApi.updateMemberStatus(
      communityId,
      member.userId,
      "banned",
    );

    setMessage(res.message);
    await loadDetails();
  };

  const handleRemoveMember = async (userId: number) => {
    try {
      const res = await communityApi.removeMember(communityId, userId);
      setMessage(res.message);
      await loadDetails();
    } catch (error) {
      console.error("Failed to remove member:", error);
      setMessage("Failed to remove member.");
    }
  };

  if (loading) {
    return (
      <Layout>
        <p className="text-white/40">Loading community...</p>
      </Layout>
    );
  }

  if (!details) {
    return (
      <Layout>
        <p className="text-white/40">Community not found.</p>
      </Layout>
    );
  }

  const { community, membership, members, isModerator } = details;

  const isActiveMember = membership?.status === "active";
  const isPending = membership?.status === "pending";
  const isNotMember = membership?.communityId === 0 || membership?.userId === 0;

  const pendingMembers = members.filter(
    (member) => member.status === "pending",
  );

  const activeMembers = members.filter((member) => member.status === "active");

  return (
    <>
      <div className="space-y-6">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold text-white">
                {community.name}
              </h1>

              <p className="mt-2 text-sm text-white/40">
                {community.description || "No description."}
              </p>

              <p className="mt-3 text-xs text-white/30">
                Type: {community.type}
              </p>
            </div>

            <div>
              {isNotMember && (
                <button
                  onClick={handleJoin}
                  className="rounded-xl bg-white text-black px-4 py-2 text-sm font-medium"
                >
                  {community.type === "public" ? "Join" : "Request to join"}
                </button>
              )}

              {isPending && (
                <button
                  disabled
                  className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/40"
                >
                  Request pending
                </button>
              )}

              {isActiveMember && !isModerator && (
                <button
                  onClick={handleLeave}
                  className="rounded-xl border border-red-500/30 px-4 py-2 text-sm text-red-300"
                >
                  Leave
                </button>
              )}

              {isModerator && (
                <div className="flex gap-2">
                  <Link
                    to={`/communities/${community.id}/edit`}
                    className="rounded-xl bg-white px-4 py-2 text-sm font-medium text-black"
                  >
                    Edit
                  </Link>

                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(true)}
                    className="rounded-xl border border-red-500/30 px-4 py-2 text-sm text-red-300 hover:bg-red-500/10 cursor-pointer"
                  >
                    Delete
                  </button>

                  <span className="rounded-xl border border-yellow-500/30 px-4 py-2 text-sm text-yellow-300">
                    Moderator
                  </span>

                  {(isActiveMember || isModerator) && (
                    <Link
                      to={`/communities/${community.id}/posts/create`}
                      className="rounded-xl bg-white px-4 py-2 text-sm font-medium text-black ml-2"
                    >
                      Create post
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>

          {community.rules && (
            <div className="mt-6 rounded-xl border border-white/10 p-4">
              <h2 className="text-sm font-medium text-white">Rules</h2>
              <p className="mt-2 text-sm text-white/40">{community.rules}</p>
            </div>
          )}

          {message && <p className="mt-4 text-sm text-white/50">{message}</p>}

          {showDeleteConfirm && (
            <div className="mt-4 rounded-2xl border border-red-500/20 bg-red-500/10 p-4">
              <h3 className="text-sm font-semibold text-red-200">
                Delete community?
              </h3>

              <p className="mt-1 text-sm text-white/50">
                This action cannot be undone. All related community data will be
                removed.
              </p>

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="rounded-xl bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-400 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  {deleting ? "Deleting..." : "Yes, delete"}
                </button>

                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={deleting}
                  className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/60 hover:bg-white/5 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {isModerator && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
            <h2 className="text-lg font-medium text-white">
              Moderator options
            </h2>

            <p className="mt-1 text-sm text-white/40">
              Manage pending join requests.
            </p>

            {pendingMembers.length === 0 && (
              <p className="mt-4 text-sm text-white/30">No pending requests.</p>
            )}

            <div className="mt-4 space-y-3">
              {pendingMembers.map((member) => (
                <div
                  key={member.userId}
                  className="flex items-center justify-between rounded-xl border border-white/10 p-4"
                >
                  <div>
                    <p className="text-sm text-white">User #{member.userId}</p>

                    <p className="text-xs text-white/30">
                      Status: {member.status}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleAccept(member)}
                      className="rounded-lg bg-white px-3 py-1.5 text-xs text-black"
                    >
                      Accept
                    </button>

                    <button
                      onClick={() => handleReject(member)}
                      className="rounded-lg border border-red-500/30 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/10"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
          <h2 className="text-lg font-medium text-white">Members</h2>

          <p className="mt-1 text-sm text-white/40">
            Active members of this community.
          </p>

          <div className="mt-4 space-y-3">
            {activeMembers.length === 0 && (
              <p className="text-sm text-white/30">No active members.</p>
            )}

            {activeMembers.map((member) => (
              <div
                key={member.userId}
                className="flex items-center justify-between rounded-xl border border-white/10 px-4 py-3"
              >
                <div>
                  <p className="text-sm text-white/70">
                    User #{member.userId} — {member.role}
                  </p>

                  <p className="text-xs text-white/30">
                    Status: {member.status}
                  </p>
                </div>

                {isModerator && member.role !== "moderator" && (
                  <button
                    type="button"
                    onClick={() => handleRemoveMember(member.userId)}
                    className="rounded-lg border border-red-500/30 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/10"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
