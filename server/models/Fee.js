import mongoose from "mongoose";

const FeeSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  title: { type: String, required: true },
  amount: { type: Number, required: true },
  dueDate: { type: Date, required: true },
  status: { type: String, enum: ['pendente', 'parcial', 'pago'], default: 'pendente' },
  year: { type: Number, required: true },
  month: { type: String, required: true }
}, { timestamps: true });

export default mongoose.model('Fee', FeeSchema);
