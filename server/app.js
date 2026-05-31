import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import bodyParser from 'body-parser';
import cors from 'cors';

import connectDB from './config/db.js';
import { protect } from './middlewares/authMiddleware.js';


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Conexão à DB
connectDB();

const app = express();

// Middlewares
app.use(morgan('dev'));
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());
app.use(cookieParser());
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));

// Views e assets
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, '..', 'public')));

// Routers
import authRoutes from './routes/auth.js';
import usersRoutes from './routes/users.js';
import studentsRoutes from './routes/students.js';
import teachersRoutes from './routes/teachers.js';
import classesRoutes from './routes/classes.js';
import gradesRoutes from './routes/grades.js';
import noticesRoutes from './routes/notices.js';
import adminRoutes from './routes/admin.js';
import subjectRoutes from "./routes/subject.js";
import attendanceRoutes from "./routes/attendance.js";
import guardianRoutes from "./routes/guardians.js";
import calendarRoutes from "./routes/calendar.js";
import reportsRoutes from "./routes/reports.js";

import materialsRoutes from "./routes/materials.js";
import messagesRoutes from "./routes/messages.js";
import financeRoutes from "./routes/finance.js";

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/students', studentsRoutes);
app.use('/api/teachers', teachersRoutes);
app.use('/api/classes', classesRoutes);
app.use('/api/grades', gradesRoutes);
app.use('/api/notices', noticesRoutes);
app.use('/admin', adminRoutes);
app.use("/api/subjects", subjectRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/guardians", guardianRoutes);
app.use("/api/calendar", calendarRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/materials", materialsRoutes);
app.use("/api/messages", messagesRoutes);
app.use("/api/finance", financeRoutes);

// Páginas simples
// Serve index.html static at root via express.static (line 37)
app.get('/', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'index.html')));

// Dashboard protegido (Manteve-se caso queira aceder via URL, mas index.html trata isso via JS)
app.get('/dashboard', protect, (req, res) => {
  res.render('dashboard', { user: req.user });
});

// Logout
app.get('/logout', (req, res) => {
  res.clearCookie('token');
  res.redirect('/');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server a correr na porta ${PORT}`));