import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { Errors } from "./error-handler";

const JWT_SECRET = process.env.JWT_SECRET;

export interface AuthRequest extends Request {
  user?: any;
}

type Role = "CUSTOMER" | "SELLER" | "ADMIN";

export const requireAuth = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!JWT_SECRET) {
    return next(Errors.internal("JWT_SECRET must be configured before protected endpoints can be used."));
  }
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(Errors.unauthorized("Missing or invalid token"));
  }

  const token = authHeader.split(" ")[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  } catch (error) {
    return next(Errors.unauthorized("Invalid or expired token"));
  }
};

export const requireRoles = (...roles: Role[]) => (req: AuthRequest, _res: Response, next: NextFunction) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(Errors.forbidden("You do not have permission to perform this action"));
  }
  next();
};
