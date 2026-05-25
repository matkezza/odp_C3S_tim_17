import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { PageHeader } from "../../components/ui/UI";
import { auditLogApi } from "../../api_services/audit/AuditLogAPIService";
import type {
  AuditLogDto,
  AuditLogFilters,
} from "../../models/audit/AuditLogTypes";
import type { JsonValue } from "../../types/common/JsonValue";

export default function AdminAuditLogsPage() {
  const [auditLogs, setAuditLogs] = useState<AuditLogDto[]>([]);
  const [filters, setFilters] = useState<AuditLogFilters>({
    action: "",
    userId: "",
    entityType: "",
    dateFrom: "",
    dateTo: "",
  });

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  const [selectedMetadata, setSelectedMetadata] = useState<JsonValue | undefined>(undefined);

  async function loadAuditLogs(currentFilters: AuditLogFilters = filters) {
    try {
      setLoading(true);
      setError("");

      const response = await auditLogApi.getAll(currentFilters);

      if (response.success) {
        setAuditLogs(response.data);
      } else {
        setError(response.message || "Failed to load audit logs.");
      }
    } catch (err) {
      console.error("Failed to load audit logs:", err);
      setError("Failed to load audit logs.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let isMounted = true;

    async function loadInitialAuditLogs() {
      try {
        const response = await auditLogApi.getAll({});

        if (!isMounted) {
          return;
        }

        if (response.success) {
          setAuditLogs(response.data);
          setError("");
        } else {
          setError(response.message || "Failed to load audit logs.");
        }
      } catch (err) {
        if (!isMounted) {
          return;
        }

        console.error("Failed to load audit logs:", err);
        setError("Failed to load audit logs.");
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadInitialAuditLogs();

    return () => {
      isMounted = false;
    };
  }, []);

  function handleInputChange(
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) {
    const { name, value } = event.target;

    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    loadAuditLogs(filters);
  }

  function handleReset() {
    const emptyFilters: AuditLogFilters = {
      action: "",
      userId: "",
      entityType: "",
      dateFrom: "",
      dateTo: "",
    };

    setFilters(emptyFilters);
    loadAuditLogs(emptyFilters);
  }

  function formatDate(value: string) {
    return new Date(value).toLocaleString();
  }

  function formatMetadata(metadata: JsonValue | undefined) {
    if (metadata === undefined) {
      return "No metadata.";
    }

    try {
      return JSON.stringify(metadata, undefined, 2);
    } catch {
      return String(metadata);
    }
  }

  return (
    <div>
      <PageHeader eyebrow="Admin" title="Audit logs" />

      <p className="mt-2 text-sm text-white/35">
        Review important admin and system actions.
      </p>

      <section className="mt-6 rounded-2xl border border-white/10 bg-white/3 p-5">
        <form onSubmit={handleSubmit} className="grid gap-3 md:grid-cols-5">
          <input
            name="action"
            value={filters.action}
            onChange={handleInputChange}
            placeholder="Action"
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none placeholder:text-white/25"
          />

          <input
            name="userId"
            value={filters.userId}
            onChange={handleInputChange}
            placeholder="User ID"
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none placeholder:text-white/25"
          />

          <input
            name="entityType"
            value={filters.entityType}
            onChange={handleInputChange}
            placeholder="Entity type"
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none placeholder:text-white/25"
          />

          <input
            name="dateFrom"
            value={filters.dateFrom}
            onChange={handleInputChange}
            type="date"
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none"
          />

          <input
            name="dateTo"
            value={filters.dateTo}
            onChange={handleInputChange}
            type="date"
            className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none"
          />

          <div className="md:col-span-5 flex gap-2">
            <button
              type="submit"
              className="rounded-xl border border-white/10 bg-white/10 px-4 py-2 text-sm text-white hover:bg-white/15 transition-colors"
            >
              Apply filters
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="rounded-xl border border-white/10 bg-black/30 px-4 py-2 text-sm text-white/60 hover:text-white transition-colors"
            >
              Reset
            </button>
          </div>
        </form>
      </section>

      <section className="mt-5 rounded-2xl border border-white/10 bg-white/3 overflow-hidden">
        {loading && (
          <p className="p-5 text-sm text-white/35">Loading audit logs...</p>
        )}

        {!loading && error && (
          <p className="p-5 text-sm text-red-300">{error}</p>
        )}

        {!loading && !error && auditLogs.length === 0 && (
          <p className="p-5 text-sm text-white/35">No audit logs found.</p>
        )}

        {!loading && !error && auditLogs.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-white/10 bg-black/25">
                <tr className="text-left text-white/40">
                  <th className="px-4 py-3 font-medium">Time</th>
                  <th className="px-4 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                  <th className="px-4 py-3 font-medium">Entity</th>
                  <th className="px-4 py-3 font-medium">Metadata</th>
                </tr>
              </thead>

              <tbody>
                {auditLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="border-b border-white/5 text-white/70"
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      {formatDate(log.createdAt)}
                    </td>

                    <td className="px-4 py-3">
                      {log.username || log.userId || "System"}
                    </td>

                    <td className="px-4 py-3">
                      <span className="rounded-full border border-white/10 bg-white/5 px-2 py-1 text-xs text-white/70">
                        {log.action}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      {log.entityType || "-"}
                      {log.entityId ? ` #${log.entityId}` : ""}
                    </td>

                    <td className="px-4 py-3">
                      {log.metadata ? (
                        <button
                          type="button"
                          onClick={() => setSelectedMetadata(log.metadata)}
                          className="text-xs text-white/60 transition-colors hover:text-white"
                        >
                          Open metadata →
                        </button>
                      ) : (
                        <span className="text-white/25">No metadata</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedMetadata !== undefined && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-white/10 bg-[#0b0b0f] p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="text-lg font-semibold text-white">
                Audit metadata
              </h2>

              <button
                type="button"
                onClick={() => setSelectedMetadata(undefined)}
                className="rounded-xl border border-white/10 px-3 py-1 text-sm text-white/60 transition-colors hover:text-white"
              >
                Close
              </button>
            </div>

            <pre className="max-h-[60vh] overflow-auto rounded-xl border border-white/10 bg-black/40 p-4 text-xs text-white/70">
              {formatMetadata(selectedMetadata)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}