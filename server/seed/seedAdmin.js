require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');

const run = async () => {
  await connectDB();
  const email = process.env.ADMIN_EMAIL || 'admin@escola.local';
  let admin = await User.findOne({ email });
  if (admin) {
    console.log('Admin já existe');
    process.exit(0);
  }
  const salt = await bcrypt.genSalt(10);
  const hashed = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'admin123', salt);
  admin = new User({ name: 'Admin', email, password: hashed, role: 'admin' });
  await admin.save();
  console.log('Admin criado:', email);
  process.exit(0);
};

run();
