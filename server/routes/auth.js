import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import User from '../models/User.js';
import School from '../models/School.js';

const router = express.Router();

// Registar (apenas admin pode criar outros tipos — aqui simplificamos open register)
router.post(
  '/register',
  body('email').isEmail(),
  body('password').isLength({ min: 6 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { name, email, password, role = 'student' } = req.body;
    try {
      // Identificar escola pelo domínio do email
      const domain = "@" + email.split('@')[1];
      const school = await School.findOne({ emailDomain: domain });
      if (!school) return res.status(400).json({ message: 'Domínio de email não associado a nenhuma escola registada' });

      let user = await User.findOne({ email });
      if (user) return res.status(400).json({ message: 'Email já existe' });

      const salt = await bcrypt.genSalt(10);
      const hashed = await bcrypt.hash(password, salt);
      user = new User({
        schoolId: school._id,
        name,
        email,
        password: hashed,
        role
      });
      await user.save();
      res.status(201).json({ message: 'Utilizador criado para o ' + school.name });
    } catch (err) {
      res.status(500).json({ message: 'Erro servidor' });
    }
  }
);

// Login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'Credenciais inválidas' });
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: 'Credenciais inválidas' });

    const token = jwt.sign(
      { id: user._id, role: user.role, schoolId: user.schoolId },
      process.env.JWT_SECRET || 'segredo',
      { expiresIn: '8h' }
    );
    // opcional: cookie
    res.json({
      token,
      user: { id: user._id, name: user.name, role: user.role, schoolId: user.schoolId }
    });
  } catch (err) {
    res.status(500).json({ message: 'Erro servidor' });
  }
});

export default router;