import { CommunityType } from "../../enums/CommunityType";

export class CommunityDto {
    public constructor(
        public readonly id: number,
        public readonly name: string,
        public readonly description: string | undefined,
        public readonly type: CommunityType,
        public readonly avatarPicture: string | undefined,
        public readonly rules: string | undefined,
        public readonly createdAt: Date
    ) {}
}