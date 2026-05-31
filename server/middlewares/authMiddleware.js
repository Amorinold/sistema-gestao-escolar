import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Proteger rotas
// Proteger rotas
export const protect = async (req, res, next) => {
  const token =
    req.cookies?.token ||
    (req.headers.authorization?.startsWith("Bearer ") &&
      req.headers.authorization.split(" ")[1]);

  if (!token) {
    if (req.originalUrl.startsWith('/api') || req.originalUrl.startsWith('/admin')) {
      return res.status(401).json({ message: 'Não autorizado, por favor faça login' });
    }
    return res.redirect('/login');
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'segredo');

    const user = await User.findById(decoded.id).select('-password').lean();
    if (!user) {
      if (req.originalUrl.startsWith('/api') || req.originalUrl.startsWith('/admin')) {
        return res.status(401).json({ message: 'Utilizador não encontrado' });
      }
      return res.redirect('/login');
    }

    req.user = user;
    next();

  } catch (err) {
    console.log('Token inválido:', err);
    if (req.originalUrl.startsWith('/api') || req.originalUrl.startsWith('/admin')) {
      return res.status(401).json({ message: 'Token inválido' });
    }
    return res.redirect('/login');
  }
};

// Autorizar por funções (roles)
export const allowRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Sem permissão' });
    }
    next();
  };
};
