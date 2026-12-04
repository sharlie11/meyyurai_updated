import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Siren,
  Phone,
  Shield,
  HeartPulse,
  Baby,
  Globe,
  Scale,
  AlertTriangle,
  ExternalLink,
  MapPin,
  LocateFixed,
  Search,
  Navigation,
  Clock,
  ShieldCheck,
  Building2,
  PawPrint,
  Car,
  Flame,
  Droplets,
  Users,
  UserPlus,
  Trash2,
  Share2,
  Copy,
  CheckCircle2,
  Loader2,
  HelpCircle,
  MessageSquare,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { getAuthSessionContext } from "@/lib/auth-helper";
import { getReliableCurrentPosition, subscribeDevicePermissions } from "@/lib/permissions";
import { useI18n } from "@/lib/i18n";
import { EmergencyMap } from "@/components/EmergencyMap";
import {
  HELPLINE_CATEGORIES,
  NEARBY_SERVICE_META,
  VERIFIED_HELPLINES,
  WHAT_HAPPENED_SITUATIONS,
  type EmergencySituationOption,
  type HelplineCategoryId,
  type NearbyServiceType,
  type VerifiedHelpline,
} from "@/lib/data/emergency-helplines";
import type {
  NearbyEmergencyService,
  ResolvedLocation,
} from "@/lib/emergency-location";

interface ContactItem {
  id: string;
  name: string;
  relationship?: string;
  phone: string;
  is_trusted?: boolean;
  is_primary?: boolean;
}

const PRESET_CITIES = [
  "Chennai",
  "Coimbatore",
  "Madurai",
  "Tiruchirappalli",
  "Salem",
  "Tirunelveli",
];

const SERVICE_FILTER_ORDER: NearbyServiceType[] = [
  "police",
  "hospital",
  "ambulance",
  "fire",
  "veterinary",
  "animal_rescue",
  "women_protection",
  "legal_aid",
  "blood_bank",
];

function SourceBadge({
  sourceType,
  label,
}: {
  sourceType: "official_govt" | "verified_ngo" | "osm_mapped";
  label?: string;
}) {
  if (sourceType === "official_govt") {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
        <ShieldCheck className="w-3 h-3" />
        {label || "Official Govt"}
      </span>
    );
  }
  if (sourceType === "verified_ngo") {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
        <ShieldCheck className="w-3 h-3" />
        {label || "Verified NGO"}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
      <MapPin className="w-3 h-3" />
      {label || "OpenStreetMap"}
    </span>
  );
}

function getSituationIcon(name: EmergencySituationOption["iconName"]) {
  switch (name) {
    case "ShieldAlert":
      return <Shield className="w-5 h-5" />;
    case "HeartPulse":
      return <HeartPulse className="w-5 h-5" />;
    case "Car":
      return <Car className="w-5 h-5" />;
    case "Users":
      return <Baby className="w-5 h-5" />;
    case "Globe":
      return <Globe className="w-5 h-5" />;
    case "Scale":
      return <Scale className="w-5 h-5" />;
    case "PawPrint":
      return <PawPrint className="w-5 h-5" />;
    default:
      return <HelpCircle className="w-5 h-5" />;
  }
}

function getServiceTypeIcon(type: NearbyServiceType) {
  switch (type) {
    case "police":
      return <Shield className="w-4 h-4" />;
    case "hospital":
      return <HeartPulse className="w-4 h-4" />;
    case "ambulance":
      return <Siren className="w-4 h-4" />;
    case "fire":
      return <Flame className="w-4 h-4" />;
    case "veterinary":
    case "animal_rescue":
      return <PawPrint className="w-4 h-4" />;
    case "women_protection":
      return <Baby className="w-4 h-4" />;
    case "legal_aid":
      return <Scale className="w-4 h-4" />;
    case "blood_bank":
      return <Droplets className="w-4 h-4" />;
  }
}

function cleanTel(num: string): string {
  return num.replace(/[^+\d]/g, "");
}

