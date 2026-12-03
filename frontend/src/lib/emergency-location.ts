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

export async function reverseGeocodeCoords(
  lat: number,
  lon: number,
): Promise<ResolvedLocation | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat,
    )}&lon=${encodeURIComponent(lon)}&addressdetails=1`;
    const res = await fetch(url, {
      headers: NOMINATIM_HEADERS,
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as any;
    const addr = data?.address || {};
    const city =
      addr.city ||
      addr.town ||
      addr.village ||
      addr.suburb ||
      addr.county ||
      "Current Area";
    const district = addr.state_district || addr.county || city;
    const state = addr.state || "India";
    return {
      latitude: lat,
      longitude: lon,
      city,
      district,
      state,
      postcode: addr.postcode,
      displayName: data?.display_name || `${city}, ${district}, ${state}`,
      source: "gps_reverse",
    };
  } catch {
    return null;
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
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const searchQ = clean.toLowerCase().includes("india") ? clean : `${clean}, India`;
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
      searchQ,
    )}&addressdetails=1&limit=1`;
    const res = await fetch(url, {
      headers: NOMINATIM_HEADERS,
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const items = (await res.json()) as any[];
    if (!Array.isArray(items) || items.length === 0) return null;
    const first = items[0];
    const lat = parseFloat(first.lat);
    const lon = parseFloat(first.lon);
    if (Number.isNaN(lat) || Number.isNaN(lon)) return null;
    const addr = first.address || {};
    const city =
      addr.city ||
      addr.town ||
      addr.village ||
      addr.suburb ||
      addr.state_district ||
      clean;
    const district = addr.state_district || addr.county || city;
    const state = addr.state || "India";
    return {
      latitude: lat,
      longitude: lon,
      city,
      district,
      state,
      postcode: addr.postcode,
      displayName: first.display_name || `${city}, ${state}`,
      source: "manual_search",
    };
  } catch {
    return null;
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
  const timer = setTimeout(() => controller.abort(), 9500);
  try {
    const res = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "MeyyuraiLegalAid/1.0",
      },
      body: `data=${encodeURIComponent(overpassQuery)}`,
      signal: controller.signal,
    });

    if (res.ok) {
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
