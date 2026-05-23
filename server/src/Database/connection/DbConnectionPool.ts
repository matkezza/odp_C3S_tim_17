import mysql, { Pool, PoolConnection } from "mysql2/promise";
import dotenv from "dotenv";
import { DbNode } from "../../Domain/models/DbNode";
import { NodeStatus } from "../../Domain/enums/NodeStatus";
import {
  HEALTH_CHECK_TIMEOUT,
  HEALTH_CHECK_INTERVAL_MS,
} from "../../Domain/constants/Constants";
import { ILoggerService } from "../../Domain/services/logger/ILoggerService";

dotenv.config();

const DB_NAME = process.env.DB_NAME ?? "project_db";

const masterPool: Pool = mysql.createPool({
  host: process.env.DB_MASTER_HOST ?? "localhost",
  port: parseInt(process.env.DB_MASTER_PORT ?? "3306", 10),
  user: process.env.DB_MASTER_USER ?? "root",
  password: process.env.DB_MASTER_PASSWORD ?? "",
  database: process.env.DB_MASTER_NAME ?? DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  connectTimeout: HEALTH_CHECK_TIMEOUT,
});

const slave1Pool: Pool = mysql.createPool({
  host: process.env.DB_SLAVE1_HOST ?? "localhost",
  port: parseInt(process.env.DB_SLAVE1_PORT ?? "3307", 10),
  user: process.env.DB_SLAVE1_USER ?? "root",
  password: process.env.DB_SLAVE1_PASSWORD ?? "",
  database: process.env.DB_SLAVE1_NAME ?? DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  connectTimeout: HEALTH_CHECK_TIMEOUT,
});

const slave2Pool: Pool = mysql.createPool({
  host: process.env.DB_SLAVE2_HOST ?? "localhost",
  port: parseInt(process.env.DB_SLAVE2_PORT ?? "3308", 10),
  user: process.env.DB_SLAVE2_USER ?? "root",
  password: process.env.DB_SLAVE2_PASSWORD ?? "",
  database: process.env.DB_SLAVE2_NAME ?? DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  connectTimeout: HEALTH_CHECK_TIMEOUT,
});

interface NodeInfo {
  name: string;
  pool: Pool;
  node: DbNode;
}

export interface DbClusterNodeState {
  name: string;
  host: string;
  port: number;
  status: NodeStatus;
  role: "writer" | "reader";
  lastCheck: Date;
  successfulWrites: number;
  failedWrites: number;
}

export interface DbClusterState {
  activeWriter: string;
  readMode: "replica-round-robin" | "writer-only-after-failover";
  nodes: DbClusterNodeState[];
}

export interface FailoverResult {
  success: boolean;
  message: string;
  previousWriter: string;
  activeWriter: string;
  state: DbClusterState;
}

export class DbManager {
  private readonly master: NodeInfo;
  private readonly slaves: NodeInfo[];
  private activeWriter: NodeInfo;
  private slaveRrIndex: number = 0;
  private healthTimer: NodeJS.Timeout | null = null;

  public constructor(private readonly logger: ILoggerService) {
    this.master = {
      name: "master",
      pool: masterPool,
      node: new DbNode(
        "master",
        process.env.DB_MASTER_HOST ?? "localhost",
        parseInt(process.env.DB_MASTER_PORT ?? "3306", 10),
      ),
    };
    this.slaves = [
      {
        name: "slave1",
        pool: slave1Pool,
        node: new DbNode(
          "slave1",
          process.env.DB_SLAVE1_HOST ?? "localhost",
          parseInt(process.env.DB_SLAVE1_PORT ?? "3307", 10),
        ),
      },
      {
        name: "slave2",
        pool: slave2Pool,
        node: new DbNode(
          "slave2",
          process.env.DB_SLAVE2_HOST ?? "localhost",
          parseInt(process.env.DB_SLAVE2_PORT ?? "3308", 10),
        ),
      },
    ];
    this.activeWriter = this.master;
  }

  private getAllNodeInfos(): NodeInfo[] {
    return [this.master, ...this.slaves];
  }

  private findNodeInfo(nodeName: string): NodeInfo | undefined {
    return this.getAllNodeInfos().find((node) => node.name === nodeName);
  }

