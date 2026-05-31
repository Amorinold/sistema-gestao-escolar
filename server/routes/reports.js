import express from 'express';
import PDFDocument from 'pdfkit';
import Grade from '../models/Grade.js';
import Student from '../models/Student.js';
import Guardian from '../models/Guardian.js';
import Subject from '../models/Subject.js';
import { protect, allowRoles } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/boletim/:studentId', protect, async (req, res) => {
    try {
        const { studentId } = req.params;

        // --- VERIFICAÇÃO DE PROPRIEDADE ---
        if (req.user.role === 'student') {
            const myStudentProfile = await Student.findOne({ userId: req.user._id });
            if (!myStudentProfile || myStudentProfile._id.toString() !== studentId) {
                return res.status(403).json({ message: 'Não autorizado a ver este boletim.' });
            }
        } else if (req.user.role === 'guardian') {
            const guardian = await Guardian.findOne({ user: req.user._id, students: studentId });
            if (!guardian) {
                return res.status(403).json({ message: 'Não autorizado a ver o boletim deste educando.' });
            }
        }

        // 1. Buscar Estudante e Turma
        const student = await Student.findById(studentId)
            .populate('userId', 'name')
            .populate('classId', 'name');

        if (!student) return res.status(404).json({ message: 'Estudante não encontrado' });

        // 2. Buscar Notas
        const grades = await Grade.find({ student: studentId }).populate('subject', 'name');

        // 3. Processar Dados (Agrupar por Disciplina)
        const reports = {};
        grades.forEach(g => {
            const subName = g.subject ? g.subject.name : 'N/A';
            if (!reports[subName]) {
                reports[subName] = { "1º Trimestre": [], "2º Trimestre": [], "3º Trimestre": [] };
            }
            if (reports[subName][g.term]) {
                reports[subName][g.term].push(g.score);
            }
        });

        // 4. Criar PDF
        const doc = new PDFDocument({ margin: 50 });

        // Definir Headers da Resposta
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=Boletim_${student.userId.name.replace(/\s+/g, '_')}.pdf`);

        doc.pipe(res);

        // --- CABEÇALHO ---
        doc.fontSize(20).text('SISTEMA DE GESTÃO ESCOLAR (SIGE)', { align: 'center' });
        doc.moveDown(0.5);
        doc.fontSize(14).text('BOLETIM DE NOTAS ACADÉMICAS', { align: 'center' });
        doc.moveDown(1.5);

        doc.fontSize(12).text(`Estudante: ${student.userId.name}`);
        doc.text(`Turma: ${student.classId ? student.classId.name : 'N/A'}`);
        doc.text(`Data de Emissão: ${new Date().toLocaleDateString()}`);
        doc.moveDown(2);

        // --- TABELA ---
        const tableTop = 220;
        const colSubject = 50;
        const colT1 = 250;
        const colT2 = 320;
        const colT3 = 390;
        const colFinal = 460;

        // Cabeçalho da Tabela
        doc.fontSize(10).font('Helvetica-Bold');
        doc.text('DISCIPLINA', colSubject, tableTop);
        doc.text('1º TRIM', colT1, tableTop);
        doc.text('2º TRIM', colT2, tableTop);
        doc.text('3º TRIM', colT3, tableTop);
        doc.text('MÉDIA FINAL', colFinal, tableTop);

        doc.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).stroke();
        doc.font('Helvetica');

        let y = tableTop + 25;
        for (const sub in reports) {
            const terms = reports[sub];
            const calcAvg = (arr) => arr.length > 0 ? (arr.reduce((a, b) => a + b, 0) / arr.length) : null;

            const t1 = calcAvg(terms["1º Trimestre"]);
            const t2 = calcAvg(terms["2º Trimestre"]);
            const t3 = calcAvg(terms["3º Trimestre"]);

            const presentTerms = [t1, t2, t3].filter(t => t !== null);
            const finalAvg = presentTerms.length > 0 ? (presentTerms.reduce((a, b) => a + b, 0) / presentTerms.length) : null;

            doc.text(sub, colSubject, y);
            doc.text(t1 !== null ? t1.toFixed(1) : '-', colT1, y);
            doc.text(t2 !== null ? t2.toFixed(1) : '-', colT2, y);
            doc.text(t3 !== null ? t3.toFixed(1) : '-', colT3, y);
            doc.text(finalAvg !== null ? finalAvg.toFixed(1) : '-', colFinal, y);

            y += 20;

            // Adicionar página se necessário
            if (y > 700) {
                doc.addPage();
                y = 50;
            }
        }

        doc.moveTo(50, y).lineTo(550, y).stroke();
        doc.moveDown(4);

        // --- RODAPÉ ---
        const footerY = doc.page.height - 100;
        doc.moveTo(200, footerY).lineTo(400, footerY).stroke();
        doc.text('Assinatura da Direção Escolar', 0, footerY + 10, { align: 'center' });

        doc.end();

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Erro ao gerar PDF' });
    }
});

// Geração de Pauta de Turma (Class Summary Report)
router.get('/pauta/class/:classId/subject/:subjectId', protect, allowRoles('teacher', 'admin'), async (req, res) => {
    try {
        const { classId, subjectId } = req.params;

        // 1. Buscar Dados
        const students = await Student.find({ classId }).populate('userId', 'name').sort({ 'userId.name': 1 });
        const subject = await Subject.findById(subjectId);
        const grades = await Grade.find({
            subject: subjectId,
            student: { $in: students.map(s => s._id) }
        });

        if (!subject) return res.status(404).json({ message: 'Disciplina não encontrada' });

        // 2. Formatar Resposta PDF
        const doc = new PDFDocument({ margin: 40 });
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=Pauta_${subject.name.replace(/\s+/g, '_')}.pdf`);
        doc.pipe(res);

        // --- CABEÇALHO ---
        doc.fontSize(18).text('SISTEMA DE GESTÃO ESCOLAR (SIGE)', { align: 'center' });
        doc.fontSize(12).text(`PAUTA DE AVALIAÇÃO - ${subject.name.toUpperCase()}`, { align: 'center' });
        doc.moveDown();
        doc.fontSize(10).text(`Disciplina: ${subject.name} (${subject.code})`);
        doc.text(`Data: ${new Date().toLocaleDateString()}`);
        doc.moveDown();

        // --- TABELA ---
        const tableTop = 150;
        const colName = 40;
        const colT1 = 250;
        const colT2 = 300;
        const colT3 = 350;
        const colFinal = 400;
        const colStatus = 480;

        doc.font('Helvetica-Bold');
        doc.text('NOME DO ESTUDANTE', colName, tableTop);
        doc.text('T1', colT1, tableTop);
        doc.text('T2', colT2, tableTop);
        doc.text('T3', colT3, tableTop);
        doc.text('MÉD', colFinal, tableTop);
        doc.text('SITUAÇÃO', colStatus, tableTop);
        doc.moveTo(40, tableTop + 15).lineTo(560, tableTop + 15).stroke();
        doc.font('Helvetica');

        let y = tableTop + 25;
        students.forEach(s => {
            const studentGrades = grades.filter(g => g.student.toString() === s._id.toString());

            const calcAvg = (term) => {
                const termGrades = studentGrades.filter(g => g.term === term);
                return termGrades.length > 0 ? (termGrades.reduce((a, b) => a + b, 0) / termGrades.length) : null;
            };

            const t1 = calcAvg("1º Trimestre");
            const t2 = calcAvg("2º Trimestre");
            const t3 = calcAvg("3º Trimestre");

            const presentTerms = [t1, t2, t3].filter(t => t !== null);
            const finalAvg = presentTerms.length > 0 ? (presentTerms.reduce((a, b) => a + b, 0) / presentTerms.length) : null;

            const status = finalAvg !== null ? (finalAvg >= 10 ? 'Aprovado' : 'Reprovado') : 'Frequência';

            doc.text(s.userId ? s.userId.name : 'N/A', colName, y, { width: 200, ellipsis: true });
            doc.text(t1 !== null ? t1.toFixed(0) : '-', colT1, y);
            doc.text(t2 !== null ? t2.toFixed(0) : '-', colT2, y);
            doc.text(t3 !== null ? t3.toFixed(0) : '-', colT3, y);
            doc.text(finalAvg !== null ? finalAvg.toFixed(1) : '-', colFinal, y);

            if (status === 'Reprovado') doc.fillColor('red');
            doc.text(status, colStatus, y);
            doc.fillColor('black');

            y += 20;

            if (y > 750) {
                doc.addPage();
                y = 40;
            }
        });

        doc.end();

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Erro ao gerar pauta' });
    }
});

export default router;
