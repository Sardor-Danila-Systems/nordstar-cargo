// Builds src/data/us-map.json: a dot grid of the lower 48 states plus projected city points.
// Source: us-atlas (US Census Bureau cartographic boundaries, public domain).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { feature } from "topojson-client";
import { geoConicEqualArea, geoContains } from "d3-geo";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const topo = JSON.parse(readFileSync(resolve(root, "node_modules/us-atlas/states-10m.json"), "utf8"));
const states = feature(topo, topo.objects.states);

// Lower 48 only: drop Alaska, Hawaii and the territories.
const skip = new Set(["02", "15", "60", "66", "69", "72", "78"]);
const lower48 = { type: "FeatureCollection", features: states.features.filter((f) => !skip.has(String(f.id).padStart(2, "0"))) };

const W = 1000;
const H = 620;
const projection = geoConicEqualArea().parallels([29.5, 45.5]).rotate([96, 0]).center([0, 38.7]);
projection.fitExtent([[18, 18], [W - 18, H - 18]], lower48);

const STEP = 9.5;
const dots = [];
for (let y = STEP / 2; y < H; y += STEP) {
  const row = Math.round(y / STEP);
  for (let x = STEP / 2 + (row % 2) * (STEP / 2); x < W; x += STEP) {
    const ll = projection.invert([x, y]);
    if (!ll) continue;
    if (lower48.features.some((f) => geoContains(f, ll))) dots.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
  }
}

// Freight cities [name, state, lat, lon]
const CITIES = [
  ["New York", "NY", 40.71, -74.01], ["Newark", "NJ", 40.74, -74.17], ["Philadelphia", "PA", 39.95, -75.17],
  ["Boston", "MA", 42.36, -71.06], ["Providence", "RI", 41.82, -71.41], ["Hartford", "CT", 41.76, -72.67],
  ["Albany", "NY", 42.65, -73.76], ["Buffalo", "NY", 42.89, -78.88], ["Pittsburgh", "PA", 40.44, -80.0],
  ["Harrisburg", "PA", 40.27, -76.88], ["Allentown", "PA", 40.6, -75.49], ["Baltimore", "MD", 39.29, -76.61],
  ["Washington", "DC", 38.91, -77.04], ["Wilmington", "DE", 39.74, -75.55], ["Richmond", "VA", 37.54, -77.44],
  ["Norfolk", "VA", 36.85, -76.29], ["Charlotte", "NC", 35.23, -80.84], ["Raleigh", "NC", 35.78, -78.64],
  ["Greensboro", "NC", 36.07, -79.79], ["Greenville", "SC", 34.85, -82.4], ["Columbia", "SC", 34.0, -81.03],
  ["Charleston", "SC", 32.78, -79.93], ["Savannah", "GA", 32.08, -81.09], ["Atlanta", "GA", 33.75, -84.39],
  ["Jacksonville", "FL", 30.33, -81.66], ["Orlando", "FL", 28.54, -81.38], ["Tampa", "FL", 27.95, -82.46],
  ["Miami", "FL", 25.76, -80.19], ["Birmingham", "AL", 33.52, -86.8], ["Mobile", "AL", 30.69, -88.04],
  ["Montgomery", "AL", 32.38, -86.3], ["Nashville", "TN", 36.16, -86.78], ["Memphis", "TN", 35.15, -90.05],
  ["Knoxville", "TN", 35.96, -83.92], ["Chattanooga", "TN", 35.05, -85.31], ["Louisville", "KY", 38.25, -85.76],
  ["Lexington", "KY", 38.04, -84.5], ["Cincinnati", "OH", 39.1, -84.51], ["Columbus", "OH", 39.96, -83.0],
  ["Cleveland", "OH", 41.5, -81.69], ["Toledo", "OH", 41.65, -83.54], ["Detroit", "MI", 42.33, -83.05],
  ["Grand Rapids", "MI", 42.96, -85.66], ["Indianapolis", "IN", 39.77, -86.16], ["Fort Wayne", "IN", 41.08, -85.14],
  ["Chicago", "IL", 41.88, -87.63], ["Springfield", "IL", 39.8, -89.65], ["Milwaukee", "WI", 43.04, -87.91],
  ["Madison", "WI", 43.07, -89.4], ["Green Bay", "WI", 44.51, -88.01], ["Minneapolis", "MN", 44.98, -93.27],
  ["Des Moines", "IA", 41.59, -93.62], ["Omaha", "NE", 41.26, -95.93], ["Kansas City", "MO", 39.1, -94.58],
  ["St. Louis", "MO", 38.63, -90.2], ["Wichita", "KS", 37.69, -97.34], ["Oklahoma City", "OK", 35.47, -97.52],
  ["Tulsa", "OK", 36.15, -95.99], ["Little Rock", "AR", 34.75, -92.29], ["Jackson", "MS", 32.3, -90.18],
  ["New Orleans", "LA", 29.95, -90.07], ["Baton Rouge", "LA", 30.45, -91.19], ["Shreveport", "LA", 32.53, -93.75],
  ["Dallas", "TX", 32.78, -96.8], ["Fort Worth", "TX", 32.76, -97.33], ["Houston", "TX", 29.76, -95.37],
  ["San Antonio", "TX", 29.42, -98.49], ["Austin", "TX", 30.27, -97.74], ["El Paso", "TX", 31.76, -106.49],
  ["Laredo", "TX", 27.51, -99.51], ["Lubbock", "TX", 33.58, -101.86], ["Amarillo", "TX", 35.22, -101.83],
  ["Albuquerque", "NM", 35.08, -106.65], ["Denver", "CO", 39.74, -104.99], ["Cheyenne", "WY", 41.14, -104.82],
  ["Salt Lake City", "UT", 40.76, -111.89], ["Boise", "ID", 43.62, -116.2], ["Billings", "MT", 45.78, -108.5],
  ["Fargo", "ND", 46.88, -96.79], ["Sioux Falls", "SD", 43.55, -96.73], ["Phoenix", "AZ", 33.45, -112.07],
  ["Tucson", "AZ", 32.22, -110.97], ["Flagstaff", "AZ", 35.2, -111.65], ["Las Vegas", "NV", 36.17, -115.14],
  ["Reno", "NV", 39.53, -119.81], ["Los Angeles", "CA", 34.05, -118.24], ["Ontario", "CA", 34.06, -117.65],
  ["San Diego", "CA", 32.72, -117.16], ["Bakersfield", "CA", 35.37, -119.02], ["Fresno", "CA", 36.74, -119.79],
  ["Sacramento", "CA", 38.58, -121.49], ["Stockton", "CA", 37.96, -121.29], ["Oakland", "CA", 37.8, -122.27],
  ["San Francisco", "CA", 37.77, -122.42], ["San Jose", "CA", 37.34, -121.89], ["Portland", "OR", 45.52, -122.68],
  ["Eugene", "OR", 44.05, -123.09], ["Seattle", "WA", 47.61, -122.33], ["Tacoma", "WA", 47.25, -122.44],
  ["Spokane", "WA", 47.66, -117.43], ["Portland", "ME", 43.66, -70.26], ["Manchester", "NH", 42.99, -71.46],
  ["Burlington", "VT", 44.48, -73.21], ["Charleston", "WV", 38.35, -81.63],
];

const cities = CITIES.map(([name, state, lat, lon]) => {
  const [x, y] = projection([lon, lat]);
  return { name, state, lat, lon, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
});



const out = resolve(root, "src/data/us-map.json");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify({ width: W, height: H, step: STEP, dots, cities }));
console.log(`dots: ${dots.length}, cities: ${cities.length}`);
