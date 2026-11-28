// Turkey Run — tuning and palette. One place for every number the world and the
// renderer agree on, so a balance change never needs a hunt through the drawing code.
export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 604;
export const STEP = 1 / 60;

export const RUN = {
  baseSpeed: 265,
  maxSpeed: 345,
  speedRampPerMetre: 0.028,
  jumpVelocity: -950,
  gravity: 2300,
  // Screen x the turkey rests at when the player does not steer.
  homeX: 330,
  minX: 110,
  maxX: 940,
  steerSpeed: 300,
  stumbleSeconds: 0.55,
  invulnerableSeconds: 1.6,
  dashSeconds: 0.9,
  dashBoost: 130,
};

export const TURKEY = { width: 66, height: 74, jumpClearance: 150 };

export const FARMER = {
  width: 78,
  height: 118,
  // Gap (px) the farmer settles toward when the turkey runs cleanly.
  restGap: 245,
  lungeGap: 235,
  lungeBoost: 95,
  lungeSeconds: 0.7,
  catchGap: 46,
};

export const ESCAPE_METRES = 3000;
export const PIXELS_PER_METRE = 3.4;
export const LIVES = 3;
export const BEST_KEY = 'turkey-run-best-v1';

export const POINTS = { corn: 100, feather: 250, metre: 1, escapeBonus: 1000 };

// Stage boundaries in metres: farmyard, farmhouse yard, kitchen approach.
export const STAGES = [
  { from: 0, to: 1000, name: 'THE FARMYARD', skyTop: '#2b3a67', skyMid: '#e2703a', skyLow: '#f7b267', sun: '#ffd166' },
  { from: 1000, to: 2000, name: 'THE FARMHOUSE', skyTop: '#3a2b52', skyMid: '#c94f43', skyLow: '#f08a3c', sun: '#ffb703' },
  { from: 2000, to: 3000, name: 'THE KITCHEN', skyTop: '#1d2440', skyMid: '#8a3b4a', skyLow: '#e07a4f', sun: '#ff8c42' },
];

export const PALETTE = {
  grass: '#5d8a3c',
  grassDark: '#476b2e',
  dirt: '#8a5a33',
  dirtDark: '#6e4525',
  fence: '#a9713f',
  barn: '#7a2e2e',
  barnRoof: '#5c1f1f',
  turkeyBody: '#8b5a2b',
  turkeyDark: '#6b4423',
  turkeyLight: '#b07a3f',
  featherRed: '#c0392b',
  featherOrange: '#e67e22',
  featherGold: '#f1c40f',
  farmerShirt: '#3f6fb5',
  farmerOveralls: '#2e4a7a',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9a441',
  ovenBody: '#2b2b30',
  ovenGlow: '#ff7b24',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#4a2c1a',
  corn: '#ffd23f',
  hudPanel: 'rgba(20, 12, 6, 0.62)',
  cream: '#fff3d6',
};
