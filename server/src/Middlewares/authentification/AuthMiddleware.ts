import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { JwtPayload } from "../../Domain/types/JwtPayload";
import { UserRole } from "../../Domain/enums/UserRole";

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

function decodeToken(header: string | undefined): JwtPayload | null {
  if (!header?.startsWith("Bearer ")) {
    return null;
  }

  const token = header.slice(7);

  try {
    return jwt.verify(token, process.env.JWT_SECRET ?? "") as JwtPayload;
  } catch {
    return null;
  }
}

export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const decoded = decodeToken(req.headers.authorization);

  if (!decoded) {
    res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
    return;
  }

  req.user = {
    id: decoded.id,
    username: decoded.username,
    role: decoded.role as UserRole,
  };

  next();
};

export const optionalAuthenticate = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  const decoded = decodeToken(req.headers.authorization);

  if (decoded) {
    req.user = {
      id: decoded.id,
      username: decoded.username,
      role: decoded.role as UserRole,
    };
  }

  next();
};

export const authorize = (...roles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    if (!roles.includes(req.user.role as UserRole)) {
      res.status(403).json({
        success: false,
        message: "Forbidden",
      });
      return;
    }

    next();
  };
};