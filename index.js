const express = require('express');
const cors = require('cors');
const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY;

app.use(cors());
app.use(express.json());

// ====================== PUBLIC ENDPOINTS ======================
app.get('/api/tips', (req, res) => {
  const db = low(new FileSync('tips.json'));
  db.defaults({ tips: [] }).write();
  res.json(db.get('tips').value());
});

app.get('/api/results', (req, res) => {
  const db = low(new FileSync('results.json'));
  db.defaults({ results: [] }).write();
  res.json(db.get('results').value());
});

// ====================== ADMIN ENDPOINTS ======================
app.post('/api/tips', (req, res) => {
  if (req.headers['x-admin-key'] !== ADMIN_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const db = low(new FileSync('tips.json'));
  db.defaults({ tips: [] }).get('tips').push(req.body).write();
  res.json({ success: true, message: 'Tip added' });
});

app.post('/api/results', (req, res) => {
  if (req.headers['x-admin-key'] !== ADMIN_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const db = low(new FileSync('results.json'));
  db.defaults({ results: [] }).get('results').push(req.body).write();
  res.json({ success: true, message: 'Result added' });
});

app.delete('/api/tips', (req, res) => {
  if (req.headers['x-admin-key'] !== ADMIN_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const db = low(new FileSync('tips.json'));
  db.set('tips', []).write();
  res.json({ message: 'All tips cleared' });
});

app.listen(PORT, () => {
  console.log(`🚀 Football Studio Backend running on port ${PORT}`);
});
