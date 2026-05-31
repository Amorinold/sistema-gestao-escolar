import express from "express";
import Subject from "../models/Subject.js";
import { protect, allowRoles } from "../middlewares/authMiddleware.js";

const router = express.Router();

// Criar disciplina
router.post("/", protect, allowRoles("admin"), async (req, res) => {
  try {
    const { name, code, description, teacherId } = req.body;
    const subject = await Subject.create({ name, code, description, teacher: teacherId || null });
    res.status(201).json(subject);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Listar todas as disciplinas
router.get("/", protect, async (req, res) => {
  try {
    const subjects = await Subject.find().populate({
      path: 'teacher',
      populate: { path: 'user', select: 'name' }
    });
    res.json(subjects);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Atualizar disciplina
router.put("/:id", protect, allowRoles("admin"), async (req, res) => {
  try {
    const { name, code, description, teacherId } = req.body;
    const updateData = { name, code, description };
    if (teacherId !== undefined) {
      updateData.teacher = teacherId || null;
    }

    const subject = await Subject.findByIdAndUpdate(req.params.id, updateData, { new: true });
    res.json(subject);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Apagar disciplina
router.delete("/:id", protect, allowRoles("admin"), async (req, res) => {
  try {
    await Subject.findByIdAndDelete(req.params.id);
    res.json({ message: "Disciplina removida" });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

export default router;
