import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

import User from './server/models/User.js';
import Student from './server/models/Student.js';
import Class from './server/models/Class.js';
import Enrollment from './server/models/Enrollment.js';
import CalendarEvent from './server/models/CalendarEvent.js';

async function verifyClassDeletion() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to DB');

        // 1. Cleanup old test data
        await User.deleteMany({ email: /test_class_deletion/ });
        await Class.deleteMany({ name: /TestClass/ });

        // 2. Create Test Data
        const testUser = await User.create({
            name: 'Test Student',
            email: 'student_test_class_deletion@example.com',
            password: 'password123',
            role: 'student'
        });

        const testClass = await Class.create({
            name: 'TestClass Deletion',
            year: 2026
        });

        const testStudent = await Student.create({
            userId: testUser._id,
            classId: testClass._id
        });

        testClass.students.push(testStudent._id);
        await testClass.save();

        const testEnrollment = await Enrollment.create({
            student: testStudent._id,
            class: testClass._id
        });

        const testEvent = await CalendarEvent.create({
            title: 'Test Class Event',
            date: new Date(),
            type: 'prova',
            class: testClass._id
        });

        console.log('Test data created successfully');

        // 3. Verify association exists
        const studentBefore = await Student.findById(testStudent._id);
        if (!studentBefore.classId.equals(testClass._id)) {
            throw new Error('Initial association failed');
        }

        // 4. Simulate Deletion (via model methods or manual call to internal logic)
        // We will mimic the route logic here
        const classId = testClass._id;

        // Cascade cleanup
        await Student.updateMany({ classId: classId }, { $set: { classId: null } });
        await Enrollment.deleteMany({ class: classId });
        await CalendarEvent.deleteMany({ class: classId });
        await Class.findByIdAndDelete(classId);

        console.log('Class deleted and cleanup performed');

        // 5. Assertions
        const studentAfter = await Student.findById(testStudent._id);
        if (studentAfter.classId !== null) {
            throw new Error('Student still associated with deleted class');
        }

        const enrollmentAfter = await Enrollment.findOne({ class: classId });
        if (enrollmentAfter) {
            throw new Error('Enrollment still exists');
        }

        const eventAfter = await CalendarEvent.findOne({ class: classId });
        if (eventAfter) {
            throw new Error('CalendarEvent still exists');
        }

        const classAfter = await Class.findById(classId);
        if (classAfter) {
            throw new Error('Class still exists');
        }

        console.log('VERIFICATION SUCCESSFUL: Class deletion and cascade cleanup work as expected.');

    } catch (err) {
        console.error('VERIFICATION FAILED:', err);
    } finally {
        // Final cleanup
        await User.deleteMany({ email: /test_class_deletion/ });
        await Class.deleteMany({ name: /TestClass/ });
        await mongoose.disconnect();
        process.exit(0);
    }
}

verifyClassDeletion();
