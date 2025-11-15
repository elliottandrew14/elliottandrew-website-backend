const express = require('express');
const router = express.Router();
const Creation = require('../models/Creation');

// @route   GET /api/creations
// @desc    Get all published creations
// @access  Public
router.get('/', async (req, res, next) => {
  try {
    const {
      limit = 25,
      page = 1,
      sort = '-year'  // Default: newest first
    } = req.query;

    const creations = await Creation.find({ published: true })
      .sort(sort)
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .select('-__v');  // Exclude version key

    const total = await Creation.countDocuments({ published: true });

    res.json({
      success: true,
      count: creations.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: creations
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/creations/filter
// @desc    Filter creations by multiple criteria
// @access  Public
router.get('/filter', async (req, res, next) => {
  try {
    const {
      year,
      month,
      day,
      medium,
      tags,
      tag,
      type,
      location,
      city,
      state,
      country,
      connections,
      filter_mode = 'any', // Global filter mode: 'all' or 'any'
      limit = 25,
      page = 1,
      sort = '-year'
    } = req.query;

    // Build filter object
    const filter = { published: true };

    if (year) {
      // Support multiple years: ?year=2024,2025
      const years = year.split(',').map(y => parseInt(y));
      filter.year = { $in: years };
    }

    if (month) {
      // Support multiple months: ?month=1,2,3
      const months = month.split(',').map(m => parseInt(m));
      filter.date_created_month = { $in: months };
    }

    if (day) {
      // Support multiple days: ?day=1,15,31
      const days = day.split(',').map(d => parseInt(d));
      filter.date_created_day = { $in: days };
    }

    if (medium) {
      // Support multiple media: ?medium=video,photography
      // Mode: 'all' = must have all (AND), 'any' = match any (OR)
      const media = medium.split(',');
      filter.medium = filter_mode === 'all' ? { $all: media } : { $in: media };
    }

    if (tags || tag) {
      // Support multiple tags: ?tags=walking,attention or ?tag=walking,attention
      // Mode: 'all' = must have all (AND), 'any' = match any (OR)
      const tagParam = tags || tag;
      const tagList = tagParam.split(',');
      filter.tags = filter_mode === 'all' ? { $all: tagList } : { $in: tagList };
    }

    if (type) {
      // Support multiple types: ?type=object,arrangement
      const types = type.split(',');
      filter.type = { $in: types };
    }

    if (city) {
      // Support multiple cities: ?city=St Louis,Paris
      // Mode: 'all' = must have all (AND), 'any' = match any (OR)
      const cities = city.split(',');
      filter.city = filter_mode === 'all' ? { $all: cities } : { $in: cities };
    }

    if (state) {
      // Support multiple states: ?state=MO,NY
      const states = state.split(',');
      filter.state = { $in: states };
    }

    if (country) {
      // Support multiple countries: ?country=USA,France
      // Mode: 'all' = must have all (AND), 'any' = match any (OR)
      const countries = country.split(',');
      filter.country = filter_mode === 'all' ? { $all: countries } : { $in: countries };
    }

    if (connections) {
      // Support multiple connection counts: ?connections=0,1,5+
      // Note: Connection counts always use OR logic (ANY mode) since a creation
      // can't have multiple connection counts simultaneously
      const connCounts = connections.split(',');
      const connFilters = connCounts.map(c => {
        if (c === '5+') {
          return { connection_count: { $gte: 5 } };
        }
        return { connection_count: parseInt(c) };
      });
      if (connFilters.length === 1) {
        Object.assign(filter, connFilters[0]);
      } else {
        filter.$or = connFilters;
      }
    }

    if (location) {
      filter.$or = [
        { location_created: new RegExp(location, 'i') },
        { location_captured: new RegExp(location, 'i') }
      ];
    }

    const creations = await Creation.find(filter)
      .sort(sort)
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .select('-__v');

    const total = await Creation.countDocuments(filter);

    res.json({
      success: true,
      count: creations.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      filters: { year, month, day, medium, tags, tag, type, city, state, country, connections, location },
      data: creations
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/creations/search
// @desc    Text search across title, tags, description, and other fields
// @access  Public
router.get('/search', async (req, res, next) => {
  try {
    const { q, limit = 25, page = 1 } = req.query;

    if (!q) {
      return res.status(400).json({
        success: false,
        error: 'Search query (q) is required'
      });
    }

    // Build search query with regex for flexibility
    const searchConditions = [];

    // Add searches for specific fields
    searchConditions.push({ entity_id: { $regex: q, $options: 'i' } });
    searchConditions.push({ title: { $regex: q, $options: 'i' } });
    searchConditions.push({ medium: { $regex: q, $options: 'i' } });
    searchConditions.push({ type: { $regex: q, $options: 'i' } });
    searchConditions.push({ description: { $regex: q, $options: 'i' } });
    searchConditions.push({ tags: { $regex: q, $options: 'i' } });

    // Check if query is a number for year search
    const yearNum = parseInt(q);
    if (!isNaN(yearNum)) {
      searchConditions.push({ year: yearNum });
    }

    const creations = await Creation.find({
      $and: [
        { published: true },
        { $or: searchConditions }
      ]
    })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .select('-__v');

    res.json({
      success: true,
      count: creations.length,
      query: q,
      data: creations
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/creations/connections/:id
// @desc    Get connected works for a creation
// @access  Public
router.get('/connections/:id', async (req, res, next) => {
  try {
    const creation = await Creation.findOne({
      entity_id: req.params.id,
      published: true
    });

    if (!creation) {
      return res.status(404).json({
        success: false,
        error: `Creation ${req.params.id} not found`
      });
    }

    // Get outgoing connections
    const outgoing = creation.outgoing_connections || [];

    // Get incoming connections (works that reference this one)
    const incoming = await Creation.find({
      outgoing_connections: req.params.id,
      published: true
    }).select('entity_id title year medium');

    // Get full data for outgoing connections
    const outgoingData = await Creation.find({
      entity_id: { $in: outgoing },
      published: true
    }).select('entity_id title year medium images');

    res.json({
      success: true,
      entity_id: req.params.id,
      connections: {
        outgoing: outgoingData,
        incoming: incoming,
        total: outgoingData.length + incoming.length
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/stats
// @desc    Get statistics about the collection
// @access  Public
router.get('/stats', async (req, res, next) => {
  try {
    const total = await Creation.countDocuments({ published: true });

    // Group by year
    const byYear = await Creation.aggregate([
      { $match: { published: true } },
      { $group: { _id: '$year', count: { $sum: 1 } } },
      { $sort: { _id: -1 } }
    ]);

    // Group by medium
    const byMedium = await Creation.aggregate([
      { $match: { published: true } },
      { $group: { _id: '$medium', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Group by type
    const byType = await Creation.aggregate([
      { $match: { published: true } },
      { $group: { _id: '$type', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Get all unique tags
    const tagStats = await Creation.aggregate([
      { $match: { published: true } },
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 20 }  // Top 20 tags
    ]);

    res.json({
      success: true,
      stats: {
        total,
        by_year: byYear,
        by_medium: byMedium,
        by_type: byType,
        top_tags: tagStats
      }
    });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/creations/:id
// @desc    Get single creation by entity_id
// @access  Public
// NOTE: This MUST be last to avoid matching specific routes like /filter, /search, etc.
router.get('/:id', async (req, res, next) => {
  try {
    const creation = await Creation.findOne({
      entity_id: req.params.id,
      published: true
    }).select('-__v');

    if (!creation) {
      return res.status(404).json({
        success: false,
        error: `Creation ${req.params.id} not found`
      });
    }

    res.json({
      success: true,
      data: creation
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
