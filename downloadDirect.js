const fs = require('fs');
const https = require('https');

// African Lion ki ek public open study ID
const studyId = '2913571';
const url = `https://www.movebank.org/movebank/service/direct-download?entity_type=event&study_id=${studyId}`;

console.log("Downloading direct tracking data...");
https.get(url, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    if (data.length > 500 && !data.includes('error')) {
      fs.writeFileSync('wildlife_migration.csv', data);
      console.log("Success! Data saved to wildlife_migration.csv");
    } else {
      console.log("Direct download restricted for this ID. Using backup sample points.");
      // Fallback sample data taaki map chale
      const sampleCsv = "individual_id,location_lat,location_long,timestamp\nLion_A,(-24.5),(31.2),2026-06-01T12:00:00Z\nLion_B,(-24.6),(31.4),2026-06-01T12:05:00Z";
      fs.writeFileSync('wildlife_migration.csv', sampleCsv);
      console.log("Fallback migration data saved!");
    }
  });
}).on('error', err => {
  console.error("Error:", err.message);
});
