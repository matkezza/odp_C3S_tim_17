import mysql, { Pool, PoolConnection, RowDataPacket } from "mysql2/promise";
import dotenv from "dotenv";
import { DbNode } from "../../Domain/models/DbNode";
import { NodeStatus } from "../../Domain/enums/NodeStatus";
import {
  HEALTH_CHECK_TIMEOUT,
  HEALTH_CHECK_INTERVAL_MS,
} from "../../Domain/constants/Constants";
import { ILoggerService, type LogDetail } from "../../Domain/services/logger/ILoggerService";

dotenv.config();

const DB_NAME = process.env.DB_NAME ?? "project_db";
const REPLICATION_USER = process.env.DB_REPLICATION_USER ?? "replicator";
const REPLICATION_PASSWORD = process.env.DB_REPLICATION_PASSWORD ?? "repl1234";
const REPLICATION_PORT = parseInt(process.env.DB_REPLICATION_PORT ?? "3306", 10);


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
  replicationHost: string;
}

interface BinaryLogStatusRow extends RowDataPacket {
  File?: string;
  Position?: number | string;
}

interface BinaryLogPosition {
  file: string;
  position: number;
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
  private healthTimer: NodeJS.Timeout | undefined = undefined;
  private isFailoverInProgress: boolean = false;

