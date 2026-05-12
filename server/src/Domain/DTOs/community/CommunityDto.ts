import { CommunityType } from "../../enums/CommunityType";

export class CommunityDto {
    public constructor(
        public readonly id: number,
        public readonly name: string,
        public readonly description: string | null,
        public readonly type: CommunityType,
        public readonly avatarPicture: string | null,
        public readonly rules: string | null,
        public readonly createdAt: Date
    ) {}
}