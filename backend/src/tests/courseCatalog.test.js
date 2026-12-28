import { afterEach, describe, expect, jest, test } from "@jest/globals";
import mongoose from "mongoose";
import {
  categorySeeds,
  courseSeeds,
  createLessonContent,
} from "../scripts/courseCatalogData.js";
import {
  connectForDemoSeed,
  isAllowedDemoDatabase,
} from "../scripts/demoSeedSafety.js";

describe("development course catalogue seed data", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("defines all requested catalogue categories and at least fifteen complete courses", () => {
    expect(categorySeeds).toHaveLength(10);
    expect(courseSeeds.length).toBeGreaterThanOrEqual(15);
    expect(new Set(courseSeeds.map((item) => item.key)).size).toBe(courseSeeds.length);

    for (const course of courseSeeds) {
      expect(course.thumbnail).toMatch(/^https:\/\//);
      expect(course.objectives.length).toBeGreaterThan(0);
      expect(course.modules.length).toBeGreaterThan(1);
      for (const module of course.modules) {
        expect(module.description.length).toBeGreaterThan(20);
        expect(module.lessons.length).toBeGreaterThan(1);
        for (const lesson of module.lessons) {
          expect(lesson.title.length).toBeGreaterThan(3);
          expect(lesson.description.length).toBeGreaterThan(30);
          const content = createLessonContent({
            course,
            module,
            ...lesson,
          });
          expect(content).toContain(lesson.title);
          expect(content).toContain(course.reference);
          expect(content.length).toBeGreaterThan(150);
        }
      }
    }
  });

  test("refuses to connect without the explicit development seed opt-in", async () => {
    const original = {
      nodeEnv: process.env.NODE_ENV,
      allow: process.env.ALLOW_DEMO_SEED,
      uri: process.env.MONGODB_URI,
      dbName: process.env.DEMO_DB_NAME,
      password: process.env.DEMO_PASSWORD,
    };
    process.env.NODE_ENV = "development";
    delete process.env.ALLOW_DEMO_SEED;
    process.env.MONGODB_URI = "mongodb://localhost/learnai_dev";
    process.env.DEMO_DB_NAME = "learnai_dev";
    process.env.DEMO_PASSWORD = "local-demo-password";
    const connect = jest.spyOn(mongoose, "connect");

    try {
      await expect(connectForDemoSeed()).rejects.toThrow(
        "Set ALLOW_DEMO_SEED=true"
      );
      expect(connect).not.toHaveBeenCalled();
    } finally {
      if (original.nodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = original.nodeEnv;
      if (original.allow === undefined) delete process.env.ALLOW_DEMO_SEED;
      else process.env.ALLOW_DEMO_SEED = original.allow;
      if (original.uri === undefined) delete process.env.MONGODB_URI;
      else process.env.MONGODB_URI = original.uri;
      if (original.dbName === undefined) delete process.env.DEMO_DB_NAME;
      else process.env.DEMO_DB_NAME = original.dbName;
      if (original.password === undefined) delete process.env.DEMO_PASSWORD;
      else process.env.DEMO_PASSWORD = original.password;
    }
  });

  test("allows only exact, non-production database confirmation for neutral names", () => {
    expect(isAllowedDemoDatabase("learnai_dev", "learnai_dev", undefined)).toBe(true);
    expect(
      isAllowedDemoDatabase(
        "ai_learning_platform",
        "ai_learning_platform",
        "ai_learning_platform"
      )
    ).toBe(true);
    expect(
      isAllowedDemoDatabase("ai_learning_platform", "ai_learning_platform", undefined)
    ).toBe(false);
    expect(
      isAllowedDemoDatabase("learnai_production", "learnai_production", "learnai_production")
    ).toBe(false);
    expect(
      isAllowedDemoDatabase("ai_learning_platform", "another_database", "ai_learning_platform")
    ).toBe(false);
  });
});
