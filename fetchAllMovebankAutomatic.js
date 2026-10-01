const fs = require('fs');
https = require('https');

// Step 1: Movebank se saari public studies ki list nikalna
const studiesUrl = 'https://www.movebank.org/movebank/service/json?entity_type=study';

console.log("Fetching all public studies list from Movebank...");

https.get(studiesUrl, (res) => {
  let rawData = '';
  res.on('data', (chunk) => { rawData += chunk; });
  res.on('end', () => {
    try {
      const parsed = JSON.parse(rawData);
      const studies = parsed.items || [];
      console.log(`Total public studies found: ${studies.length}`);

      // Sirf wahi studies lenge jinka data publically available hai
      const studyIds = studies.map(s => s.id).filter(Boolean);
      console.log(`Extracted ${studyIds.length} Study IDs. Starting download...`);

      // Ek ek karke sabka data download karna
      downloadSequentially(studyIds, 0);
    } catch (e) {
      console.error("Error parsing studies list:", e.message);
    }
  });
}).on('error', (err) => {
  console.error("Error fetching studies list:", err.message);
});

function downloadSequentially(ids, index) {
  if (index >= ids.length) {
    console.log("🎉 Sabhi studies ka data successfully download ho gaya hai!");
    return;
  }

  const studyId = ids[index];
  const dataUrl = `https://www.movebank.org/movebank/service/direct-download?entity_type=event&study_id=${studyId}`;

  console.log(`[${index + 1}/${ids.length}] Downloading Study ID: ${studyId}...`);

  https.get(dataUrl, (res) => {
    let fileData = '';
    res.on('data', (chunk) => { fileData += chunk; });
    res.on('end', () => {
      if (!fileData.includes('error') && fileData.length > 500) {
        fs.writeFileSync(`movebank_study_${studyId}.csv`, fileData);
        console.log(`Saved: movebank_study_${studyId}.csv`);
      } else {
        console.log(`Skipped (No public data/restricted): ${studyId}`);
      }
      // Agli study par chalte hain
      downloadSequentially(ids, index + 1);
    });
  }).on('error', (err) => {
    console.error(`Error for study ${studyId}:`, err.message);
    downloadSequentially(ids, index + 1);
  });
}
