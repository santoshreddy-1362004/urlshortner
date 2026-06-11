const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit'); // Rate Limiting
require('dotenv').config();

const { initDb } = require('./db');
const { connectRedis } = require('./redis');
const urlRoutes = require('./routes/urlRoutes');
const { redirectUrl } = require('./controllers/urlController');

const app = express();
app.set('trust proxy', 1); // Trust the first proxy (Docker/Nginx)
app.use(cors());
app.use(express.json());

// 🛡️ Rate Limiting: Max 50 requests per 15 minutes per IP
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 50 });
app.use('/api', limiter);

app.use('/api', urlRoutes);
app.get('/:shortId', redirectUrl); // Catch-all for redirects

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await initDb();
  await connectRedis();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on port ${PORT}`);
  });
};

startServer();