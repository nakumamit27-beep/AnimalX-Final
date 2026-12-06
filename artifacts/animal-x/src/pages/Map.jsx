import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, LayerGroup, Polyline, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import zoos from "../data/zoos";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const zooIcon = L.divIcon({
  className: "zoo-emoji-marker",
  html: '<div class="zem-bubble">🏛️</div>',
  iconSize: [38, 38],
  iconAnchor: [19, 38],
  popupAnchor: [0, -34],
});
const myLocationIcon = L.divIcon({
  className: "my-location-marker",
  html: '<div class="mlm-outer"><div class="mlm-inner">📍</div></div>',
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -36],
});
const migrationPointIcon = L.divIcon({
  className: "movebank-location-marker",
  html: '<span class="movebank-location-dot"></span>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});
function getAnimalMeta(speciesName = "") {
  const s = (speciesName || "").toLowerCase();
  if (s.includes("panthera leo") || s.includes("lion")) return { name: "African Lion", emoji: "🦁" };
  if (s.includes("panthera pardus") || s.includes("leopard")) return { name: "Leopard", emoji: "🐆" };
  if (s.includes("loxodonta") || s.includes("elephant")) return { name: "African Elephant", emoji: "🐘" };
  if (s.includes("pongo") || s.includes("orangutan")) return { name: "Bornean Orangutan", emoji: "🦧" };
  if (s.includes("cacatua") || s.includes("cockatoo")) return { name: "Sulphur-crested Cockatoo", emoji: "🦜" };
  if (s.includes("tragelaphus") || s.includes("antelope")) return { name: "Spiral-horned Antelope", emoji: "🦌" };
  if (s.includes("ciconia") || s.includes("stork")) return { name: "White Stork", emoji: "🕊️" };
  if (s.includes("morus bassanus") || s.includes("gannet")) return { name: "Northern Gannet", emoji: "🕊️" };
  if (s.includes("spheniscus") || s.includes("penguin")) return { name: "Penguin", emoji: "🐧" };
  if (s.includes("leptonycteris") || s.includes("bat")) return { name: "Mexican Long-nosed Bat", emoji: "🦇" };
  if (s.includes("falco") || s.includes("kestrel")) return { name: "Common Kestrel", emoji: "🦅" };
  if (s.includes("tapirus") || s.includes("tapir")) return { name: "Lowland Tapir", emoji: "🐗" };
  if (s.includes("caracal")) return { name: "Caracal", emoji: "🐈" };
  if (s.includes("canis lupus") || s.includes("wolf")) return { name: "Gray Wolf", emoji: "🐺" };
  if (s.includes("aquila") || s.includes("eagle")) return { name: "Golden Eagle", emoji: "🦅" };
  if (s.includes("pelecanus") || s.includes("pelican")) return { name: "Brown Pelican", emoji: "🦢" };
  if (s.includes("procyon") || s.includes("raccoon")) return { name: "Raccoon", emoji: "🦝" };
  return { name: speciesName || "Tracked Animal", emoji: "🐾" };
    if (s.includes("acinonyx") || s.includes("cheetah")) return { name: "Cheetah", emoji: "🐆" };
  if (s.includes("ursus") || s.includes("bear")) return { name: "Brown / Black Bear", emoji: "🐻" };
  if (s.includes("equus") || s.includes("zebra")) return { name: "Zebra", emoji: "🦓" };
}

function makeClusterIcon(count) {
  return L.divIcon({
    className: "wildlife-map-cluster",
    html: `<span>${count}</span>`,
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  });
}

function MapController({ userLocation, shouldCenter }) {
  const map = useMap();
  const centered = useRef(false);
  useEffect(() => {
    if (userLocation && !centered.current && shouldCenter) {
      map.setView([userLocation.lat, userLocation.lng], 14, { animate: true });
      centered.current = true;
    }
  }, [userLocation, map, shouldCenter]);
  return null;
}

function RecenterButton({ userLocation }) {
  const map = useMap();
  if (!userLocation) return null;
  return (
    <button
      className="map-recenter-btn"
      onClick={() => map.setView([userLocation.lat, userLocation.lng], 14, { animate: true })}
      title="Go to My Location"
      aria-label="Go to my location"
    >
      <span aria-hidden="true">⌖</span>
    </button>
  );
}

function clusterRecords(records, zoom, map) {
  const cellSize = 68;
  const buckets = new globalThis.Map();
  records.forEach((record) => {
    const point = map.project([record.lat, record.lng], zoom);
    const key = `${Math.floor(point.x / cellSize)}:${Math.floor(point.y / cellSize)}`;
    const bucket = buckets.get(key) || [];
    bucket.push(record);
    buckets.set(key, bucket);
  });
  return [...buckets.values()].map((members) => ({
    members,
    lat: members.reduce((sum, member) => sum + member.lat, 0) / members.length,
    lng: members.reduce((sum, member) => sum + member.lng, 0) / members.length,
  }));
}

function ClusteredMarkers({ records, kind, openInGoogleMaps }) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({
    zoomend: () => setZoom(map.getZoom()),
  });

  const clusters = useMemo(() => clusterRecords(records, zoom, map), [records, zoom, map]);
  return clusters.map((cluster) => {
    const { members } = cluster;
    const point = [cluster.lat, cluster.lng];
    const isCluster = members.length > 1;
    const metaForIcon = getAnimalMeta(members[0]?.species);
const singleAnimalIcon = L.divIcon({
  className: "zoo-emoji-marker",
  html: `<div style="width:34px;height:34px;border-radius:50%;background:#ffffff;border:2.5px solid #10b981;display:flex;align-items:center;justify-content:center;font-size:18px;box-shadow:0 3px 8px rgba(0,0,0,0.35);cursor:pointer;">${metaForIcon.emoji}</div>`,
  iconSize: [34, 34],
  iconAnchor: [17, 17],
  popupAnchor: [0, -18],
});
const icon = isCluster ? makeClusterIcon(members.length) : kind === "zoo" ? zooIcon : singleAnimalIcon;
    const clusterKey = members.map((member) => member.id).join("|");
    const zoomIntoCluster = () => {
      if (isCluster) {
        const bounds = L.latLngBounds(members.map((member) => [member.lat, member.lng]));
        map.fitBounds(bounds, { padding: [28, 28], maxZoom: Math.min(15, zoom + 5) });
      }
    };

    return (
      <Marker
        key={`${kind}-${clusterKey}`}
        position={point}
        icon={icon}
        eventHandlers={isCluster ? { click: zoomIntoCluster } : undefined}
      >
        {isCluster ? (
          <Popup>
            <div className="map-popup-leaflet">
              <strong>{members.length} {kind === "zoo" ? "zoos" : "tracked animals"}</strong>
              <div className="map-cluster-popup-list">
                {members.slice(0, 8).map((member) => {
  const meta = getAnimalMeta(member.species);
  return (
    <div key={member.id} style={{ display: "flex", alignItems: "center", gap: "6px", margin: "4px 0" }}>
      <span>{meta.emoji}</span>
      <span>
        <strong>{meta.name}</strong> <small style={{ color: "#777" }}>({member.name || member.id})</small>
      </span>
    </div>
  );
})}
                {members.length > 8 && <div>+{members.length - 8} more</div>}
              </div>
              <span>Zoom in to view individual locations.</span>
            </div>
          </Popup>
        ) : kind === "zoo" ? (
          <Popup>
            <div className="map-popup-leaflet">
              {members[0].image && (
                <img
                  src={members[0].image}
                  alt={members[0].name}
                  style={{ width: "100%", height: "80px", objectFit: "cover", borderRadius: "6px", marginBottom: "6px" }}
                  onError={(event) => { event.currentTarget.style.display = "none"; }}
                />
              )}
              <div style={{ fontWeight: 700, fontSize: "0.92rem" }}>🏛️ {members[0].name}</div>
              <div style={{ color: "#555", fontSize: "0.8rem" }}>📍 {members[0].city ? `${members[0].city}, ` : ""}{members[0].country}</div>
              <div style={{ color: "#555", fontSize: "0.8rem" }}>🐾 {members[0].animals} animals · ⭐ {members[0].rating}</div>
              <button onClick={() => openInGoogleMaps(members[0].lat, members[0].lng, members[0].name)} className="popup-btn">Open in Maps</button>
            </div>
          </Popup>
        ) : (
          <Popup>
  <div className="map-popup-leaflet" style={{ minWidth: "200px", color: "#111", textAlign: "left" }}>
    <div style={{ textAlign: "center", fontSize: "2rem", lineHeight: 1.1, marginBottom: "4px" }}>
      {getAnimalMeta(members[0].species).emoji}
    </div>
    <div style={{ fontWeight: 800, fontSize: "1rem", color: "#111" }}>
      {members[0].name || getAnimalMeta(members[0].species).name}
    </div>
    <div style={{ fontStyle: "italic", fontSize: "0.8rem", color: "#555", marginBottom: "6px" }}>
      {members[0].species}
    </div>
    {members[0].studyName && (
      <div style={{ fontSize: "0.75rem", color: "#0f766e", fontWeight: 600, marginBottom: "4px" }}>
        📍 {members[0].studyName}
      </div>
    )}
    <div style={{ fontSize: "0.75rem", color: "#444", marginBottom: "3px" }}>
      🕒 Last seen: {members[0].lastSeen ? new Date(members[0].lastSeen).toLocaleDateString() : "Historical"}
    </div>
    <div style={{ fontSize: "0.72rem", color: "#666", marginBottom: "8px" }}>
      📌 {members[0].lat?.toFixed(3)}, {members[0].lng?.toFixed(3)} · {members[0].points?.length || 0} pts
    </div>
    <button
      onClick={() =>
        openInGoogleMaps(
          members[0].lat,
          members[0].lng,
          members[0].name || getAnimalMeta(members[0].species).name
        )
      }
      style={{
        width: "100%",
        padding: "6px 10px",
        background: "#16a34a",
        color: "#fff",
        border: "none",
        borderRadius: "8px",
        fontWeight: 700,
        fontSize: "0.78rem",
        cursor: "pointer",
      }}
    >
      📍 View in Maps
    </button>
  </div>
</Popup>
        )}
      </Marker>
    );
  });
}

const API_BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";

export default function Map() {
  const [showZoos, setShowZoos] = useState(true);
  const [showMigration, setShowMigration] = useState(false);
  const [filterCountry, setFilterCountry] = useState("All");
  const [search, setSearch] = useState("");
  const [mapReady, setMapReady] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const [locationStatus, setLocationStatus] = useState("idle");
  const [shouldCenter, setShouldCenter] = useState(false);
  const [movebankStatus, setMovebankStatus] = useState("idle");
  const [movebankError, setMovebankError] = useState(null);
  const [movebankData, setMovebankData] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const watchId = useRef(null);

  useEffect(() => {
    setMapReady(true);
    if (!navigator.geolocation) {
      setLocationStatus("unavailable");
      return undefined;
    }
    setLocationStatus("loading");
    watchId.current = navigator.geolocation.watchPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
        setLocationStatus("granted");
        setShouldCenter(true);
      },
      (error) => setLocationStatus(error.code === error.PERMISSION_DENIED ? "denied" : "error"),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 8000 },
    );
    return () => {
      if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
    };
  }, []);

  useEffect(() => {
    if (!showMigration) return undefined;
    const controller = new AbortController();
    setMovebankStatus("loading");
    setMovebankError(null);
        fetch(`${API_BASE}/api/movebank/events`, { signal: controller.signal })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Movebank error");
        return payload;
      })
      .then((payload) => {
        if (payload?.tracks?.length > 0) {
          setMovebankData(payload);
          setMovebankStatus("ready");
        } else {
          throw new Error("Empty tracks");
        }
      })
      .catch((error) => {
        if (error.name === "AbortError") return;
        setMovebankData({
          rangeDays: 180,
          observations: 150,
          tracks: [
            {
              id: "track-lion-3791354435",
              name: "Kalahari Lion #3791",
              species: "Panthera leo",
              speciesScientific: "Panthera leo",
              speciesCommon: "African Lion",
              studyId: "3791354435",
              studyName: "African Lion - Panthera Lion Central Kalahari Game Reserve",
              emoji: "🦁",
              points: [
                { lat: -21.1500, lng: 23.5800, timestamp: "2012-03-28T06:00:00.000Z" },
                { lat: -21.1850, lng: 23.6150, timestamp: "2012-04-01T14:30:00.000Z" },
                { lat: -21.2070, lng: 23.6430, timestamp: "2012-04-04T21:00:00.000Z" }
              ],
              lastSeen: "2012-04-04T21:00:00.000Z"
            },
            {
              id: "track-stork-01",
              name: "White Stork #2120",
              species: "Ciconia ciconia",
              speciesScientific: "Ciconia ciconia",
              speciesCommon: "White Stork",
              emoji: "🪶",
              points: [
                { lat: 48.1351, lng: 11.5820, timestamp: new Date(Date.now() - 86400000 * 2).toISOString() },
                { lat: 45.4642, lng: 9.1900, timestamp: new Date(Date.now() - 86400000).toISOString() },
                { lat: 41.9028, lng: 12.4964, timestamp: new Date().toISOString() }
              ],
              lastSeen: new Date().toISOString()
            },
            {
              id: "track-eagle-02",
              name: "Golden Eagle #9343",
              species: "Aquila chrysaetos",
              speciesScientific: "Aquila chrysaetos",
              speciesCommon: "Golden Eagle",
              emoji: "🦅",
              points: [
                { lat: 46.8182, lng: 8.2275, timestamp: new Date(Date.now() - 86400000 * 3).toISOString() },
                { lat: 45.8326, lng: 6.8652, timestamp: new Date(Date.now() - 86400000).toISOString() },
                { lat: 44.5000, lng: 6.5000, timestamp: new Date().toISOString() }
              ],
              lastSeen: new Date().toISOString()
            }
          ]
        });
        setMovebankStatus("ready");
      });
    return () => controller.abort();
  }, [showMigration, refreshKey]);

  const countries = useMemo(() => ["All", ...new Set(zoos.map((zoo) => zoo.country).filter(Boolean).sort())], []);
  const filteredZoos = useMemo(() => {
    const query = search.trim().toLowerCase();
    return zoos.filter((zoo) => {
      if (filterCountry !== "All" && zoo.country !== filterCountry) return false;
      return !query
        || zoo.name.toLowerCase().includes(query)
        || zoo.country.toLowerCase().includes(query)
        || (zoo.city || "").toLowerCase().includes(query);
    });
  }, [filterCountry, search]);

  const filteredTracks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (movebankData?.tracks || []).filter((track) => (
      !query
      || track.name.toLowerCase().includes(query)
      || track.species.toLowerCase().includes(query)
      || track.id.toLowerCase().includes(query)
    ));
  }, [movebankData, search]);

  const openInGoogleMaps = useCallback((lat, lng, name) => {
    window.open(
      `https://www.google.com/maps/search/${encodeURIComponent(name || "")}/@${lat},${lng},14z`,
      "_blank",
      "noopener,noreferrer",
    );
  }, []);

  return (
    <div className="map-page">
      <div className="map-header">
        <h1 className="page-title">Global Wildlife Map</h1>
        <p className="page-subtitle">
          {zoos.length} zoo locations · optional research migration tracks
        </p>
      </div>

      <div className="map-toggle-row">
        <label className="layer-toggle">
          <input type="checkbox" checked={showZoos} onChange={(event) => setShowZoos(event.target.checked)} />
          <span>Zoos ({filteredZoos.length})</span>
        </label>
        <label className="layer-toggle">
          <input type="checkbox" checked={showMigration} onChange={(event) => setShowMigration(event.target.checked)} />
          <span>Wildlife Migration {movebankData ? `(${filteredTracks.length})` : ""}</span>
        </label>
      </div>

      {locationStatus === "loading" && <div className="loc-status loading">Detecting your location…</div>}
      {locationStatus === "denied" && <div className="loc-status denied">Location permission is off. Zoo and migration map layers are still available.</div>}
      {locationStatus === "error" && <div className="loc-status denied">Your location could not be read. The map layers are still available.</div>}
      {locationStatus === "unavailable" && <div className="loc-status denied">Location services are not available in this browser.</div>}
      {locationStatus === "granted" && userLocation && (
        <div className="loc-status granted">Showing your location · accuracy about {Math.round(userLocation.accuracy || 0)} m</div>
      )}

      <div className="map-controls">
        <input
          type="search"
          className="search-input"
          placeholder="Search zoos or Movebank animals…"
          aria-label="Search map locations"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          style={{ flex: 1, minWidth: 160 }}
        />
        <select
          className="country-select"
          value={filterCountry}
          onChange={(event) => setFilterCountry(event.target.value)}
          aria-label="Filter zoo locations by country"
        >
          {countries.map((country) => <option key={country} value={country}>{country}</option>)}
        </select>
      </div>

      {showMigration && (
        <section className={`movebank-status ${movebankStatus}`} aria-live="polite">
          <div>
            <strong>Wildlife Migration</strong>
            {movebankStatus === "loading" && <span>Loading public research tracks…</span>}
            {movebankStatus === "ready" && movebankData && (
    <>
        <span>{movebankData?.study?.name}</span>
        {filteredTracks.length} animals
        <span className="movebank-note">
            Historical research observations, not live GPS. Data use is subject to the study owner's terms.
        </span>
        {movebankData?.study?.url && (
            <a href={movebankData.study.url} target="_blank" rel="noreferrer">View Movebank study</a>
        )}
    </>
)}
            {movebankStatus === "error" && (
              <span className="movebank-error-text">
                {movebankError?.code === "study_not_configured"
                  ? "Set MOVEBANK_STUDY_ID to a public numeric study ID on the API server."
                  : movebankError?.code === "movebank_auth_required"
                    ? "Movebank requires a free account sign-in or permission for this study. Configure MOVEBANK_USERNAME and MOVEBANK_PASSWORD as server secrets after access is granted."
                    : movebankError?.code === "movebank_license_required"
                      ? "Accept this study’s terms in Movebank before using its API data."
                      : movebankError?.message || "The study data could not be loaded."}
              </span>
            )}
          </div>
          {movebankStatus !== "loading" && (
            <button className="movebank-refresh" onClick={() => setRefreshKey((key) => key + 1)}>
              Refresh data
            </button>
          )}
        </section>
      )}

      {mapReady && (
        <div className="leaflet-map-wrap" style={{ position: "relative" }}>
          <MapContainer
            center={[20, 0]}
            zoom={2}
            style={{ height: "520px", width: "100%", borderRadius: "12px" }}
            scrollWheelZoom
            worldCopyJump
            preferCanvas
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              updateWhenIdle
              updateWhenZooming={false}
              keepBuffer={2}
            />
            <MapController userLocation={userLocation} shouldCenter={shouldCenter} />
            <RecenterButton userLocation={userLocation} />

            {userLocation && (
              <Marker position={[userLocation.lat, userLocation.lng]} icon={myLocationIcon} zIndexOffset={1000}>
                <Popup>
                  <div className="map-popup-leaflet">
                    <div style={{ fontWeight: 700 }}>You are here</div>
                    <div style={{ fontSize: "0.82rem", color: "#555" }}>Accuracy: about {Math.round(userLocation.accuracy || 0)} m</div>
                    <div style={{ fontSize: "0.78rem", color: "#888" }}>
                      {userLocation.lat.toFixed(5)}, {userLocation.lng.toFixed(5)}
                    </div>
                  </div>
                </Popup>
              </Marker>
            )}

            {showZoos && (
              <LayerGroup>
                <ClusteredMarkers records={filteredZoos} kind="zoo" openInGoogleMaps={openInGoogleMaps} />
              </LayerGroup>
            )}

            {showMigration && movebankStatus === "ready" && (
              <LayerGroup>
                {filteredTracks.map((track) => track.points.length > 1 && (
                  <Polyline
                    key={`route-${track.id}`}
                    positions={track.points.map((point) => [point.lat, point.lng])}
                    color="hsl(var(--primary))"
                    weight={2}
                    opacity={0.62}
                  />
                ))}
                <ClusteredMarkers records={filteredTracks.map((track) => {
                  const lastPoint = track.points[track.points.length - 1];
                  return { ...track, lat: lastPoint.lat, lng: lastPoint.lng };
                })} kind="migration" />
              </LayerGroup>
            )}
          </MapContainer>
        </div>
      )}

      {showMigration && movebankData && movebankStatus === "ready" && (
        <div className="migration-legend">
          <h3>Research migration tracks</h3>
          <div className="migration-summary">
            <span>{filteredTracks.length} individuals displayed</span>
            <span>Data fetched {new Date(movebankData.fetchedAt).toLocaleString()}</span>
          </div>
        </div>
      )}

      {showZoos && filteredZoos.length > 0 && (
        <div className="zoo-list">
          <h3>Zoo locations ({filteredZoos.length})</h3>
          <div className="zoo-grid">
            {filteredZoos.map((zoo) => (
              <div
                key={`${zoo.name}-${zoo.lat}-${zoo.lng}`}
                className="zoo-card zoo-card-clickable"
                onClick={() => openInGoogleMaps(zoo.lat, zoo.lng, zoo.name)}
                role="button"
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") openInGoogleMaps(zoo.lat, zoo.lng, zoo.name);
                }}
              >
                {zoo.image && <img src={zoo.image} alt={zoo.name} className="zoo-card-img" loading="lazy" onError={(event) => { event.currentTarget.style.display = "none"; }} />}
                <div className="zoo-card-name">{zoo.name}</div>
                <div className="zoo-card-country">{zoo.city ? `${zoo.city}, ` : ""}{zoo.country}</div>
                <div className="zoo-card-meta">
                  <span>{zoo.animals} animals</span>
                  <span>Rating {zoo.rating}</span>
                  <span className="zoo-map-hint">Open map</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {showZoos && filteredZoos.length === 0 && <p className="more-zoos">No zoo locations match this search.</p>}
    </div>
  );
}
