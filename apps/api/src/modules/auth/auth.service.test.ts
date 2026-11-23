import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => { process.env.JWT_SECRET = "test-only-api-secret"; return ({
  findUnique: vi.fn(), create: vi.fn(), verifyIdToken: vi.fn(),
}); });
vi.mock("../../shared/db/client", () => ({ default: { user: { findUnique: mocks.findUnique, create: mocks.create } } }));
vi.mock("google-auth-library", () => ({ OAuth2Client: class { verifyIdToken = mocks.verifyIdToken; } }));
import { AuthService } from "./auth.service";
beforeEach(() => {
  vi.clearAllMocks();
  process.env.GOOGLE_CLIENT_ID = "test-client";
});
const identity = { sub: "google-a", email: "a@example.com", email_verified: true, nonce: "test-nonce-at-least-16", name: "Customer A" };
describe("Google identity verification", () => {
  it("creates distinct customers for distinct verified Google subjects", async () => {
    mocks.findUnique.mockResolvedValue(null);
    mocks.create.mockImplementation(async ({ data }) => ({ ...data, id: "user-" + data.googleSubject, isActive: true }));
    mocks.verifyIdToken.mockResolvedValue({ getPayload: () => identity });
    // Both the verified identity and returned account must be consistent.
    await AuthService.google({ credential: "signed-token", nonce: identity.nonce });
    expect(mocks.create).toHaveBeenCalledWith({ data: expect.objectContaining({ googleSubject: "google-a", role: "CUSTOMER", customer: { create: {} } }) });
    mocks.verifyIdToken.mockResolvedValue({ getPayload: () => ({ ...identity, sub: "google-b", email: "b@example.com" }) });
    await AuthService.google({ credential: "signed-token-b", nonce: identity.nonce });
    expect(mocks.create.mock.calls[1][0].data.googleSubject).toBe("google-b");
    expect(mocks.create.mock.calls[0][0].data.passwordHash).not.toBe(mocks.create.mock.calls[1][0].data.passwordHash);
  });
  it("reuses the existing subject without creating a duplicate", async () => {
    mocks.verifyIdToken.mockResolvedValue({ getPayload: () => identity });
    mocks.findUnique.mockResolvedValue({ id: "existing-a", role: "CUSTOMER", isActive: true, email: identity.email, name: identity.name });
    await AuthService.google({ credential: "signed-token", nonce: identity.nonce }).catch(() => {});
    expect(mocks.findUnique).toHaveBeenCalledWith({ where: { googleSubject: "google-a" } });
    expect(mocks.create).not.toHaveBeenCalled();
  });
  it("rejects an incorrect nonce or unverified email", async () => {
    mocks.verifyIdToken.mockResolvedValue({ getPayload: () => ({ ...identity, nonce: "wrong" }) });
    await expect(AuthService.google({ credential: "signed-token", nonce: identity.nonce })).rejects.toThrow("Invalid credentials");
    mocks.verifyIdToken.mockResolvedValue({ getPayload: () => ({ ...identity, email_verified: false }) });
    await expect(AuthService.google({ credential: "signed-token", nonce: identity.nonce })).rejects.toThrow("Invalid credentials");
    expect(mocks.create).not.toHaveBeenCalled();
  });
  it("does not silently take over a password account with the same email", async () => {
    mocks.verifyIdToken.mockResolvedValue({ getPayload: () => identity });
    mocks.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: "password-account" });
    await expect(AuthService.google({ credential: "signed-token", nonce: identity.nonce })).rejects.toThrow("Email already registered");
    expect(mocks.create).not.toHaveBeenCalled();
  });
  it.each(["ADMIN", "SELLER"])("rejects %s accounts at customer login", async role => {
    mocks.findUnique.mockResolvedValue({ role, isActive: true });
    await expect(AuthService.login({ email: identity.email, password: "any-password" })).rejects.toThrow("Invalid credentials");
  });
});
