import { CommunityType } from "../../enums/CommunityType";

export interface CreateCommunityDto {
  name: string;
  description: string | null;
  type: CommunityType;
  avatarPicture: string | null;
  rules: string | null;
}
