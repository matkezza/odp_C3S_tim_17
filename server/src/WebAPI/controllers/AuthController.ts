import { Request, Response, Router } from "express";
import { IAuthService } from "../../Domain/services/auth/IAuthService";
import {
  uploadProfileImage,
  getProfileImagePath,
} from "../../Middlewares/upload/ProfileImageUploadMiddleware";
import Jwt from "jsonwebtoken";

export class AuthController {
  private readonly router = Router();

  public constructor(private readonly authService: IAuthService) {
    this.router.post(
      "/auth/register",
      uploadProfileImage,
      this.register.bind(this),
    );

    this.router.post("/auth/login", this.login.bind(this));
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

      if (!identifier || !password) {
        res.status(400).json({
          success: false,
          message: "Email/username and password are required.",
        });
        return;
      }

      console.log("EOOOOOOOOOOO GAAAAAAAAAA");
      const result = await this.authService.login(identifier, password);
      console.log(identifier, password);
      console.log(result);
      if (!result || result.id === 0) {
        res.status(401).json({
          success: false,
          message: "Invalid credentials.",
        });
        return;
      }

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

  private async register(req: Request, res: Response): Promise<void> {
    try {
      // return void res.status(418).json({
      //   success: false,
      //   message: "REGISTER ROUTE HIT - TEST",
      //   body: req.body,
      //   hasFile: Boolean(req.file),
      // });

      console.log("REGISTER ROUTE HIT - TEST");
      const username = this.getBodyString(req, "_username", "username");
      console.log("REGISTER CONTROLLER HIT");
      console.log("REQ BODY:", req.body);
      console.log("REQ FILE:", req.file);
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

      const profilePicture = getProfileImagePath(req);

      if (!username || !fullName || !email || !password) {
        res.status(400).json({
          success: false,
          message: "Username, full name, email and password are required.",
        });
        return;
      }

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

  private createToken(user: { id: number; username: string; role: string }): string {
  return Jwt.sign(
      {
        id: user.id,
        username: user.username,
        role: user.role,
      },
      process.env.JWT_SECRET ?? "",
      {
        expiresIn: "2h",
      }
    );
  }

  public getRouter(): Router {
    return this.router;
  }
}
