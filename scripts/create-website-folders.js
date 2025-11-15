const fs = require('fs');
const path = require('path');

const csvPath = '/Users/elliottandrew/Desktop/Operating/Catalogs/creations_catalog.csv';

// Parse CSV line (same as import-selected-creations.js)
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

// Read CSV
const fileContent = fs.readFileSync(csvPath, 'utf-8');
const lines = fileContent.split('\n').filter(line => line.trim());

// Get headers
const headers = parseCSVLine(lines[0]);
const pathIndex = headers.indexOf('path');
const entityIdIndex = headers.indexOf('entity_id');

console.log(`\n📁 Creating folder structure for creations...\n`);

let created = 0;
let alreadyExists = 0;
let errors = 0;

// Process each creation
for (let i = 1; i < lines.length; i++) {
  const values = parseCSVLine(lines[i]);

  if (values.length < headers.length) {
    continue;
  }

  const entity_id = values[entityIdIndex];
  const basePath = values[pathIndex];

  if (!basePath || !entity_id) {
    continue;
  }

  try {
    // Create final/website/thumbnail/
    const thumbnailPath = path.join(basePath, 'final', 'website', 'thumbnail');
    if (!fs.existsSync(thumbnailPath)) {
      fs.mkdirSync(thumbnailPath, { recursive: true });
      console.log(`✅ Created: ${entity_id}/final/website/thumbnail/`);
      created++;
    } else {
      alreadyExists++;
    }

    // Create final/website/images/
    const imagesPath = path.join(basePath, 'final', 'website', 'images');
    if (!fs.existsSync(imagesPath)) {
      fs.mkdirSync(imagesPath, { recursive: true });
      console.log(`✅ Created: ${entity_id}/final/website/images/`);
      created++;
    } else {
      alreadyExists++;
    }
  } catch (error) {
    console.error(`❌ Error creating folders for ${entity_id}:`, error.message);
    errors++;
  }
}

console.log(`\n📊 Summary:`);
console.log(`   ✅ Folders created: ${created}`);
console.log(`   ⏭️  Already existed: ${alreadyExists}`);
console.log(`   ❌ Errors: ${errors}`);
console.log('\n✅ Done!\n');
