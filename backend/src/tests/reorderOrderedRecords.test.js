import { describe, expect, test } from "@jest/globals";
import { reorderOrderedRecords } from "../utils/reorderOrderedRecords.js";

const createModel = (initialRecords, failCall = -1) => {
  const records = initialRecords.map((record) => ({ ...record }));
  let calls = 0;

  return {
    records,
    async bulkWrite(operations) {
      calls += 1;
      if (calls === failCall) throw new Error("Write failed");

      for (const operation of operations) {
        const { _id, ...scope } = operation.updateOne.filter;
        const record = records.find((item) => item._id === _id);
        if (!record || Object.entries(scope).some(([key, value]) => record[key] !== value)) {
          throw new Error("Record escaped its collection scope");
        }
        record.order = operation.updateOne.update.$set.order;
      }

      const orders = records.map((record) => record.order);
      if (new Set(orders).size !== orders.length) {
        throw new Error("Duplicate order");
      }
    },
  };
};

describe("reorderOrderedRecords", () => {
  test("moves an item and writes a contiguous, unique sequence within its scope", async () => {
    const Model = createModel([
      { _id: "a", course: "course-1", order: 1 },
      { _id: "b", course: "course-1", order: 2 },
      { _id: "c", course: "course-1", order: 3 },
    ]);

    await reorderOrderedRecords({
      Model,
      scope: { course: "course-1" },
      records: Model.records,
      movedId: "c",
      nextOrder: 1,
    });

    expect(Model.records.map(({ _id, order }) => [_id, order])).toEqual([
      ["a", 2],
      ["b", 3],
      ["c", 1],
    ]);
  });

  test("rejects an order outside the collection without writing", async () => {
    const Model = createModel([{ _id: "a", course: "course-1", order: 1 }]);

    await expect(
      reorderOrderedRecords({
        Model,
        scope: { course: "course-1" },
        records: Model.records,
        movedId: "a",
        nextOrder: 2,
      })
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  test("restores the original sequence if the final write fails", async () => {
    const Model = createModel([
      { _id: "a", course: "course-1", order: 1 },
      { _id: "b", course: "course-1", order: 2 },
    ], 2);

    await expect(
      reorderOrderedRecords({
        Model,
        scope: { course: "course-1" },
        records: Model.records,
        movedId: "b",
        nextOrder: 1,
      })
    ).rejects.toThrow("Write failed");

    expect(Model.records.map(({ _id, order }) => [_id, order])).toEqual([
      ["a", 1],
      ["b", 2],
    ]);
  });
});
