import mongoose from "mongoose";

const gradeSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Student",
    required: true
  },
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Subject",
    required: true
  },
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Teacher",
    required: true
  },
  score: {
    type: Number,
    required: true,
    min: 0,
    max: 20 // ou conforme sistema de avaliação
  },
  term: {
    type: String,
    default: "1º Trimestre"
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

export default mongoose.model("Grade", gradeSchema);
