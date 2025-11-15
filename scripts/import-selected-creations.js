require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const Creation = require('../models/Creation');

// Parse CSV line
function parseCSVLine(line) {
  const values = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      values.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  values.push(current.trim());
  return values;
}

// Connect to MongoDB
async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB Connected');
  } catch (error) {
    console.error('❌ MongoDB Connection Error:', error);
    process.exit(1);
  }
}

async function importSelectedCreations() {
  const csvPath = '/Users/elliottandrew/Desktop/Operating/Catalogs/creations_catalog.csv';
  const selectedIds = ['E-00018', 'E-00020', 'E-00021', 'E-00022'];

  try {
    const fileContent = fs.readFileSync(csvPath, 'utf-8');
    const lines = fileContent.split('\n').filter(line => line.trim());

    // Get headers
    const headers = parseCSVLine(lines[0]);
    console.log(`\n📋 Headers: ${headers.length} columns\n`);

    let imported = 0;
    let updated = 0;
    let skipped = 0;

    for (let i = 1; i < lines.length; i++) {
      const values = parseCSVLine(lines[i]);

      if (values.length < headers.length) {
        continue;
      }

      const row = {};
      headers.forEach((header, index) => {
        row[header] = values[index] || '';
      });

      // Only import selected IDs
      if (!selectedIds.includes(row.entity_id)) {
        skipped++;
        continue;
      }

      // Parse tags
      const tags = row.tags ? row.tags.split(';').map(t => t.trim()).filter(Boolean) : [];

      // Parse medium (semicolon separated)
      const medium = row.medium ? row.medium.split(';').map(m => m.trim()).filter(Boolean) : [];

      // Parse materials (semicolon separated)
      const materials = row.materials ? row.materials.split(';').map(m => m.trim()).filter(Boolean) : [];

      // Parse format (semicolon separated)
      const format = row.format ? row.format.split(';').map(f => f.trim()).filter(Boolean) : [];

      // Parse connections
      const outgoing = row.outgoing_connections ? row.outgoing_connections.split(';').map(c => c.trim()).filter(Boolean) : [];
      const incoming = row.incoming_connections ? row.incoming_connections.split(';').map(c => c.trim()).filter(Boolean) : [];

      // Look for images in final/website folders
      const images = [];
      if (row.path) {
        const websitePaths = [
          path.join(row.path, 'final', 'website', 'images'),
          path.join(row.path, 'Final', 'website', 'images')
        ];

        for (const websitePath of websitePaths) {
          if (fs.existsSync(websitePath)) {
            const files = fs.readdirSync(websitePath);
            files.forEach(file => {
              if (!file.startsWith('.')) { // Skip hidden files
                images.push(path.join(websitePath, file));
              }
            });
            break; // Found the images folder, stop searching
          }
        }

        // Also check for thumbnail
        const thumbnailPaths = [
          path.join(row.path, 'final', 'website', 'thumbnail'),
          path.join(row.path, 'Final', 'website', 'thumbnail')
        ];

        for (const thumbnailPath of thumbnailPaths) {
          if (fs.existsSync(thumbnailPath)) {
            const files = fs.readdirSync(thumbnailPath);
            const thumbnailFile = files.find(f => !f.startsWith('.')); // Get first non-hidden file
            if (thumbnailFile) {
              images.unshift(path.join(thumbnailPath, thumbnailFile)); // Add thumbnail as first image
            }
            break;
          }
        }
      }

      // Build creation object
      const creationData = {
        entity_id: row.entity_id,
        ulid: row.ulid,
        title: row.title || null,
        medium: medium.length > 0 ? medium : null,
        materials: materials.length > 0 ? materials : null,
        format: format.length > 0 ? format : null,
        context: row.context || null,
        status: row.status || 'created',
        year: parseInt(row.year_created) || null,
        date_created_month: parseInt(row.month_created) || null,
        date_created_day: parseInt(row.day_created) || null,
        city: row.city_created || null,
        state: row.state_created || null,
        country: row.country_created || null,
        city_captured: row.city_captured || null,
        state_captured: row.state_captured || null,
        country_captured: row.country_captured || null,
        tags: tags,
        outgoing_connections: outgoing,
        incoming_connections: incoming,
        connection_count: parseInt(row.connection_count) || 0,
        size: row.size || null,
        aspect_ratio: row.aspect_ratio || null,
        duration: row.duration || null,
        published: true,
        type: row.type || null,
        external_url: row.external_url || null,
        images: images.length > 0 ? images : []
      };

      // Check if exists
      const existing = await Creation.findOne({ entity_id: row.entity_id });

      if (existing) {
        await Creation.updateOne({ entity_id: row.entity_id }, creationData);
        console.log(`✅ Updated: ${row.entity_id} - ${row.title}`);
        updated++;
      } else {
        await Creation.create(creationData);
        console.log(`✨ Imported: ${row.entity_id} - ${row.title}`);
        imported++;
      }
    }

    console.log(`\n📊 Import Complete:`);
    console.log(`   ✨ Imported: ${imported}`);
    console.log(`   ✅ Updated: ${updated}`);
    console.log(`   ⏭️  Skipped: ${skipped}`);

  } catch (error) {
    console.error('❌ Import Error:', error);
    throw error;
  }
}

async function main() {
  await connectDB();
  await importSelectedCreations();
  await mongoose.connection.close();
  console.log('\n✅ Done!');
}

main().catch(console.error);
