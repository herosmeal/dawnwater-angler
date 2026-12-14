// Fish species, rarity tiers and the between-casts shop catalogue.
export const SPECIES = [
  { id: 'minnow', name: 'Silver Minnow', rarity: 'Common',    weight: 34, kg: [0.1, 0.5],  value: 9,   color: '#c9d6df', belly: '#eef4f7', fin: '#8fa9b8', size: 0.55, fight: 0.5 },
  { id: 'perch',  name: 'Sun Perch',     rarity: 'Common',    weight: 28, kg: [0.3, 1.2],  value: 18,  color: '#e8a33d', belly: '#f7d98b', fin: '#b96a1e', size: 0.75, fight: 0.8 },
  { id: 'carp',   name: 'Amber Carp',    rarity: 'Uncommon',  weight: 17, kg: [0.8, 3.2],  value: 38,  color: '#c97b3f', belly: '#ecc08a', fin: '#8c4f22', size: 1.0,  fight: 1.1 },
  { id: 'bass',   name: 'Reed Bass',     rarity: 'Uncommon',  weight: 11, kg: [0.7, 2.8],  value: 50,  color: '#5d8a52', belly: '#cfe0b8', fin: '#3c5f36', size: 0.95, fight: 1.3 },
  { id: 'trout',  name: 'Moon Trout',    rarity: 'Rare',      weight: 6,  kg: [0.6, 2.4],  value: 95,  color: '#7d9fc4', belly: '#e6eef7', fin: '#4a6d94', size: 0.9,  fight: 1.6 },
  { id: 'cat',    name: 'Dawn Catfish',  rarity: 'Rare',      weight: 3,  kg: [2.0, 6.5],  value: 150, color: '#5a5f7a', belly: '#a9adc4', fin: '#3a3e55', size: 1.25, fight: 1.9 },
  { id: 'koi',    name: 'Golden Koi',    rarity: 'Legendary', weight: 1,  kg: [1.0, 3.0],  value: 340, color: '#f2b705', belly: '#ffe9a3', fin: '#d97706', size: 1.05, fight: 2.2 },
];
export const RARITY_COLOR = { Common: '#b8c7d1', Uncommon: '#7fd08a', Rare: '#6db3f2', Legendary: '#ffd23e' };

// luck (bait+lure levels) shifts weight toward the rare end of the table.
export function rollSpecies(rng, luck = 0) {
  const weights = SPECIES.map((s, i) => s.weight * Math.pow(1 + luck * 0.16, i));
  let total = weights.reduce((a, b) => a + b, 0);
  let r = rng.next() * total;
  for (let i = 0; i < SPECIES.length; i++) { r -= weights[i]; if (r <= 0) return SPECIES[i]; }
  return SPECIES[0];
}
export function rollCatch(rng, species, lureLevel = 0) {
  const kg = Math.round(rng.range(species.kg[0], species.kg[1]) * 10) / 10;
  const sizeBonus = 1 + (kg - species.kg[0]) / Math.max(0.1, species.kg[1] - species.kg[0]) * 0.8;
  const value = Math.max(1, Math.round(species.value * sizeBonus * (1 + lureLevel * 0.08)));
  return { species, kg, value };
}

export const UPGRADES = [
  { id: 'rod',  name: 'Carbon Rod',   icon: '🎣', max: 5, base: 40,  desc: 'Reel faster, gentler tension' },
  { id: 'bait', name: 'Glow Bait',    icon: '🪱', max: 5, base: 30,  desc: 'Fish bite sooner & rarer' },
  { id: 'lure', name: 'Prism Lure',   icon: '✨', max: 5, base: 55,  desc: '+8% value, more rare fish' },
  { id: 'line', name: 'Braided Line', icon: '🧵', max: 5, base: 35,  desc: 'Higher snap threshold' },
];
export const upgradeCost = (u, level) => Math.round(u.base * Math.pow(1.75, level));
