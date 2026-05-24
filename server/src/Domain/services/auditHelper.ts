
import {getWriteConnection} from "../../Database/connection/DbConnectionPool";

interface AuditData{
    userId?: number;
    action: string;
    metadata?: Record<string, unknown>;
}


export const logAudit= async ({userId,action,metadata}:AuditData): Promise<void>=>{
    try{
        const db = await getWriteConnection();

        if(!db){
            console.error("No database connection available for audit logging");
            return;
        }
        const {conn} = db;
        //neki bezveze komentar
        await conn.execute(`INSERT INTO audits(user_id,action,metadata,created_at) VALUES(?,?,?,NOW())`,
            [userId||null, action, metadata?JSON.stringify(metadata):null,]
        );
        conn.release();
        
    }catch(err){
        console.error("Error occured",err);
    }
}