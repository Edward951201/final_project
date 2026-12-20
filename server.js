require('dotenv').config();
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');

const authRoutes = require('./src/routes/auth');
const paletteRoutes = require('./src/routes/palettes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/palettes', paletteRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' });
});
app.use(express.static(path.join(__dirname, 'public')));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: '伺服器發生錯誤，請稍後再試' });
});
async function start() {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
    console.error('請先在 .env 設定 MONGODB_URI 和 JWT_SECRET（參考 .env.example）');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('MongoDB connected');
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
}
start().catch((err) => {
  console.error('啟動失敗:', err.message);
  process.exit(1);
});