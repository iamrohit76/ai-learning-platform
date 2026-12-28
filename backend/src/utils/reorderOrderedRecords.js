const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

export const reorderOrderedRecords = async ({
  Model,
  scope,
  records,
  movedId,
  nextOrder,
}) => {
  const currentIndex = records.findIndex(
    (record) => record._id.toString() === movedId.toString()
  );

  if (currentIndex < 0) {
    throw createError("The item does not belong to this collection.", 404);
  }

  if (!Number.isInteger(nextOrder) || nextOrder < 1 || nextOrder > records.length) {
    throw createError("Order must be between 1 and the number of items.", 400);
  }

  if (records[currentIndex].order === nextOrder) return;

  const orderedRecords = [...records];
  const [movedRecord] = orderedRecords.splice(currentIndex, 1);
  orderedRecords.splice(nextOrder - 1, 0, movedRecord);
  const originalOrderById = new Map(
    records.map((record) => [record._id.toString(), record.order])
  );
  const finalOrderById = new Map(
    orderedRecords.map((record, index) => [record._id.toString(), index + 1])
  );

  const applyOrders = (orderForRecord) =>
    Model.bulkWrite(
      records.map((record, index) => ({
        updateOne: {
          filter: { _id: record._id, ...scope },
          update: { $set: { order: orderForRecord(record, index) } },
        },
      }))
    );

  try {
    await applyOrders((_record, index) => -(index + 1));
    await applyOrders((record) => finalOrderById.get(record._id.toString()));
  } catch (error) {
    try {
      await applyOrders((_record, index) => -(records.length + index + 1));
      await applyOrders((record) => originalOrderById.get(record._id.toString()));
    } catch (rollbackError) {
      error.rollbackError = rollbackError;
    }
    throw error;
  }
};
