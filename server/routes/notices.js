import express from 'express';
const router = express.Router();
import Notice from '../models/Notice.js';
import { protect, allowRoles } from '../middlewares/authMiddleware.js';

// Criar aviso — admin
router.post('/', protect, allowRoles('admin'), async (req, res) => {
  try {
    const { title, content, audience } = req.body;
    const notice = new Notice({
      title,
      content,
      audience: audience || 'all',
      createdBy: req.user._id
    });
    await notice.save();
    res.status(201).json({ message: "Aviso publicado" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erro ao criar aviso" });
  }
});

// Ver avisos — filtrados por role
router.get('/', protect, async (req, res) => {
  try {
    let query = {};
    const role = req.user.role;

    if (role === 'student') {
      query = { audience: { $in: ['all', 'students'] } };
    } else if (role === 'guardian') {
      query = { audience: { $in: ['all', 'guardians'] } };
    } else if (role === 'teacher') {
      query = { audience: { $in: ['all', 'teachers'] } };
    }
    // Admins see everything (query stays empty)

    const notices = await Notice.find(query).sort({ createdAt: -1 });
    res.json(notices);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erro ao buscar avisos" });
  }
});

// Atualizar aviso — admin
router.put('/:id', protect, allowRoles('admin'), async (req, res) => {
  try {
    const { title, content, audience } = req.body;
    const notice = await Notice.findByIdAndUpdate(
      req.params.id,
      { title, content, audience },
      { new: true }
    );
    if (!notice) return res.status(404).json({ message: "Aviso não encontrado" });
    res.json({ message: "Aviso atualizado com sucesso", notice });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erro ao atualizar aviso" });
  }
});

export default router;
