import { Request, Response, Router } from "express";
import { IAuthService } from "../../Domain/services/auth/IAuthService";
import { IAuditRepository } from "../../Domain/repositories/audit/IAuditRepository";
import {
  uploadProfileImage,
  getProfileImagePath,
} from "../../Middlewares/upload/ProfileImageUploadMiddleware";
import { authenticate } from "../../Middlewares/authentification/AuthMiddleware";
import Jwt from "jsonwebtoken";
import { validateRegister } from "../validators/auth/validateRegister";
import { validateLogin } from "../validators/auth/validateLogin";

export class AuthController {
  private readonly router = Router();

  public constructor(
    private readonly authService: IAuthService,
    private readonly auditRepository: IAuditRepository,
  ) {
    this.router.post(
      "/auth/register",
      uploadProfileImage,
      this.register.bind(this),
    );

    this.router.post("/auth/login", this.login.bind(this));
    this.router.post("/auth/logout", authenticate, this.logout.bind(this));
  }

  private async login(req: Request, res: Response): Promise<void> {
    try {
      const identifier = this.getBodyString(
        req,
        "_email",
        "email",
        "_username",
        "username",
      );

      const password = this.getBodyString(req, "_password", "password");

      const validation = validateLogin(identifier, password);

      if (!validation.valid) {
        res.status(400).json({
          success: false,
          message: validation.message,
        });
        return;
      }

      const result = await this.authService.login(identifier, password);

      if (!result || result.id === 0) {
        res.status(401).json({
          success: false,
          message: "Invalid credentials.",
        });
        return;
      }

      await this.auditRepository.createLog(
        result.id,
        "LOGIN",
        "auth",
        result.id,
      );

      const token = this.createToken(result);

      res.status(200).json({
        success: true,
        message: "User logged in successfully.",
        data: token,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Internal server error during login.",
      });
    }
  }

  private async logout(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.id;

      if (!userId) {
        res.status(401).json({
          success: false,
          message: "Unauthorized.",
        });
        return;
      }

      const auditCreated = await this.auditRepository.createLog(
        userId,
        "LOGOUT",
        "auth",
        userId,
      );

      if (!auditCreated) {
        res.status(500).json({
          success: false,
          message: "Logout accepted, but audit log failed.",
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: "User logged out successfully.",
      });
    } catch {
      res.status(500).json({
        success: false,
        message: "Internal server error during logout.",
      });
    }
  }

  private async register(req: Request, res: Response): Promise<void> {
    try {
      const username = this.getBodyString(req, "_username", "username");

      const fullName = this.getBodyString(
        req,
        "_fullName",
        "fullName",
        "full_name",
      );

      const email = this.getBodyString(req, "_email", "email");
      const password = this.getBodyString(req, "_password", "password");
      const bio = this.getBodyString(req, "_bio", "bio", "biography");
      const role = this.getBodyString(req, "_role", "role") || "user";

      const validation = validateRegister(username, email, password);

      if (!validation.valid) {
        res.status(400).json({
          success: false,
          message: validation.message,
        });
        return;
      }

      if (!fullName || fullName.length < 2 || fullName.length > 80) {
        res.status(400).json({
          success: false,
          message: "Full name must be 2-80 characters.",
        });
        return;
      }

      if (bio.length > 500) {
        res.status(400).json({
          success: false,
          message: "Bio must be 500 characters or less.",
        });
        return;
      }

      const profilePicture = getProfileImagePath(req);

      const result = await this.authService.register(
        username,
        fullName,
        email,
        password,
        bio,
        role,
        profilePicture,
      );

      if (!result || result.id === 0) {
        res.status(400).json({
          success: false,
          message: "Registration failed.",
        });
        return;
      }

      await this.auditRepository.createLog(
        result.id,
        "REGISTER",
        "user",
        result.id,
      );

      const token = this.createToken(result);

      res.status(201).json({
        success: true,
        message: "User registered successfully.",
        data: token,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: "Internal server error during registration.",
      });
    }
  }

  private getBodyString(req: Request, ...keys: string[]): string {
    for (const key of keys) {
      const value = req.body?.[key];

      if (typeof value === "string" && value.trim() !== "") {
        return value.trim();
      }
    }

    return "";
  }

  private createToken(user: {
    id: number;
    username: string;
    role: string;
    profilePicture?: string;
  }): string {
    return Jwt.sign(
      {
        id: user.id,
        username: user.username,
        role: user.role,
        profilePicture: user.profilePicture ?? "",
      },
      process.env.JWT_SECRET ?? "",
      {
        expiresIn: "2h",
      },
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
