// src/lib/emergency-location.ts
import {
  NearbyServiceType,
  SourceClassification,
  VERIFIED_LOCAL_CENTERS,
} from "./data/emergency-helplines";

export interface ResolvedLocation {
  latitude: number;
  longitude: number;
  city: string;
  district: string;
  state: string;
  postcode?: string;
  displayName: string;
  source: "gps_reverse" | "manual_search";
}

export interface NearbyEmergencyService {
  id: string;
  name: string;
  serviceType: NearbyServiceType;
  sourceType: SourceClassification;
  sourceLabel: string;
  distanceKm: number;
  latitude: number;
  longitude: number;
  address: string;
  phone: string | null;
  alternatePhone?: string;
  availability: string;
  is24x7Confirmed: boolean;
  purpose: string;
  portalUrl?: string;
  lastVerified: string;
  directionsUrl: string;
}

const NOMINATIM_HEADERS = {
  "User-Agent": "MeyyuraiLegalAid/1.0 (https://meyyurai.in)",
  "Accept-Language": "en",
};

interface KnownCityCentroid {
  aliases: string[];
  pincodes?: string[];
  latitude: number;
  longitude: number;
  city: string;
  district: string;
  state: string;
}

const KNOWN_INDIA_CITIES: KnownCityCentroid[] = [
  { aliases: ["chennai", "madras"], pincodes: ["600"], latitude: 13.0827, longitude: 80.2707, city: "Chennai", district: "Chennai", state: "Tamil Nadu" },
  { aliases: ["coimbatore", "kovai"], pincodes: ["641"], latitude: 11.0168, longitude: 76.9558, city: "Coimbatore", district: "Coimbatore", state: "Tamil Nadu" },
  { aliases: ["madurai"], pincodes: ["625"], latitude: 9.9252, longitude: 78.1198, city: "Madurai", district: "Madurai", state: "Tamil Nadu" },
  { aliases: ["tiruchirappalli", "trichy"], pincodes: ["620"], latitude: 10.7905, longitude: 78.7047, city: "Tiruchirappalli", district: "Tiruchirappalli", state: "Tamil Nadu" },
  { aliases: ["salem"], pincodes: ["636"], latitude: 11.6643, longitude: 78.146, city: "Salem", district: "Salem", state: "Tamil Nadu" },
  { aliases: ["tirunelveli"], pincodes: ["627"], latitude: 8.7139, longitude: 77.7567, city: "Tirunelveli", district: "Tirunelveli", state: "Tamil Nadu" },
  { aliases: ["erode"], pincodes: ["638"], latitude: 11.341, longitude: 77.7172, city: "Erode", district: "Erode", state: "Tamil Nadu" },
  { aliases: ["vellore"], pincodes: ["632"], latitude: 12.9165, longitude: 79.1325, city: "Vellore", district: "Vellore", state: "Tamil Nadu" },
  { aliases: ["thanjavur"], pincodes: ["613"], latitude: 10.787, longitude: 79.1378, city: "Thanjavur", district: "Thanjavur", state: "Tamil Nadu" },
  { aliases: ["thoothukudi", "tuticorin"], pincodes: ["628"], latitude: 8.7642, longitude: 78.1348, city: "Thoothukudi", district: "Thoothukudi", state: "Tamil Nadu" },
  { aliases: ["bengaluru", "bangalore"], pincodes: ["560"], latitude: 12.9716, longitude: 77.5946, city: "Bengaluru", district: "Bengaluru Urban", state: "Karnataka" },
  { aliases: ["hyderabad"], pincodes: ["500"], latitude: 17.385, longitude: 78.4867, city: "Hyderabad", district: "Hyderabad", state: "Telangana" },
  { aliases: ["kochi", "cochin", "ernakulam"], pincodes: ["682"], latitude: 9.9312, longitude: 76.2673, city: "Kochi", district: "Ernakulam", state: "Kerala" },
  { aliases: ["mumbai", "bombay"], pincodes: ["400"], latitude: 19.076, longitude: 72.8777, city: "Mumbai", district: "Mumbai", state: "Maharashtra" },
  { aliases: ["delhi", "new delhi"], pincodes: ["110"], latitude: 28.6139, longitude: 77.209, city: "New Delhi", district: "New Delhi", state: "Delhi" },
  { aliases: ["pune"], pincodes: ["411"], latitude: 18.5204, longitude: 73.8567, city: "Pune", district: "Pune", state: "Maharashtra" },
  { aliases: ["kolkata", "calcutta"], pincodes: ["700"], latitude: 22.5726, longitude: 88.3639, city: "Kolkata", district: "Kolkata", state: "West Bengal" },
];

