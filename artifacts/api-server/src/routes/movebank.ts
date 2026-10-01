import { Router, type IRouter, type Request, type Response } from
"express";

const router: IRouter = Router();
const MOVEBANK_BASE_URL =
"https://www.movebank.org/movebank/service/direct-read";
const MAX_RESPONSE_BYTES = 12 * 1024 * 1024;
const MAX_CSV_ROWS = 120_000;
const MAX_TRACKS = 250;
const MAX_POINTS_PER_TRACK = 80;
const CACHE_MS = 5 * 60 * 1000;

const PUBLIC_REPOSITORY_STUDIES: Record<string, {
  name: string;
  url: string;
  eventUrl: string;
}> = {
  // Public Movebank Data Repository package. Its
  // README identifies
  // this package as Movebank Study ID 171287018
  // and the GPS CSV as CCO.
  "171287018": {
    name: "HawkWatch International Golden Eagles",
    url:
      "https://datarepository.movebank.org/entities/data" +
      "package/aca486d6-3d99-4aeb-9d23-2bb61d28a7eb",
    eventUrl:
      "https://datarepository.movebank.org/server/api/co" +
      "re/bitstreams/ca217eac-da73-4ac4-ab11-" +
      "37bb25624ac2/content",
  },
  "272204692": {
    name: "Brown Pelican South Atlantic Bight",
    url:
      "https://datarepository.movebank.org/entities/data" +
      "package/1f5bf9f1-7917-4581-9b90-1c39aa2b9793",
    eventUrl:
      "https://datarepository.movebank.org/server/api/co" +
      "re/bitstreams/57089cf8-c39e-4372-af34-" +
      "b80e61c30f72/content",
  },
  "0078209155": {
    name: "Pre-laying movements of Scopoli's Shearwaters",
    url:
      "https://datarepository.movebank.org/handle/10255/" +
      "move.3695",
    eventUrl:
      "https://datarepository.movebank.org/server/api/co" +
      "re/bitstreams/57089cf8-c39e-4372-af34-" +
      "b80e61c30f72/content",
  },
  "2390963697": {
    name: "Wolves, Stahler, Yellowstone National Park",
    url:
      "https://datarepository.movebank.org/handle/10255/" +
      "move.3646",
    eventUrl:
      "https://datarepository.movebank.org/server/api/co" +
      "re/bitstreams/4640a4f8-4fb3-4415-b8ea-" +
      "3101050236cb/content",
  },
  "552493955": {
    name: "UCSB Urban Raccoon Project",
    url:
      "https://datarepository.movebank.org/handle/10255/" +
      "move.3622",
    eventUrl:
      "https://datarepository.movebank.org/server/api/co" +
      "re/bitstreams/2b9ffcb-0a57-4a0e-bd0a-" +
      "ee71ba045271/content",
  },
  "5371230531": {
    name: "Spatio-temporal overlap between purse seine fisheries and Humboldt penguin feeding areas",
    url:
      "https://datarepository.movebank.org/handle/10255/" +
      "move.3671",
    eventUrl:
      "https://datarepository.movebank.org/server/api/co" +
      "re/bitstreams/ac3dc6f1-6c8e-4077-9165-" +
      "c50479964920/content",
  },
  "6884793928": {
    name: "Foraging movement patterns of lactating Mexican long-nosed bats in central Mexico",
    url:
      "https://datarepository.movebank.org/handle/10255/" +
      "move.3558",
    eventUrl:
      "https://datarepository.movebank.org/server/api/co" +
      "re/bitstreams/053abf7-3c06-40c9-acfb-" +
      "c7ac47df88i4/content",
  },
  "4474483266": {
    name: "Migration routes of the Common Kestrel passing through Guiyang, China",
    url:
      "https://datarepository.movebank.org/handle/10255/" +
      "move.3275",
    eventUrl:
      "https://datarepository.movebank.org/server/api/co" +
      "re/bitstreams/7db3d3af-b52c-4508-bc16-" +
      "f1e7cb64201b/content",
  },
  "6510132327": {
    name: "Home range reduction of Tapirus terrestris raised by the Sarayaku community, Pastaza, Ecuador",
    url:
      "https://datarepository.movebank.org/handle/10255/" +
      "move.3502",
    eventUrl:
      "https://datarepository.movebank.org/server/api/co" +
      "re/bitstreams/859198eb-d391-4487-b389-" +
      "e6f07ca9f9ee/content",
  },
  "1832666571": {
    name: "Caracal movement ecology study in Cape Town, South Africa",
    url:
      "https://datarepository.movebank.org/handle/10255/" +
      "move.3458",
    eventUrl:
      "https://datarepository.movebank.org/server/api/co" +
      "re/bitstreams/eec8ce04-3309-4841-8b1b-" +
      "b82354782319/content",
  },
  "4834784047": {
    name: "Staying close to home: horizontal movements of satellite-tracked reef manta rays Mobula alfredi in the world's largest manta sanctuary",
    url:
      "https://datarepository.movebank.org/handle/10255/" +
      "move.3339",
    eventUrl:
      "https://datarepository.movebank.org/server/api/co" +
      "re/bitstreams/81e5b94c-2926-4257-952d-" +
      "b0c6c5ecf817/content",
  },
  "2658220054": {
    name: "UoG Northern gannet (breeders) Bass Rock HPAIV outbreak April 2022",
    url:
      "https://datarepository.movebank.org/handle/10255/" +
      "move.3289",
    eventUrl:
      "https://datarepository.movebank.org/server/api/co" +
      "re/bitstreams/59bf8b89-bd61-4b59-8bd7-" +
      "fe30c71cf18d/content",
  },
    "212096177": {
    name: "LifeTrack White Stork Oberschwaben",
    url: "https://datarepository.movebank.org/handle/10255/move.17228",
    eventUrl:
      "https://datarepository.movebank.org/server/api/core/bitstreams/ea203b5f-5ffc-497c-9b57-61c0e3a6a9b4/content",
  },
};

