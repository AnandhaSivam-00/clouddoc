import mongoose from 'mongoose';
import { GridFSBucket } from "mongodb"

const gridfsBuckets: Record<string, GridFSBucket> = {};

const connectDB = async (): Promise<any> => {
  const mongoURI = process.env.MONGODB_URI || '';

  if (!mongoURI) {
    throw new Error("MONGODB_URI is missing in .env");
  }

  const conn = await mongoose.connect(mongoURI)

  if (!conn) {
    throw new Error("Failed to connect to MongoDB");
  }
  const nativeConnection = await mongoose.connection.asPromise();
  const db = nativeConnection.db;

  if (!db) {
    throw new Error("Failed to get database from MongoDB connection");
  }
  gridfsBuckets["uploads"] = new GridFSBucket(db, {
    bucketName: "uploads",
  });

  gridfsBuckets["organisationLogos"] = new GridFSBucket(db, {
    bucketName: "organisationLogos",
  });
};

export const getGridFsBucket = (bucketName: "uploads" | "organisationLogos" = "uploads"): GridFSBucket => {
  const bucket = gridfsBuckets[bucketName];
  if (!bucket) {
    throw new Error("GridFS Bucket is not initialized. Make sure the database connection is established first.");
  }
  return bucket;
};

export default connectDB;