function matchKnownCityFallback(query: string): ResolvedLocation | null {
  const lower = query.trim().toLowerCase();
  if (!lower) return null;
  for (const c of KNOWN_INDIA_CITIES) {
    if (
      c.aliases.some((alias) => lower.includes(alias)) ||
      (c.pincodes && c.pincodes.some((pin) => /^\d{6}$/.test(lower) && lower.startsWith(pin)))
    ) {
      return {
        latitude: c.latitude,
        longitude: c.longitude,
        city: c.city,
        district: c.district,
        state: c.state,
        displayName: `${c.city}, ${c.district}, ${c.state}`,
        source: "manual_search",
      };
    }
  }
  return null;
}

function nearestKnownCityFallback(lat: number, lon: number): ResolvedLocation | null {
  let best: { item: KnownCityCentroid; dist: number } | null = null;
  for (const item of KNOWN_INDIA_CITIES) {
    const dist = haversineDistanceKm(lat, lon, item.latitude, item.longitude);
    if (dist <= 90 && (!best || dist < best.dist)) {
      best = { item, dist };
    }
  }
  if (!best) return null;
  return {
    latitude: lat,
    longitude: lon,
    city: best.item.city,
    district: best.item.district,
    state: best.item.state,
    displayName: `${best.item.city}, ${best.item.district}, ${best.item.state}`,
    source: "gps_reverse",
  };
}

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 100) / 100;
}

function extractAddressParts(
  addr: Record<string, any>,
  fallbackCity: string,
): { city: string; district: string; state: string } {
  const localArea =
    addr.suburb ||
    addr.neighbourhood ||
    addr.village ||
    addr.town ||
    addr.hamlet ||
    addr.municipality;
  const rawCity = addr.city || addr.town || addr.village || addr.municipality;
  const isMetroUmbrella =
    typeof rawCity === "string" && /metropolitan area/i.test(rawCity);
  const city =
    (isMetroUmbrella && localArea ? localArea : rawCity) ||
    localArea ||
    addr.county ||
    fallbackCity;
  const districtCandidate =
    addr.state_district || addr.district || addr.county || "";
  const district =
    districtCandidate &&
    districtCandidate.toLowerCase() !== String(city).toLowerCase()
      ? districtCandidate
      : "";
  const state = addr.state || "India";
  return { city, district, state };
}

async function fetchBigDataCloudReverse(
  lat: number,
  lon: number,
  signal: AbortSignal,
): Promise<any | null> {
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
      lat,
    )}&longitude=${encodeURIComponent(lon)}&localityLanguage=en`;
    const res = await fetch(url, { signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function reverseGeocodeCoords(
  lat: number,
  lon: number,
): Promise<ResolvedLocation | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const nomUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat,
    )}&lon=${encodeURIComponent(lon)}&addressdetails=1`;

    // Query OSM Nominatim for street/suburb detail and BigDataCloud in parallel for accurate postal-boundary pincodes.
    const [nomResult, bdcResult] = await Promise.allSettled([
      fetch(nomUrl, { headers: NOMINATIM_HEADERS, signal: controller.signal }).then(
        (res) => (res.ok ? res.json() : null),
      ),
      fetchBigDataCloudReverse(lat, lon, controller.signal),
    ]);

    const data = nomResult.status === "fulfilled" ? (nomResult.value as any) : null;
    const bdc = bdcResult.status === "fulfilled" ? (bdcResult.value as any) : null;
    const verifiedPostcode =
      typeof bdc?.postcode === "string" && bdc.postcode.trim()
        ? bdc.postcode.trim()
        : undefined;

    if (data?.address) {
      const addr = data.address;
      const { city, district, state } = extractAddressParts(addr, "Current Area");
      return {
        latitude: lat,
        longitude: lon,
        city,
        district,
        state,
        postcode: verifiedPostcode || addr.postcode,
        displayName:
          data?.display_name || [city, district, state].filter(Boolean).join(", "),
        source: "gps_reverse",
      };
    }

    if (bdc && (bdc.locality || bdc.city || bdc.principalSubdivision)) {
      const city = bdc.locality || bdc.city || "Current Area";
      const state = bdc.principalSubdivision || "India";
      return {
        latitude: lat,
        longitude: lon,
        city,
        district: "",
        state,
        postcode: verifiedPostcode,
        displayName: [city, state, verifiedPostcode].filter(Boolean).join(", "),
        source: "gps_reverse",
      };
    }

    return nearestKnownCityFallback(lat, lon);
  } catch {
    return nearestKnownCityFallback(lat, lon);
  } finally {
    clearTimeout(timer);
  }
}

