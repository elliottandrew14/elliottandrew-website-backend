require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const Creation = require('../models/Creation');

async function cleanTags() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✅ MongoDB Connected');

  const creations = await Creation.find({
    entity_id: { $in: ['E-00018', 'E-00020', 'E-00021', 'E-00022'] }
  });

  for (const creation of creations) {
    console.log(`\n${creation.entity_id} - ${creation.title}`);
    console.log('Original tags:', creation.tags);

    // Remove tags that are mediums, formats, or locations
    const mediumsLower = (creation.medium || []).map(m => m.toLowerCase());
    const formatLower = creation.format?.toLowerCase();
    const contextLower = creation.context?.toLowerCase();
    const locationParts = [
      creation.city?.toLowerCase(),
      creation.state?.toLowerCase(),
      creation.country?.toLowerCase(),
      creation.city_created?.toLowerCase(),
      creation.state_created?.toLowerCase(),
      creation.country_created?.toLowerCase(),
      creation.city_captured?.toLowerCase(),
      creation.state_captured?.toLowerCase(),
      creation.country_captured?.toLowerCase()
    ].filter(Boolean);

    const newTags = creation.tags.filter(tag => {
      const tagLower = tag.toLowerCase();
      const isDuplicate = mediumsLower.includes(tagLower) ||
                         tagLower === formatLower ||
                         tagLower === contextLower ||
                         locationParts.includes(tagLower);
      return !isDuplicate;
    });

    console.log('New tags:', newTags);

    await Creation.updateOne(
      { entity_id: creation.entity_id },
      { tags: newTags }
    );
  }

  console.log('\n✅ Tags cleaned');
  await mongoose.connection.close();
}

cleanTags().catch(console.error);
