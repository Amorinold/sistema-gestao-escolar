import express from "express";
import Attendance from "../models/Attendance.js";
import Student from "../models/Student.js";
import { protect, allowRoles } from "../middlewares/authMiddleware.js";

const router = express.Router();

// Registrar presença
router.post("/", protect, allowRoles("teacher", "admin"), async (req, res) => {
  try {
    const { studentId, subjectId, teacherId, date, status } = req.body;
    const attendance = await Attendance.create({
      student: studentId,
      subject: subjectId,
      teacher: teacherId,
      date,
      status
    });
    res.status(201).json(attendance);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Listar todas as presenças
router.get("/", protect, allowRoles("teacher", "admin"), async (req, res) => {
  const records = await Attendance.find()
    .populate("student", "userId")
    .populate("subject", "name code")
    .populate("teacher", "user");
  res.json(records);
});

// Atualizar presença
router.put("/:id", protect, allowRoles("teacher", "admin"), async (req, res) => {
  try {
    const updated = await Attendance.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Apagar registro de presença
router.delete("/:id", protect, allowRoles("admin"), async (req, res) => {
  try {
    await Attendance.findByIdAndDelete(req.params.id);
    res.json({ message: "Registro de presença removido" });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

import mongoose from 'mongoose';

// Listar presenças de um estudante
router.get("/student/:id", protect, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: "ID de estudante inválido" });
  }
  const records = await Attendance.find({ student: req.params.id })
    .populate("subject", "name code")
    .populate("teacher", "user");
  res.json(records);
});

// Listar presenças de uma turma, disciplina e data
router.get("/class/:classId/subject/:subjectId/date/:date", protect, allowRoles("teacher", "admin"), async (req, res) => {
  try {
    const { classId, subjectId, date } = req.params;
    const studentsInClass = await Student.find({ classId }).select('_id');
    const studentIds = studentsInClass.map(s => s._id);

    const startOfDay = new Date(date);
    startOfDay.setUTCHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setUTCHours(23, 59, 59, 999);

    const records = await Attendance.find({
      student: { $in: studentIds },
      subject: subjectId,
      date: { $gte: startOfDay, $lte: endOfDay }
    });

    res.json(records);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Salvar presenças em lote (Bulk Save)
router.post("/bulk", protect, allowRoles("teacher", "admin"), async (req, res) => {
  try {
    const { records } = req.body; // Array de {studentId, subjectId, teacherId, date, status}

    const operations = records.map(record => {
      const startOfDay = new Date(record.date);
      startOfDay.setUTCHours(0, 0, 0, 0);
      const endOfDay = new Date(record.date);
      endOfDay.setUTCHours(23, 59, 59, 999);

      return Attendance.findOneAndUpdate(
        {
          student: record.studentId,
          subject: record.subjectId,
          date: { $gte: startOfDay, $lte: endOfDay }
        },
        {
          status: record.status,
          teacher: record.teacherId,
          date: record.date // Mantém a data exata enviada
        },
        { upsert: true, new: true }
      );
    });

    await Promise.all(operations);
    res.json({ message: "Presenças salvas com sucesso" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
