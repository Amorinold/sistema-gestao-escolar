import express from 'express';
const router = express.Router();
import CalendarEvent from '../models/CalendarEvent.js';
import { protect, allowRoles } from '../middlewares/authMiddleware.js';

// Ver todos os eventos - todos os usuários autenticados
router.get('/', protect, async (req, res) => {
    try {
        const events = await CalendarEvent.find()
            .populate('subject', 'name')
            .populate('class', 'name')
            .populate({
                path: 'teacher',
                populate: { path: 'user', select: 'name' }
            })
            .sort({ date: 1, time: 1 });
        res.json(events);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Erro ao procurar eventos no calendário" });
    }
});

// Criar evento - apenas admin
router.post('/', protect, allowRoles('admin'), async (req, res) => {
    try {
        const { title, description, date, time, type, subject, teacher, class: classId } = req.body;
        const event = new CalendarEvent({
            title,
            description,
            date,
            time,
            type,
            subject: subject || null,
            teacher: teacher || null,
            class: classId || null,
            createdBy: req.user._id
        });
        await event.save();
        res.status(201).json({ message: "Evento criado com sucesso", event });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Erro ao criar evento" });
    }
});

// Atualizar evento - apenas admin
router.put('/:id', protect, allowRoles('admin'), async (req, res) => {
    try {
        const { title, description, date, time, type, subject, teacher, class: classId } = req.body;
        const event = await CalendarEvent.findByIdAndUpdate(
            req.params.id,
            { title, description, date, time, type, subject, teacher, class: classId },
            { new: true }
        );
        if (!event) return res.status(404).json({ message: "Evento não encontrado" });
        res.json({ message: "Evento atualizado com sucesso", event });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Erro ao atualizar evento" });
    }
});

// Eliminar evento - apenas admin
router.delete('/:id', protect, allowRoles('admin'), async (req, res) => {
    try {
        const event = await CalendarEvent.findByIdAndDelete(req.params.id);
        if (!event) return res.status(404).json({ message: "Evento não encontrado" });
        res.json({ message: "Evento eliminado com sucesso" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Erro ao eliminar evento" });
    }
});

export default router;
