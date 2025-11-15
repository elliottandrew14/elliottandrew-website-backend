const express = require('express');
const router = express.Router();
const Print = require('../models/Print');
const Creation = require('../models/Creation');

// GET /api/prints - Get all prints with filtering
router.get('/', async (req, res) => {
  try {
    const {
      status,
      entity_id,
      limit = 100,
      page = 1
    } = req.query;

    // Build filter object
    const filter = { published: true };

    if (status) {
      // Support multiple statuses: ?status=in-stock,limited-edition
      const statuses = status.split(',');
      filter.status = { $in: statuses };
    }

    if (entity_id) {
      filter.entity_id = entity_id;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const prints = await Print.find(filter)
      .sort({ print_date: -1, print_id: 1 })
      .limit(parseInt(limit))
      .skip(skip);

    const total = await Print.countDocuments(filter);

    res.json({
      success: true,
      data: prints,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching prints:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch prints'
    });
  }
});

// GET /api/prints/:print_id - Get single print by print_id
router.get('/:print_id', async (req, res) => {
  try {
    const print = await Print.findOne({ print_id: req.params.print_id });

    if (!print) {
      return res.status(404).json({
        success: false,
        error: 'Print not found'
      });
    }

    // Also fetch the related creation
    const creation = await Creation.findOne({ entity_id: print.entity_id });

    res.json({
      success: true,
      data: {
        print,
        creation
      }
    });
  } catch (error) {
    console.error('Error fetching print:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch print'
    });
  }
});

// GET /api/prints/creation/:entity_id - Get all prints for a creation
router.get('/creation/:entity_id', async (req, res) => {
  try {
    const prints = await Print.find({
      entity_id: req.params.entity_id,
      published: true
    }).sort({ edition_number: 1 });

    res.json({
      success: true,
      data: prints
    });
  } catch (error) {
    console.error('Error fetching prints for creation:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch prints'
    });
  }
});

module.exports = router;
