import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const MOVEBANK_BASE_URL = "https://www.movebank.org/movebank/service/direct-read";
const MAX_TRACKS_PER_STUDY = 60;
const MAX_POINTS_PER_TRACK = 60;
const RANGE_DAYS = 180;

const STUDY_METADATA = {
  "3791354435": {
    name: "African Lion (Central Kalahari)",
    species: "Panthera leo",
    eventUrl: "",
  },
  "2765563865": {
    name: "Bornean Orangutan (Tuanan)",
    species: "Pongo pygmaeus",
    eventUrl: "",
  },
  "2804019066": {
    name: "Sulphur-crested Cockatoo",
    species: "Cacatua galerita",
    eventUrl: "",
  },
  "7359354918": {
    name: "Gorongosa Herbivores & Antelopes",
    species: "Tragelaphus / Loxodonta",
    eventUrl: "",
  },
  "17629305": {
    name: "Leopards, Vervets & Baboons (Laikipia)",
    species: "Panthera pardus / Papio anubis",
    eventUrl: "",
  },
  "605129389": {
    name: "African Elephants (Etosha NP)",
    species: "Loxodonta africana",
    eventUrl: "",
  },
  "171287018": {
    name: "HawkWatch International Golden Eagles",
    species: "Aquila chrysaetos",
    eventUrl: "https://datarepository.movebank.org/server/api/core/bitstreams/ca217eac-da73-4ac4-ab11-370025624ac2/content",
  },
  "272204692": {
    name: "Brown Pelican South Atlantic Bight",
    species: "Pelecanus occidentalis",
    eventUrl: "https://datarepository.movebank.org/server/api/core/bitstreams/57089cf8-c39e-4172-af34-b80a61c30f72/content",
  },
  "8078209155": {
    name: "Scopoli's Shearwaters",
    species: "Calonectris diomedea",
    eventUrl: "https://datarepository.movebank.org/server/api/core/bitstreams/57089cf8-c39e-4172-af34-b80a61c30f72/content",
  },
  "2386983697": {
    name: "Yellowstone Wolves (Stahler)",
    species: "Canis lupus",
    eventUrl: "https://datarepository.movebank.org/server/api/core/bitstreams/4640a4f0-4fb3-4415-b0ea-3101050236cb/content",
  },
  "552493955": {
    name: "UCSB Urban Raccoon Project",
    species: "Procyon lotor",
    eventUrl: "https://datarepository.movebank.org/server/api/core/bitstreams/2b9ffcb-8a17-4a8e-bd1a-ea71ba045271/content",
  },
  "3371230531": {
    name: "Seabirds & Fisheries Overlap",
    species: "Morus / Seabird",
    eventUrl: "https://datarepository.movebank.org/server/api/core/bitstreams/ac3dc0f1-0c0e-4877-9165-c50479964920/content",
  },
  "6084755920": {
    name: "Mexican Long-nosed Bats",
    species: "Leptonycteris nivalis",
    eventUrl: "https://datarepository.movebank.org/server/api/core/bitstreams/853abf7-3c96-40c6-acfb-c7ac47df8814/content",
  },
  "4474483266": {
    name: "Common Kestrel Migration",
    species: "Falco tinnunculus",
    eventUrl: "https://datarepository.movebank.org/server/api/core/bitstreams/7db3d1af-b52c-4508-bc16-f1e7cb64201b/content",
  },
  "6518132327": {
    name: "Lowland Tapir (Tapirus terrestris)",
    species: "Tapirus terrestris",
    eventUrl: "https://datarepository.movebank.org/server/api/core/bitstreams/859190eb-d391-4407-b309-e6f07ca9f9ee/content",
  },
  "1832666571": {
    name: "Caracal Ecology (Cape Town)",
    species: "Caracal caracal",
    eventUrl: "https://datarepository.movebank.org/server/api/core/bitstreams/eec6ce04-3369-4841-8b1b-b02354782319/content",
  },
  "4834784047": {
    name: "Satellite-tracked Wildlife",
    species: "Tracked Wildlife",
    eventUrl: "https://datarepository.movebank.org/server/api/core/bitstreams/81e5b94c-2928-4257-952d-b5c6c5ecf817/content",
  },
  "2058220058": {
    name: "Northern Gannet (Bass Rock)",
    species: "Morus bassanus",
    eventUrl: "https://datarepository.movebank.org/server/api/core/bitstreams/59bf8029-bd61-4b59-8bd7-fa38c71cf186/content",
  },
  "212096177": {
    name: "LifeTrack White Stork Oberschwaben",
    species: "Ciconia ciconia",
    eventUrl: "https://datarepository.movebank.org/server/api/core/bitstreams/ea",
  },
      "36994467": {
    name: "Cheetah (South Africa - Luke Hunter)",
    species: "Acinonyx jubatus",
    eventUrl: "",
  },
  "1260885163": {
    name: "Cheetah (Pilanesberg National Park)",
    species: "Acinonyx jubatus",
    eventUrl: "",
  },
  "178979729": {
    name: "Latham Alberta Wolves",
    species: "Canis lupus",
    eventUrl: "",
  },
  "1574786": {
    name: "Brown & Black Bear (Alaska)",
    species: "Ursus arctos",
    eventUrl: "",
  },
  "80475": {
    name: "Zebras of Laikipia-Samburu (Kenya)",
    species: "Equus grevyi",
    eventUrl: "",
  },
};

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        field += ch;
      }
    } else if (ch === '"' && field.length === 0) {
      quoted = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      if (row.some((v) => v.length > 0)) rows.push(row);
      row = [];
      field = "";
      if (rows.length > 100000) break;
    } else {
      field += ch;
    }
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function norm(s) {
  return String(s || "").replace(/^\uFEFF/, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function findCol(headers, names) {
  const n = headers.map(norm);
  return n.findIndex((h) => names.includes(h));
}

function samplePoints(points) {
  if (points.length <= MAX_POINTS_PER_TRACK) return points;
  const out = [];
  const step = (points.length - 1) / (MAX_POINTS_PER_TRACK - 1);
  for (let i = 0; i < MAX_POINTS_PER_TRACK; i++) {
    out.push(points[Math.round(i * step)]);
  }
  return out;
}

function extractTracksFromCsv(csv, studyId, meta = {}) {
  const rows = parseCsv(csv);
  if (rows.length < 2) return [];

  const headers = rows[0];
  const latIdx = findCol(headers, ["locationlat", "latitude"]);
  const lngIdx = findCol(headers, ["locationlong", "longitude", "locationlon"]);
  const idIdx = findCol(headers, ["individuallocalidentifier", "individualid", "individualidentifier", "taglocalidentifier"]);
  const spIdx = findCol(headers, ["individualtaxoncanonicalname", "taxoncanonicalname", "species"]);
  const tsIdx = findCol(headers, ["timestamp", "eventtimestamp", "eventdate"]);

  if (latIdx < 0 || lngIdx < 0) return [];

  const byAnimal = new Map();
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const lat = Number(r[latIdx]);
    const lng = Number(r[lngIdx]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) continue;
    if (lat === 0 && lng === 0) continue;

    const animalName = idIdx >= 0 ? (r[idIdx] || "").trim() : "";
    const csvSpecies = spIdx >= 0 ? (r[spIdx] || "").trim() : "";
    const species = csvSpecies || meta.species || "Wildlife Track";
    const timestamp = tsIdx >= 0 ? (r[tsIdx] || "").trim() : "";
    const key = `${studyId}-${species}-${animalName || "track"}`;

    if (!byAnimal.has(key)) {
      byAnimal.set(key, {
        id: key,
        name: animalName ? `${animalName}` : `${meta.name || species} #${byAnimal.size + 1}`,
        species,
        studyId,
        studyName: meta.name || `Movebank Study #${studyId}`,
        points: [],
        lastSeen: "",
      });
    }
    const tr = byAnimal.get(key);
    tr.points.push({ lat, lng, timestamp });
    if (timestamp && (!tr.lastSeen || timestamp > tr.lastSeen)) {
      tr.lastSeen = timestamp;
    }
  }

  return [...byAnimal.values()]
    .filter((t) => t.points.length > 0)
    .sort((a, b) => b.lastSeen.localeCompare(a.lastSeen))
    .slice(0, MAX_TRACKS_PER_STUDY)
    .map((t) => {
      t.points.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
      t.points = samplePoints(t.points);
      return t;
    });
}

async function fetchRaw(url, headers = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 35000);
  try {
    const res = await fetch(url, { headers, signal: controller.signal });
    const text = await res.text();
    return { ok: res.ok, status: res.status, text };
  } catch (err) {
    return { ok: false, status: 0, text: String(err?.message || err) };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchLiveStudyCsv(studyId, authHeader) {
  const headers = { Accept: "text/csv", "User-Agent": "WildSphere-Tracker/1.0" };
  if (authHeader) headers.Authorization = authHeader;

  const since =
    new Date(Date.now() - RANGE_DAYS * 24 * 60 * 60 * 1000)
      .toISOString()
      .replace(/[-:T]/g, "")
      .slice(0, 14) + "000";

  const baseUrls = [
    `${MOVEBANK_BASE_URL}?entity_type=event&study_id=${studyId}&timestamp_start=${since}`,
    `${MOVEBANK_BASE_URL}?entity_type=event&study_id=${studyId}`,
  ];

  for (const url of baseUrls) {
    let res = await fetchRaw(url, headers);

    if (res.text && (res.text.includes("license-md5") || res.text.includes("License Terms") || res.status === 403)) {
      const md5 = crypto.createHash("md5").update(res.text).digest("hex");
      res = await fetchRaw(`${url}&license-md5=${md5}`, headers);
    }

    if (res.ok && res.text && !res.text.trim().startsWith("<") && res.text.includes(",")) {
      const lines = res.text.trim().split(/\r?\n/);
      if (lines.length > 1) return res.text;
    }
  }
  return null;
}

async function main() {
  const user = (process.env.MOVEBANK_USERNAME || "").trim();
  const pass = (process.env.MOVEBANK_PASSWORD || "").trim();
  const authHeader = user && pass ? `Basic ${Buffer.from(`${user}:${pass}`).toString("base64")}` : null;

  const rawIds =
    process.env.MOVEBANK_STUDY_IDS ||
    Object.keys(STUDY_METADATA).join(",");

  const studyIds = [...new Set(rawIds.split(",").map((s) => s.trim()).filter(Boolean))];
  const allTracks = [];

  for (const studyId of studyIds) {
    const meta = STUDY_METADATA[studyId] || {};
    let csv = null;

    if (meta.eventUrl) {
      const pubRes = await fetchRaw(meta.eventUrl, { Accept: "text/csv", "User-Agent": "WildSphere-Tracker/1.0" });
      if (pubRes.ok && pubRes.text && !pubRes.text.trim().startsWith("<") && pubRes.text.includes(",")) {
        csv = pubRes.text;
      }
    }

    if (!csv) {
      csv = await fetchLiveStudyCsv(studyId, authHeader);
    }

    if (!csv) continue;

    const tracks = extractTracksFromCsv(csv, studyId, meta);
    console.log(`Loaded ${tracks.length} animals from study ${studyId}`);
    allTracks.push(...tracks);
  }

  const outDir = path.resolve("dist/api/movebank");
  fs.mkdirSync(outDir, { recursive: true });
  const payload = {
    study: {
      id: "all-live-studies",
      name: "Global Wildlife Migration (Movebank Live + Repository)",
      url: "https://www.movebank.org",
    },
    rangeDays: RANGE_DAYS,
    tracks: allTracks,
    fetchedAt: new Date().toISOString(),
  };

  fs.writeFileSync(path.join(outDir, "events"), JSON.stringify(payload));
  console.log(`Done! Saved total ${allTracks.length} animal tracks.`);
}

main();
