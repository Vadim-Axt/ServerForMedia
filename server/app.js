const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');
const videoRoutes = require('./routes/videoRoutes');
const historyRoutes = require('./routes/historyRoutes');

const app = express();

app.use(cors());
app.use(express.json());

// Подключение роутов
app.use('/api/auth', authRoutes);
app.use('/api/videos', videoRoutes);
app.use('/api/history', historyRoutes);

module.exports = app;