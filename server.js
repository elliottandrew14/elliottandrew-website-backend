require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const creationsRoutes = require('./routes/creations');
const mediaRoutes = require('./routes/media');
const printsRoutes = require('./routes/prints');
const errorHandler = require('./middleware/error');

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/creations', creationsRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/prints', printsRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Elliott Andrew API is running',
    timestamp: new Date().toISOString()
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Elliott Andrew Creative Archive API',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      creations: '/api/creations',
      creation: '/api/creations/:id',
      filter: '/api/creations/filter',
      search: '/api/creations/search',
      connections: '/api/creations/connections/:id',
      prints: '/api/prints',
      print: '/api/prints/:print_id',
      printsByCreation: '/api/prints/creation/:entity_id',
      stats: '/api/stats',
      media: '/api/media?path=<file_path>'
    }
  });
});

// Error handler (must be last)
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
  console.log(`📡 API available at http://localhost:${PORT}`);
  console.log(`🏥 Health check: http://localhost:${PORT}/api/health`);
});

module.exports = app;
