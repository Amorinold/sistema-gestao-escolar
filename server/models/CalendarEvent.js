import mongoose from 'mongoose';

const CalendarEventSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: String,
    date: { type: Date, required: true },
    time: String,
    type: { type: String, enum: ['aula', 'prova'], default: 'aula' },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher' },
    class: { type: mongoose.Schema.Types.ObjectId, ref: 'Class' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('CalendarEvent', CalendarEventSchema);
