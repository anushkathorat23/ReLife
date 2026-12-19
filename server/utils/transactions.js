const mongoose = require('mongoose');

function isTransactionUnsupported(err) {
  if (!err || typeof err !== 'object') return false;
  return (
    (err.code === 20 &&
      /transaction numbers are only allowed|transactions are not supported|does not support transactions/i.test(
        err.message || ''
      )) ||
    /transaction numbers are only allowed on a replica set member or mongos|transactions are not supported|does not support transactions/i.test(
      err.message || ''
    )
  );
}

async function runMongoTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return { supported: true, result };
  } catch (err) {
    if (isTransactionUnsupported(err)) {
      console.warn('MongoDB transactions are unavailable:', err.message);
      return { supported: false, error: err };
    }
    throw err;
  } finally {
    await session.endSession();
  }
}

module.exports = { runMongoTransaction };
