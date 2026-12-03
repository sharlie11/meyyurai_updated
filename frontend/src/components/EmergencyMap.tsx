import { useMemo, useState } from "react";
import {
  MapPin,
  Plus,
  Minus,
  Crosshair,
  Navigation,
  Phone,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
import type {
  NearbyEmergencyService,
  ResolvedLocation,
} from "@/lib/emergency-location";
import { NEARBY_SERVICE_META } from "@/lib/data/emergency-helplines";

interface EmergencyMapProps {
  location: ResolvedLocation | null;
  services: NearbyEmergencyService[];
  selectedServiceId: string | null;
  onSelectService: (service: NearbyEmergencyService) => void;
}

const TILE_SIZE = 256;
const MAP_WIDTH = 760;
const MAP_HEIGHT = 400;

function lonToWorldX(lon: number, zoom: number): number {
  return ((lon + 180) / 360) * TILE_SIZE * Math.pow(2, zoom);
}

function latToWorldY(lat: number, zoom: number): number {
  const clamped = Math.max(-85.05112878, Math.min(85.05112878, lat));
  const rad = (clamped * Math.PI) / 180;
  const n = Math.log(Math.tan(Math.PI / 4 + rad / 2));
  return (0.5 - n / (2 * Math.PI)) * TILE_SIZE * Math.pow(2, zoom);
}

const PIN_BG_CLASS: Record<string, string> = {
  police: "bg-slate-800 border-white text-white",
  hospital: "bg-rose-600 border-white text-white",
  ambulance: "bg-red-600 border-white text-white",
  fire: "bg-orange-600 border-white text-white",
  veterinary: "bg-emerald-600 border-white text-white",
  animal_rescue: "bg-teal-600 border-white text-white",
  women_protection: "bg-pink-600 border-white text-white",
  legal_aid: "bg-indigo-600 border-white text-white",
  blood_bank: "bg-rose-700 border-white text-white",
};

export function EmergencyMap({
  location,
  services,
  selectedServiceId,
  onSelectService,
}: EmergencyMapProps) {
  const [zoom, setZoom] = useState(13);
  const [tileErrors, setTileErrors] = useState(0);

  const selectedService = useMemo(
    () => services.find((item) => item.id === selectedServiceId) ?? null,
    [services, selectedServiceId]
  );

  const center = useMemo(() => {
    if (selectedService) {
      return { lat: selectedService.latitude, lon: selectedService.longitude };
    }
    if (location) {
      return { lat: location.latitude, lon: location.longitude };
    }
    return { lat: 13.0827, lon: 80.2707 };
  }, [location, selectedService]);

  const mapProjection = useMemo(() => {
    const centerX = lonToWorldX(center.lon, zoom);
    const centerY = latToWorldY(center.lat, zoom);
    const originX = centerX - MAP_WIDTH / 2;
    const originY = centerY - MAP_HEIGHT / 2;

    const minTileX = Math.floor(originX / TILE_SIZE);
    const maxTileX = Math.floor((originX + MAP_WIDTH) / TILE_SIZE);
    const minTileY = Math.floor(originY / TILE_SIZE);
    const maxTileY = Math.floor((originY + MAP_HEIGHT) / TILE_SIZE);
    const maxIndex = Math.pow(2, zoom);

    const tiles: Array<{
      key: string;
      url: string;
      leftPct: number;
      topPct: number;
      widthPct: number;
      heightPct: number;
    }> = [];

    for (let tx = minTileX; tx <= maxTileX; tx++) {
      for (let ty = minTileY; ty <= maxTileY; ty++) {
        if (ty < 0 || ty >= maxIndex) continue;
        const wrappedX = ((tx % maxIndex) + maxIndex) % maxIndex;
        const leftPx = tx * TILE_SIZE - originX;
        const topPx = ty * TILE_SIZE - originY;
        tiles.push({
          key: `${zoom}-${tx}-${ty}`,
          url: `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${ty}.png`,
          leftPct: (leftPx / MAP_WIDTH) * 100,
          topPct: (topPx / MAP_HEIGHT) * 100,
          widthPct: (TILE_SIZE / MAP_WIDTH) * 100,
          heightPct: (TILE_SIZE / MAP_HEIGHT) * 100,
        });
      }
    }

    const toPct = (lat: number, lon: number) => {
      const x = lonToWorldX(lon, zoom) - originX;
      const y = latToWorldY(lat, zoom) - originY;
      return {
        leftPct: (x / MAP_WIDTH) * 100,
        topPct: (y / MAP_HEIGHT) * 100,
        inBounds:
          x >= -16 && x <= MAP_WIDTH + 16 && y >= -16 && y <= MAP_HEIGHT + 16,
      };
    };

    return { tiles, toPct };
  }, [center.lat, center.lon, zoom]);

  const userPoint = location
    ? mapProjection.toPct(location.latitude, location.longitude)
    : null;

  const osmUrl = location
    ? `https://www.openstreetmap.org/?mlat=${location.latitude}&mlon=${location.longitude}#map=${zoom}/${location.latitude}/${location.longitude}`
    : "https://www.openstreetmap.org/";

  return (
    <div className="bg-white border border-border rounded-2xl overflow-hidden shadow-sm">
      <div className="px-4 py-3 border-b border-border flex flex-wrap items-center justify-between gap-2 bg-surface/60">
        <div className="flex items-center gap-2 min-w-0">
          <MapPin className="w-4 h-4 text-primary shrink-0" />
          <div className="truncate">
            <p className="text-sm font-semibold text-foreground truncate">
              {location
                ? `Nearby Emergency Map — ${location.city || location.district || location.displayName}`
                : "Nearby Emergency Map"}
            </p>
            <p className="text-[11px] text-muted-foreground truncate">
              {services.length} mapped services • Click any marker for details & directions
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(10, z - 1))}
            className="p-1.5 rounded-lg border border-border bg-white hover:bg-surface text-foreground transition-colors"
            title="Zoom out"
            aria-label="Zoom out"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="text-xs font-mono text-muted-foreground px-1">
            z{zoom}
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(16, z + 1))}
            className="p-1.5 rounded-lg border border-border bg-white hover:bg-surface text-foreground transition-colors"
            title="Zoom in"
            aria-label="Zoom in"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          {location && (
            <button
              type="button"
              onClick={() => {
                setZoom(13);
                if (services[0]) onSelectService(services[0]);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-white hover:bg-surface text-xs font-medium text-foreground inline-flex items-center gap-1 transition-colors"
              title="Focus nearest service"
            >
              <Crosshair className="w-3.5 h-3.5 text-primary" />
              Nearest
            </button>
          )}
          <a
            href={osmUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1.5 rounded-lg border border-border bg-white hover:bg-surface text-xs font-medium text-primary inline-flex items-center gap-1 transition-colors"
          >
            OSM <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Interactive Map Viewport */}
      <div className="relative w-full h-[320px] sm:h-[380px] bg-slate-100 overflow-hidden select-none">
        {/* OpenStreetMap Slippy Tiles */}
        <div className="absolute inset-0">
          {mapProjection.tiles.map((tile) => (
            <img
              key={tile.key}
              src={tile.url}
              alt=""
              loading="lazy"
              draggable={false}
              onError={() => setTileErrors((c) => c + 1)}
              style={{
                position: "absolute",
                left: `${tile.leftPct}%`,
                top: `${tile.topPct}%`,
                width: `${tile.widthPct}%`,
                height: `${tile.heightPct}%`,
                maxWidth: "none",
              }}
              className="pointer-events-none"
            />
          ))}
        </div>

        {/* Fallback grid if tiles are offline */}
        {tileErrors > 6 && (
          <div className="absolute inset-0 bg-slate-100/90 flex items-center justify-center pointer-events-none">
            <p className="text-xs text-muted-foreground bg-white/90 px-3 py-1.5 rounded-full border border-border">
              Interactive pin view (map tiles unavailable offline — Directions still work)
            </p>
          </div>
        )}

        {/* User Location Pin */}
        {userPoint && userPoint.inBounds && (
          <div
            style={{
              left: `${userPoint.leftPct}%`,
              top: `${userPoint.topPct}%`,
            }}
            className="absolute -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none"
          >
            <div className="relative flex items-center justify-center">
              <span className="absolute w-8 h-8 rounded-full bg-blue-500/25 animate-ping" />
              <span className="w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow-md" />
            </div>
            <span className="mt-1 block whitespace-nowrap text-[10px] font-bold bg-blue-700 text-white px-1.5 py-0.5 rounded shadow">
              You
            </span>
          </div>
        )}

        {/* Nearby Service Pins */}
        {services.slice(0, 35).map((service, index) => {
          const pos = mapProjection.toPct(service.latitude, service.longitude);
          if (!pos.inBounds) return null;
          const isSelected = service.id === selectedServiceId;
          const pinColor =
            PIN_BG_CLASS[service.serviceType] ??
            "bg-primary border-white text-white";
          const meta = NEARBY_SERVICE_META[service.serviceType];

          return (
            <button
              key={service.id}
              type="button"
              onClick={() => onSelectService(service)}
              style={{
                left: `${pos.leftPct}%`,
                top: `${pos.topPct}%`,
              }}
              title={`${service.name} (${service.distanceKm.toFixed(1)} km)`}
              className={`absolute -translate-x-1/2 -translate-y-1/2 transition-transform ${
                isSelected ? "z-30 scale-125" : "z-10 hover:z-20 hover:scale-110"
              }`}
            >
              <span
                className={`inline-flex items-center justify-center w-7 h-7 rounded-full border-2 shadow-md text-[11px] font-bold ${pinColor} ${
                  isSelected ? "ring-4 ring-amber-400/70" : ""
                }`}
              >
                {index + 1}
              </span>
              {isSelected && (
                <span className="sr-only">
                  {meta.label}: {service.name}
                </span>
              )}
            </button>
          );
        })}

        {/* Selected Service Floating Card */}
        {selectedService && (
          <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:w-[340px] z-40 bg-white/95 backdrop-blur border border-border rounded-xl p-3 shadow-lg">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                    {NEARBY_SERVICE_META[selectedService.serviceType].shortLabel}
                  </span>
                  <span className="text-[11px] font-semibold text-foreground">
                    {selectedService.distanceKm.toFixed(1)} km away
                  </span>
                </div>
                <p className="text-sm font-bold text-foreground mt-1 truncate">
                  {selectedService.name}
                </p>
                <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                  {selectedService.address}
                </p>
              </div>
              {selectedService.sourceType !== "osm_mapped" && (
                <ShieldCheck
                  className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                  aria-label={selectedService.sourceLabel}
                />
              )}
            </div>
            <div className="mt-2.5 flex items-center gap-2">
              {selectedService.phone ? (
                <a
                  href={`tel:${selectedService.phone.replace(/[^+\d]/g, "")}`}
                  className="flex-1 px-3 py-1.5 rounded-lg bg-emergency text-white text-xs font-bold inline-flex items-center justify-center gap-1 hover:bg-rose-700 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Call {selectedService.phone}
                </a>
              ) : (
                <a
                  href={`tel:${NEARBY_SERVICE_META[selectedService.serviceType].fallbackHelpline}`}
                  className="flex-1 px-3 py-1.5 rounded-lg bg-emergency/90 text-white text-xs font-bold inline-flex items-center justify-center gap-1 hover:bg-rose-700 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Call {NEARBY_SERVICE_META[selectedService.serviceType].fallbackHelpline}
                </a>
              )}
              <a
                href={selectedService.directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg border border-border bg-white text-foreground text-xs font-semibold inline-flex items-center gap-1 hover:bg-surface transition-colors"
              >
                <Navigation className="w-3.5 h-3.5 text-primary" />
                Directions
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Attribution */}
      <div className="px-4 py-2 border-t border-border bg-surface/40 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span>
          Map tiles &amp; POI data © OpenStreetMap contributors • Distances are straight-line estimates
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" /> Your Location
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600 inline-block" /> Hospital / Ambulance
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" /> Veterinary / Rescue
          </span>
        </span>
      </div>
    </div>
  );
}
