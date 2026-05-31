import mongoose from "mongoose";

const classSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },

    year: {
      type: Number,
      required: true,
    },

    // Lista de estudantes (IDs do model Student)
    students: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Student",
      }
    ],

    // Lista de professores e suas disciplinas
    teachers: [
      {
        teacher: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Teacher",
          required: true,
        },
        subject: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Subject",
          required: true,
        }
      }
    ]
  },
  { timestamps: true }
);

const ClassModel = mongoose.model("Class", classSchema);
export default ClassModel;
