const fs = require('fs');
const https = require('https');

// Movebank API se public studies search karne ka function
const searchUrl = 'https://www.movebank.org/movebank/service/json?entity_type=study&i_have_access=true';

console.log("Searching for accessible public studies on Movebank...");

https.get(searchUrl, (res) => {
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    try {
      const response = JSON.parse(data);
      const studies = response.result || response.items || [];
      console.log(`Total studies found: ${studies.length}`);

      // Kuch working public study IDs filter karna jo migration/tracking se judi hon
      const validStudies = studies.slice(0, 10); // Pehli 10 public studies lete hain test karne ke liye
      
      validStudies.forEach((study, index) => {
        console.log(`[${index + 1}] Study ID: ${study.id} | Name: ${study.name || 'Unknown'}`);
      });

    } catch (err) {
      console.error("Error parsing JSON:", err.message);
    }
  });
}).on('error', (err) => {
  console.error("Network error:", err.message);
});
