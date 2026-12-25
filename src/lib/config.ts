/** Default local emergency number (Bangladesh national emergency service). Admins can change it in settings. */
export const DEFAULT_EMERGENCY_NUMBER = "999";
export const APP_TIMEZONE = "Asia/Dhaka";
/** Fixed UTC offset for Bangladesh (no daylight saving). */
export const APP_UTC_OFFSET = "+06:00";
export const FALLBACK_ORIGIN = { lat: 23.8103, lng: 90.4125, label: "Dhaka (default)" };
export const CITY_CENTRES: Record<string, { lat: number; lng: number }> = {
  Dhaka: { lat: 23.8103, lng: 90.4125 },
  Chittagong: { lat: 22.3569, lng: 91.7832 },
  Rajshahi: { lat: 24.3745, lng: 88.6042 },
  Sylhet: { lat: 24.8949, lng: 91.8687 },
  Khulna: { lat: 22.8456, lng: 89.5403 },
};
