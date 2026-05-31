
import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const run = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/sige');
        console.log('Connected to DB');

        // Drop index on students collection
        try {
            await mongoose.connection.collection('students').dropIndex('studentId_1');
            console.log('Dropped index studentId_1');
        } catch (e) {
            console.log('Index studentId_1 might not exist or error:', e.message);
        }

        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
};

run();
