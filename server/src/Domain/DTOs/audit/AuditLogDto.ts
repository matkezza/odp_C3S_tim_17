export class AuditLogDto {
  public constructor(
    public id: number,
    public userId: number | null,
    public username: string | null,
    public action: string,
    public entityType: string | null,
    public entityId: number | null,
    public metadata: unknown | null,
    public createdAt: Date,
  ) {}
}