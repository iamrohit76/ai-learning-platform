
import User from "../models/User.js";
import {
  adminUserListSchema,
  adminUpdateRoleSchema,
  adminUpdateStatusSchema,
} from "../validators/user.validator.js";

describe("User Model", () => {

  test("should have correct user roles", () => {
    const roleField = User.schema.path("role");

    expect(roleField.enumValues).toEqual([
      "admin",
      "instructor",
      "student",
    ]);
  });

  test("should default role to student", () => {
    const user = new User({
      name: "Test Student",
      email: "student@example.com",
      password: "hashed_password",
    });

    expect(user.role).toBe("student");
  });

  test("should require name, email and password", () => {
    const user = new User({});

    const error = user.validateSync();

    expect(error.errors.name).toBeDefined();
    expect(error.errors.email).toBeDefined();
    expect(error.errors.password).toBeDefined();
  });

  test("should lowercase email", () => {
    const user = new User({
      name: "Test Student",
      email: "STUDENT@EXAMPLE.COM",
      password: "hashed_password",
    });

    expect(user.email).toBe("student@example.com");
  });

  test("should reject invalid user roles", () => {
    const user = new User({
      name: "Test User",
      email: "test@example.com",
      password: "hashed_password",
      role: "manager",
    });

    const error = user.validateSync();

    expect(error.errors.role).toBeDefined();
  });

  test("should set email verification to false by default", () => {
    const user = new User({
      name: "Test Student",
      email: "student@example.com",
      password: "hashed_password",
    });

    expect(user.isEmailVerified).toBe(false);
  });

  test("should set account status to active by default", () => {
    const user = new User({
      name: "Test Student",
      email: "student@example.com",
      password: "hashed_password",
    });

    expect(user.accountStatus).toBe("active");
  });

  test("should validate admin user list filters", () => {
    const result = adminUserListSchema.safeParse({
      page: "2",
      limit: "10",
      search: "student",
      role: "student",
      accountStatus: "active",
      sort: "-createdAt",
    });

    expect(result.success).toBe(true);
  });

  test("should reject invalid admin role updates", () => {
    const result = adminUpdateRoleSchema.safeParse({
      role: "manager",
    });

    expect(result.success).toBe(false);
  });

  test("should validate supported account statuses", () => {
    expect(adminUpdateStatusSchema.safeParse({
      accountStatus: "active",
    }).success).toBe(true);

    expect(adminUpdateStatusSchema.safeParse({
      accountStatus: "inactive",
    }).success).toBe(true);

    expect(adminUpdateStatusSchema.safeParse({
      accountStatus: "suspended",
    }).success).toBe(true);
  });

});
