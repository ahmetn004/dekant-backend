const mongoose = require('mongoose');

async function connectDB() {
  try {
    mongoose.set('sanitizeFilter', true);
    mongoose.set('strictQuery', true);
    await mongoose.connect(process.env.MONGODB_URI, {
      dbName: 'parfimerija',
      autoIndex: process.env.NODE_ENV !== 'production'
    });
    console.log('MongoDB connected');
  } catch (error) {
    console.error('Database connection failed:', error.name || 'UnknownError');
    process.exit(1);
  }
}

module.exports = connectDB;
