import bcrypt from "bcryptjs";
import { IAuthService } from "../../Domain/services/auth/IAuthService";
import { IUserRepository } from "../../Domain/repositories/users/IUserRepository";
import { AuthUserDto } from "../../Domain/DTOs/auth/AuthUserDto";
import { UserRole } from "../../Domain/enums/UserRole";

export class AuthService implements IAuthService {
  private readonly saltRounds = parseInt(process.env.SALT_ROUNDS ?? "10", 10);

  public constructor(private readonly userRepo: IUserRepository) {}

  async login(identifier: string, password: string): Promise<AuthUserDto> {
    const value = identifier.trim();

    let user = await this.userRepo.findByEmailFromMaster(value);

    if (user.id === 0) {
      user = await this.userRepo.findByUsernameFromMaster(value);
    }

    if (user.id === 0 || user.isActive === 0) {
      return new AuthUserDto();
    }

    const match = await bcrypt
      .compare(password, user.passwordHash)
      .catch(() => false);

    if (!match) {
      return new AuthUserDto();
    }

    return new AuthUserDto(user.id, user.username, user.role);
  }

  async register(
    username: string,
    fullName: string,
    email: string,
    password: string,
    bio: string,
    role: string,
    profilePicture: string,
  ): Promise<AuthUserDto> {
    const normalizedUsername = username.trim();
    const normalizedFullName = fullName.replace(/ {2,}/g, " ").trim();
    const normalizedEmail = email.trim();
    const normalizedBio = bio.trim();

    console.log("AUTH SERVICE REGISTER HIT");
    console.log("REGISTER DATA:", {
      normalizedUsername,
      normalizedFullName,
      normalizedEmail,
      normalizedBio,
      role,
      profilePicture,
    });

    const byName =
      await this.userRepo.findByUsernameFromMaster(normalizedUsername);

    if (byName.id !== 0) {
      return new AuthUserDto();
    }
    console.log("CHECK USERNAME:", byName);

    const byEmail = await this.userRepo.findByEmailFromMaster(normalizedEmail);

    if (byEmail.id !== 0) {
      return new AuthUserDto();
    }
    console.log("CHECK EMAIL:", byEmail);

    const hash = await bcrypt.hash(password, this.saltRounds).catch((err) => {
      console.error("BCRYPT HASH FAILED:", err);
      return "";
    });

    if (!hash) {
      console.log("REGISTRATION FAILED: hash is empty");
      return new AuthUserDto();
    }

    const userRole = role === UserRole.ADMIN ? UserRole.ADMIN : UserRole.USER;

    console.log("TRYING TO CREATE USER:", {
      username: normalizedUsername,
      fullName: normalizedFullName,
      email: normalizedEmail,
      role: userRole,
      bio: normalizedBio,
      profilePicture,
    });

    const created = await this.userRepo.createRegisteredUser({
      username: normalizedUsername,
      fullName: normalizedFullName,
      email: normalizedEmail,
      role: userRole,
      passwordHash: hash,
      bio: normalizedBio,
      profilePicture,
    });

    console.log("CREATED USER RESULT:", created);

    if (created.id === 0) {
      console.log("REGISTRATION FAILED: created user id is 0");
      return new AuthUserDto();
    }

    return new AuthUserDto(created.id, created.username, created.role);
  }
}
