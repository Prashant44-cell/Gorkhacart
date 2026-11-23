import { OAuth2Client } from "google-auth-library";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import { randomInt, randomBytes } from "node:crypto";
import { z } from "zod";
import prisma from "../../shared/db/client";

const JWT_SECRET = process.env.JWT_SECRET;
const EMAIL_USER = process.env.EMAIL_USER;
const EMAIL_PASS = process.env.EMAIL_PASS;

// Configure nodemailer
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: EMAIL_USER,
    pass: EMAIL_PASS,
  },
});

export class AuthService {
  static async signup(data: any) {
    const { email, password, name } = z.object({
      email: z.string().trim().toLowerCase().email(),
      password: z.string().min(8).max(72).refine(value => Buffer.byteLength(value, "utf8") <= 72, "Password is too long"),
      name: z.string().trim().min(2).max(100),
    }).parse(data);
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) throw new Error("Email already registered");

    const passwordHash = await bcrypt.hash(password, 12);

    try {
      const user = await prisma.user.create({
        data: {
          email,
          passwordHash,
          name,
          role: "CUSTOMER",
          customer: { create: {} },
        },
      });

      return this.generateToken(user);
    } catch (error: any) {
      if (error?.code === "P2002" || String(error?.message).includes("Unique constraint failed")) {
        throw new Error("Email already registered");
      }
      throw error;
    }
  }

  static async google(data: unknown) {
    const { credential, nonce } = z.object({ credential: z.string().min(1).max(16384), nonce: z.string().min(16).max(256) }).parse(data);
    const audience = process.env.GOOGLE_CLIENT_ID;
    if (!audience) throw new Error("Google sign-in is not configured");
    const ticket = await new OAuth2Client(audience).verifyIdToken({ idToken: credential, audience });
    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email || !payload.email_verified || payload.nonce !== nonce) throw new Error("Invalid credentials");
    const email = payload.email.toLowerCase();
    let user = await prisma.user.findUnique({ where: { googleSubject: payload.sub } });
    if (!user) {
      // Do not silently link an unverified password account by email.
      if (await prisma.user.findUnique({ where: { email } })) throw new Error("Email already registered");
      user = await prisma.user.create({ data: {
        email, googleSubject: payload.sub, name: payload.name || "Customer", role: "CUSTOMER",
        passwordHash: await bcrypt.hash(randomBytes(48).toString("base64url"), 12), customer: { create: {} },
      } });
    }
    if (!user.isActive || user.role !== "CUSTOMER") throw new Error("Invalid credentials");
    return this.generateToken(user);
  }

  static async login(data: any) {
    const { email, password } = z.object({
      email: z.string().trim().toLowerCase().email(),
      password: z.string().min(1).max(72).refine(value => Buffer.byteLength(value, "utf8") <= 72, "Password is too long"),
    }).parse(data);
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive || user.role !== "CUSTOMER") {
      throw new Error("Invalid credentials");
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new Error("Invalid credentials");
    }

    return this.generateToken(user);
  }

  static async backendLogin(data: any) {
    const { email, password } = data;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive || user.role !== "ADMIN") {
      throw new Error("Invalid credentials or not an admin");
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new Error("Invalid credentials");
    }

    // Generate OTP
    const otpCode = randomInt(100000, 1000000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await prisma.otp.create({
      data: {
        userId: user.id,
        code: otpCode,
        expiresAt,
      },
    });

    try {
      // Send OTP via email
      await transporter.sendMail({
        from: `"Gorkhacart" <${EMAIL_USER}>`,
        to: email,
        subject: "Backend Access OTP",
        text: `Your OTP for Gorkhacart backend access is: ${otpCode}. It expires in 10 minutes.`,
      });
    } catch (error) {
      console.error("Failed to send email. Ensure EMAIL_USER and EMAIL_PASS are correct.");
      // Just for local dev
      throw new Error("Email delivery unavailable");
    }

    return { message: "OTP sent to email", userId: user.id };
  }

  static async verifyOtp(data: any) {
    const { userId, code } = data;
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.isActive) {
      throw new Error("User not found");
    }

    const otp = await prisma.otp.findFirst({
      where: {
        userId,
        code,
        isUsed: false,
        expiresAt: { gt: new Date() },
      },
    });

    if (!otp) {
      throw new Error("Invalid or expired OTP");
    }

    await prisma.otp.update({
      where: { id: otp.id },
      data: { isUsed: true },
    });

    return this.generateToken(user);
  }

  private static async generateToken(user: any) {
    if (!JWT_SECRET) throw new Error("JWT_SECRET must be configured before authentication can be used.");
    const seller = user.role === "SELLER"
      ? await prisma.seller.findUnique({ where: { userId: user.id } })
      : null;
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, sellerId: seller?.id },
      JWT_SECRET,
      { expiresIn: "7d" }
    );
    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role.toLowerCase(),
        sellerId: seller?.id,
      },
    };
  }
}
