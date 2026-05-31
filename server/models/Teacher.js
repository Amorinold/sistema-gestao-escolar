import mongoose from 'mongoose';

const TeacherSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject: String,
  // ...rest of your fields...
});

export default mongoose.model('Teacher', TeacherSchema);