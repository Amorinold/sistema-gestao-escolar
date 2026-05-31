import express from "express";
import ClassModel from "../models/Class.js";
import Student from "../models/Student.js";
import Enrollment from "../models/Enrollment.js";
import CalendarEvent from "../models/CalendarEvent.js";
import { protect, allowRoles } from "../middlewares/authMiddleware.js";

const router = express.Router();

// Criar turma
router.post(
  "/",
  protect,
  allowRoles("admin"),
  async (req, res) => {
    try {
      const { name, year } = req.body;

      const newClass = await ClassModel.create({ name, year });
      res.status(201).json(newClass);
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Erro ao criar turma" });
    }
  }
);

// Listar todas as turmas
router.get(
  "/",
  protect,
  allowRoles("admin", "teacher"),
  async (req, res) => {
    try {
      const classes = await ClassModel.find()
        .populate("students")
        .populate({
          path: "teachers.teacher",
          populate: { path: "user", select: "name" }
        })
        .populate("teachers.subject");

      res.json(classes);
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Erro ao obter turmas" });
    }
  }
);

// Adicionar estudante à turma
router.post(
  "/:classId/add-student/:studentId",
  protect,
  allowRoles("admin"),
  async (req, res) => {
    try {
      const { classId, studentId } = req.params;

      const classDoc = await ClassModel.findById(classId);
      if (!classDoc) return res.status(404).json({ message: "Turma não encontrada" });

      if (!classDoc.students.includes(studentId)) {
        classDoc.students.push(studentId);
        await classDoc.save();
      }

      res.json({ message: "Estudante adicionado à turma" });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Erro ao adicionar estudante" });
    }
  }
);

// Atribuir professor + disciplina
router.post(
  "/:classId/add-teacher",
  protect,
  allowRoles("admin"),
  async (req, res) => {
    try {
      const { classId } = req.params;
      const { teacherId, subjectId } = req.body;

      const classDoc = await ClassModel.findById(classId);
      if (!classDoc) return res.status(404).json({ message: "Turma não encontrada" });

      classDoc.teachers.push({ teacher: teacherId, subject: subjectId });
      await classDoc.save();

      res.json({ message: "Professor atribuído à turma" });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Erro ao atribuir professor" });
    }
  }
);

// Apagar turma
router.delete(
  "/:id",
  protect,
  allowRoles("admin"),
  async (req, res) => {
    try {
      const classId = req.params.id;

      // 1. Verificar se a turma existe
      const classDoc = await ClassModel.findById(classId);
      if (!classDoc) {
        return res.status(404).json({ message: "Turma não encontrada" });
      }

      // 2. Limpeza em cascata
      // Remover classId de todos os estudantes que pertencem a esta turma
      await Student.updateMany(
        { classId: classId },
        { $set: { classId: null } }
      );

      // Eliminar matrículas associadas
      await Enrollment.deleteMany({ class: classId });

      // Eliminar eventos de calendário associados
      await CalendarEvent.deleteMany({ class: classId });

      // 3. Eliminar a turma
      await ClassModel.findByIdAndDelete(classId);

      res.json({ message: "Turma e dependências removidas com sucesso" });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Erro ao apagar turma" });
    }
  }
);

// Atualizar turma
router.put(
  "/:id",
  protect,
  allowRoles("admin"),
  async (req, res) => {
    try {
      const { name, year } = req.body;
      const updatedClass = await ClassModel.findByIdAndUpdate(
        req.params.id,
        { name, year },
        { new: true }
      );
      if (!updatedClass) return res.status(404).json({ message: "Turma não encontrada" });
      res.json({ message: "Turma atualizada com sucesso", updatedClass });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Erro ao atualizar turma" });
    }
  }
);

// Remover professor + disciplina da turma
router.delete(
  "/:classId/remove-teacher/:pairId",
  protect,
  allowRoles("admin"),
  async (req, res) => {
    try {
      const { classId, pairId } = req.params;
      const classDoc = await ClassModel.findById(classId);
      if (!classDoc) return res.status(404).json({ message: "Turma não encontrada" });

      classDoc.teachers = classDoc.teachers.filter(t => t._id.toString() !== pairId);
      await classDoc.save();

      res.json({ message: "Atribuição removida com sucesso" });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Erro ao remover atribuição" });
    }
  }
);

export default router;
