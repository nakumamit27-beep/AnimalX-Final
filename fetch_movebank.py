import requests
import csv
import io
import json

STUDIES = {
    "African_Lions": 2985172,
}

def fetch_study_data(study_name, study_id):
    print(f"Fetching data for {study_name} (Study ID: {study_id})...")
    url = "https://www.movebank.org/movebank/service/direct-download"
    params = {
        "entity_type": "event",
        "study_id": study_id
    }
    
    response = requests.get(url, params=params)
    if response.status_code == 200:
        decoded_content = response.content.decode('utf-8')
        reader = csv.DictReader(io.StringIO(decoded_content), delimiter=',')
        
        locations = []
        for row in reader:
            lat = row.get('location_lat')
            lon = row.get('location_long')
            timestamp = row.get('timestamp')
            animal_id = row.get('individual_local_identifier')
            
            if lat and lon and timestamp:
                locations.append({
                    "species": study_name,
                    "animalId": animal_id,
                    "latitude": float(lat),
                    "longitude": float(lon),
                    "timestamp": timestamp
                })
                
        print(f"Successfully fetched {len(locations)} records for {study_name}.")
        return locations
    else:
        print(f"Failed to fetch {study_name}. Status code: {response.status_code}")
        return []

all_animal_data = []
for name, sid in STUDIES.items():
    data = fetch_study_data(name, sid)
    all_animal_data.extend(data)

with open('all_animals_migration.json', 'w') as f:
    json.dump(all_animal_data, f, indent=4)

print("All species migration data saved successfully!")
