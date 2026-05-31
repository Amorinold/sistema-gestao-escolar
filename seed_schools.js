import mongoose from 'mongoose';
import dotenv from 'dotenv';
import School from './server/models/School.js';

dotenv.config();

const schools = [
    {
        name: 'Colégio Tchissola',
        slug: 'tchissola',
        emailDomain: '@tchissola.com',
    },
    {
        name: 'Colégio Maya',
        slug: 'maya',
        emailDomain: '@maya.com',
    }
];

const seedSchools = async () => {
    try {
        const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sige';
        await mongoose.connect(uri);
        console.log('Connected to DB');

        for (const schoolData of schools) {
            const existing = await School.findOne({ slug: schoolData.slug });
            if (!existing) {
                await School.create(schoolData);
                console.log(`Created school: ${schoolData.name}`);
            } else {
                console.log(`School already exists: ${schoolData.name}`);
            }
        }

        console.log('Seeding completed');
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

seedSchools();
