import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Layout } from "../../components/layout/Layout";
import { communityApi } from "../../api_services/communities/CommunityAPIServices";
import type {
  CommunityDetailsDto,
  CommunityMemberDto,
} from "../../models/community/CommunityTypes";

export default function CommunityDetailsPage() {
  const { id } = useParams();
  const communityId = Number(id);

  const [details, setDetails] = useState<CommunityDetailsDto | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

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

                  <span className="rounded-xl border border-yellow-500/30 px-4 py-2 text-sm text-yellow-300">
                    Moderator
                  </span>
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
                      className="rounded-lg border border-red-500/30 px-3 py-1.5 text-xs text-red-300"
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

          <div className="mt-4 space-y-2">
            {members
              .filter((member) => member.status === "active")
              .map((member) => (
                <div
                  key={member.userId}
                  className="rounded-xl border border-white/10 px-4 py-3 text-sm text-white/50"
                >
                  User #{member.userId} — {member.role}
                </div>
              ))}
          </div>
        </div>
      </div>
    </>
  );
}
