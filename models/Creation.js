const mongoose = require('mongoose');

const CreationSchema = new mongoose.Schema({
  // Core identification
  entity_id: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  ulid: {
    type: String,
    index: true
  },

  // Basic info
  type: String,  // object, arrangement, etc.
  title: {
    type: String,
    required: true,
    index: true
  },

  // Dates
  created_at: String,
  year: {
    type: Number,
    index: true
  },
  date_created_year: Number,
  date_created_month: Number,
  date_created_day: Number,
  date_captured_year: Number,
  date_captured_month: Number,
  date_captured_day: Number,
  date_added_year: Number,
  date_added_month: Number,
  date_added_day: Number,

  // Media details
  medium: {
    type: [String],
    index: true
  },
  materials: [String],  // Physical materials used (wood, cardboard, metal, etc.)
  status: String,
  path: String,
  has_folder: Boolean,
  media_file: String,
  contains: String,
  size: String,
  aspect_ratio: String,
  duration: String,

  // Locations (legacy - single string)
  location_created: String,
  location_captured: String,
  location_added: String,

  // Locations (structured)
  city: String,
  state: String,
  country: String,
  city_created: String,
  state_created: String,
  country_created: String,
  city_captured: String,
  state_captured: String,
  country_captured: String,
  city_added: String,
  state_added: String,
  country_added: String,

  // Connections
  outgoing_connections: [String],  // Array of E-##### IDs
  incoming_connections: [String],  // Array of E-##### IDs
  connection_count: Number,

  // Categorization
  tags: [String],
  selections: [String],
  context: String,
  format: [String],  // Event, project, installation, etc.

  // Website-specific
  published: {
    type: Boolean,
    default: false,
    index: true
  },
  external_url: String,  // Link to external project page (e.g., Cargo site)

  // Images/media for website
  images: [String],  // Paths to optimized images
  video: String,  // Path to video file

  // Metadata
  description: String,
  notes: String,

}, {
  timestamps: true  // Adds createdAt and updatedAt
});

// Indexes for common queries
CreationSchema.index({ published: 1, year: -1 });
CreationSchema.index({ published: 1, medium: 1 });
CreationSchema.index({ tags: 1 });

// Text index for search
CreationSchema.index({
  title: 'text',
  tags: 'text',
  description: 'text',
  location_created: 'text',
  city: 'text',
  state: 'text',
  country: 'text'
});

module.exports = mongoose.model('Creation', CreationSchema);
