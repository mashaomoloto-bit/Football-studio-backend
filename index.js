const express = require('express');
const cors = require('cors');
const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');
const axios = require('axios');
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

// ====================== NEW: FOOTBALL APIs ======================
const API_FOOTBALL_KEY = process.env.API_FOOTBALL_KEY;
const SPORTSMONKS_KEY = process.env.SPORTSMONKS_KEY;

// Get Today's Fixtures (API-Football)
app.get('/api/fixtures/today', async (req, res) => {
  if (!API_FOOTBALL_KEY) return res.status(500).json({ error: "API_FOOTBALL_KEY not configured" });

  try {
    const today = new Date().toISOString().split('T')[0];
    const response = await axios.get('https://v3.football.api-sports.io/fixtures', {
      headers: { 'x-apisports-key': API_FOOTBALL_KEY },
      params: { date: today }
    });
    res.json(response.data.response);
  } catch (error) {
    console.error(error.response?.data || error.message);
    res.status(500).json({ error: "Failed to fetch today's fixtures" });
  }
});

// Get Detailed Prediction Data (Both APIs)
app.get('/api/predict/:fixtureId', async (req, res) => {
  const fixtureId = req.params.fixtureId;

  if (!API_FOOTBALL_KEY) {
    return res.status(500).json({ error: "API_FOOTBALL_KEY not configured" });
  }

  try {
    // 1. API-Football - Fixture + H2H + Statistics
    const afRes = await axios.get(`https://v3.football.api-sports.io/fixtures?id=${fixtureId}`, {
      headers: { 'x-apisports-key': API_FOOTBALL_KEY }
    });

    const fixture = afRes.data.response[0];

    // 2. Sportsmonks - Try to get xG and advanced stats
    let sportsmonksData = null;
    if (SPORTSMONKS_KEY) {
      try {
        const smRes = await axios.get(`https://api.sportmonks.com/v3/football/fixtures/${fixtureId}?include=statistics`, {
          headers: { 'Authorization': `Bearer ${SPORTSMONKS_KEY}` }
        });
        sportsmonksData = smRes.data.data;
      } catch (e) {
        console.log("Sportsmonks data not available for this fixture");
      }
    }

    res.json({
      success: true,
      fixture: fixture,
      sportsmonks: sportsmonksData,
      message: "Data ready for ensemble model"
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch prediction data" });
  }
});

// ====================== ADMIN ENDPOINTS ======================
app.post('/api/tips', (req, res) => {
  if (req.headers['x-admin-key'] !== ADMIN_KEY) return res.status(401).json({ error: 'Unauthorized' });
  const db = low(new FileSync('tips.json'));
  db.defaults({ tips: [] }).get('tips').push(req.body).write();
  res.json({ success: true });
});

app.post('/api/results', (req, res) => {
  if (req.headers['x-admin-key'] !== ADMIN_KEY) return res.status(401).json({ error: 'Unauthorized' });
  const db = low(new FileSync('results.json'));
  db.defaults({ results: [] }).get('results').push(req.body).write();
  res.json({ success: true });
});

app.delete('/api/tips', (req, res) => {
  if (req.headers['x-admin-key'] !== ADMIN_KEY) return res.status(401).json({ error: 'Unauthorized' });
  const db = low(new FileSync('tips.json'));
  db.set('tips', []).write();
  res.json({ message: 'All tips cleared' });
});

app.listen(PORT, () => {
  console.log(`🚀 Backend running on port ${PORT}`);
  console.log('API-Football & Sportsmonks integrated');
});
 

