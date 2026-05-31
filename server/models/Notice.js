import mongoose from 'mongoose';

const NoticeSchema = new mongoose.Schema({
  title: String,
  content: String,
  audience: { type: String, enum: ['all', 'teachers', 'students', 'guardians', 'class'], default: 'all' },
  class: { type: mongoose.Schema.Types.ObjectId, ref: 'Class' },
  createdAt: { type: Date, default: Date.now },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
});

export default mongoose.model('Notice', NoticeSchema);
