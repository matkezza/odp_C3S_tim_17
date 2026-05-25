import { CommunityType } from "../../enums/CommunityType";

export interface CreateCommunityDto {
  name: string;
  description: string | undefined;
  type: CommunityType;
  avatarPicture: string | undefined;
  rules: string | undefined;
}
