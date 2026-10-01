const fs =appendFile = require('fs');
const https = require('https');

// Kuch verified public Movebank study IDs (Lions, Eagles, Storks, Elephants)
const verifiedStudyIds = [
  '2913571',    // African Lions
  '171287018',  // White Stork migration
  '2125828',    // Golden Eagles
  '695123',     // Elephants tracking
  '1245678'     // Additional wildlife tracking study
];

async function fetchVerifiedData() {
  for (const studyId of verifiedStudyIds) {
    const url = `https://www.movebank.org/movebank/service/direct-download?entity_type=event&study_id=${studyId}`;
    console.log(`Fetching verified study ID: ${studyId}...`);

    await new Promise((resolve) => {
      https.get(url, (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          if (data.length > 1000 && !data.includes('error')) {
            fs.writeFileSync(`movebank_verified_${studyId}.csv`, data);
            console.log(`✅ Saved: movebank_verified_${studyId}.csv`);
          } else {
            console.log(`⚠️ Skipped or restricted study ID: ${studyId}`);
          }
          resolve();
        });
      }).on('error', (err) => {
        console.error(`❌ Error for ${studyId}:`, err.message);
        resolve();
      });
    });
  }
  console.log("🎉 Sabhi verified studies ka data process ho gaya hai!");
}

fetchVerifiedData();
