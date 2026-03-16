import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

export const connectDB = async () => {
  const uri = process.env.MONGO_URI as string;
  await mongoose.connect(uri);
};

export const disconnectDB = async () => {
  await mongoose.disconnect();
};
