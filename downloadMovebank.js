const fs = require('fs');
const https = require('https');

// Yeh ek open public study endpoint hai (Movebank direct-read)
const url = 'https://www.movebank.org/movebank/service/direct-read?entity_type=study&i_have_access=true';

console.log('Fetching open Movebank public studies...');
https.get(url, (res) => {
  let rawData = '';
  res.on('data', (chunk) => { rawData += chunk; });
  res.on('end', () => {
    if (rawData.length > 500) {
      fs.writeFileSync('movebank_public_studies.csv', rawData);
      console.log('Success! Public studies list saved to movebank_public_studies.csv');
    } else {
      console.log('Response too short or blocked.');
    }
  });
}).on('error', (err) => {
  console.error('Error:', err.message);
});
