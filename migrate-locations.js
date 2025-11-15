/**
 * Migrate MongoDB Location Fields
 *
 * Updates existing documents with city/state/country parsed from
 * location_created, location_captured, and location_added fields.
 */

const mongoose = require('mongoose');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://elliott:The7Fountainhead!@elliottandrew.cmjkxaq.mongodb.net/portfolio?appName=elliottandrew';

function parseLocation(locationStr) {
  if (!locationStr || !locationStr.trim()) {
    return { city: '', state: '', country: '' };
  }

  const parts = locationStr.split(',').map(p => p.trim());

  if (parts.length === 3) {
    // City, State, Country
    return { city: parts[0], state: parts[1], country: parts[2] };
  } else if (parts.length === 2) {
    // Could be "City, State" or "City, Country"
    // Assume State if it's 2 letters, otherwise Country
    if (parts[1].length === 2 && parts[1] === parts[1].toUpperCase()) {
      return { city: parts[0], state: parts[1], country: 'USA' };
    } else {
      return { city: parts[0], state: '', country: parts[1] };
    }
  } else if (parts.length === 1) {
    // Just city or country
    return { city: parts[0], state: '', country: '' };
  }

  return { city: '', state: '', country: '' };
}

async function main() {
  console.log('='.repeat(70));
  console.log('MIGRATE MONGODB LOCATION FIELDS');
  console.log('='.repeat(70));

  // Connect to MongoDB
  console.log('\n🔌 Connecting to MongoDB...');
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');
  } catch (error) {
    console.error('❌ Error connecting to MongoDB:', error.message);
    process.exit(1);
  }

  const db = mongoose.connection.db;
  const collection = db.collection('creations');

  // Get all documents
  console.log('\n📖 Reading existing documents...');
  const documents = await collection.find({}).toArray();
  console.log(`Found ${documents.length} documents`);

  // Update each document
  console.log('\n🔄 Updating documents with city/state/country...');
  let updatedCount = 0;

  for (const doc of documents) {
    // Parse location fields
    const locCreated = parseLocation(doc.location_created || '');
    const locCaptured = parseLocation(doc.location_captured || '');
    const locAdded = parseLocation(doc.location_added || '');

    // Primary location (created for projects, captured fallback for photos)
    const primaryCity = locCreated.city || locCaptured.city;
    const primaryState = locCreated.state || locCaptured.state;
    const primaryCountry = locCreated.country || locCaptured.country;

    // Update document
    await collection.updateOne(
      { _id: doc._id },
      {
        $set: {
          // Primary location fields
          city: primaryCity,
          state: primaryState,
          country: primaryCountry,
          // Specific location fields
          city_created: locCreated.city,
          state_created: locCreated.state,
          country_created: locCreated.country,
          city_captured: locCaptured.city,
          state_captured: locCaptured.state,
          country_captured: locCaptured.country,
          city_added: locAdded.city,
          state_added: locAdded.state,
          country_added: locAdded.country,
        }
      }
    );

    updatedCount++;

    // Show progress
    if (updatedCount % 10 === 0) {
      console.log(`  Updated ${updatedCount}/${documents.length}...`);
    }
  }

  console.log('\n' + '='.repeat(70));
  console.log('MIGRATION COMPLETE');
  console.log('='.repeat(70));
  console.log(`✅ Updated ${updatedCount} documents with city/state/country fields`);
  console.log('\nDocuments now have:');
  console.log('  - city, state, country (primary)');
  console.log('  - city_created, state_created, country_created');
  console.log('  - city_captured, state_captured, country_captured');
  console.log('  - city_added, state_added, country_added');

  await mongoose.connection.close();
  process.exit(0);
}

main().catch(error => {
  console.error('Migration failed:', error);
  process.exit(1);
});
