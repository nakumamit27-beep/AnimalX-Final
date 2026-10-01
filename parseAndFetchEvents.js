const fs = require('fs');
const https = require('https');

try {
  const content = fs.readFileSync('movebank_public_studies.csv', 'utf8');
  const lines = content.split('\n');
  
  if (lines.length > 1) {
    // Pehli valid study ID ko extract karte hain
    const header = lines[0].split(',');
    const idIndex = header.indexOf('id');
    
    if (lines[1]) {
      const cols = lines[1].split(',');
      const studyId = cols[idIndex] || cols[0]; // fallback to first column
      console.log(`Found Public Study ID: ${studyId}. Downloading event tracking data...`);
      
      const eventUrl = `https://www.movebank.org/movebank/service/direct-download?entity_type=event&study_id=${studyId}`;
      
      https.get(eventUrl, (res) => {
        let eventData = '';
        res.on('data', (chunk) => { eventData += chunk; });
        res.on('end', () => {
          if (eventData.length > 1000 && !eventData.includes('error')) {
            fs.writeFileSync('movebank_migration_events.csv', eventData);
            console.log('Success! Animal migration & tracking events saved to movebank_migration_events.csv');
          } else {
            console.log('Event data restricted or empty for this study ID.');
          }
        });
      }).on('error', (err) => {
        console.error('Error fetching events:', err.message);
      });
    }
  } else {
    console.log('CSV file is empty.');
  }
} catch (err) {
  console.error('Error reading file:', err.message);
}
