import bcrypt from "bcrypt";
import mongoose from "mongoose";

const DEVELOPMENT_DATABASE_TOKEN = /(^|[-_])(dev|development|demo|test)([-_]|$)/i;
const PRODUCTION_DATABASE_TOKEN = /(^|[-_])(prod|production)([-_]|$)/i;

export function isAllowedDemoDatabase(databaseName, expectedName, confirmedName) {
  return (
    databaseName === expectedName &&
    !PRODUCTION_DATABASE_TOKEN.test(databaseName) &&
    (DEVELOPMENT_DATABASE_TOKEN.test(databaseName) || confirmedName === databaseName)
  );
}

export async function connectForDemoSeed() {
  if (process.env.NODE_ENV !== "development") {
    throw new Error("Demo seeding is allowed only when NODE_ENV=development.");
  }
  if (process.env.ALLOW_DEMO_SEED !== "true") {
    throw new Error("Set ALLOW_DEMO_SEED=true to explicitly allow demo data seeding.");
  }
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI must be set.");
  }
  if (!process.env.DEMO_DB_NAME) {
    throw new Error("Set DEMO_DB_NAME to the exact name of the development database.");
  }
  if (!process.env.DEMO_PASSWORD || process.env.DEMO_PASSWORD.length < 12) {
    throw new Error("Set DEMO_PASSWORD to a value of at least 12 characters.");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const databaseName = mongoose.connection.name;
  if (
    !isAllowedDemoDatabase(
      databaseName,
      process.env.DEMO_DB_NAME,
      process.env.DEMO_DB_CONFIRM_NAME
    )
  ) {
    await mongoose.disconnect();
    throw new Error(
      `Refusing to seed database "${databaseName}". DEMO_DB_NAME must match exactly and the name must identify a development database, or DEMO_DB_CONFIRM_NAME must explicitly match this non-production database name.`
    );
  }

  return bcrypt.hash(process.env.DEMO_PASSWORD, 12);
}
