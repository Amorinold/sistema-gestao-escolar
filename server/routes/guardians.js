import express from 'express';
const router = express.Router();
import Guardian from '../models/Guardian.js';
import Student from '../models/Student.js';
import Grade from '../models/Grade.js';
import Attendance from '../models/Attendance.js';
import Material from '../models/Material.js';
import User from '../models/User.js';
import { protect, allowRoles } from '../middlewares/authMiddleware.js';

// Get current guardian profile and their students
router.get('/me', protect, allowRoles('guardian'), async (req, res) => {
    try {
        const guardian = await Guardian.findOne({ user: req.user._id })
            .populate({
                path: 'students',
                populate: [
                    { path: 'userId', select: 'name email' },
                    { path: 'classId', select: 'name year' }
                ]
            });

        if (!guardian) {
            return res.status(404).json({ message: 'Perfil de encarregado não encontrado.' });
        }
        res.json(guardian);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get grades for a specific child (student)
router.get('/students/:studentId/grades', protect, allowRoles('guardian'), async (req, res) => {
    try {
        // 1. Verify if guardian owns this student
        const guardian = await Guardian.findOne({ user: req.user._id, students: req.params.studentId });
        if (!guardian) {
            return res.status(403).json({ message: 'Não autorizado a ver notas deste aluno.' });
        }

        const grades = await Grade.find({ student: req.params.studentId })
            .populate('subject', 'name code');
        res.json(grades);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get attendance for a specific child (student)
router.get('/students/:studentId/attendance', protect, allowRoles('guardian'), async (req, res) => {
    try {
        // 1. Verify if guardian owns this student
        const guardian = await Guardian.findOne({ user: req.user._id, students: req.params.studentId });
        if (!guardian) {
            return res.status(403).json({ message: 'Não autorizado a ver presenças deste aluno.' });
        }

        const attendance = await Attendance.find({ student: req.params.studentId })
            .populate('subject', 'name code');
        res.json(attendance);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get study materials for a specific child (student)
router.get('/students/:studentId/materials', protect, allowRoles('guardian'), async (req, res) => {
    try {
        // 1. Verify if guardian owns this student
        const guardian = await Guardian.findOne({ user: req.user._id, students: req.params.studentId });
        if (!guardian) {
            return res.status(403).json({ message: 'Não autorizado a ver materiais deste aluno.' });
        }

        // 2. Find student's class
        const student = await Student.findById(req.params.studentId);
        if (!student || !student.classId) {
            return res.status(404).json({ message: 'Estudante ou turma não encontrada.' });
        }

        const materials = await Material.find({ class: student.classId })
            .populate('subject', 'name code')
            .populate({
                path: 'teacher',
                populate: { path: 'user', select: 'name' }
            });

        res.json(materials);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Link guardian to a student — Admin
router.post('/enroll', protect, allowRoles('admin'), async (req, res) => {
    const { userId, studentId, phone, relationship } = req.body;

    try {
        // 1. Verificar se o user existe e é 'guardian'
        const user = await User.findById(userId);
        if (!user || user.role !== 'guardian') {
            return res.status(400).json({ message: 'Utilizador inválido ou não é encarregado.' });
        }

        // 2. Verificar se o estudante existe
        const student = await Student.findById(studentId);
        if (!student) {
            return res.status(404).json({ message: 'Estudante não encontrado.' });
        }

        // 3. Encontrar ou criar o perfil de encarregado
        let guardian = await Guardian.findOne({ user: userId });
        if (!guardian) {
            guardian = new Guardian({ user: userId, phone, relationship });
        } else {
            // Update phone and relationship if provided
            if (phone) guardian.phone = phone;
            if (relationship) guardian.relationship = relationship;
        }

        // 4. Adicionar estudante à lista do encarregado (evitar duplicados)
        if (!guardian.students.includes(studentId)) {
            guardian.students.push(studentId);
        }

        await guardian.save();

        res.json({ message: 'Encarregado vinculado com sucesso.', guardian });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Erro ao vincular encarregado.' });
    }
});

export default router;

