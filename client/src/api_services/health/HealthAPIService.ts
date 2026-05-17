import axios from "axios";
import { readItem } from "../../helpers/local_storage";

const BASE = import.meta.env.VITE_API_URL + "/health";

const authHeader = () => {
  const token = readItem("authToken");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export type DbNodeStatus = "healthy" | "degraded" | "offline";
export type DbNodeRole = "writer" | "reader";
export type DbReadMode = "replica-round-robin" | "writer-only-after-failover";

export interface DbClusterNodeState {
  name: string;
  host: string;
  port: number;
  status: DbNodeStatus;
  role: DbNodeRole;
  lastCheck: string;
  successfulWrites: number;
  failedWrites: number;
}

export interface DbClusterState {
  activeWriter: string;
  readMode: DbReadMode;
  nodes: DbClusterNodeState[];
}

export interface DbClusterResponse {
  success: boolean;
  message?: string;
  data: DbClusterState;
}

export const healthApi = {
  async getDbState() {
    const response = await axios.get<DbClusterResponse>(`${BASE}/db`, {
      headers: authHeader(),
    });

    return response.data;
  },

  async manualFailover(targetNode: string) {
    const response = await axios.post<DbClusterResponse>(
      `${BASE}/failover`,
      { targetNode },
      {
        headers: authHeader(),
      },
    );

    return response.data;
  },
};