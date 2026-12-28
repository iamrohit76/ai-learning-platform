import { afterEach, expect, jest, test } from "@jest/globals";
import Course from "../models/Course.js";
import { publicCatalog } from "../controllers/publicCatalog.controller.js";

afterEach(() => jest.restoreAllMocks());
test.each([{ status: "draft" }, { category: { $ne: "" } }, { limit: 1000 }, { page: -1 }])(
  "rejects invalid public query %j", async query => {
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    await publicCatalog({query}, res, err => { throw err; });
    expect(res.status).toHaveBeenCalledWith(400);
  }
);

test("restricts results to published metadata and searches literal course titles", async () => {
  const cursor = {
    select: jest.fn().mockReturnThis(), populate: jest.fn().mockReturnThis(),
    sort: jest.fn().mockReturnThis(), skip: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(), lean: jest.fn().mockResolvedValue([]),
  };
  jest.spyOn(Course, "find").mockReturnValue(cursor);
  jest.spyOn(Course, "countDocuments").mockResolvedValue(0);
  const res = { json: jest.fn() };
  await publicCatalog({query:{search:"C++", category:"Programming", page:"2"}}, res, err => { throw err; });
  const filter = Course.find.mock.calls[0][0];
  expect(filter).toMatchObject({ status:"published", category:"Programming" });
  expect(filter.title.test("C++")).toBe(true);
  expect(filter.title.test("C programming")).toBe(false);
  expect(cursor.select).toHaveBeenCalledWith("title description shortDescription thumbnail category difficulty duration instructor");
  expect(cursor.populate).toHaveBeenCalledWith("instructor", "name -_id");
  expect(cursor.skip).toHaveBeenCalledWith(3);
  expect(Course.countDocuments).toHaveBeenCalledWith(filter);
});
