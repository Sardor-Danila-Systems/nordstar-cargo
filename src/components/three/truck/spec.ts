/**
 * Dimensions of the Nordstar 26 ft straight truck, in meters.
 * The truck faces +X. Ground is y = 0. The rear door plane is x = 0.
 * Proportions follow a medium-duty conventional cab with a 26 ft dry van body.
 */
export const BOX = {
  length: 7.9,
  width: 2.59,
  floorY: 1.18,
  roofY: 3.9,
  wall: 0.05,
} as const;

export const DOOR = {
  bottom: 1.18,
  top: 3.62,
  halfWidth: 1.155,
  slats: 8,
  planeX: 0.035,
  trackRadius: 0.2,
} as const;

export const AXLE = {
  rear: 3.3,
  front: 9.92,
  height: 0.52,
} as const;

export const WHEEL = {
  radius: 0.52,
  width: 0.28,
} as const;

export const CAB = {
  back: 8.02,
  width: 2.3,
} as const;

/** Gate (tuck-under liftgate) geometry. */
export const GATE = {
  sectionDepth: 0.85,
  width: 2.3,
  thickness: 0.07,
  bedTop: BOX.floorY,
} as const;

/** Truck length from rear sill to bumper face, used to center the model. */
export const TRUCK_LENGTH = 10.95;
export const TRUCK_CENTER_X = TRUCK_LENGTH / 2;

export const PALETTE = {
  navyPaint: "#14294a",
  boxWhite: "#f7f8fa",
  slatWhite: "#eef1f4",
  aluminum: "#c6ccd3",
  steel: "#8b939d",
  chrome: "#eceff2",
  trim: "#1a1e24",
  rubber: "#1c1e21",
  glass: "#0d1624",
  red: "#d61f2c",
  amber: "#ffb340",
  wood: "#b98d5f",
  liner: "#d9c3a0",
  kraft: "#c49a6c",
} as const;
