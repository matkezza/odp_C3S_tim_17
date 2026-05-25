export class AuditLogDto {
  public constructor(
    public id: number,
    public userId: number | undefined,
    public username: string | undefined,
    public action: string,
    public entityType: string | undefined,
    public entityId: number | undefined,
    public metadata: any | undefined,
    public createdAt: Date,
  ) {}
}