type TrackPoint = { lat: number; lng: number; timestamp: string };

type Track = {
  id: string;
  name: string;
  species: string;
  points: TrackPoint[];
  lastSeen: string;
};

type CachedStudy = {
  expiresAt: number;
  data: { study: { id: string; name: string; url: string }; tracks: Track[]; fetchedAt: string };
};

let cache: CachedStudy | null = null;
let inFlight: Promise<CachedStudy["data"]> | null = null;

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];

    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"' && field.length === 0) {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") {
        i += 1;
      }
      row.push(field);
      if (row.some((value) => value.length > 0)) rows.push(row);
      row = [];
      field = "";
      if (rows.length > MAX_CSV_ROWS) break;
    } else {
      field += char;
    }
  }

  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

function normalizedHeader(value: string): string {
  return value.replace(/^\uFEFF/, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function findColumn(headers: string[], alternatives: string[]):
  number {
  const normalized = headers.map(normalizedHeader);
  return normalized.findIndex((header) =>
    alternatives.includes(header));
}

function samplePoints(points: TrackPoint[]): TrackPoint[] {
  if (points.length <= MAX_POINTS_PER_TRACK)
    return points;

  const sampled: TrackPoint[] = [];
  const step = (points.length - 1) /
    (MAX_POINTS_PER_TRACK - 1);

  for (let i = 0; i < MAX_POINTS_PER_TRACK; i +=
    1) {
    sampled.push(points[Math.round(i * step)]);
  }

  return sampled;
}

async function readBoundedResponse(response:
  globalThis.Response):
  Promise<string> {
  if (!response.body) throw new Error("Movebank returned an empty response.");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;

      if (totalBytes > MAX_RESPONSE_BYTES) {
        await reader.cancel();
        throw new Error("Movebank response exceeds the 12 MB safety limit.");
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  return Buffer.concat(chunks).toString("utf8");
}

async function fetchLiveMovebankCsv(studyId:
  string, signal: AbortSignal): Promise<string |
  null> {
  const url = `${MOVEBANK_BASE_URL}?entity_type=event&study_id=${studyId}&sensor_type_id=653&max_events_per_individual=10`;
  const headers: Record<string, string> = {
    Accept: "text/csv"
  };

  if (process.env.MOVEBANK_USERNAME &&
    process.env.MOVEBANK_PASSWORD) {
    const auth =
      Buffer.from(`${process.env.MOVEBANK_USERNAME}:${process.env.MOVEBANK_PASSWORD}`).toString("base64");
    headers["Authorization"] = `Basic ${auth}`;
  }

  try {
    const response = await fetch(url, { headers,
      signal });
    if (!response.ok) return null;
    return await readBoundedResponse(response);
  } catch {
    return null;
  }
}

async function fetchStudy():
  Promise<CachedStudy["data"]> {
  const rawStudyIds =
    process.env.MOVEBANK_STUDY_ID?.trim() ||
    "171287018,272204692,0078209155,212096177";
  const studyIds =
    rawStudyIds.split(",").map((id) =>
      id.trim()).filter(Boolean);

  let allTracks: Track[] = [];

  for (const studyId of studyIds) {
    const publicStudy =
      PUBLIC_REPOSITORY_STUDIES[studyId];
    let csv: string | null = null;
    const controller = new AbortController();
    const timeout = setTimeout(() =>
      controller.abort(), 25_000);

    try {
      if (publicStudy?.eventUrl) {
        const response = await
          fetch(publicStudy.eventUrl, {
            headers: { Accept: "text/csv" },
            signal: controller.signal,
          });

        if (response.ok) {
          csv = await
            readBoundedResponse(response);
        }
      } else {
        csv = await fetchLiveMovebankCsv(studyId,
          controller.signal);
      }
    } catch {
      continue;
    } finally {
      clearTimeout(timeout);
    }

    if (!csv || /^\s*$/.test(csv)) continue;

    const rows = parseCsv(csv);
    if (rows.length < 2) continue;

    const headersRow = rows[0];
    const latIndex = findColumn(headersRow,
      ["locationlat", "latitude"]);
    const lngIndex = findColumn(headersRow,
      ["locationlong", "longitude", "locationlon"]);
    const idIndex = findColumn(headersRow,
      ["individuallocalidentifier", "individualid",
       "individualidentifier"]);
    const speciesIndex = findColumn(headersRow,
      ["individualtaxoncanonicalname",
       "taxoncanonicalname", "species"]);
    const timestampIndex = findColumn(headersRow,
      ["timestamp", "eventtimestamp", "eventdate"]);

    if (latIndex < 0 || lngIndex < 0) continue;

    const byIndividual = new Map<string, Track>();

    for (const row of rows.slice(1, MAX_CSV_ROWS + 1)) {
      const lat = Number(row[latIndex]);
      const lng = Number(row[lngIndex]);

      if (!Number.isFinite(lat) || lat < -90 ||
        lat > 90 || !Number.isFinite(lng) || lng < -180
        || lng > 180) continue;

      const identifier = idIndex >= 0 ?
        row[idIndex]?.trim() : "";
      const species = speciesIndex >= 0 ?
        row[speciesIndex]?.trim() : "";

      const individualKey =
        `${studyId}-${species || "Unknown Species"}-${identifier || `track-${row[0] || Math.random()}`}`;

      const timestamp = timestampIndex >= 0 ?
        row[timestampIndex]?.trim() : "";

      const track =
        byIndividual.get(individualKey) ?? {
          id: `${studyId}-${individualKey}`,
          name: identifier || species || "Tracked animal",
          species: species || "Species not provided",
          points: [],
          lastSeen: "",
        };

      track.points.push({ lat, lng, timestamp });

      if (timestamp && (!track.lastSeen ||
        timestamp > track.lastSeen)) {
        track.lastSeen = timestamp;
      }

      byIndividual.set(individualKey, track);
    }

    const studyTracks = [...byIndividual.values()]
      .filter((track) => track.points.length > 0)
      .sort((a, b) =>
        b.lastSeen.localeCompare(a.lastSeen))
      .slice(0, MAX_TRACKS)
      .map((track) => {
        track.points.sort((a, b) =>
          a.timestamp.localeCompare(b.timestamp));
        track.points = samplePoints(track.points);
        return track;
      });

    allTracks = allTracks.concat(studyTracks);
  }

  if (!allTracks.length) {
    const error = new Error("Movebank returned no valid animal locations for the configured studies.");
    (error as Error & { code?: string }).code =
      "movebank_no_locations";
    throw error;
  }

  return {
    study: {
      id: "all-repository-studies",
      name: "Global Wildlife Migration (Combined)",
      url: "https://datarepository.movebank.org",
    },
    tracks: allTracks,
    fetchedAt: new Date().toISOString(),
  };
}

router.get(
  "/movebank/events",
  async (_req: Request, res: Response) => {
    if (cache && cache.expiresAt > Date.now()) {
      res.set("Cache-Control", "public, max-age=300");
      res.json(cache.data);
      return;
    }

    try {
      inFlight ??= fetchStudy();
      const data = await inFlight;
      cache = { data, expiresAt: Date.now() +
        CACHE_MS };
      res.set("Cache-Control", "public, max-age=300");
      res.json(data);
    } catch (error) {
      const code =
        (error as Error & { code?: string }).code ||
        "movebank_error";
      const message =
        error instanceof Error
          ? error.message
          : "Movebank request failed.";
      const status =
        code === "study_not_configured"
          ? 503
          : code === "movebank_auth_required" ||
            code === "movebank_license_required"
          ? 424
          : 502;
      res.status(status).json({ error: message, code });
    } finally {
      inFlight = null;
    }
  }
);

export default router;