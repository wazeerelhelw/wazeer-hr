export type Site = {
  name: string;
  latitude: number;
  longitude: number;
  radius: number;
};
export type Fix = {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  timestamp: number;
  mocked?: boolean;
  platform?: string;
};
function validPoint(p: Site | Fix) {
  return (
    p &&
    Number.isFinite(p.latitude) &&
    Math.abs(p.latitude) <= 90 &&
    Number.isFinite(p.longitude) &&
    Math.abs(p.longitude) <= 180
  );
}
export function validSite(site: Site) {
  return (
    validPoint(site) &&
    typeof site.name === "string" &&
    site.name.trim() &&
    Number.isFinite(site.radius) &&
    site.radius > 0
  );
}
function checkSite(site: Site, fix: Fix | undefined, now: number) {
  if (!validSite(site)) return "Location configuration unavailable";
  if (fix?.mocked === true) return "Simulated location rejected";
  if (
    fix &&
    (fix.mocked !== false || !["android", "ios"].includes(fix.platform ?? ""))
  )
    return "Location source unavailable";
  if (
    !fix ||
    !validPoint(fix) ||
    !Number.isFinite(fix.timestamp) ||
    now - fix.timestamp > 30000 ||
    fix.timestamp > now + 5000
  )
    return "Verify your location";
  const rad = Math.PI / 180;
  const h =
    Math.sin(((fix.latitude - site.latitude) * rad) / 2) ** 2 +
    Math.cos(site.latitude * rad) *
      Math.cos(fix.latitude * rad) *
      Math.sin(((fix.longitude - site.longitude) * rad) / 2) ** 2;
  const distance = 12742000 * Math.asin(Math.sqrt(Math.min(1, h)));
  if (distance > site.radius) return "Outside the allowed area";
  if (
    fix.accuracy === null ||
    !Number.isFinite(fix.accuracy) ||
    fix.accuracy <= 0 ||
    fix.accuracy > 50 ||
    distance + fix.accuracy > site.radius
  )
    return "Location accuracy is too low";
  return "";
}

export type SiteGroup = { sites: Site[]; name: string };
export function locationError(
  group: SiteGroup,
  fix: Fix | undefined,
  now: number,
) {
  if (!group?.sites?.length) return "Location configuration unavailable";
  const errors = group.sites.map((site) => checkSite(site, fix, now));
  if (errors.includes("")) return "";
  return (
    errors.find((e) => e !== "Outside the allowed area") ??
    "Outside the allowed area"
  );
}