  private async checkNode(info: NodeInfo): Promise<void> {
    const start = Date.now();
    let conn: PoolConnection | null = null;
    try {
      conn = await info.pool.getConnection();
      await conn.query("SELECT 1");
      const ms = Date.now() - start;
      info.node.status =
        ms > HEALTH_CHECK_TIMEOUT ? NodeStatus.DEGRADED : NodeStatus.HEALTHY;
    } catch (err) {
      info.node.status = NodeStatus.OFFLINE;
      info.node.failedWrites++;
      this.logger.warn("DB", `Node ${info.name} failed health check`);
    } finally {
      if (conn) conn.release();
      info.node.lastCheck = new Date();
    }
  }

  private async promoteNode(info: NodeInfo): Promise<void> {
    if (info.name === "master") {
      return;
    }

    let conn: PoolConnection | null = null;

    try {
      conn = await info.pool.getConnection();

      try {
        await conn.query("STOP REPLICA");
      } catch (err) {
        this.logger.warn(
          "DB",
          `Could not stop replica on ${info.name}; continuing failover`,
        );
      }

      try {
        await conn.query("SET GLOBAL read_only = OFF");
      } catch (err) {
        this.logger.warn(
          "DB",
          `Could not disable read_only on ${info.name}; continuing failover`,
        );
      }

      try {
        await conn.query("SET GLOBAL super_read_only = OFF");
      } catch (err) {
        this.logger.warn(
          "DB",
          `Could not disable super_read_only on ${info.name}; continuing failover`,
        );
      }
    } finally {
      if (conn) {
        conn.release();
      }
    }
  }

  public async runHealthCheck(): Promise<void> {
    await Promise.all(this.getAllNodeInfos().map((n) => this.checkNode(n)));
    this.logger.info(
      "DB",
      this.getAllNodeInfos()
        .map((n) => `${n.name}=${n.node.status}`)
        .join(" | "),
    );
  }

  public async init(): Promise<void> {
    await this.runHealthCheck();
    this.healthTimer = setInterval(
      () => void this.runHealthCheck(),
      HEALTH_CHECK_INTERVAL_MS,
    );
  }

  public async manualFailover(targetNodeName: string): Promise<FailoverResult> {
    const target = this.findNodeInfo(targetNodeName);
    const previousWriter = this.activeWriter.name;

    if (!target) {
      return {
        success: false,
        message: `Database node '${targetNodeName}' does not exist`,
        previousWriter,
        activeWriter: this.activeWriter.name,
        state: this.getClusterState(),
      };
    }

    if (target.name === this.activeWriter.name) {
      return {
        success: false,
        message: `${target.name} is already the active writer`,
        previousWriter,
        activeWriter: this.activeWriter.name,
        state: this.getClusterState(),
      };
    }

    await this.checkNode(target);

    if (target.node.status === NodeStatus.OFFLINE) {
      return {
        success: false,
        message: `${target.name} is offline and cannot be promoted`,
        previousWriter,
        activeWriter: this.activeWriter.name,
        state: this.getClusterState(),
      };
    }

    try {
      await this.promoteNode(target);
      this.activeWriter = target;
      this.slaveRrIndex = 0;
      this.logger.warn(
        "DB",
        `Manual failover executed: ${previousWriter} -> ${target.name}`,
      );

      return {
        success: true,
        message: `Manual failover executed: ${previousWriter} -> ${target.name}`,
        previousWriter,
        activeWriter: this.activeWriter.name,
        state: this.getClusterState(),
      };
    } catch (err) {
      this.logger.error("DB", `Manual failover to ${target.name} failed`, err);

      return {
        success: false,
        message: `Manual failover to ${target.name} failed`,
        previousWriter,
        activeWriter: this.activeWriter.name,
        state: this.getClusterState(),
      };
    }
  }

