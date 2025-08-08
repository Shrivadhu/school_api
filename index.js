// index.js
const express = require('express');
const { body, query, validationResult } = require('express-validator');
const pool = require('./db');
require('dotenv').config();

const app = express();
app.use(express.json());

// Haversine distance formula
function haversineDistance(lat1, lon1, lat2, lon2) {
  const toRad = v => (v * Math.PI) / 180;
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) ** 2;
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

// POST /addSchool - Add a new school
app.post(
  '/addSchool',
  body('name').notEmpty().withMessage('Name is required'),
  body('address').notEmpty().withMessage('Address is required'),
  body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Latitude must be between -90 and 90'),
  body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Longitude must be between -180 and 180'),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ success: false, errors: errors.array() });

    const { name, address, latitude, longitude } = req.body;

    try {
      const [result] = await pool.execute(
        'INSERT INTO schools (name, address, latitude, longitude) VALUES (?, ?, ?, ?)',
        [name, address, latitude, longitude]
      );
      const [school] = await pool.execute(
        'SELECT * FROM schools WHERE id = ?',
        [result.insertId]
      );

      res.status(201).json({
        success: true,
        message: 'School added successfully',
        school: school[0]
      });
    } catch (err) {
      console.error("Database error:", err);
      res.status(500).json({ success: false, message: 'Database error' });
    }
  }
);

// GET /listSchools - Get schools sorted by proximity
app.get(
  '/listSchools',
  query('latitude').isFloat({ min: -90, max: 90 }).withMessage('Latitude must be between -90 and 90'),
  query('longitude').isFloat({ min: -180, max: 180 }).withMessage('Longitude must be between -180 and 180'),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ success: false, errors: errors.array() });

    const userLat = parseFloat(req.query.latitude);
    const userLon = parseFloat(req.query.longitude);

    try {
      const [rows] = await pool.execute('SELECT * FROM schools');

      const schools = rows.map(s => ({
        ...s,
        distance_km: parseFloat(
          haversineDistance(userLat, userLon, s.latitude, s.longitude).toFixed(2)
        )
      }));

      schools.sort((a, b) => a.distance_km - b.distance_km);

      res.json({ success: true, count: schools.length, schools });
    } catch (err) {
      console.error("Database error:", err);
      res.status(500).json({ success: false, message: 'Database error' });
    }
  }
);

// Health check route
app.get('/', (req, res) => {
  res.json({ success: true, message: 'API is running' });
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
