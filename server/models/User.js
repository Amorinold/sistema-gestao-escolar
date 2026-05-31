import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['admin', 'teacher', 'student', 'guardian'], required: true },
  createdAt: { type: Date, default: Date.now },
  profile: { type: mongoose.Schema.Types.Mixed } // para dados extras
});

export default mongoose.model('User', UserSchema);