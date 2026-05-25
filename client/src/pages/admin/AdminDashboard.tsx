import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  PageHeader,
  ErrorBox,
  SuccessBox,
  Spinner,
  NodeBadge,
  StatCard,
} from "../../components/ui/UI";
import { useAuth } from "../../hooks/auth/useAuthHook";
import {
  healthApi,
  type DbClusterState,
} from "../../api_services/health/HealthAPIService";

const DB_HEALTH_REFRESH_INTERVAL_MS = 10000;

const normalizeNodeStatus = (status: string) => {
  return status === "offline" ? "unreachable" : status;
};

export default function AdminDashboard() {
  const { user } = useAuth();

  const [clusterState, setClusterState] = useState<DbClusterState | undefined>(undefined);
  const [selectedNode, setSelectedNode] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isFailoverLoading, setIsFailoverLoading] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | undefined>(undefined);

  const failoverCandidates = useMemo(() => {
    if (!clusterState) {
      return [];
    }

    return clusterState.nodes.filter(
      (node) =>
        node.name !== clusterState.activeWriter && node.status !== "offline",
    );
  }, [clusterState]);

  const loadDbState = useCallback(async () => {
    try {
      const response = await healthApi.getDbState();

      if (!response.success) {
        setError(response.message ?? "Failed to load database cluster state");
        return;
      }

      setError("");
      setClusterState(response.data);
      setLastUpdatedAt(new Date());

      setSelectedNode((current) => {
        if (
          current &&
          response.data.nodes.some(
            (node) =>
              node.name === current &&
              node.name !== response.data.activeWriter &&
              node.status !== "offline",
          )
        ) {
          return current;
        }

        return (
          response.data.nodes.find(
            (node) =>
              node.name !== response.data.activeWriter &&
              node.status !== "offline",
          )?.name ?? ""
        );
      });
    } catch {
      setError("Failed to load database cluster state");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const initialTimeoutId = window.setTimeout(() => {
      void loadDbState();
    }, 0);

    const intervalId = window.setInterval(() => {
      void loadDbState();
    }, DB_HEALTH_REFRESH_INTERVAL_MS);

    return () => {
      window.clearTimeout(initialTimeoutId);
      window.clearInterval(intervalId);
    };
  }, [loadDbState]);

  const handleManualRefresh = () => {
    setIsLoading(true);
    void loadDbState();
  };

  const handleFailover = async () => {
    if (!selectedNode) {
      setError("Choose a target database node first");
      return;
    }

    try {
      setIsFailoverLoading(true);
      setError("");
      setSuccess("");

      const response = await healthApi.manualFailover(selectedNode);

      if (!response.success) {
        setClusterState(response.data);
        setError(response.message ?? "Manual failover failed");
        return;
      }

      setClusterState(response.data);
      setLastUpdatedAt(new Date());

      setSelectedNode(
        response.data.nodes.find(
          (node) =>
            node.name !== response.data.activeWriter &&
            node.status !== "offline",
        )?.name ?? "",
      );

      setSuccess(response.message ?? "Manual failover executed");
      setShowConfirmDialog(false);
    } catch {
      setError("Manual failover failed");
    } finally {
      setIsFailoverLoading(false);
    }
  };

  const totalHealthyNodes =
    clusterState?.nodes.filter((node) => node.status === "healthy").length ?? 0;

  const totalDegradedNodes =
    clusterState?.nodes.filter((node) => node.status === "degraded").length ?? 0;

  const totalUnreachableNodes =
    clusterState?.nodes.filter((node) => node.status === "offline").length ?? 0;

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Database health dashboard"
        action={
          user?.role === "admin" && (
            <button
              type="button"
              onClick={handleManualRefresh}
              className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/70 hover:bg-white/5 disabled:opacity-50"
              disabled={isLoading || isFailoverLoading}
            >
              Refresh DB state
            </button>
          )
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          label="Healthy nodes"
          value={totalHealthyNodes}
          sub="Nodes responding normally"
          color="text-emerald-300"
        />

        <StatCard
          label="Degraded nodes"
          value={totalDegradedNodes}
          sub="Nodes responding slowly"
          color="text-yellow-300"
        />

        <StatCard
          label="Unreachable nodes"
          value={totalUnreachableNodes}
          sub="Nodes not reachable"
          color="text-red-300"
        />
      </div>

      <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-6">
        <h2 className="text-lg font-semibold text-white">Admin actions</h2>

        <p className="mt-2 text-sm text-white/45">
          Use the admin menu to manage platform users and monitor the database
          cluster state. The database health data is loaded from the health API
          and automatically refreshed every 10 seconds.
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            to="/admin/users"
            className="inline-flex rounded-xl bg-amber-500 px-4 py-2 text-sm font-medium text-black hover:bg-amber-400"
          >
            Manage users
          </Link>

          <Link
            to="/admin/communities"
            className="inline-flex rounded-xl border border-white/10 px-4 py-2 text-sm font-medium text-white/70 hover:bg-white/5"
          >
            Manage communities
          </Link>

          <Link
            to="/admin/posts"
            className="inline-flex rounded-xl border border-white/10 px-4 py-2 text-sm font-medium text-white/70 hover:bg-white/5"
          >
            Manage posts
          </Link>
        </div>
      </div>

      <div className="mt-8 space-y-6">
        {error && <ErrorBox message={error} />}
        {success && <SuccessBox message={success} />}

        {isLoading ? (
          <div className="rounded-2xl border border-white/10 bg-white/3 p-8 text-center text-white/40">
            <Spinner size={22} />
            <p className="mt-3 text-sm">Loading database cluster...</p>
          </div>
        ) : clusterState ? (
          <>
            <section className="rounded-2xl border border-white/10 bg-white/3 p-6">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.25em] text-white/25">
                    Database cluster
                  </p>

                  <h2 className="mt-1 text-lg font-semibold text-white">
                    Master / Slave health status
                  </h2>

                  <p className="mt-1 text-sm text-white/40">
                    Active writer:{" "}
                    <span className="font-mono text-white/80">
                      {clusterState.activeWriter}
                    </span>
                  </p>

                  <p className="mt-1 text-xs text-white/25">
                    Read mode:{" "}
                    <span className="font-mono">{clusterState.readMode}</span>
                  </p>

                  <p className="mt-1 text-xs text-white/25">
                    Last dashboard refresh:{" "}
                    <span className="font-mono">
                      {lastUpdatedAt
                        ? lastUpdatedAt.toLocaleTimeString()
                        : "not loaded yet"}
                    </span>
                  </p>
                </div>

                {user?.role === "admin" && (
                  <div className="flex flex-wrap items-center gap-3">
                    <select
                      value={selectedNode}
                      onChange={(event) => setSelectedNode(event.target.value)}
                      className="rounded-xl border border-white/10 bg-[#101010] px-3 py-2 text-sm text-white outline-none"
                      disabled={
                        isFailoverLoading || failoverCandidates.length === 0
                      }
                    >
                      {failoverCandidates.length === 0 ? (
                        <option value="">No available target</option>
                      ) : (
                        failoverCandidates.map((node) => (
                          <option key={node.name} value={node.name}>
                            {node.name} ({normalizeNodeStatus(node.status)})
                          </option>
                        ))
                      )}
                    </select>

                    <button
                      type="button"
                      onClick={() => setShowConfirmDialog(true)}
                      disabled={!selectedNode || isFailoverLoading}
                      className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-200 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Run failover
                    </button>
                  </div>
                )}
              </div>

              <div className="overflow-hidden rounded-2xl border border-white/10">
                <table className="w-full text-sm">
                  <thead className="border-b border-white/10 bg-white/3 text-left text-xs uppercase tracking-wider text-white/30">
                    <tr>
                      <th className="px-4 py-3">Node</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Host</th>
                      <th className="px-4 py-3">Last check</th>
                      <th className="px-4 py-3">Successful writes</th>
                      <th className="px-4 py-3">Failed writes</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-white/5">
                    {clusterState.nodes.map((node) => (
                      <tr key={node.name} className="text-white/60">
                        <td className="px-4 py-3 font-mono text-white/80">
                          {node.name}
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={`rounded-lg border px-2.5 py-1 text-xs ${
                              node.role === "writer"
                                ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                                : "border-white/10 bg-white/5 text-white/40"
                            }`}
                          >
                            {node.role}
                          </span>
                        </td>

                        <td className="px-4 py-3">
                          <NodeBadge status={normalizeNodeStatus(node.status)} />
                        </td>

                        <td className="px-4 py-3 font-mono text-xs text-white/40">
                          {node.host}:{node.port}
                        </td>

                        <td className="px-4 py-3 text-xs text-white/35">
                          {new Date(node.lastCheck).toLocaleString()}
                        </td>

                        <td className="px-4 py-3 font-mono text-xs text-white/35">
                          {node.successfulWrites}
                        </td>

                        <td className="px-4 py-3 font-mono text-xs text-white/35">
                          {node.failedWrites}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {showConfirmDialog && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
                <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#101010] p-6 shadow-2xl">
                  <p className="text-xs uppercase tracking-[0.25em] text-red-300/70">
                    Confirm failover
                  </p>

                  <h3 className="mt-2 text-lg font-semibold text-white">
                    Promote {selectedNode}?
                  </h3>

                  <p className="mt-3 text-sm leading-6 text-white/45">
                    This will switch the active writer from{" "}
                    <span className="font-mono text-white/80">
                      {clusterState.activeWriter}
                    </span>{" "}
                    to{" "}
                    <span className="font-mono text-white/80">
                      {selectedNode}
                    </span>
                    . New writes will use the selected node and the action will
                    be written to audit logs.
                  </p>

                  <div className="mt-6 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setShowConfirmDialog(false)}
                      disabled={isFailoverLoading}
                      className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/60 hover:bg-white/5 disabled:opacity-50"
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleFailover()}
                      disabled={isFailoverLoading}
                      className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-200 hover:bg-red-500/20 disabled:opacity-50"
                    >
                      {isFailoverLoading ? "Running..." : "Yes, run failover"}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          <ErrorBox message="Database cluster state is unavailable" />
        )}
      </div>
    </div>
  );
} 