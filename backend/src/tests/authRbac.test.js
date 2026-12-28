import { afterEach, beforeAll, describe, expect, jest, test } from "@jest/globals";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import {
  registerUser,
  verifyUserEmail,
  loginUser,
  refreshUserToken,
  logoutUser,
} from "../services/auth.service.js";
import { registerSchema, loginSchema } from "../validators/auth.validator.js";
import { updateProfileSchema } from "../validators/user.validator.js";
import { protect, authorize } from "../middleware/auth.middleware.js";
import { getProfile } from "../controllers/user.controller.js";
import { hashToken, generateRefreshToken } from "../utils/token.utils.js";

describe("Step 2: Authentication & Role-Based Access Control", () => {
  beforeAll(() => {
    process.env.JWT_ACCESS_SECRET = "test_access_secret_key_that_is_over_32_chars";
    process.env.JWT_REFRESH_SECRET = "test_refresh_secret_key_that_is_over_32_chars";
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("student and instructor registration are supported, public admin signup is rejected", async () => {
    jest.replaceProperty(process, "env", { ...process.env, SMTP_HOST: "" });
    expect(
      registerSchema.safeParse({
        name: "Admin Hacker",
        email: "hacker@example.com",
        password: "StrongPassword1",
        role: "admin",
      }).success
    ).toBe(false);

    expect(
      registerSchema.safeParse({
        name: "Inst Hacker",
        email: "inst@example.com",
        password: "StrongPassword1",
        role: "instructor",
      }).success
    ).toBe(true);

    jest.spyOn(User, "findOne").mockResolvedValue(null);
    const createSpy = jest.spyOn(User, "create").mockResolvedValue({
      _id: "507f1f77bcf86cd799439011",
      name: "New Student",
      email: "student@example.com",
      role: "student",
      isEmailVerified: false,
    });

    const update = jest.spyOn(User, "updateOne").mockResolvedValue({ matchedCount: 1 });
    const result = await registerUser({
      name: "New Student",
      email: "student@example.com",
      password: "StrongPassword1",
    });

    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        role: "student",
        isEmailVerified: false,
      })
    );
    expect(result.user.role).toBe("student");
    expect(result).not.toHaveProperty("verificationToken");
    expect(result.verificationSent).toBe(false);
    expect(update).toHaveBeenCalled();
  });

  test("2. Student email verification marks account verified and clears token", async () => {
    const rawToken = "a".repeat(64);
    const mockUser = {
      _id: "507f1f77bcf86cd799439011",
      name: "Student",
      email: "student@example.com",
      role: "student",
      isEmailVerified: false,
      emailVerificationToken: hashToken(rawToken),
      emailVerificationExpires: new Date(Date.now() + 60000),
      save: jest.fn().mockResolvedValue(true),
    };

    const consume = jest.spyOn(User, "findOneAndUpdate").mockResolvedValue({
      ...mockUser, isEmailVerified: true,
    });

    const verified = await verifyUserEmail(rawToken);
    expect(verified.isEmailVerified).toBe(true);
    expect(consume).toHaveBeenCalledWith(
      { emailVerificationToken: hashToken(rawToken), isEmailVerified: false, emailVerificationExpires: { $gt: expect.any(Date) } },
      { $set: { isEmailVerified: true, emailVerificationToken: null, emailVerificationExpires: null } },
      { new: true }
    );
  });

  test("3, 4, 6, 9, 10, 16. Login supports student/instructor/admin, rejects invalid credentials, role mismatch, and inactive accounts", async () => {
    const passwordHash = await bcrypt.hash("CorrectPass1", 4);

    const makeUser = (overrides = {}) => ({
      _id: "507f1f77bcf86cd799439011",
      name: "User",
      email: "user@example.com",
      password: passwordHash,
      role: "student",
      isEmailVerified: true,
      accountStatus: "active",
      save: jest.fn().mockResolvedValue(true),
      ...overrides,
    });

    // Valid student login
    jest.spyOn(User, "findOne").mockReturnValue({
      select: jest.fn().mockResolvedValue(makeUser({ role: "student" })),
    });
    const studentLogin = await loginUser({
      email: "user@example.com",
      password: "CorrectPass1",
      role: "student",
    });
    expect(studentLogin.user.role).toBe("student");
    expect(studentLogin.accessToken).toBeTruthy();

    const rememberedStudentLogin = await loginUser({
      email: "user@example.com",
      password: "CorrectPass1",
      role: "student",
      rememberMe: true,
    });
    const rememberedClaims = jwt.verify(
      rememberedStudentLogin.refreshToken,
      process.env.JWT_REFRESH_SECRET
    );
    expect(rememberedClaims.rememberMe).toBe(true);
    expect(rememberedClaims.exp - rememberedClaims.iat).toBe(30 * 24 * 60 * 60);

    // Valid instructor login
    jest.spyOn(User, "findOne").mockReturnValue({
      select: jest.fn().mockResolvedValue(makeUser({ role: "instructor" })),
    });
    const instructorLogin = await loginUser({
      email: "user@example.com",
      password: "CorrectPass1",
      role: "instructor",
    });
    expect(instructorLogin.user.role).toBe("instructor");

    // Valid admin login
    jest.spyOn(User, "findOne").mockReturnValue({
      select: jest.fn().mockResolvedValue(makeUser({ role: "admin" })),
    });
    const adminLogin = await loginUser({
      email: "user@example.com",
      password: "CorrectPass1",
      role: "admin",
    });
    expect(adminLogin.user.role).toBe("admin");

    // Invalid password
    await expect(
      loginUser({ email: "user@example.com", password: "WrongPassword", role: "admin" })
    ).rejects.toMatchObject({ statusCode: 401 });

    // Role mismatch
    await expect(
      loginUser({ email: "user@example.com", password: "CorrectPass1", role: "student" })
    ).rejects.toMatchObject({ statusCode: 403 });

    // Inactive account
    jest.spyOn(User, "findOne").mockReturnValue({
      select: jest.fn().mockResolvedValue(makeUser({ accountStatus: "inactive" })),
    });
    await expect(
      loginUser({ email: "user@example.com", password: "CorrectPass1", role: "student" })
    ).rejects.toMatchObject({ statusCode: 403 });

    expect(loginSchema.safeParse({ email: "a@b.com", password: "x", role: "admin" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "a@b.com", password: "x", rememberMe: true }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "a@b.com", password: "x", rememberMe: "true" }).success).toBe(false);
  });

  test("7 & 8. Profile retrieval excludes sensitive fields and profile update blocks privileged fields", async () => {
    const selectMock = jest.fn().mockResolvedValue({
      _id: "507f1f77bcf86cd799439011",
      name: "Instructor",
      email: "inst@example.com",
      role: "instructor",
      isEmailVerified: true,
      accountStatus: "active",
      profile: { avatar: "", bio: "Educator", phone: "" },
    });
    jest.spyOn(User, "findById").mockReturnValue({ select: selectMock });

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    await getProfile({ user: { id: "507f1f77bcf86cd799439011" } }, res);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(selectMock).toHaveBeenCalledWith(
      "-password -refreshTokenHash -passwordResetToken -passwordResetExpires -emailVerificationToken -emailVerificationExpires"
    );

    expect(updateProfileSchema.safeParse({ name: "Updated", role: "admin" }).success).toBe(false);
    expect(updateProfileSchema.safeParse({ accountStatus: "active" }).success).toBe(false);
    expect(updateProfileSchema.safeParse({ name: "Updated Name", bio: "Hello" }).success).toBe(true);
  });

  test("11, 12, 13, 14. RBAC and unauthenticated middleware enforcement", async () => {
    const makeRes = () => {
      const res = {};
      res.status = jest.fn().mockReturnValue(res);
      res.json = jest.fn().mockReturnValue(res);
      return res;
    };

    // Unauthenticated request
    const resUnauth = makeRes();
    const nextUnauth = jest.fn();
    await protect({ headers: {} }, resUnauth, nextUnauth);
    expect(resUnauth.status).toHaveBeenCalledWith(401);
    expect(nextUnauth).not.toHaveBeenCalled();

    // Student -> Admin API
    const adminOnly = authorize("admin");
    const resStuAdmin = makeRes();
    adminOnly({ user: { id: "1", role: "student" } }, resStuAdmin, jest.fn());
    expect(resStuAdmin.status).toHaveBeenCalledWith(403);

    // Student -> Instructor API
    const instructorOnly = authorize("instructor", "admin");
    const resStuInst = makeRes();
    instructorOnly({ user: { id: "1", role: "student" } }, resStuInst, jest.fn());
    expect(resStuInst.status).toHaveBeenCalledWith(403);

    // Instructor -> Admin API
    const resInstAdmin = makeRes();
    adminOnly({ user: { id: "2", role: "instructor" } }, resInstAdmin, jest.fn());
    expect(resInstAdmin.status).toHaveBeenCalledWith(403);
  });

  test("15. Expired access token is rejected and refresh token rotates securely; logout revokes refresh token", async () => {
    const expiredToken = jwt.sign(
      { sub: "507f1f77bcf86cd799439011", role: "student" },
      process.env.JWT_ACCESS_SECRET,
      { expiresIn: -10 }
    );
    const resExpired = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    await protect({ headers: { authorization: `Bearer ${expiredToken}` } }, resExpired, jest.fn());
    expect(resExpired.status).toHaveBeenCalledWith(401);

    const mockUser = {
      _id: "507f1f77bcf86cd799439011",
      role: "student",
      isEmailVerified: true,
      accountStatus: "active",
    };
    const oldRefresh = generateRefreshToken(mockUser, true);
    mockUser.refreshTokenHash = hashToken(oldRefresh);

    jest.spyOn(User, "findById").mockReturnValue({
      select: jest.fn().mockResolvedValue(mockUser),
    });
    jest.spyOn(User, "findOneAndUpdate").mockResolvedValue({ ...mockUser, refreshTokenHash: "new" });

    const rotated = await refreshUserToken(oldRefresh);
    expect(rotated.accessToken).toBeTruthy();
    expect(rotated.refreshToken).toBeTruthy();
    expect(rotated.refreshToken).not.toBe(oldRefresh);
    const rotatedClaims = jwt.verify(rotated.refreshToken, process.env.JWT_REFRESH_SECRET);
    expect(rotatedClaims.rememberMe).toBe(true);
    expect(rotatedClaims.exp - rotatedClaims.iat).toBe(30 * 24 * 60 * 60);

    // Logout revokes refresh token
    const logoutSpy = jest.spyOn(User, "findOneAndUpdate").mockResolvedValue(mockUser);
    const logoutRes = await logoutUser(oldRefresh);
    expect(logoutSpy).toHaveBeenCalledWith(
      { refreshTokenHash: hashToken(oldRefresh) },
      { $set: { refreshTokenHash: null } },
      { new: true }
    );
    expect(logoutRes.loggedOut).toBe(true);
  });
});