export async function forwardGeocodeQuery(
  query: string,
): Promise<ResolvedLocation | null> {
  const clean = query.trim();
  if (!clean) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const searchQ = clean.toLowerCase().includes("india") ? clean : `${clean}, India`;
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
      searchQ,
    )}&addressdetails=1&limit=1`;
    const res = await fetch(url, {
      headers: NOMINATIM_HEADERS,
      signal: controller.signal,
    });
    if (!res.ok) return matchKnownCityFallback(clean);
    const items = (await res.json()) as any[];
    if (!Array.isArray(items) || items.length === 0) return matchKnownCityFallback(clean);
    const first = items[0];
    const lat = parseFloat(first.lat);
    const lon = parseFloat(first.lon);
    if (Number.isNaN(lat) || Number.isNaN(lon)) return matchKnownCityFallback(clean);
    const addr = first.address || {};
    const { city, district, state } = extractAddressParts(addr, clean);
    const searchedPincode = /^\d{6}$/.test(clean) ? clean : undefined;
    const bdc = searchedPincode
      ? null
      : await fetchBigDataCloudReverse(lat, lon, controller.signal);
    const verifiedPostcode =
      typeof bdc?.postcode === "string" && bdc.postcode.trim()
        ? bdc.postcode.trim()
        : undefined;
    return {
      latitude: lat,
      longitude: lon,
      city,
      district,
      state,
      postcode: searchedPincode || verifiedPostcode || addr.postcode,
      displayName: first.display_name || `${city}, ${state}`,
      source: "manual_search",
    };
  } catch {
    return matchKnownCityFallback(clean);
  } finally {
    clearTimeout(timer);
  }
}

function classifyOsmTags(tags: Record<string, string>): NearbyServiceType | null {
  const amenity = (tags.amenity || "").toLowerCase();
  const healthcare = (tags.healthcare || "").toLowerCase();
  const emergency = (tags.emergency || "").toLowerCase();
  const social = (tags.social_facility || "").toLowerCase();
  const socialFor = (tags["social_facility:for"] || "").toLowerCase();
  const nameLower = (tags.name || "").toLowerCase();

  if (amenity === "police") return "police";
  if (amenity === "fire_station") return "fire";
  if (emergency === "ambulance_station" || amenity === "ambulance_station") return "ambulance";
  if (
    healthcare === "blood_bank" ||
    amenity === "blood_bank" ||
    healthcare === "blood_donation" ||
    nameLower.includes("blood bank")
  ) {
    return "blood_bank";
  }
  if (amenity === "veterinary" || healthcare === "veterinary") return "veterinary";
  if (
    amenity === "animal_shelter" ||
    nameLower.includes("animal rescue") ||
    nameLower.includes("blue cross") ||
    nameLower.includes("spca")
  ) {
    return "animal_rescue";
  }
  if (
    (social === "shelter" && (socialFor.includes("women") || nameLower.includes("women") || nameLower.includes("sakhi"))) ||
    nameLower.includes("one stop centre") ||
    nameLower.includes("women protection")
  ) {
    return "women_protection";
  }
  if (
    amenity === "courthouse" ||
    nameLower.includes("legal aid") ||
    nameLower.includes("legal services authority")
  ) {
    return "legal_aid";
  }
  if (amenity === "hospital" || amenity === "clinic" || healthcare === "hospital" || healthcare === "clinic") {
    return "hospital";
  }
  return null;
}

function formatOsmAddress(tags: Record<string, string>, fallbackCity: string): string {
  const parts = [
    tags["addr:housenumber"],
    tags["addr:street"],
    tags["addr:suburb"] || tags["addr:neighbourhood"],
    tags["addr:city"] || tags["addr:district"] || fallbackCity,
    tags["addr:state"],
    tags["addr:postcode"],
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : tags["addr:full"] || `Near ${fallbackCity}`;
}

function defaultPurposeForType(serviceType: NearbyServiceType): string {
  switch (serviceType) {
    case "police":
      return "Law enforcement, FIR registration, and immediate personal safety protection.";
    case "hospital":
      return "Emergency trauma care, casualty ward, and urgent medical treatment.";
    case "ambulance":
      return "Emergency medical vehicle dispatch and patient transport.";
    case "fire":
      return "Firefighting, rescue operations, and hazardous incident response.";
    case "veterinary":
      return "Medical treatment, trauma surgery, and emergency care for animals and pets.";
    case "animal_rescue":
      return "Street animal rescue, injury care, shelter, and welfare support.";
    case "women_protection":
      return "Emergency shelter, legal aid, and protection support for women in distress.";
    case "legal_aid":
      return "Courts & District Legal Services Authority (DLSA) free legal assistance desk.";
    case "blood_bank":
      return "Blood unit availability, emergency transfusion support, and donor coordination.";
  }
}

export async function fetchNearbyEmergencyServices(
  lat: number,
  lon: number,
  cityHint = "Current Location",
  radiusMeters = 10000,
): Promise<{
  liveMapStatus: "ok" | "unavailable";
  services: NearbyEmergencyService[];
}> {
  const overpassQuery = `
