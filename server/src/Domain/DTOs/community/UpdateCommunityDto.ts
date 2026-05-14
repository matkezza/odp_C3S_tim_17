import { CommunityType } from "../../enums/CommunityType";

export interface UpdateCommunityDto {
  name: string;
  description: string | null;
  type: CommunityType;
  avatarPicture: string | null;
  rules: string | null;
}
