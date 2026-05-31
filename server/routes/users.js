import express from 'express';
const router = express.Router();
import User from '../models/User.js';
import Student from '../models/Student.js';
import Teacher from '../models/Teacher.js';
import Guardian from '../models/Guardian.js';
import Grade from '../models/Grade.js';
import Attendance from '../models/Attendance.js';
import Enrollment from '../models/Enrollment.js';
import Class from '../models/Class.js';
import { protect, allowRoles } from '../middlewares/authMiddleware.js';
import bcrypt from 'bcryptjs'; // ADICIONAR ESTA LINHA

// Listar todos os utilizadores — APENAS admin
router.get('/', protect, allowRoles('admin'), async (req, res) => {
  const users = await User.find().select('-password');
  res.json(users);
});

// Apagar utilizador — APENAS admin
router.delete('/:id', protect, allowRoles('admin'), async (req, res) => {
  try {
    // 1. Impedir que o admin se apague a si mesmo
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'Não pode apagar a sua própria conta de administrador.' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'Utilizador não encontrado' });
    }

    // 2. Limpar dados associados dependendo da role
    if (user.role === 'student') {
      const student = await Student.findOne({ userId: user._id });
      if (student) {
        // Apagar notas, faltas e matrículas
        await Grade.deleteMany({ student: student._id });
        await Attendance.deleteMany({ student: student._id });
        await Enrollment.deleteMany({ student: student._id });

        // Remover das turmas
        await Class.updateMany(
          { students: student._id },
          { $pull: { students: student._id } }
        );

        await Student.findByIdAndDelete(student._id);
      }
    } else if (user.role === 'teacher') {
      const teacher = await Teacher.findOne({ user: user._id });
      if (teacher) {
        // Remover de turmas e disciplinas
        await Class.updateMany(
          { "teachers.teacher": teacher._id },
          { $pull: { teachers: { teacher: teacher._id } } }
        );

        // Opcional: Apagar notas/faltas lançadas por este professor?
        // Geralmente mantém-se por histórico, mas se o objetivo é limpeza total:
        // await Grade.deleteMany({ teacher: teacher._id });
        // await Attendance.deleteMany({ teacher: teacher._id });

        await Teacher.findByIdAndDelete(teacher._id);
      }
    } else if (user.role === 'guardian') {
      await Guardian.findOneAndDelete({ user: user._id });
    }

    // 3. Apagar o utilizador base
    await User.findByIdAndDelete(req.params.id);

    res.json({ message: 'Utilizador e todos os dados associados foram removidos com sucesso.' });
  } catch (err) {
    console.error('Erro ao apagar utilizador:', err.message);
    res.status(500).json({ message: 'Erro ao apagar utilizador e dados associados.' });
  }
});

// Mostrar formulário de criação de novo utilizador — APENAS admin
router.get('/new', protect, allowRoles('admin'), (req, res) => {
  // A view 'users/new' será criada no próximo passo
  res.render('users/new', { error: null, success: null, user: req.user });
});

// Criar novo utilizador — APENAS admin
// Criar novo utilizador — APENAS admin
router.post('/', protect, allowRoles('admin'), async (req, res) => {
  const { name, email, password, role } = req.body;

  // Validação básica
  if (!name || !email || !password || !role) {
    return res.status(400).json({ message: 'Todos os campos são obrigatórios.' });
  }

  try {
    // 1. Verificar se o utilizador já existe
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ message: 'Utilizador com este email já existe.' });
    }

    // 2. Hash da senha
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 3. Criar e salvar o novo utilizador
    user = new User({
      name,
      email,
      password: hashedPassword,
      role,
    });

    await user.save();

    res.status(201).json({ message: 'Utilizador criado com sucesso!', user });

  } catch (err) {
    console.error('Error creating user:', err.message);
    res.status(500).json({ message: 'Erro ao criar utilizador.' });
  }
});

// Atualizar utilizador — APENAS admin
router.put('/:id', protect, allowRoles('admin'), async (req, res) => {
  const { name, email, password, role } = req.body;
  try {
    let user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'Utilizador não encontrado' });
    }

    const updateData = { name, email, role };

    if (password && password.trim() !== "") {
      const salt = await bcrypt.genSalt(10);
      updateData.password = await bcrypt.hash(password, salt);
    }

    user = await User.findByIdAndUpdate(req.params.id, { $set: updateData }, { new: true }).select('-password');
    res.json({ message: 'Utilizador atualizado com sucesso!', user });
  } catch (err) {
    console.error('Error updating user:', err.message);
    res.status(500).json({ message: 'Erro ao atualizar utilizador.' });
  }
});

export default router;
