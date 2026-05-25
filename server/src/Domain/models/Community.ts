import { CommunityType }
from "../enums/CommunityType";

export class Community {
    public constructor(
        public id: number = 0,
        public name: string = "",
        public description: string | undefined = undefined,
        public type: CommunityType = CommunityType.PUBLIC,
        public avatarPicture: string | undefined = undefined,
        public rules: string | undefined = undefined,
        public createdAt: Date = new Date()
    ) {}
}