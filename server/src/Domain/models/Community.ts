import { CommunityType }
from "../enums/CommunityType";

export class Community {
    public constructor(
        public id: number = 0,
        public name: string = "",
        public description: string | null = null,
        public type: CommunityType = CommunityType.PUBLIC,
        public avatarPicture: string | null = null,
        public rules: string | null = null,
        public createdAt: Date = new Date()
    ) {}
}