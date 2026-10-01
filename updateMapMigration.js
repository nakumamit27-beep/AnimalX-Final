const fs = require('fs');
const path = require('path');

// CSV file ko read karke JSON mein convert karne ki script with Animal Emojis
const csvFilePath = path.join(__dirname, 'wildlife_migration.csv');

function getEmojiForSpecies(speciesName) {
  const name = (speciesName || '').toLowerCase();
  if (name.includes('lion') || name.includes('panthera')) return '🦁';
  if (name.includes('elephant')) return '🐘';
  if (name.includes('cheetah') || name.includes('leopard')) return '🐆';
  if (name.includes('bird') || name.includes('eagle')) return '🦅';
  if (name.includes('whale') || name.includes('shark')) return '🐋';
  return '🐾'; // Default migration paw emoji
}

function parseMigrationData() {
  try {
    if (!fs.existsSync(csvFilePath)) {
      console.log('Migration CSV file not found!');
      return [];
    }
    const fileContent = fs.readFileSync(csvFilePath, 'utf8');
    const lines = fileContent.split('\n').filter(line => line.trim() !== '');
    
    if (lines.length <= 1) return [];

    const headers = lines[0].split(',');
    const results = [];

    for (let i = 1; i < lines.length; i++) {
      const currentLine = lines[i].split(',');
      if (currentLine.length >= headers.length) {
        const obj = {};
        for (let j = 0; j < headers.length; j++) {
          obj[headers[j].trim()] = currentLine[j] ? currentLine[j].trim().replace(/['"]+/g, '') : '';
        }
        // Add dynamic emoji based on individual or species info
        obj.emoji = getEmojiForSpecies(obj.individual_id || obj.species || 'Lion');
        results.push(obj);
      }
    }
    console.log(`Successfully parsed ${results.length} migration/tracking points with emojis!`);
    return results;
  } catch (err) {
    console.error('Error parsing CSV:', err.message);
    return [];
  }
}

const parsedData = parseMigrationData();
const outputJsonPath = path.join(__dirname, 'public', 'migration_data.json');

if (!fs.existsSync(path.dirname(outputJsonPath))) {
  fs.mkdirSync(path.dirname(outputJsonPath), { recursive: true });
}

fs.writeFileSync(outputJsonPath, JSON.stringify(parsedData, null, 2));
console.log('Migration JSON with emojis generated and saved to public/migration_data.json!');
