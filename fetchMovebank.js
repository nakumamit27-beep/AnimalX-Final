const fs = require('fs');
const https = require('https');

const studyIds = ['2913571', '171287018']; 

async function fetchAllData() {
  for (const studyId of studyIds) {
    const url = `https://www.movebank.org/movebank/service/direct-download?entity_type=event&study_id=${studyId}`;
    console.log(`Fetching data for Study ID: ${studyId}...`);

    await new Promise((resolve) => {
      https.get(url, (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          fs.writeFileSync(`movebankData_${studyId}.json`, data);
          console.log(`Saved: movebankData_${studyId}.json`);
          resolve();
        });
      }).on('error', (err) => {
        console.error(`Error for ${studyId}:`, err.message);
        resolve();
      });
    });
  }
  console.log("બધો જ ડેટા સફળતાપૂર્વક ડાઉનલોડ થઈ ગયો છે!");
}

fetchAllData();