[out:json][timeout:10];
(
  nwr["amenity"="police"](around:${radiusMeters},${lat},${lon});
  nwr["amenity"="hospital"](around:${radiusMeters},${lat},${lon});
  nwr["amenity"="clinic"](around:${radiusMeters},${lat},${lon});
  nwr["emergency"="ambulance_station"](around:${radiusMeters},${lat},${lon});
  nwr["amenity"="ambulance_station"](around:${radiusMeters},${lat},${lon});
  nwr["amenity"="fire_station"](around:${radiusMeters},${lat},${lon});
  nwr["amenity"="veterinary"](around:${radiusMeters},${lat},${lon});
  nwr["amenity"="animal_shelter"](around:${radiusMeters},${lat},${lon});
  nwr["healthcare"="blood_bank"](around:${radiusMeters},${lat},${lon});
  nwr["amenity"="blood_bank"](around:${radiusMeters},${lat},${lon});
  nwr["amenity"="courthouse"](around:${radiusMeters},${lat},${lon});
  nwr["social_facility"="shelter"](around:${radiusMeters},${lat},${lon});
);
out center 80;
  `.trim();

  const osmServices: NearbyEmergencyService[] = [];
  let liveMapStatus: "ok" | "unavailable" = "unavailable";

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8500);
  try {
    const endpoints = [
      "https://overpass-api.de/api/interpreter",
      "https://overpass.kumi.systems/api/interpreter",
    ];
    let res: Response | null = null;
    for (const endpoint of endpoints) {
      try {
        const candidate = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            "User-Agent": "MeyyuraiLegalAid/1.0",
          },
          body: `data=${encodeURIComponent(overpassQuery)}`,
          signal: controller.signal,
        });
        if (candidate.ok) {
          res = candidate;
          break;
        }
      } catch {
        // try next Overpass mirror if controller hasn't aborted
      }
    }

    if (res && res.ok) {
      const json = (await res.json()) as { elements?: any[] };
      liveMapStatus = "ok";
      const seenNames = new Set<string>();

      for (const el of json.elements || []) {
        const tags = (el.tags || {}) as Record<string, string>;
        const name = (tags.name || "").trim();
        if (!name) continue;
        const serviceType = classifyOsmTags(tags);
        if (!serviceType) continue;

        const elLat = el.lat ?? el.center?.lat;
        const elLon = el.lon ?? el.center?.lon;
        if (typeof elLat !== "number" || typeof elLon !== "number") continue;

        const dedupKey = `${serviceType}:${name.toLowerCase()}`;
        if (seenNames.has(dedupKey)) continue;
        seenNames.add(dedupKey);

        const rawPhone =
          tags.phone || tags["contact:phone"] || tags["emergency:phone"] || null;
        const cleanPhone = rawPhone ? String(rawPhone).split(";")[0].trim() : null;
        const openingHours = tags.opening_hours;
        const is24x7 =
          typeof openingHours === "string" && openingHours.trim() === "24/7";

        const isGovTag =
          (tags.operator || "").toLowerCase().includes("government") ||
          (tags.operator || "").toLowerCase().includes("tamil nadu") ||
          (tags.operator || "").toLowerCase().includes("municipal") ||
          (tags.operator || "").toLowerCase().includes("police") ||
          serviceType === "police" ||
          serviceType === "fire";

        osmServices.push({
          id: `osm-${el.type}-${el.id}`,
          name,
          serviceType,
          sourceType: isGovTag ? "official_govt" : "osm_mapped",
          sourceLabel: isGovTag ? "Govt / Public Facility (Map)" : "Mapped Facility (OpenStreetMap)",
          distanceKm: haversineDistanceKm(lat, lon, elLat, elLon),
          latitude: elLat,
          longitude: elLon,
          address: formatOsmAddress(tags, cityHint),
          phone: cleanPhone,
          availability: openingHours
            ? openingHours === "24/7"
              ? "Listed 24/7 on OpenStreetMap"
              : `Hours: ${openingHours}`
            : "Check hours locally before visiting",
          is24x7Confirmed: is24x7,
          purpose: defaultPurposeForType(serviceType),
          portalUrl: tags.website || tags["contact:website"] || undefined,
          lastVerified: new Date().toISOString().split("T")[0],
          directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${elLat},${elLon}`,
        });
      }
    }
  } catch {
    liveMapStatus = "unavailable";
  } finally {
    clearTimeout(timer);
  }

  // Merge verified local centers within 80 km (keeps Chennai / Coimbatore verified centers accurate & prioritized)
  const verifiedNearby: NearbyEmergencyService[] = VERIFIED_LOCAL_CENTERS.map((vc) => {
    const dist = haversineDistanceKm(lat, lon, vc.latitude, vc.longitude);
    return {
      id: vc.id,
      name: vc.name,
      serviceType: vc.serviceType,
      sourceType: vc.sourceType,
      sourceLabel: vc.sourceLabel,
      distanceKm: dist,
      latitude: vc.latitude,
      longitude: vc.longitude,
      address: vc.address,
      phone: vc.phone,
      alternatePhone: vc.alternatePhone,
      availability: vc.availability,
      is24x7Confirmed: vc.is24x7Confirmed,
      purpose: vc.purpose,
      portalUrl: vc.portalUrl,
      lastVerified: vc.lastVerified,
      directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${vc.latitude},${vc.longitude}`,
    };
  }).filter((item) => item.distanceKm <= 80);

  // Deduplicate and cap per type (top 6 closest per serviceType) so list stays focused
  const combined = [...verifiedNearby, ...osmServices].sort(
    (a, b) => a.distanceKm - b.distanceKm,
  );
  const perTypeCounts = new Map<NearbyServiceType, number>();
  const finalServices: NearbyEmergencyService[] = [];

  for (const svc of combined) {
    const count = perTypeCounts.get(svc.serviceType) || 0;
    if (count >= 6) continue;
    perTypeCounts.set(svc.serviceType, count + 1);
    finalServices.push(svc);
  }

  return { liveMapStatus, services: finalServices };
}
