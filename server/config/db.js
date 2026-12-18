const mongoose = require('mongoose');

/**
 * Connects Mongoose to MongoDB Atlas (or local MongoDB URI from .env).
 * Keeps secrets out of source code by reading process.env.MONGO_URI.
 */
async function connectDB() {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error(
      'MONGO_URI is missing. Copy server/.env.example to server/.env and add your MongoDB Atlas connection string.'
    );
  }

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });

  console.log(`MongoDB connected: ${conn.connection.host}`);
  return conn;
}

module.exports = { connectDB };
