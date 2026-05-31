import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import Material from '../models/Material.js';
import { protect, allowRoles } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Configuração do Multer
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = 'public/uploads/materials';
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

// Upload de Material (Apenas Professores e Admin)
router.post('/upload', protect, allowRoles('teacher', 'admin'), upload.single('file'), async (req, res) => {
    try {
        const { title, description, subjectId, teacherId } = req.body;

        if (!req.file) {
            return res.status(400).json({ message: 'Nenhum ficheiro enviado.' });
        }

        const material = await Material.create({
            title,
            description,
            filePath: `/uploads/materials/${req.file.filename}`,
            fileName: req.file.originalname,
            subject: subjectId,
            teacher: teacherId
        });

        res.status(201).json(material);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Listar Materiais por Disciplina
router.get('/subject/:subjectId', protect, async (req, res) => {
    try {
        const materials = await Material.find({ subject: req.params.subjectId })
            .populate('teacher', 'user')
            .sort({ createdAt: -1 });
        res.json(materials);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Apagar Material
router.delete('/:id', protect, allowRoles('teacher', 'admin'), async (req, res) => {
    try {
        const material = await Material.findById(req.params.id);
        if (!material) return res.status(404).json({ message: 'Material não encontrado.' });

        // Remover ficheiro do disco
        const fullPath = path.join('public', material.filePath);
        if (fs.existsSync(fullPath)) {
            fs.unlinkSync(fullPath);
        }

        await Material.findByIdAndDelete(req.params.id);
        res.json({ message: 'Material removido com sucesso.' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

export default router;
