import express from 'express';
const router = express.Router();
import Teacher from '../models/Teacher.js';
import User from '../models/User.js';
import { protect, allowRoles } from '../middlewares/authMiddleware.js';

// Obter perfil do professor logado (Retorna Documento da Coleção Teachers)
router.get('/me', protect, allowRoles('teacher'), async (req, res) => {
  try {
    const teacherProfile = await Teacher.findOne({ user: req.user._id }).populate('user', '-password');
    if (!teacherProfile) {
      return res.status(404).json({ message: 'Perfil de professor não encontrado.' });
    }
    res.json(teacherProfile);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Criar perfil de professor (Admin)
router.post('/', protect, allowRoles('admin'), async (req, res) => {
  try {
    const { userId, subject, subjectId } = req.body;
    // Check if user exists? (Optional, assumes validated by ID)

    const existing = await Teacher.findOne({ user: userId });
    if (existing) return res.status(400).json({ message: "Professor já existe para este utilizador" });

    const teacher = await Teacher.create({
      user: userId,
      subject: subject || (subjectId ? subjectId.toString() : 'N/A') // Simplification
    });

    res.status(201).json(teacher);

  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Listar todos os professores (Admin)
router.get('/', protect, allowRoles('admin'), async (req, res) => {
  try {
    // Garantir que todos os utilizadores com role teacher têm um perfil
    const teacherUsers = await User.find({ role: 'teacher' });
    for (const u of teacherUsers) {
      const exists = await Teacher.findOne({ user: u._id });
      if (!exists) {
        await Teacher.create({ user: u._id, subject: 'Definir' });
      }
    }

    const teachers = await Teacher.find().populate('user', 'name email');
    res.json(teachers);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
