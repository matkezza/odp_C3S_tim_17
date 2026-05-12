export class CommunityMemberDTO{
    constructor(
        public communityId: number,
        public userId: number,
        public role: "moderator"|"member",
        public status: "active"|"banned"|"pending",
        public joinedAt: Date
    ){}
}