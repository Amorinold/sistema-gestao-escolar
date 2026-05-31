import express from 'express';
import Message from '../models/Message.js';
import User from '../models/User.js';
import Teacher from '../models/Teacher.js';
import Student from '../models/Student.js';
import Guardian from '../models/Guardian.js';
import Class from '../models/Class.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Enviar mensagem
router.post('/', protect, async (req, res) => {
    try {
        const { recipientId, subject, content } = req.body;
        if (!recipientId || !content) {
            return res.status(400).json({ message: 'Destinatário e conteúdo são obrigatórios.' });
        }

        const newMessage = new Message({
            sender: req.user._id,
            recipient: recipientId,
            subject,
            content
        });

        await newMessage.save();
        res.status(201).json(newMessage);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Caixa de Entrada (Inbox)
router.get('/inbox', protect, async (req, res) => {
    try {
        const messages = await Message.find({ recipient: req.user._id })
            .populate('sender', 'name email role')
            .sort({ createdAt: -1 });
        res.json(messages);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Mensagens Enviadas (Sent)
router.get('/sent', protect, async (req, res) => {
    try {
        const messages = await Message.find({ sender: req.user._id })
            .populate('recipient', 'name email role')
            .sort({ createdAt: -1 });
        res.json(messages);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Marcar como lida
router.patch('/:id/read', protect, async (req, res) => {
    try {
        const message = await Message.findOneAndUpdate(
            { _id: req.params.id, recipient: req.user._id },
            { readAt: new Date() },
            { new: true }
        );
        if (!message) return res.status(404).json({ message: 'Mensagem não encontrada.' });
        res.json(message);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Contagem de não lidas
router.get('/unread-count', protect, async (req, res) => {
    try {
        const count = await Message.countDocuments({ recipient: req.user._id, readAt: null });
        res.json({ count });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Lista de possíveis destinatários baseada na função
router.get('/recipients', protect, async (req, res) => {
    try {
        const role = req.user.role;
        let recipients = [];

        if (role === 'admin') {
            // Admin fala com todos
            recipients = await User.find({ _id: { $ne: req.user._id } }, 'name role email').sort({ name: 1 });
        }
        else if (role === 'teacher') {
            // Professor fala com Admins, outros Professores, e pais/alunos das suas turmas
            // Simplificado por agora: Todos os Users de papel Admin e Teacher
            recipients = await User.find({
                role: { $in: ['admin', 'teacher', 'guardian', 'student'] },
                _id: { $ne: req.user._id }
            }, 'name role email').sort({ name: 1 });
        }
        else {
            // Estudantes e Encarregados falam com Admins e Professores
            recipients = await User.find({
                role: { $in: ['admin', 'teacher'] },
                _id: { $ne: req.user._id }
            }, 'name role email').sort({ name: 1 });
        }

        res.json(recipients);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

export default router;