function HelplineCard({ helpline }: { helpline: VerifiedHelpline }) {
  const isCallable = !helpline.number.includes("http") && /\d/.test(helpline.number);
  const telValue = isCallable ? cleanTel(helpline.number) : "";

  return (
    <div className="bg-white border border-border rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4 hover:border-primary/40 transition-colors">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
              <SourceBadge sourceType={helpline.sourceType} />
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-surface text-muted-foreground border border-border">
                {helpline.scope}
              </span>
            </div>
            <h3 className="font-bold text-base text-foreground leading-snug">
              {helpline.name}
            </h3>
            <p className="text-lg font-extrabold text-emergency mt-0.5 tracking-tight">
              {helpline.number}
            </p>
          </div>
          {helpline.portalUrl && (
            <a
              href={helpline.portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1 shrink-0"
              title={helpline.sourceName}
            >
              Portal <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>

        <p className="text-sm text-foreground/90 leading-relaxed">
          {helpline.shortPurpose}
        </p>

        <div className="bg-surface/80 border border-border/80 rounded-xl p-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
            When to call
          </p>
          <p className="text-xs text-foreground leading-relaxed">
            {helpline.whenToCall}
          </p>
        </div>
      </div>

      <div className="space-y-2.5 pt-2 border-t border-border/70">
        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
            {helpline.availability}
          </span>
          <span>Verified: {helpline.lastVerified}</span>
        </div>
        {helpline.coverageNote && (
          <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
            {helpline.coverageNote}
          </p>
        )}

        <div className="flex items-center gap-2">
          {isCallable ? (
            <a
              href={`tel:${telValue}`}
              className="flex-1 px-4 py-2.5 bg-emergency hover:bg-rose-700 text-white rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-xs"
            >
              <Phone className="w-4 h-4" /> Call Now ({helpline.number})
            </a>
          ) : (
            <a
              href={helpline.portalUrl || "https://cybercrime.gov.in/"}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 px-4 py-2.5 bg-primary hover:bg-primary/90 text-white rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <ExternalLink className="w-4 h-4" /> Open Official Portal
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export function EmergencyScreen() {
  const { t } = useI18n();
  // Location & nearby services state
  const [location, setLocation] = useState<ResolvedLocation | null>(null);
  const [services, setServices] = useState<NearbyEmergencyService[]>([]);
  const [liveMapStatus, setLiveMapStatus] = useState<"ok" | "unavailable" | null>(
    null
  );
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [manualQuery, setManualQuery] = useState("");
  const [activeServiceType, setActiveServiceType] = useState<
    NearbyServiceType | "all"
  >("all");
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);

  // Smart "What Happened?" selector state
  const [selectedSituationId, setSelectedSituationId] = useState<string | null>(
    null
  );

  // Categorized helplines state
  const [activeCategory, setActiveCategory] = useState<
    HelplineCategoryId | "all"
  >("all");

  // Emergency Contacts & Share Live Location state ("People Who Can Help Nearby")
  const [contacts, setContacts] = useState<ContactItem[]>([]);
  const [contactsLoading, setContactsLoading] = useState(true);
  const [selectedContactIds, setSelectedContactIds] = useState<string[]>([]);
  const [newName, setNewName] = useState("");
  const [newRelation, setNewRelation] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newTrusted, setNewTrusted] = useState(true);
  const [savingContact, setSavingContact] = useState(false);

  // Confirmed Emergency Share State
  const [emergencyConfirmed, setEmergencyConfirmed] = useState(false);
  const [customAlertNote, setCustomAlertNote] = useState("");

  const fetchNearbyByCoords = useCallback(async (lat: number, lon: number) => {
    setManualQuery("");
    setLocationLoading(true);
    setLocationError(null);
    setLocation((prev) =>
      prev &&
      Math.abs(prev.latitude - lat) < 0.0005 &&
      Math.abs(prev.longitude - lon) < 0.0005
        ? prev
        : {
            latitude: lat,
            longitude: lon,
            city: "Detected GPS Coordinates",
            district: "",
            state: "India",
            displayName: `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
            source: "gps_reverse",
          }
    );
    try {
      const res = await fetch(
        `/api/emergency/nearby?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to load nearby services.");
      }
      if (data.location) {
        setLocation(data.location);
      }
      setServices(data.services || []);
      setLiveMapStatus(data.live_map_status || "ok");
      if (data.services?.[0]) {
        setSelectedServiceId(data.services[0].id);
      }
    } catch (err: any) {
      setLocationError(
        err?.message || "Could not load nearby emergency services."
      );
    } finally {
      setLocationLoading(false);
    }
  }, []);

  const fetchNearbyByQuery = useCallback(async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed) return;
    setManualQuery("");
    setLocationLoading(true);
    setLocationError(null);
    try {
      const res = await fetch(
        `/api/emergency/nearby?q=${encodeURIComponent(trimmed)}`
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error ||
            "Location not found. Try a city, district, or 6-digit pincode."
        );
      }
      setLocation(data.location);
      setServices(data.services || []);
      setLiveMapStatus(data.live_map_status || "ok");
      if (data.services?.[0]) {
        setSelectedServiceId(data.services[0].id);
      }
    } catch (err: any) {
      setLocationError(err?.message || "Failed to look up entered location.");
    } finally {
      setLocationLoading(false);
    }
  }, []);

  const requestGpsLocation = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationError(
        "Browser GPS is unavailable. Enter your city, district, or pincode below."
      );
      return;
    }
    setManualQuery("");
    setLocationLoading(true);
    setLocationError(null);
    const { position, errorCode, errorMessage } = await getReliableCurrentPosition();
    if (position) {
      void fetchNearbyByCoords(position.coords.latitude, position.coords.longitude);
      return;
    }
    setLocationLoading(false);
    if (errorCode === 1) {
      setLocationError(
        "Location permission was denied. Allow Location in browser site settings or enter your city below."
      );
    } else {
      setLocationError(
        `${errorMessage || "Could not get GPS signal right now."} Select a Quick City or enter your city/pincode below.`
      );
    }
  }, [fetchNearbyByCoords]);

  const loadContacts = useCallback(async () => {
    setContactsLoading(true);
    try {
      const auth = await getAuthSessionContext();
      if (!auth) {
        setContacts([]);
        return;
      }
      const res = await fetch("/api/contacts", {
        headers: auth.headers,
      });
      if (res.ok) {
        const data = await res.json();
        const combined: ContactItem[] = [
          ...(data.emergency_contacts || []),
          ...(data.trusted_contacts || []).filter(
            (t: ContactItem) =>
              !(data.emergency_contacts || []).some(
                (e: ContactItem) => e.id === t.id
              )
          ),
        ];
        setContacts(combined);
        setSelectedContactIds(
          combined
            .filter((c) => c.is_trusted !== false || c.is_primary)
            .map((c) => c.id)
        );
      }
    } catch {
      // Keep UI usable even if contacts endpoint is momentarily unreachable
    } finally {
      setContactsLoading(false);
    }
  }, []);

  useEffect(() => {
    void requestGpsLocation();
    void loadContacts();
    const unsub = subscribeDevicePermissions(() => {
      if (navigator.permissions?.query) {
        navigator.permissions
          .query({ name: "geolocation" })
          .then((st) => {
            if (st.state === "granted") {
              void requestGpsLocation();
            }
          })
          .catch(() => {});
      }
    });
    return () => unsub();
  }, [requestGpsLocation, loadContacts]);

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) {
      toast.error("Please enter contact name and phone number.");
      return;
    }
    setSavingContact(true);
    try {
      const auth = await getAuthSessionContext();
      if (!auth) {
        toast.error("Sign in again to save emergency contacts.");
        return;
      }
      const res = await fetch("/api/contacts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...auth.headers,
        },
        body: JSON.stringify({
          name: newName.trim(),
          relationship: newRelation.trim() || "Family / Friend",
          phone: newPhone.trim(),
          is_trusted: newTrusted,
          is_primary: contacts.length === 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not save contact.");
      }
      toast.success("Emergency contact saved.");
      setNewName("");
      setNewRelation("");
      setNewPhone("");
      await loadContacts();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save contact.");
    } finally {
      setSavingContact(false);
    }
  };

  const handleDeleteContact = async (id: string) => {
    try {
      const auth = await getAuthSessionContext();
      if (!auth) return;
      const res = await fetch(`/api/contacts/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: auth.headers,
      });
      if (!res.ok) {
        throw new Error("Unable to remove contact.");
      }
      toast.success("Contact removed.");
      setContacts((prev) => prev.filter((c) => c.id !== id));
      setSelectedContactIds((prev) => prev.filter((cid) => cid !== id));
    } catch (err: any) {
      toast.error(err?.message || "Could not delete contact.");
    }
  };

  const selectedSituation = useMemo(
    () =>
      WHAT_HAPPENED_SITUATIONS.find((s) => s.id === selectedSituationId) ?? null,
    [selectedSituationId]
  );

  const situationHelplines = useMemo(() => {
    if (!selectedSituation) return [];
    return selectedSituation.helplineIds
      .map((id) => VERIFIED_HELPLINES.find((h) => h.id === id))
      .filter((h): h is VerifiedHelpline => Boolean(h));
  }, [selectedSituation]);

  const situationNearbyServices = useMemo(() => {
    if (!selectedSituation) return [];
    const allowed = new Set(selectedSituation.nearbyTypes);
    return services.filter((s) => allowed.has(s.serviceType)).slice(0, 6);
  }, [selectedSituation, services]);

  const filteredServices = useMemo(() => {
    if (activeServiceType === "all") return services;
    return services.filter((s) => s.serviceType === activeServiceType);
  }, [services, activeServiceType]);

  const serviceCounts = useMemo(() => {
    const counts: Record<string, number> = { all: services.length };
    for (const t of SERVICE_FILTER_ORDER) counts[t] = 0;
    for (const s of services) {
      counts[s.serviceType] = (counts[s.serviceType] || 0) + 1;
    }
    return counts;
  }, [services]);

  const animalServicesNearby = useMemo(
    () =>
      services.filter(
        (s) =>
          s.serviceType === "veterinary" || s.serviceType === "animal_rescue"
      ),
    [services]
  );

  const verifiedCommunityOrgs = useMemo(
    () => services.filter((s) => s.sourceType !== "osm_mapped").slice(0, 6),
    [services]
  );

  const filteredHelplines = useMemo(() => {
    if (activeCategory === "all") return VERIFIED_HELPLINES;
    return VERIFIED_HELPLINES.filter((h) => h.category === activeCategory);
  }, [activeCategory]);

  const googleLocationLink = location
    ? `https://maps.google.com/?q=${location.latitude},${location.longitude}`
    : "";

  const shareMessage = useMemo(() => {
    const place = location
      ? `${location.city ? location.city + ", " : ""}${location.district ? location.district + ", " : ""}${location.state || ""}`
      : "Location not yet resolved";
    const sitLabel = selectedSituation
      ? `Situation: ${selectedSituation.label}`
      : "Urgent assistance requested";
    const note = customAlertNote.trim()
      ? `\nNote: ${customAlertNote.trim()}`
      : "";
    const linkPart = googleLocationLink
      ? `\nLive Map Location: ${googleLocationLink}`
      : "";
    return `MEYYURAI EMERGENCY ALERT\n${sitLabel}\nArea: ${place}${linkPart}${note}\nIf unreachable, please contact 112 (Police/Emergency).`;
  }, [location, selectedSituation, customAlertNote, googleLocationLink]);

  const selectedTrustedContacts = useMemo(
    () => contacts.filter((c) => selectedContactIds.includes(c.id)),
    [contacts, selectedContactIds]
  );

  const smsRecipients = selectedTrustedContacts
    .map((c) => cleanTel(c.phone))
    .filter(Boolean)
    .join(",");

  const handleCopyLocationAlert = async () => {
    try {
      await navigator.clipboard.writeText(shareMessage);
      toast.success("Emergency alert & live location copied.");
    } catch {
      toast.error("Copy failed. Please select and copy manually.");
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: "Meyyurai Emergency Location Alert",
          text: shareMessage,
          url: googleLocationLink || undefined,
        });
      } catch {
        // User cancelled share sheet
      }
    } else {
      await handleCopyLocationAlert();
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
      {/* 1. Immediate Emergency Action Banner */}
      <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emergency/15 flex items-center justify-center shrink-0">
            <Siren className="w-7 h-7 text-emergency animate-pulse" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emergency text-white">
                {t("emergency.badge")}
              </span>
              <span className="text-xs font-medium text-rose-800">
                Verified India &amp; Tamil Nadu Directory
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-rose-950 mt-2">
              {t("emergency.title")}
            </h1>
            <p className="text-sm text-rose-900/90 mt-1 max-w-3xl">
              {t("emergency.subtitle")}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
          <a
            href="tel:112"
            className="flex-1 sm:flex-initial px-5 py-3 bg-emergency hover:bg-rose-700 text-white rounded-xl font-bold text-sm shadow-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Phone className="w-4 h-4" /> {t("emergency.call112")}
          </a>
          <a
            href="tel:108"
            className="px-4 py-3 bg-white hover:bg-rose-100 text-rose-900 border border-rose-300 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            <HeartPulse className="w-4 h-4 text-emergency" /> {t("emergency.call108")}
          </a>
        </div>
      </div>

      {/* 2. Current Location & Manual Location Fallback Bar */}
      <section className="bg-white border border-border rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {t("emergency.detectedLocation")}
              </p>
              {location ? (
                <div className="mt-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-base font-bold text-foreground">
                      {Array.from(
                        new Set(
                          [location.city, location.district, location.state]
                            .map((s) => s?.trim())
                            .filter(Boolean)
                        )
                      ).join(", ") || location.displayName}
                      {location.postcode ? ` — ${location.postcode}` : ""}
                    </p>
                    {locationLoading && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        Updating nearby services...
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Source:{" "}
                    {location.source === "gps_reverse"
                      ? "Device GPS + OpenStreetMap"
                      : "Manual Location Search"}{" "}
                    ({location.latitude.toFixed(4)},{" "}
                    {location.longitude.toFixed(4)})
                  </p>
                </div>
              ) : locationLoading ? (
                <div className="flex items-center gap-2 text-sm font-medium text-foreground mt-1">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  Locating city, district, state and nearby services...
                </div>
              ) : (
                <p className="text-sm text-muted-foreground mt-1">
                  Allow GPS or enter your city, district, or pincode to see nearby services.
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={requestGpsLocation}
              disabled={locationLoading}
              className="px-3.5 py-2 rounded-xl border border-primary/30 bg-primary/5 hover:bg-primary/10 text-primary text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <LocateFixed className="w-3.5 h-3.5" />
              {t("emergency.useGps")}
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void fetchNearbyByQuery(manualQuery);
              }}
              className="flex items-center gap-1.5"
            >
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={manualQuery}
                  onChange={(e) => setManualQuery(e.target.value)}
                  placeholder={t("emergency.locationPlaceholder")}
                  className="pl-8 pr-3 py-2 text-xs rounded-xl border border-border bg-surface/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 w-52 sm:w-64"
                />
              </div>
              <button
                type="submit"
                disabled={locationLoading || !manualQuery.trim()}
                className="px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                {t("emergency.findNearby")}
              </button>
            </form>
          </div>
        </div>

        {/* Preset Tamil Nadu Cities & GPS Notice */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/70">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-muted-foreground mr-1">
              Quick Cities:
            </span>
            {PRESET_CITIES.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => {
                  setManualQuery(city);
                  void fetchNearbyByQuery(`${city}, Tamil Nadu`);
                }}
                className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-surface hover:bg-primary/10 hover:text-primary border border-border transition-colors"
              >
                {city}
              </button>
            ))}
          </div>
          {liveMapStatus === "unavailable" && (
            <span className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
              Live OSM query timed out — showing verified regional centres &amp; national helplines
            </span>
          )}
        </div>

        {locationError && (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-3 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{locationError}</span>
          </div>
        )}
      </section>

      {/* 3. Smart Emergency Category Selection: "What Happened?" */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
              Smart Triage — Single-Screen Guidance
            </span>
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-foreground">
              {t("emergency.whatHappened")}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t("emergency.whatHappenedSub")}
            </p>
          </div>
          {selectedSituation && (
            <button
              type="button"
              onClick={() => setSelectedSituationId(null)}
              className="text-xs font-semibold text-muted-foreground hover:text-foreground underline"
            >
              Clear selection
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {WHAT_HAPPENED_SITUATIONS.map((sit) => {
            const isSelected = sit.id === selectedSituationId;
            return (
              <button
                key={sit.id}
                type="button"
                onClick={() => {
                  setSelectedSituationId(isSelected ? null : sit.id);
                  if (!isSelected && sit.nearbyTypes[0]) {
                    setActiveServiceType(sit.nearbyTypes[0]);
                  }
                }}
                className={`text-left p-4 rounded-2xl border transition-all flex items-start gap-3 ${
                  isSelected
                    ? "bg-primary text-white border-primary shadow-md ring-2 ring-primary/25"
                    : "bg-white hover:border-primary/50 border-border shadow-xs"
                }`}
              >
                <div
                  className={`p-2 rounded-xl shrink-0 ${
                    isSelected
                      ? "bg-white/20 text-white"
                      : sit.tone === "emergency"
                        ? "bg-rose-50 text-emergency"
                        : sit.tone === "warning"
                          ? "bg-amber-50 text-amber-700"
                          : sit.tone === "success"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-primary/10 text-primary"
                  }`}
                >
                  {getSituationIcon(sit.iconName)}
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm leading-snug">{sit.label}</p>
                  <p
                    className={`text-xs mt-1 leading-snug ${
                      isSelected ? "text-white/90" : "text-muted-foreground"
                    }`}
                  >
                    {sit.shortHint}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Immediate Matched Guidance Panel */}
        {selectedSituation && (
          <div className="bg-white border-2 border-primary/30 rounded-2xl p-5 sm:p-6 shadow-md space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-primary">
                  Immediate Action Plan
                </p>
                <h3 className="text-lg font-bold text-foreground">
                  {selectedSituation.label}
                </h3>
              </div>
              <a
                href="#people-who-can-help"
                onClick={() => setEmergencyConfirmed(true)}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                Share Live Location With Trusted Contacts
              </a>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Column 1: Direct Helplines */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  1. Call Relevant Helplines
                </h4>
                <div className="space-y-2">
                  {situationHelplines.map((h) => (
                    <div
                      key={h.id}
                      className="p-3 rounded-xl border border-border bg-surface/50 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-foreground truncate">
                          {h.name}
                        </p>
                        <p className="text-[11px] text-muted-foreground line-clamp-2">
                          {h.whenToCall}
                        </p>
                      </div>
                      {!h.number.includes("http") && /\d/.test(h.number) ? (
                        <a
                          href={`tel:${cleanTel(h.number)}`}
                          className="px-3 py-2 rounded-lg bg-emergency text-white text-xs font-bold shrink-0 inline-flex items-center gap-1 hover:bg-rose-700"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          {h.number}
                        </a>
                      ) : (
                        <a
                          href={h.portalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-2 rounded-lg bg-primary text-white text-xs font-bold shrink-0"
                        >
                          Open
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Column 2: Nearest Matched Facilities */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  2. Nearest Matched Services
                </h4>
                {situationNearbyServices.length > 0 ? (
                  <div className="space-y-2">
                    {situationNearbyServices.map((svc) => (
                      <div
                        key={svc.id}
                        className="p-3 rounded-xl border border-border bg-surface/50 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-foreground truncate">
                            {svc.name}
                          </p>
                          <p className="text-[11px] text-muted-foreground truncate">
                            {svc.distanceKm.toFixed(1)} km •{" "}
                            {NEARBY_SERVICE_META[svc.serviceType].shortLabel}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {svc.phone && (
                            <a
                              href={`tel:${cleanTel(svc.phone)}`}
                              className="p-2 rounded-lg bg-emergency text-white hover:bg-rose-700"
                              title={`Call ${svc.phone}`}
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <a
                            href={svc.directionsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-lg border border-border bg-white text-primary hover:bg-surface"
                            title="Navigate"
                          >
                            <Navigation className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-xl border border-dashed border-border text-xs text-muted-foreground">
                    No facility pin matched in current map view — use the official helplines on the left or search your city above.
                  </div>
                )}
              </div>

              {/* Column 3: Recommended Next Steps */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  3. Recommended Next Steps
                </h4>
                <ul className="space-y-2">
                  {selectedSituation.recommendedSteps.map((step, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 text-xs text-foreground bg-emerald-50/60 border border-emerald-200/70 rounded-xl p-2.5"
                    >
                      <span className="w-5 h-5 rounded-full bg-primary text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                        {i + 1}
                      </span>
                      <span className="leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 4. Nearby Emergency Services + Integrated Interactive Map */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
              Location-Based Nearby Assistance
            </span>
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-foreground">
              {t("emergency.nearbyTitle")}
            </h2>
            <p className="text-sm text-muted-foreground">
              Filter by service type across police, hospitals, ambulance, fire,
              veterinary, animal rescue, women protection, legal aid, and blood banks.
            </p>
          </div>
        </div>

        {/* 9 Service Type Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setActiveServiceType("all")}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors ${
              activeServiceType === "all"
                ? "bg-primary text-white border-primary"
                : "bg-white text-muted-foreground border-border hover:bg-surface"
            }`}
          >
            All Nearby ({serviceCounts.all || 0})
          </button>
          {SERVICE_FILTER_ORDER.map((type) => {
            const meta = NEARBY_SERVICE_META[type];
            const isActive = activeServiceType === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => setActiveServiceType(type)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border inline-flex items-center gap-1.5 transition-colors ${
                  isActive
                    ? "bg-primary text-white border-primary"
                    : "bg-white text-muted-foreground border-border hover:bg-surface"
                }`}
              >
                {getServiceTypeIcon(type)}
                {meta.shortLabel} ({serviceCounts[type] || 0})
              </button>
            );
          })}
        </div>

        <EmergencyMap
          location={location}
          services={filteredServices}
          selectedServiceId={selectedServiceId}
          onSelectService={(svc) => setSelectedServiceId(svc.id)}
        />

        {/* Service Cards List */}
        {locationLoading ? (
          <div className="bg-white border border-border rounded-2xl p-8 text-center text-sm text-muted-foreground">
            <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto mb-2" />
            Searching nearby emergency facilities around your coordinates...
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="bg-white border border-border rounded-2xl p-6 text-center space-y-2">
            <p className="text-sm font-semibold text-foreground">
              No mapped{" "}
              {activeServiceType === "all"
                ? "services"
                : NEARBY_SERVICE_META[activeServiceType].label}{" "}
              found in the immediate radius.
            </p>
            <p className="text-xs text-muted-foreground">
              We do not show unverified placeholder numbers. Please use the verified national/state helpline below:
            </p>
            {activeServiceType !== "all" && (
              <div className="pt-1">
                <a
                  href={`tel:${cleanTel(NEARBY_SERVICE_META[activeServiceType].fallbackHelpline)}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emergency text-white text-xs font-bold"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Call Verified Fallback:{" "}
                  {NEARBY_SERVICE_META[activeServiceType].fallbackHelpline}
                </a>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredServices.slice(0, 18).map((svc, idx) => {
              const meta = NEARBY_SERVICE_META[svc.serviceType];
              const isSelected = svc.id === selectedServiceId;
              return (
                <div
                  key={svc.id}
                  onClick={() => setSelectedServiceId(svc.id)}
                  className={`bg-white border rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-3 cursor-pointer transition-all ${
                    isSelected
                      ? "border-primary ring-2 ring-primary/20"
                      : "border-border hover:border-primary/40"
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border inline-flex items-center gap-1 ${meta.colorClass}`}
                      >
                        <span className="font-mono">#{idx + 1}</span>
                        {meta.shortLabel}
                      </span>
                      <span className="text-xs font-bold text-foreground">
                        {svc.distanceKm.toFixed(1)} km away
                      </span>
                    </div>

                    <div>
                      <h3 className="font-bold text-sm text-foreground leading-snug">
                        {svc.name}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        {svc.address}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                      <SourceBadge
                        sourceType={svc.sourceType}
                        label={svc.sourceLabel}
                      />
                      <span className="text-[11px] text-muted-foreground">
                        {svc.availability}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-border/70 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>
                        {svc.phone ? `Phone: ${svc.phone}` : `Fallback: ${meta.fallbackHelpline}`}
                      </span>
                      <span>Verified: {svc.lastVerified}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {svc.phone ? (
                        <a
                          href={`tel:${cleanTel(svc.phone)}`}
                          onClick={(e) => e.stopPropagation()}
                          className="flex-1 px-3 py-2 rounded-xl bg-emergency hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          Call Now
                        </a>
                      ) : (
                        <a
                          href={`tel:${cleanTel(meta.fallbackHelpline)}`}
                          onClick={(e) => e.stopPropagation()}
                          className="flex-1 px-3 py-2 rounded-xl bg-emergency/90 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          Call {meta.fallbackHelpline}
                        </a>
                      )}
                      <a
                        href={svc.directionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="px-3 py-2 rounded-xl border border-border bg-white hover:bg-surface text-foreground text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Navigation className="w-3.5 h-3.5 text-primary" />
                        Directions
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 5. Animal & Pet Emergencies Spotlight + Categorized Emergency Helplines (A-F) */}
      <section className="space-y-5">
        {/* Highlighted Animal & Pet Emergency Card */}
        <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <PawPrint className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-700 text-white">
                  Category F Spotlight
                </span>
                <h2 className="text-lg sm:text-xl font-serif font-bold text-emerald-950 mt-1">
                  {t("emergency.animalTitle")}
                </h2>
                <p className="text-xs sm:text-sm text-emerald-900/85 mt-0.5 max-w-3xl">
                  For injured street animals, pet road accidents, animal abuse/cruelty,
                  abandoned or missing pets, snake/wildlife rescue, and urgent veterinary
                  care near{" "}
                  <strong>
                    {location?.city || location?.district || "your location"}
                  </strong>
                  .
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href="tel:1962"
                className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Phone className="w-3.5 h-3.5" /> Call 1962 (Vet Ambulance)
              </a>
              <a
                href="tel:18004254409"
                className="px-4 py-2.5 rounded-xl bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Phone className="w-3.5 h-3.5" /> Snake / Wildlife 1800-425-4409
              </a>
            </div>
          </div>

          {animalServicesNearby.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              {animalServicesNearby.slice(0, 6).map((svc) => (
                <div
                  key={svc.id}
                  className="bg-white border border-emerald-200 rounded-xl p-3.5 flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <SourceBadge
                        sourceType={svc.sourceType}
                        label={svc.sourceLabel}
                      />
                      <span className="text-[11px] font-bold text-emerald-900">
                        {svc.distanceKm.toFixed(1)} km
                      </span>
                    </div>
                    <p className="text-sm font-bold text-foreground mt-1.5">
                      {svc.name}
                    </p>
                    <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                      {svc.address}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={`tel:${cleanTel(svc.phone || "1962")}`}
                      className="flex-1 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1 hover:bg-emerald-800"
                    >
                      <Phone className="w-3 h-3" />
                      {svc.phone || "Call 1962"}
                    </a>
                    <a
                      href={svc.directionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg border border-emerald-200 text-emerald-900 text-xs font-semibold hover:bg-emerald-50 inline-flex items-center gap-1"
                    >
                      <Navigation className="w-3 h-3" /> Map
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Full Categorized Directory A-F */}
        <div className="space-y-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-foreground">
              {t("emergency.directoryTitle")}
            </h2>
            <p className="text-sm text-muted-foreground">
              Every helpline explains its purpose, when to call, confirmed hours,
              and verification source.
            </p>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setActiveCategory("all")}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors ${
                activeCategory === "all"
                  ? "bg-primary text-white border-primary"
                  : "bg-white text-muted-foreground border-border hover:bg-surface"
              }`}
            >
              All Categories (A–F)
            </button>
            {HELPLINE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors ${
                  activeCategory === cat.id
                    ? "bg-primary text-white border-primary"
                    : "bg-white text-muted-foreground border-border hover:bg-surface"
                }`}
              >
                {cat.code}. {cat.title}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredHelplines.map((h) => (
              <HelplineCard key={h.id} helpline={h} />
            ))}
          </div>
        </div>
      </section>

      {/* 6. "People Who Can Help Nearby" & Trusted Live Location Sharing */}
      <section
        id="people-who-can-help"
        className="bg-white border border-border rounded-2xl p-5 sm:p-6 shadow-sm space-y-6"
      >
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
              Personal Support Network &amp; Community Aid
            </span>
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-foreground mt-0.5 flex items-center gap-2">
              <Users className="w-6 h-6 text-primary" />
              {t("emergency.peopleTitle")}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Manage your own saved trusted contacts and connect with verified
              community/legal/animal support organizations nearby.
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-700 max-w-md">
            <strong>Privacy Guarantee:</strong> We never display private citizens&apos;
            personal numbers or locations. Only contacts you personally add and
            verified official/NGO organizations appear here.
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: User's Saved Emergency & Trusted Contacts + Add Form */}
          <div className="space-y-4">
            <h3 className="text-base font-bold text-foreground">
              Your Saved Emergency &amp; Trusted Contacts ({contacts.length})
            </h3>

            {/* Add Contact Form */}
            <form
              onSubmit={handleAddContact}
              className="bg-surface/60 border border-border rounded-xl p-4 space-y-3"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <UserPlus className="w-3.5 h-3.5 text-primary" />
                Add Family Member or Trusted Contact
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Full name"
                  required
                  className="px-3 py-2 text-xs rounded-xl border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
                <input
                  type="text"
                  value={newRelation}
                  onChange={(e) => setNewRelation(e.target.value)}
                  placeholder="Relationship (e.g. Sister)"
                  className="px-3 py-2 text-xs rounded-xl border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
                <input
                  type="tel"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="Phone (+91...)"
                  required
                  className="px-3 py-2 text-xs rounded-xl border border-border bg-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newTrusted}
                    onChange={(e) => setNewTrusted(e.target.checked)}
                    className="rounded border-border text-primary"
                  />
                  Include in trusted emergency alert recipients
                </label>
                <button
                  type="submit"
                  disabled={savingContact}
                  className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {savingContact ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <UserPlus className="w-3.5 h-3.5" />
                  )}
                  Save Contact
                </button>
              </div>
            </form>

            {/* Saved Contacts List */}
            {contactsLoading ? (
              <div className="p-4 text-xs text-muted-foreground flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading saved contacts...
              </div>
            ) : contacts.length === 0 ? (
              <div className="p-5 rounded-xl border border-dashed border-border text-center text-xs text-muted-foreground">
                No emergency contacts saved yet. Add a family member or trusted friend above so you can alert them in one tap.
              </div>
            ) : (
              <div className="space-y-2.5">
                {contacts.map((c) => {
                  const isChecked = selectedContactIds.includes(c.id);
                  return (
                    <div
                      key={c.id}
                      className="p-3.5 rounded-xl border border-border bg-white flex items-center justify-between gap-3"
                    >
                      <label className="flex items-start gap-3 cursor-pointer min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() =>
                            setSelectedContactIds((prev) =>
                              prev.includes(c.id)
                                ? prev.filter((id) => id !== c.id)
                                : [...prev, c.id]
                            )
                          }
                          className="mt-1 rounded border-border text-primary"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-bold text-foreground">
                              {c.name}
                            </p>
                            {c.relationship && (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-surface border border-border text-muted-foreground">
                                {c.relationship}
                              </span>
                            )}
                            {c.is_trusted !== false && (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Trusted Alert
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-mono text-muted-foreground mt-0.5">
                            {c.phone}
                          </p>
                        </div>
                      </label>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <a
                          href={`tel:${cleanTel(c.phone)}`}
                          className="px-3 py-1.5 rounded-lg bg-emergency text-white text-xs font-bold inline-flex items-center gap-1 hover:bg-rose-700"
                        >
                          <Phone className="w-3 h-3" /> Call
                        </a>
                        <button
                          type="button"
                          onClick={() => void handleDeleteContact(c.id)}
                          className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-rose-600 hover:border-rose-200"
                          title="Delete contact"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Confirm Emergency & Share Live Location Panel */}
            <div className="border-2 border-amber-300 bg-amber-50/70 rounded-2xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-amber-950 flex items-center gap-1.5">
                    <Share2 className="w-4 h-4 text-amber-700" />
                    Share Live Location With Trusted Contacts
                  </h4>
                  <p className="text-xs text-amber-900/85 mt-0.5">
                    Only shares when you explicitly confirm an emergency below. Selected recipients:{" "}
                    <strong>{selectedTrustedContacts.length}</strong>
                  </p>
                </div>
                {!emergencyConfirmed ? (
                  <button
                    type="button"
                    onClick={() => setEmergencyConfirmed(true)}
                    className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0 transition-colors"
                  >
                    Confirm Emergency
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Confirmed
                  </span>
                )}
              </div>

              {emergencyConfirmed && (
                <div className="space-y-3 pt-2 border-t border-amber-200">
                  <input
                    type="text"
                    value={customAlertNote}
                    onChange={(e) => setCustomAlertNote(e.target.value)}
                    placeholder="Optional short note (e.g. near Central bus stand, auto number...)"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-amber-300 bg-white focus:outline-none"
                  />
                  <pre className="text-[11px] bg-white border border-amber-200 rounded-xl p-3 whitespace-pre-wrap text-foreground font-sans">
                    {shareMessage}
                  </pre>
                  <div className="flex flex-wrap items-center gap-2">
                    {selectedTrustedContacts[0] && (
                      <a
                        href={`https://api.whatsapp.com/send?phone=${cleanTel(
                          selectedTrustedContacts[0].phone
                        ).replace(/^\+/, "")}&text=${encodeURIComponent(shareMessage)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" />
                        WhatsApp {selectedTrustedContacts[0].name}
                      </a>
                    )}
                    <a
                      href={`sms:${smsRecipients}?body=${encodeURIComponent(shareMessage)}`}
                      className="px-3.5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Send SMS Alert
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleNativeShare()}
                      className="px-3.5 py-2 rounded-xl border border-border bg-white hover:bg-surface text-foreground text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Share
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopyLocationAlert()}
                      className="px-3.5 py-2 rounded-xl border border-border bg-white hover:bg-surface text-foreground text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copy Link
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Nearby Verified Community & Support Organizations */}
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <Building2 className="w-4 h-4 text-primary" />
                Nearby Verified Support &amp; Community Organizations
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Official government centres and verified NGOs sorted by distance from{" "}
                {location?.city || location?.district || "Tamil Nadu"}.
              </p>
            </div>

            {verifiedCommunityOrgs.length > 0 ? (
              <div className="space-y-2.5">
                {verifiedCommunityOrgs.map((org) => (
                  <div
                    key={org.id}
                    className="p-4 rounded-xl border border-border bg-surface/40 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <SourceBadge
                            sourceType={org.sourceType}
                            label={org.sourceLabel}
                          />
                          <span className="text-[11px] font-semibold text-foreground">
                            {org.distanceKm.toFixed(1)} km away
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-foreground mt-1.5">
                          {org.name}
                        </h4>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {org.purpose}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-1">
                          {org.address} • {org.availability}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      {org.phone && (
                        <a
                          href={`tel:${cleanTel(org.phone)}`}
                          className="px-3 py-1.5 rounded-lg bg-emergency text-white text-xs font-bold inline-flex items-center gap-1 hover:bg-rose-700"
                        >
                          <Phone className="w-3 h-3" /> Call {org.phone}
                        </a>
                      )}
                      <a
                        href={org.directionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg border border-border bg-white text-foreground text-xs font-semibold inline-flex items-center gap-1 hover:bg-surface"
                      >
                        <Navigation className="w-3 h-3 text-primary" /> Directions
                      </a>
                      {org.portalUrl && (
                        <a
                          href={org.portalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1 ml-auto"
                        >
                          Website <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-5 rounded-xl border border-dashed border-border text-xs text-muted-foreground">
                Search a city or allow GPS above to match nearby verified support organizations.
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