  public constructor(private readonly logger: ILoggerService) {
    this.master = {
      name: "master",
      pool: masterPool,
      node: new DbNode(
        "master",
        process.env.DB_MASTER_HOST ?? "localhost",
        parseInt(process.env.DB_MASTER_PORT ?? "3306", 10),
      ),
      replicationHost: process.env.DB_MASTER_REPLICATION_HOST ?? "mysql-master",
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
        replicationHost: process.env.DB_SLAVE1_REPLICATION_HOST ?? "mysql-slave1",
      },
      {
        name: "slave2",
        pool: slave2Pool,
        node: new DbNode(
          "slave2",
          process.env.DB_SLAVE2_HOST ?? "localhost",
          parseInt(process.env.DB_SLAVE2_PORT ?? "3308", 10),
        ),
        replicationHost: process.env.DB_SLAVE2_REPLICATION_HOST ?? "mysql-slave2",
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
    let conn: PoolConnection | undefined = undefined;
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

  private async setReadOnly(info: NodeInfo, readOnly: boolean): Promise<void> {
    let conn: PoolConnection | undefined = undefined;

    try {
      conn = await info.pool.getConnection();
      const value = readOnly ? "ON" : "OFF";

      try {
        await conn.query(`SET GLOBAL read_only = ${value}`);
      } catch (err) {
        this.logger.warn(
          "DB",
          `Could not set read_only=${value} on ${info.name}`,
        );
      }

      try {
        await conn.query(`SET GLOBAL super_read_only = ${value}`);
      } catch (err) {
        this.logger.warn(
          "DB",
          `Could not set super_read_only=${value} on ${info.name}`,
        );
      }
    } finally {
      if (conn) {
        conn.release();
      }
    }
  }

  private async ensureReplicationUserOnSource(source: NodeInfo): Promise<void> {
    let conn: PoolConnection | undefined = undefined;

    try {
      conn = await source.pool.getConnection();
      const escapedUser = mysql.escape(REPLICATION_USER);
      const escapedPassword = mysql.escape(REPLICATION_PASSWORD);

      await conn.query(
        `CREATE USER IF NOT EXISTS ${escapedUser}@'%' IDENTIFIED WITH mysql_native_password BY ${escapedPassword}`,
      );
      await conn.query(
        `GRANT REPLICATION SLAVE, REPLICATION CLIENT ON *.* TO ${escapedUser}@'%'`,
      );
      await conn.query("FLUSH PRIVILEGES");
    } finally {
      if (conn) {
        conn.release();
      }
    }
  }

  private async getBinaryLogPosition(source: NodeInfo): Promise<BinaryLogPosition> {
    let conn: PoolConnection | undefined = undefined;

    try {
      conn = await source.pool.getConnection();
      const [rows] = await conn.query<BinaryLogStatusRow[]>("SHOW MASTER STATUS");
      const row = rows[0];

      if (!row || !row.File || row.Position === undefined) {
        throw new Error(
          `${source.name} does not expose binary logs. Check log-bin in my.cnf.`,
        );
      }

      return {
        file: row.File,
        position: Number(row.Position),
      };
    } finally {
      if (conn) {
        conn.release();
      }
    }
  }

  private async stopReplicaIfRunning(info: NodeInfo): Promise<void> {
    let conn: PoolConnection | undefined = undefined;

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
    } finally {
      if (conn) {
        conn.release();
      }
    }
  }

  private async resetReplicaMetadataIfPresent(info: NodeInfo): Promise<void> {
    let conn: PoolConnection | undefined = undefined;

    try {
      conn = await info.pool.getConnection();
      try {
        await conn.query("RESET REPLICA ALL");
      } catch (err) {
        this.logger.warn(
          "DB",
          `Could not reset replica metadata on ${info.name}; continuing`,
        );
      }
    } finally {
      if (conn) {
        conn.release();
      }
    }
  }

  private async promoteNode(info: NodeInfo): Promise<void> {
    await this.stopReplicaIfRunning(info);
    await this.resetReplicaMetadataIfPresent(info);
    await this.setReadOnly(info, false);
    await this.ensureReplicationUserOnSource(info);

    try {
      await this.getBinaryLogPosition(info);
    } catch (err) {
      this.logger.error(
        "DB",
        `${info.name} was promoted, but it cannot be used as a replication source. Enable log-bin on this node and recreate the containers/volumes.`,
        String(err),
      );
      throw err;
    }
  }

  private async reconfigureReplicaToFollow(
    replica: NodeInfo,
    source: NodeInfo,
    sourcePosition: BinaryLogPosition,
  ): Promise<void> {
    let conn: PoolConnection | undefined = undefined;

    try {
      conn = await replica.pool.getConnection();

      try {
        await conn.query("SET GLOBAL super_read_only = OFF");
      } catch (err) {
        this.logger.warn(
          "DB",
          `Could not temporarily disable super_read_only on ${replica.name}`,
        );
      }

      try {
        await conn.query("STOP REPLICA");
      } catch (err) {
        this.logger.warn(
          "DB",
          `Could not stop old replication on ${replica.name}; continuing`,
        );
      }

      try {
        await conn.query("RESET REPLICA ALL");
      } catch (err) {
        this.logger.warn(
          "DB",
          `Could not reset old replication metadata on ${replica.name}; continuing`,
        );
      }

      await conn.query(
        `CHANGE REPLICATION SOURCE TO SOURCE_HOST = ?, SOURCE_PORT = ?, SOURCE_USER = ?, SOURCE_PASSWORD = ?, SOURCE_LOG_FILE = ?, SOURCE_LOG_POS = ?, GET_SOURCE_PUBLIC_KEY = 1`,
        [
          source.replicationHost,
          REPLICATION_PORT,
          REPLICATION_USER,
          REPLICATION_PASSWORD,
          sourcePosition.file,
          sourcePosition.position,
        ],
      );
      await conn.query("START REPLICA");
      await conn.query("SET GLOBAL read_only = ON");
      await conn.query("SET GLOBAL super_read_only = ON");

      this.logger.warn(
        "DB",
        `${replica.name} is now following ${source.name}`,
      );
    } finally {
      if (conn) {
        conn.release();
      }
    }
  }

  private async reconfigureFollowersAfterFailover(source: NodeInfo): Promise<void> {
    const sourcePosition = await this.getBinaryLogPosition(source);
    const followers = this.getAllNodeInfos().filter(
      (node) => node.name !== source.name,
    );

    await Promise.all(
      followers.map(async (replica) => {
        await this.checkNode(replica);

        if (replica.node.status === NodeStatus.OFFLINE) {
          this.logger.warn(
            "DB",
            `${replica.name} is offline and cannot be reconfigured to follow ${source.name}`,
          );
          return;
        }

        try {
          await this.reconfigureReplicaToFollow(replica, source, sourcePosition);
        } catch (err) {
          replica.node.status = NodeStatus.DEGRADED;
          this.logger.error(
            "DB",
            `Could not reconfigure ${replica.name} to follow ${source.name}`,
            String(err),
          );
        }
      }),
    );
  }

  private getReadCandidates(): NodeInfo[] {
    return this.getAllNodeInfos().filter(
      (node) => node.name !== this.activeWriter.name,
    );
  }

  public async runHealthCheck(): Promise<void> {
    await Promise.all(this.getAllNodeInfos().map((n) => this.checkNode(n)));
    await this.ensureActiveWriterAvailable("health check detected offline writer");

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

  private getAutomaticFailoverCandidate(): NodeInfo | undefined {
    return (
      this.getAllNodeInfos().find(
        (node) =>
          node.name !== this.activeWriter.name &&
          node.node.status !== NodeStatus.OFFLINE,
      ) ?? undefined
    );
  }

  private async createSystemAuditLog(
    action: string,
    entityType: string,
    entityId: number | undefined,
  ): Promise<void> {
    let conn: PoolConnection | undefined = undefined;

    try {
      conn = await this.activeWriter.pool.getConnection();
      if (entityId !== undefined) {
        await conn.execute(
          `
          INSERT INTO audit_logs
          (action, entity_type, entity_id, created_at)
          VALUES (?, ?, ?, NOW())
          `,
          [action, entityType, entityId],
        );
      } else {
        await conn.execute(
          `
          INSERT INTO audit_logs
          (action, entity_type, created_at)
          VALUES (?, ?, NOW())
          `,
          [action, entityType],
        );
      }
    } catch (err) {
      this.logger.warn(
        "DB",
        `System audit log '${action}' could not be saved`,
      );
    } finally {
      if (conn) {
        conn.release();
      }
    }
  }

  private async ensureActiveWriterAvailable(reason: string): Promise<boolean> {
    if (this.activeWriter.node.status !== NodeStatus.OFFLINE) {
      return true;
    }

    if (this.isFailoverInProgress) {
      this.logger.warn(
        "DB",
        `Automatic failover already in progress; reason: ${reason}`,
      );
      return false;
    }

    this.isFailoverInProgress = true;
    const previousWriter = this.activeWriter.name;

    try {
      const target = this.getAutomaticFailoverCandidate();

      if (!target) {
        this.logger.error(
          "DB",
          `Automatic failover skipped: no healthy replica is available; reason: ${reason}`,
        );
        return false;
      }

      await this.promoteNode(target);
      this.activeWriter = target;
      this.slaveRrIndex = 0;
      await this.reconfigureFollowersAfterFailover(target);

      this.logger.warn(
        "DB",
        `Automatic failover executed: ${previousWriter} -> ${target.name}; reason: ${reason}`,
      );

      await this.createSystemAuditLog(
        "AUTO_FAILOVER",
        "db_node",
        undefined,
      );

      return true;
    } catch (err) {
      this.logger.error(
        "DB",
        `Automatic failover from ${previousWriter} failed`,
        String(err),
      );
      return false;
    } finally {
      this.isFailoverInProgress = false;
    }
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
      await this.reconfigureFollowersAfterFailover(target);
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
      this.logger.error("DB", `Manual failover to ${target.name} failed`, String(err));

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
  } | undefined> {
    if (this.activeWriter.node.status === NodeStatus.OFFLINE) {
      const recovered = await this.ensureActiveWriterAvailable(
        "write connection requested while active writer is offline",
      );

      if (!recovered) {
        this.logger.error(
          "DB",
          `${this.activeWriter.name} is OFFLINE — write not possible`,
        );
        return undefined;
      }
    }

    const writer = this.activeWriter;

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
        String(err),
      );

      const recovered = await this.ensureActiveWriterAvailable(
        "active writer connection failed during write",
      );

      if (!recovered || this.activeWriter.name === writer.name) {
        return undefined;
      }

      try {
        const conn = await this.activeWriter.pool.getConnection();
        this.activeWriter.node.successfulWrites++;
        return { conn, nodeName: this.activeWriter.name };
      } catch (fallbackErr) {
        this.activeWriter.node.status = NodeStatus.OFFLINE;
        this.activeWriter.node.failedWrites++;
        this.logger.error(
          "DB",
          `Failed to connect to promoted writer ${this.activeWriter.name}`,
          String(fallbackErr),
        );
        return undefined;
      }
    }
  }

