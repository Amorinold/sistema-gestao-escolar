import express from 'express';
import Fee from '../models/Fee.js';
import Payment from '../models/Payment.js';
import Student from '../models/Student.js';
import { protect, allowRoles } from '../middlewares/authMiddleware.js';

const router = express.Router();

// GET all fees (Admin)
router.get('/fees', protect, allowRoles('admin'), async (req, res) => {
    try {
        const fees = await Fee.find()
            .populate({ path: 'student', populate: { path: 'userId', select: 'name email' } })
            .sort({ dueDate: -1 });
        res.json(fees);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Erro ao buscar propinas' });
    }
});

// GET fees from a single student
router.get('/fees/:studentId', protect, async (req, res) => {
    try {
        // Here we could check if user is admin, or the student themselves, or guardian
        const fees = await Fee.find({ student: req.params.studentId })
            .populate({ path: 'student', populate: { path: 'userId', select: 'name email' } })
            .sort({ dueDate: -1 });
        res.json(fees);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Erro ao buscar propinas do estudante' });
    }
});

// POST Create a fee
router.post('/fees', protect, allowRoles('admin'), async (req, res) => {
    const { studentId, title, amount, dueDate, year, month } = req.body;
    try {
        const fee = new Fee({
            student: studentId,
            title,
            amount: Number(amount),
            dueDate: new Date(dueDate),
            year: Number(year),
            month,
            status: 'pendente'
        });
        await fee.save();
        res.status(201).json({ message: 'Propina gerada com sucesso!', fee });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Erro ao criar propina' });
    }
});

// POST Pay a fee
router.post('/pay', protect, allowRoles('admin'), async (req, res) => {
    const { feeId, amountPaid, method } = req.body;
    try {
        const fee = await Fee.findById(feeId);
        if (!fee) return res.status(404).json({ message: 'Propina não encontrada' });

        const payment = new Payment({
            fee: feeId,
            student: fee.student,
            amountPaid: Number(amountPaid),
            method,
            recordedBy: req.user._id
        });
        await payment.save();

        // Calcular se o total pago até o momento abateu a dívida (simplificado: 1 pagamento para matar, se for igual ou superior)
        const allPayments = await Payment.find({ fee: feeId });
        const totalPaid = allPayments.reduce((acc, curr) => acc + curr.amountPaid, 0);

        if (totalPaid >= fee.amount) {
            fee.status = 'pago';
        } else if (totalPaid > 0) {
            fee.status = 'parcial';
        }
        await fee.save();

        res.json({ message: 'Pagamento registado com sucesso!', payment, fee });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Erro ao registar pagamento' });
    }
});

// GET general dashboard metrics
router.get('/dashboard', protect, allowRoles('admin'), async (req, res) => {
    try {
        const fees = await Fee.find();
        const payments = await Payment.find();
        
        const totalExpected = fees.reduce((acc, f) => acc + f.amount, 0);
        const totalCollected = payments.reduce((acc, p) => acc + p.amountPaid, 0);
        const totalPending = totalExpected - totalCollected;

        res.json({
            totalExpected,
            totalCollected,
            totalPending,
            feesCount: fees.length,
            paymentsCount: payments.length
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Erro ao carregar dashboard financeiro' });
    }
});

export default router;
