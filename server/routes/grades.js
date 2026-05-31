import express from "express";
import Grade from "../models/Grade.js";
import Student from "../models/Student.js";
import { protect, allowRoles } from "../middlewares/authMiddleware.js";

const router = express.Router();

// Criar nota
router.post("/", protect, allowRoles("teacher", "admin"), async (req, res) => {
  try {
    const { studentId, subjectId, teacherId, score, term } = req.body;
    const grade = await Grade.create({
      student: studentId,
      subject: subjectId,
      teacher: teacherId,
      score,
      term
    });
    res.status(201).json(grade);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Listar todas as notas
router.get("/", protect, allowRoles("teacher", "admin"), async (req, res) => {
  const grades = await Grade.find()
    .populate("student", "userId")
    .populate("subject", "name code")
    .populate("teacher", "user");
  res.json(grades);
});

// Atualizar nota
router.put("/:id", protect, allowRoles("teacher", "admin"), async (req, res) => {
  try {
    const grade = await Grade.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(grade);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Apagar nota
router.delete("/:id", protect, allowRoles("admin"), async (req, res) => {
  try {
    await Grade.findByIdAndDelete(req.params.id);
    res.json({ message: "Nota removida" });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

import mongoose from 'mongoose';

// Listar notas de um estudante
router.get("/student/:id", protect, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: "ID de estudante inválido" });
  }
  const grades = await Grade.find({ student: req.params.id })
    .populate("subject", "name code")
    .populate("teacher", "user");
  res.json(grades);
});

// Listar notas de uma turma e disciplina (para professor ver médias)
router.get("/class/:classId/subject/:subjectId", protect, allowRoles("teacher", "admin"), async (req, res) => {
  try {
    const { classId, subjectId } = req.params;
    const studentsInClass = await Student.find({ classId }).select('_id');
    const studentIds = studentsInClass.map(s => s._id);

    const grades = await Grade.find({
      student: { $in: studentIds },
      subject: subjectId
    }).populate({
      path: 'student',
      populate: { path: 'userId', select: 'name' }
    });

    res.json(grades);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
