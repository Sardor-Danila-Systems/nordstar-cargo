import map from "@/data/us-map.json";

export type Place = {
  name: string;
  state: string;
  lat: number;
  lon: number;
  x: number;
  y: number;
  /** Shown to the user, e.g. "Atlanta, GA" or "ZIP 30301 (GA)". */
  label: string;
  approximate: boolean;
};

type City = (typeof map.cities)[number];

/** USPS ZIP prefix ranges (first three digits) to state, lower 48 + DC. */
const ZIP3: [number, number, string][] = [
  [5, 5, "NY"], [10, 27, "MA"], [28, 29, "RI"], [30, 38, "NH"], [39, 49, "ME"], [50, 59, "VT"],
  [60, 69, "CT"], [70, 89, "NJ"], [100, 149, "NY"], [150, 196, "PA"], [197, 199, "DE"], [200, 200, "DC"],
  [201, 201, "VA"], [202, 205, "DC"], [206, 219, "MD"], [220, 246, "VA"], [247, 268, "WV"], [270, 289, "NC"],
  [290, 299, "SC"], [300, 319, "GA"], [320, 339, "FL"], [341, 349, "FL"], [350, 369, "AL"], [370, 385, "TN"],
  [386, 397, "MS"], [398, 399, "GA"], [400, 427, "KY"], [430, 459, "OH"], [460, 479, "IN"], [480, 499, "MI"],
  [500, 528, "IA"], [530, 549, "WI"], [550, 567, "MN"], [570, 577, "SD"], [580, 588, "ND"], [590, 599, "MT"],
  [600, 629, "IL"], [630, 658, "MO"], [660, 679, "KS"], [680, 693, "NE"], [700, 714, "LA"], [716, 729, "AR"],
  [730, 732, "OK"], [733, 733, "TX"], [734, 749, "OK"], [750, 799, "TX"], [800, 816, "CO"], [820, 831, "WY"],
  [832, 838, "ID"], [840, 847, "UT"], [850, 865, "AZ"], [870, 884, "NM"], [885, 885, "TX"], [889, 898, "NV"],
  [900, 961, "CA"], [970, 979, "OR"], [980, 994, "WA"],
];

/** Representative freight city per state, used when only a ZIP is given. */
const STATE_HUB: Record<string, string> = {
  AL: "Birmingham", AZ: "Phoenix", AR: "Little Rock", CA: "Los Angeles", CO: "Denver", CT: "Hartford",
  DE: "Wilmington", DC: "Washington", FL: "Orlando", GA: "Atlanta", ID: "Boise", IL: "Chicago",
  IN: "Indianapolis", IA: "Des Moines", KS: "Wichita", KY: "Louisville", LA: "Baton Rouge", ME: "Portland",
  MD: "Baltimore", MA: "Boston", MI: "Detroit", MN: "Minneapolis", MS: "Jackson", MO: "Kansas City",
  MT: "Billings", NE: "Omaha", NV: "Las Vegas", NH: "Manchester", NJ: "Newark", NM: "Albuquerque",
  NY: "New York", NC: "Charlotte", ND: "Fargo", OH: "Columbus", OK: "Oklahoma City", OR: "Portland",
  PA: "Philadelphia", RI: "Providence", SC: "Columbia", SD: "Sioux Falls", TN: "Nashville", TX: "Dallas",
  UT: "Salt Lake City", VT: "Burlington", VA: "Richmond", WA: "Seattle", WV: "Charleston", WI: "Milwaukee",
  WY: "Cheyenne",
};

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/\bsaint\b/g, "st")
    .replace(/\bst\./g, "st")
    .replace(/[^a-z ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const toPlace = (c: City, label: string, approximate: boolean): Place => ({ ...c, label, approximate });

function cityIn(state: string, name: string) {
  return map.cities.find((c) => c.state === state && c.name === name);
}

export function resolvePlace(raw: string): Place | null {
  const input = raw.trim();
  if (input.length < 2) return null;

  const zip = input.match(/^(\d{5})(?:-\d{4})?$/);
  if (zip) {
    const prefix = Number(zip[1].slice(0, 3));
    const hit = ZIP3.find(([a, b]) => prefix >= a && prefix <= b);
    if (!hit) return null;
    const city = cityIn(hit[2], STATE_HUB[hit[2]]);
    return city ? toPlace(city, `ZIP ${zip[1]} (${hit[2]})`, true) : null;
  }

  // "City, ST" or "City ST"
  const withState = input.match(/^(.+?)[,\s]+([A-Za-z]{2})$/);
  if (withState) {
    const name = norm(withState[1]);
    const st = withState[2].toUpperCase();
    const exact = map.cities.find((c) => c.state === st && norm(c.name) === name);
    if (exact) return toPlace(exact, `${exact.name}, ${exact.state}`, false);
    if (STATE_HUB[st] && name.length > 1) {
      const partial = map.cities.find((c) => c.state === st && norm(c.name).startsWith(name));
      if (partial) return toPlace(partial, `${partial.name}, ${partial.state}`, false);
    }
  }

  const name = norm(input);
  const exact = map.cities.find((c) => norm(c.name) === name);
  if (exact) return toPlace(exact, `${exact.name}, ${exact.state}`, false);
  if (name.length >= 3) {
    const partial = map.cities.find((c) => norm(c.name).startsWith(name));
    if (partial) return toPlace(partial, `${partial.name}, ${partial.state}`, false);
  }
  return null;
}

/** Great-circle distance with a typical road detour factor. An estimate, labeled as such in the UI. */
export function roadMilesEstimate(a: Place, b: Place) {
  const R = 3958.8;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  const miles = 2 * R * Math.asin(Math.sqrt(h)) * 1.18;
  return Math.max(10, Math.round(miles / 10) * 10);
}

export const CITY_OPTIONS = map.cities.map((c) => `${c.name}, ${c.state}`);
