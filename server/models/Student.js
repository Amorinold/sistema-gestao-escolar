/*const mongoose = require('mongoose');

const StudentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  registrationNumber: { type: String, unique: true, required: true },
  class: { type: mongoose.Schema.Types.ObjectId, ref: 'Class' },
  guardian: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // role guardian
  birthDate: Date,
  address: String
});

module.exports = mongoose.model('Student', StudentSchema);*/

import mongoose from 'mongoose';

const StudentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class' },
  registrationNumber: { type: String }, // Optional: Matriculation number
  guardianEmail: { type: String } // Optional: Link to guardian via email
}, { timestamps: true });

export default mongoose.model('Student', StudentSchema);