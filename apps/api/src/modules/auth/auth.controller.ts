import { Request, Response, Router } from "express";
import { AuthService } from "./auth.service";

const router: Router = Router();

function sanitizeAuthError(error: any): { message: string; status: number } {
  const raw = String(error?.message || "");


  if (
    raw.includes("Can't reach database") ||
    raw.includes("database server") ||
    raw.includes("prisma") ||
    raw.includes("ECONNREFUSED") ||
    raw.includes("P1001") ||
    raw.includes("P1002") ||
    raw.includes("5432")
  ) {
    return {
      message: "Server is temporarily unable to reach the database. Please try again shortly.",
      status: 503,
    };
  }

  if (raw === "Email already registered" || error?.code === "P2002" || raw.includes("P2002")) {
    return {
      message: "An account with this email already exists. Please log in with your password.",
      status: 409,
    };
  }

  if (raw === "Invalid credentials") {
    return {
      message: "Invalid email or password",
      status: 401,
    };
  }

  return {
    message: "Authentication request failed. Please check your details or try again later.",
    status: 400,
  };
}

router.post("/signup", async (req: Request, res: Response) => {
  try {
    const result = await AuthService.signup(req.body);
    res.status(201).json(result);
  } catch (error: any) {
    const { message, status } = sanitizeAuthError(error);
    res.status(status).json({ error: message });
  }
});

router.post("/login", async (req: Request, res: Response) => {
  try {
    const result = await AuthService.login(req.body);
    res.status(200).json(result);
  } catch (error: any) {
    const { message, status } = sanitizeAuthError(error);
    res.status(status).json({ error: message });
  }
});

router.post("/google", async (_req: Request, res: Response) => {
  res.status(410).json({ error: "Google sign-in is disabled. Please use your email and password." });
});

router.post("/backend-login", async (req: Request, res: Response) => {
  res.status(403).json({ error: "This sign-in method is disabled." });
});

router.post("/verify-otp", async (req: Request, res: Response) => {
  res.status(403).json({ error: "This sign-in method is disabled." });
});

export default router;
