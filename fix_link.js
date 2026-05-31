import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();
import User from './server/models/User.js';
import Guardian from './server/models/Guardian.js';
import Student from './server/models/Student.js';

async function link() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to DB');

        const carlos = await User.findOne({ email: 'carlos@sige.com' });
        const pedro = await User.findOne({ email: 'pedro@sige.com' });

        if (carlos && pedro) {
            const guardian = await Guardian.findOne({ user: carlos._id });
            const student = await Student.findOne({ userId: pedro._id });

            if (guardian && student) {
                if (!guardian.students.includes(student._id)) {
                    guardian.students.push(student._id);
                    await guardian.save();
                    console.log('Successfully linked Pedro to Carlos');
                } else {
                    console.log('Already linked');
                }
            } else {
                console.log('Guardian or Student profile not found');
            }
        } else {
            console.log('User Carlos or Pedro not found');
        }
    } catch (err) {
        console.error(err);
    } finally {
        process.exit(0);
    }
}
link();
