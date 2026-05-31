import express from 'express';
const router = express.Router();
import Student from '../models/Student.js';
import Class from '../models/Class.js';
import User from '../models/User.js';
import { protect, allowRoles } from '../middlewares/authMiddleware.js';

// Listar todos os estudantes (opcional: filtrar por turma) — Admin/Teacher
router.get('/', protect, allowRoles('admin', 'teacher'), async (req, res) => {
  try {
    const students = await Student.find()
      .populate('userId', 'name email')
      .populate('classId', 'name year');
    res.json(students);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Matricular aluno em uma turma — Admin
router.post('/enroll', protect, allowRoles('admin'), async (req, res) => {
  const { userId, classId } = req.body;

  try {
    // 1. Verificar se o user existe e é 'student'
    const user = await User.findById(userId);
    if (!user || user.role !== 'student') {
      return res.status(400).json({ message: 'Utilizador inválido ou não é estudante.' });
    }

    // 2. Verificar se a turma existe
    const classObj = await Class.findById(classId);
    if (!classObj) {
      return res.status(404).json({ message: 'Turma não encontrada.' });
    }

    // 3. Encontrar ou criar o perfil de estudante
    let student = await Student.findOne({ userId });
    if (!student) {
      student = new Student({ userId });
    }

    // 4. Atualizar a turma do estudante
    student.classId = classId;
    await student.save();

    // 5. Adicionar estudante à lista da turma (evitar duplicados)
    if (!classObj.students.includes(student._id)) {
      classObj.students.push(student._id);
      await classObj.save();
    }

    res.json({ message: 'Aluno matriculado com sucesso.', student });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erro ao matricular aluno.' });
  }
});

// Ver perfil do próprio estudante
router.get('/me', protect, allowRoles('student'), async (req, res) => {
  try {
    if (!req.user || !req.user._id) {
      console.error('GET /students/me - req.user missing');
      return res.status(401).json({ message: 'Não autorizado' });
    }

    const student = await Student.findOne({ userId: req.user._id }).populate('classId');

    // Construct safe response
    const responseData = {
      user: {
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role
      },
      studentProfile: student ? {
        _id: student._id,
        classId: student.classId,
        userId: student.userId
      } : null
    };

    res.json(responseData);
  } catch (err) {
    console.error('Error in GET /students/me:', err);
    res.status(500).json({ message: err.message });
  }
});

// Atualizar estudante (ex: trocar de turma)
router.put('/:id', protect, allowRoles('admin'), async (req, res) => {
  try {
    const { classId } = req.body;
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ message: "Estudante não encontrado" });

    // Se a turma mudou, atualizar as listas de turmas
    if (classId && (!student.classId || student.classId.toString() !== classId)) {
      // Remover da turma antiga
      if (student.classId) {
        await Class.findByIdAndUpdate(student.classId, { $pull: { students: student._id } });
      }
      // Adicionar na nova
      await Class.findByIdAndUpdate(classId, { $addToSet: { students: student._id } });
      student.classId = classId;
    }

    await student.save();
    res.json({ message: "Estudante atualizado com sucesso", student });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erro ao atualizar estudante" });
  }
});

export default router;
