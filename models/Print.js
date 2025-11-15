const mongoose = require('mongoose');

const printSchema = new mongoose.Schema({
  ulid: {
    type: String,
    required: true,
    unique: true
  },
  entity_id: {
    type: String,
    required: true,
    index: true // Index for faster queries
  },
  print_id: {
    type: String,
    required: true,
    unique: true
  },
  type: String,
  title: String,
  medium: String,
  size_inches: String,
  edition_number: Number,
  edition_total: Number,
  print_date: Date,
  source_file: String,
  location_stored: String,
  framed: Boolean,
  tags: [String],
  notes: String,

  // Status for selling
  status: {
    type: String,
    enum: ['in-stock', 'limited-edition', 'creatable', 'sold', 'reserved'],
    default: 'creatable'
  },

  // Price
  price: {
    type: Number,
    default: 0
  },

  // Image reference (if different from creation)
  image_path: String,

  published: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Index for filtering by status
printSchema.index({ status: 1 });
printSchema.index({ entity_id: 1, status: 1 });

module.exports = mongoose.model('Print', printSchema);
