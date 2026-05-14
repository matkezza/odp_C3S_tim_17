export interface IAuditRepository {
  createLog(
    userId: number,
    action: string,
    entityType: string,
    entityId: number,
  ): Promise<boolean>;
}
