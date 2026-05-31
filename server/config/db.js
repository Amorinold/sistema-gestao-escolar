// ...existing code...
import mongoose from 'mongoose';

const connectDB = async () => {
  try {
    const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sige';
    // Opcional: configurações adicionais se precisar
    await mongoose.connect(uri, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('✅ Base de dados conectada!');
  } catch (err) {
    console.error('❌ Erro ao ligar à base de dados:', err.message);
    process.exit(1);
  }
};

export default connectDB;
// ...existing code...