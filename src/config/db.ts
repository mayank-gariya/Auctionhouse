import mongoose from "mongoose";
import { env } from "./env.js";
import { Room } from "../models/room.model.js";

export const connectToDb = async (): Promise<void> => {
    try {
        await mongoose.connect(env.mongoUri);
        console.log('📦 Connected to MongoDB successfully');

        // Timers live in memory, so items left running before a restart become paused
        await Room.updateMany(
            { 'itemQueue.status': 'active' },
            { $set: { 'itemQueue.$[item].status': 'pending' } },
            { arrayFilters: [{ 'item.status': 'active' }] }
        );
    } catch (error) {
        console.error(`❌ Database connection failed: ${(error as Error).message}`);
        process.exit(1);
    }
};
