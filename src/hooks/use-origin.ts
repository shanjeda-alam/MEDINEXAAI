import { useCallback, useState } from "react";
import { toast } from "sonner";
import { CITY_CENTRES, FALLBACK_ORIGIN } from "@/lib/config";

export type Origin = { lat: number; lng: number; label: string; source: "default" | "gps" | "city" };

/** The point distances are measured from: GPS, a chosen city, or the Dhaka default. */
export function useOrigin(city?: string) {
  const [gps, setGps] = useState<Origin | null>(null);
  const [locating, setLocating] = useState(false);

  const locate = useCallback(() => {
    if (!("geolocation" in navigator)) {
      toast.error("Location is not available in this browser. Choose a city instead.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGps({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: "Your location", source: "gps" });
        setLocating(false);
      },
      () => {
        setLocating(false);
        toast.error("We couldn't get your location. Allow location access or choose a city.");
      },
      { enableHighAccuracy: false, timeout: 10_000 },
    );
  }, []);

  const centre = city ? CITY_CENTRES[city] : undefined;
  const origin: Origin = centre
    ? { ...centre, label: city ?? "", source: "city" }
    : (gps ?? { ...FALLBACK_ORIGIN, source: "default" });

  return { origin, locate, locating, clearGps: () => setGps(null) };
}
