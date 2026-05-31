import mongoose from "mongoose";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";

dotenv.config();

import User from "../models/User.js";
import Teacher from "../models/Teacher.js";
import Student from "../models/Student.js";
import Guardian from "../models/Guardian.js";
import School from "../models/School.js";

const seed = async () => {
  try {
    console.log("🔌 A ligar à base de dados...");
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ Base de dados conectada!");

    // Limpar coleções
    console.log("🧹 A limpar colecções existentes...");
    await School.deleteMany();
    await User.deleteMany();
    await Teacher.deleteMany();
    await Student.deleteMany();
    await Guardian.deleteMany();
    console.log("✔️ Colecções limpas.");

    // Criar Escola Base
    const defaultSchool = await School.create({
      name: "Escola Principal SIGE",
      slug: "escola-sige",
      emailDomain: "sige.com"
    });
    console.log("✔️ Escola principal criada.");

    // Função utilitária para criar users com hash
    const createUser = async (name, email, password, role) => {
      const hashed = await bcrypt.hash(password, 10);
      return await User.create({ schoolId: defaultSchool._id, name, email, password: hashed, role });
    };

    // -----------------------------
    // Criar ADMIN
    // -----------------------------
    await createUser("Administrador", "admin@sige.com", "123456", "admin");
    console.log("✔️ Admin criado: admin@sige.com");

    // -----------------------------
    // Criar PROFESSORES
    // -----------------------------
    const teacherUser1 = await createUser("Professor João", "joao@sige.com", "123456", "teacher");
    await Teacher.create({ user: teacherUser1._id, subject: "Matemática" });

    const teacherUser2 = await createUser("Professora Ana", "ana@sige.com", "123456", "teacher");
    await Teacher.create({ user: teacherUser2._id, subject: "Física" });

    console.log("✔️ Professores criados.");

    // -----------------------------
    // Criar ENCARREGADOS
    // -----------------------------
    const guardianUser1 = await createUser("Carlos Mendes", "carlos@sige.com", "123456", "guardian");
    const guardian1 = await Guardian.create({ user: guardianUser1._id, phone: "923000111" });

    const guardianUser2 = await createUser("Maria José", "maria@sige.com", "123456", "guardian");
    const guardian2 = await Guardian.create({ user: guardianUser2._id, phone: "923000222" });

    console.log("✔️ Encarregados criados.");

    // -----------------------------
    // Criar ESTUDANTES
    // -----------------------------
    const studentUser1 = await createUser("Estudante Pedro", "pedro@sige.com", "123456", "student");
    const student1 = await Student.create({
      userId: studentUser1._id,
      registrationNumber: "STU001",
      guardianEmail: "carlos@sige.com"
    });
    // Link to guardian model students array
    guardian1.students.push(student1._id);
    await guardian1.save();

    const studentUser2 = await createUser("Estudante Sofia", "sofia@sige.com", "123456", "student");
    const student2 = await Student.create({
      userId: studentUser2._id,
      registrationNumber: "STU002",
      guardianEmail: "maria@sige.com"
    });
    guardian2.students.push(student2._id);
    await guardian2.save();

    console.log("✔️ Estudantes criados e ligados aos encarregados.");

    console.log("🎉 Seed completo criado com sucesso!");
    process.exit(0);

  } catch (err) {
    console.error("❌ Erro ao criar SEED:", err);
    process.exit(1);
  }
};

seed();
