import "dotenv/config";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import User from "../models/User.js";

const seedAdmin = async () => {
  if (process.env.NODE_ENV !== "development") {
    throw new Error("Admin seeding is allowed only when NODE_ENV=development.");
  }
  if (process.env.ADMIN_SEED_ENABLED !== "true") {
    throw new Error("Set ADMIN_SEED_ENABLED=true to explicitly enable admin seeding.");
  }

  const name = process.env.ADMIN_NAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!name || !email || !password) {
    throw new Error("ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must be set.");
  }
  if (password.length < 12) {
    throw new Error("ADMIN_PASSWORD must contain at least 12 characters.");
  }
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI must be set.");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== "admin") {
      throw new Error(`An account already exists for ${email} and is not an admin. No changes were made.`);
    }
    console.log(`Admin account ${email} already exists. No changes were made.`);
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  await User.create({
    name,
    email,
    password: hashedPassword,
    role: "admin",
    isEmailVerified: true,
    accountStatus: "active",
  });
  console.log(`Local admin account created for ${email}.`);
};

try {
  await seedAdmin();
} catch (error) {
  console.error(`Admin seed failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