  /** Reads use every healthy non-writer node in round-robin; if all readers fail, reads fall back to the active writer. */
  public async getReadConnection(): Promise<{
    conn: PoolConnection;
    nodeName: string;
  } | undefined> {
    const candidates = this.getReadCandidates();
    const n = candidates.length;

    for (let i = 0; i < n; i++) {
      const idx = (this.slaveRrIndex + i) % n;
      const info = candidates[idx];

      if (info.node.status === NodeStatus.OFFLINE) {
        continue;
      }

      try {
        const conn = await info.pool.getConnection();
        this.slaveRrIndex = (idx + 1) % n;
        info.node.successfulWrites++;
        return { conn, nodeName: info.name };
      } catch (err) {
        info.node.status = NodeStatus.OFFLINE;
        info.node.failedWrites++;
        this.logger.warn("DB", `Reader ${info.name} unreachable, trying next`);
      }
    }

    this.logger.warn(
      "DB",
      "All reader nodes offline — falling back to active writer for read",
    );

    try {
      const conn = await this.activeWriter.pool.getConnection();
      return { conn, nodeName: this.activeWriter.name };
    } catch (err) {
      this.activeWriter.node.status = NodeStatus.OFFLINE;
      this.logger.error(
        "DB",
        `Failed to connect to active writer ${this.activeWriter.name} for fallback read`,
        String(err),
      );
      return undefined;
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
        this.getReadCandidates().some((node) => node.node.status !== NodeStatus.OFFLINE)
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
  error(context: string, message: string, err?: LogDetail) {
    console.error(`[ERROR] ${context}: ${message}`, err);
  }
  debug(context: string, message: string, err?: LogDetail) {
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
