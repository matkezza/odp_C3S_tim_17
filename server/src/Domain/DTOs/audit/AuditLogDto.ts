import type { JsonValue } from "../../types/JsonValue";

export class AuditLogDto {
  public constructor(
    public id: number,
    public userId: number | undefined,
    public username: string | undefined,
    public action: string,
    public entityType: string | undefined,
    public entityId: number | undefined,
    public metadata: JsonValue | undefined,
    public createdAt: Date,
  ) {}
}