  /** All writes (INSERT/UPDATE/DELETE) → active writer node */
  public async getWriteConnection(): Promise<{
    conn: PoolConnection;
    nodeName: string;
  } | null> {
    const writer = this.activeWriter;

    if (writer.node.status === NodeStatus.OFFLINE) {
      this.logger.error("DB", `${writer.name} is OFFLINE — write not possible`);
      return null;
    }

    try {
      const conn = await writer.pool.getConnection();
      writer.node.successfulWrites++;
      return { conn, nodeName: writer.name };
    } catch (err) {
      writer.node.status = NodeStatus.OFFLINE;
      writer.node.failedWrites++;
      this.logger.error(
        "DB",
        `Failed to connect to active writer ${writer.name}`,
        err,
      );
      return null;
    }
  }

  /** Reads → slave round-robin while master is writer; after failover reads use active writer to avoid stale replicas */
  public async getReadConnection(): Promise<{
    conn: PoolConnection;
    nodeName: string;
  } | null> {
    if (this.activeWriter.name !== this.master.name) {
      try {
        const conn = await this.activeWriter.pool.getConnection();
        return { conn, nodeName: this.activeWriter.name };
      } catch (err) {
        this.activeWriter.node.status = NodeStatus.OFFLINE;
        this.activeWriter.node.failedWrites++;
        this.logger.error(
          "DB",
          `Failed to connect to active writer ${this.activeWriter.name} for read`,
          err,
        );
        return null;
      }
    }

    const n = this.slaves.length;
    for (let i = 0; i < n; i++) {
      const idx = (this.slaveRrIndex + i) % n;
      const info = this.slaves[idx];
      if (info.node.status === NodeStatus.OFFLINE) continue;
      try {
        const conn = await info.pool.getConnection();
        this.slaveRrIndex = (idx + 1) % n;
        info.node.successfulWrites++;
        return { conn, nodeName: info.name };
      } catch (err) {
        info.node.status = NodeStatus.OFFLINE;
        info.node.failedWrites++;
        this.logger.warn("DB", `Slave ${info.name} unreachable, trying next`);
      }
    }

    this.logger.warn(
      "DB",
      "All slaves offline — falling back to active writer for read",
    );

    try {
      const conn = await this.activeWriter.pool.getConnection();
      return { conn, nodeName: this.activeWriter.name };
    } catch (err) {
      this.activeWriter.node.status = NodeStatus.OFFLINE;
      this.logger.error(
        "DB",
        `Failed to connect to active writer ${this.activeWriter.name} for fallback read`,
        err,
      );
      return null;
    }
  }

  public getNodes(): DbNode[] {
    return this.getAllNodeInfos().map((n) => n.node);
  }
  public getSlaveRrIndex(): number {
    return this.slaveRrIndex;
  }
  public getActiveWriterName(): string {
    return this.activeWriter.name;
  }
  public getFailoverCandidates(): string[] {
    return this.getAllNodeInfos()
      .filter(
        (node) =>
          node.name !== this.activeWriter.name &&
          node.node.status !== NodeStatus.OFFLINE,
      )
      .map((node) => node.name);
  }

  public getClusterState(): DbClusterState {
    return {
      activeWriter: this.activeWriter.name,
      readMode:
        this.activeWriter.name === this.master.name
          ? "replica-round-robin"
          : "writer-only-after-failover",
      nodes: this.getAllNodeInfos().map((info) => ({
        name: info.node.name,
        host: info.node.host,
        port: info.node.port,
        status: info.node.status,
        role: info.name === this.activeWriter.name ? "writer" : "reader",
        lastCheck: info.node.lastCheck,
        successfulWrites: info.node.successfulWrites,
        failedWrites: info.node.failedWrites,
      })),
    };
  }

  public stop(): void {
    if (this.healthTimer) clearInterval(this.healthTimer);
  }
}

class SimpleLogger implements ILoggerService {
  info(context: string, message: string) {
    console.log(`[INFO] ${context}: ${message}`);
  }
  warn(context: string, message: string) {
    console.warn(`[WARN] ${context}: ${message}`);
  }
  error(context: string, message: string, err?: unknown) {
    console.error(`[ERROR] ${context}: ${message}`, err);
  }
  debug(context: string, message: string, err?: unknown) {
    console.debug(`[DEBUG] ${context}: ${message}`);
  }
}

export const dbManager = new DbManager(new SimpleLogger());

export const getWriteConnection = async () => {
  return await dbManager.getWriteConnection();
};

export const getReadConnection = async () => {
  return await dbManager.getReadConnection();
};
