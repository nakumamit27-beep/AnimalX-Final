import { Router, type IRouter, type Request, type Response } from "express";

const router: IRouter = Router();
const MOVEbank_BASE_URL = "https://www.movebank.org/movebank/service/direct-read";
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
  // Public Movebank Data Repository package. Its README identifies this
  // package as Movebank Study ID 171287018 and the GPS CSV is CC0.
  "171287018": {
    name: "HawkWatch International Golden Eagles",
    url: "https://datarepository.movebank.org/entities/datapackage/aca486d6-3d99-4aeb-9d23-2bb61d28a7eb",
    eventUrl: "https://datarepository.movebank.org/server/api/core/bitstreams/ca217eac-da73-4ac4-ab11-37bb25624ac2/content",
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
      if (char === "\r" && text[i + 1] === "\n") i += 1;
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

function findColumn(headers: string[], alternatives: string[]): number {
  const normalized = headers.map(normalizedHeader);
  return normalized.findIndex((header) => alternatives.includes(header));
}

function samplePoints(points: TrackPoint[]): TrackPoint[] {
  if (points.length <= MAX_POINTS_PER_TRACK) return points;
  const sampled: TrackPoint[] = [];
  const step = (points.length - 1) / (MAX_POINTS_PER_TRACK - 1);
  for (let i = 0; i < MAX_POINTS_PER_TRACK; i += 1) {
    sampled.push(points[Math.round(i * step)]);
  }
  return sampled;
}

async function readBoundedResponse(response: globalThis.Response): Promise<string> {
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

async function fetchStudy(): Promise<CachedStudy["data"]> {
  const studyId = process.env.MOVEBANK_STUDY_ID?.trim();
  if (!studyId || !/^\d{1,15}$/.test(studyId)) {
    const error = new Error("Set MOVEBANK_STUDY_ID to a public numeric Movebank study ID.");
    (error as Error & { code?: string }).code = "study_not_configured";
    throw error;
  }

  const publicStudy = PUBLIC_REPOSITORY_STUDIES[studyId];
  let csv: string;
  if (publicStudy) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25_000);
    try {
      const response = await fetch(publicStudy.eventUrl, {
        headers: { Accept: "text/csv" },
        signal: controller.signal,
      });
      if (!response.ok) {
        const error = new Error(`The public Movebank repository returned HTTP ${response.status}.`);
        (error as Error & { code?: string }).code = "movebank_upstream_error";
        throw error;
      }
      csv = await readBoundedResponse(response);
    } catch (cause) {
      const error = new Error(cause instanceof Error && cause.name === "AbortError"
        ? "Movebank request timed out."
        : cause instanceof Error ? cause.message : "Could not connect to Movebank.");
      (error as Error & { code?: string }).code = (cause as Error & { code?: string })?.code || "movebank_unreachable";
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  } else {
    const query = new URLSearchParams({ entity_type: "event", study_id: studyId });
    const username = process.env.MOVEBANK_USERNAME?.trim();
    const password = process.env.MOVEBANK_PASSWORD;
    const headers: Record<string, string> = { Accept: "text/csv" };
    if (username && password) {
      headers.Authorization = `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25_000);
    let response: globalThis.Response;
    try {
      response = await fetch(`${MOVEbank_BASE_URL}?${query.toString()}`, {
        headers,
        signal: controller.signal,
      });
    } catch (cause) {
      const error = new Error(cause instanceof Error && cause.name === "AbortError"
        ? "Movebank request timed out."
        : "Could not connect to Movebank.");
      (error as Error & { code?: string }).code = "movebank_unreachable";
      throw error;
    } finally {
      clearTimeout(timeout);
    }

    if (response.status === 401 || response.status === 403) {
      const error = new Error("Movebank rejected access. A free Movebank account may need to accept this study's terms.");
      (error as Error & { code?: string }).code = "movebank_auth_required";
      throw error;
    }
    if (!response.ok) {
      const error = new Error(`Movebank returned HTTP ${response.status}.`);
      (error as Error & { code?: string }).code = "movebank_upstream_error";
      throw error;
    }
    csv = await readBoundedResponse(response);
  }

  if (/^\s*</.test(csv)) {
    const error = new Error(/license terms/i.test(csv)
      ? "This study requires its Movebank license terms to be accepted first."
      : "Movebank returned a non-CSV response for this study.");
    (error as Error & { code?: string }).code = /license terms/i.test(csv)
      ? "movebank_license_required"
      : "movebank_invalid_response";
    throw error;
  }

  const rows = parseCsv(csv);
  if (rows.length < 2) {
    const error = new Error("The configured Movebank study has no downloadable event rows.");
    (error as Error & { code?: string }).code = "movebank_no_events";
    throw error;
  }

  const headersRow = rows[0];
  const latIndex = findColumn(headersRow, ["locationlat", "latitude"]);
  const lngIndex = findColumn(headersRow, ["locationlong", "longitude", "locationlon"]);
  const idIndex = findColumn(headersRow, ["individuallocalidentifier", "individualid", "individualidentifier"]);
  const speciesIndex = findColumn(headersRow, ["individualtaxoncanonicalname", "taxoncanonicalname", "species"]);
  const timestampIndex = findColumn(headersRow, ["timestamp", "eventtimestamp", "eventdate"]);

  if (latIndex < 0 || lngIndex < 0) {
    const error = new Error("Movebank data is missing latitude or longitude columns.");
    (error as Error & { code?: string }).code = "movebank_schema_unavailable";
    throw error;
  }

  const byIndividual = new Map<string, Track>();
  for (const row of rows.slice(1, MAX_CSV_ROWS + 1)) {
    const lat = Number(row[latIndex]);
    const lng = Number(row[lngIndex]);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) continue;

    const identifier = idIndex >= 0 ? row[idIndex]?.trim() : "";
    const species = speciesIndex >= 0 ? row[speciesIndex]?.trim() : "";
    const individualKey = `${species || "Unknown species"}:${identifier || "unidentified"}`;
    const timestamp = timestampIndex >= 0 ? row[timestampIndex]?.trim() : "";
    const track = byIndividual.get(individualKey) ?? {
      id: individualKey,
      name: identifier || species || "Tracked animal",
      species: species || "Species not provided",
      points: [],
      lastSeen: "",
    };
    track.points.push({ lat, lng, timestamp });
    if (timestamp && (!track.lastSeen || timestamp > track.lastSeen)) track.lastSeen = timestamp;
    byIndividual.set(individualKey, track);
  }

  const tracks = [...byIndividual.values()]
    .filter((track) => track.points.length > 0)
    .sort((a, b) => b.lastSeen.localeCompare(a.lastSeen))
    .slice(0, MAX_TRACKS)
    .map((track) => {
      track.points.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
      track.points = samplePoints(track.points);
      return track;
    });

  if (!tracks.length) {
    const error = new Error("Movebank returned no valid animal locations for this study.");
    (error as Error & { code?: string }).code = "movebank_no_locations";
    throw error;
  }

  return {
    study: {
      id: studyId,
      name: process.env.MOVEBANK_STUDY_NAME?.trim() || publicStudy?.name || `Movebank study ${studyId}`,
      url: publicStudy?.url || `https://www.movebank.org/cms/webapp?gwt_fragment=page=studies,path=study${studyId}`,
    },
    tracks,
    fetchedAt: new Date().toISOString(),
  };
}

router.get("/movebank/events", async (_req: Request, res: Response) => {
  if (cache && cache.expiresAt > Date.now()) {
    res.set("Cache-Control", "public, max-age=300");
    res.json(cache.data);
    return;
  }

  try {
    inFlight ??= fetchStudy();
    const data = await inFlight;
    cache = { data, expiresAt: Date.now() + CACHE_MS };
    res.set("Cache-Control", "public, max-age=300");
    res.json(data);
  } catch (error) {
    const code = (error as Error & { code?: string }).code || "movebank_error";
    const message = error instanceof Error ? error.message : "Movebank request failed.";
    const status = code === "study_not_configured" ? 503 : code === "movebank_auth_required" || code === "movebank_license_required" ? 424 : 502;
    res.status(status).json({ error: message, code });
  } finally {
    inFlight = null;
  }
});

export default router;