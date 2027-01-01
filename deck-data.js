/* Card Deck Studio — Core Definitions, Templates & Color Palettes
 * Standard Poker Size: 2.5 × 3.5 in (63.5 × 88.9 mm), corner radius 0.125 in
 */

export const CARD_IN_W = 2.5;
export const CARD_IN_H = 3.5;

export const SUITS = [
  { id: 'spades',   sym: '♠', name: 'Spades',   color: 'dark' },
  { id: 'hearts',   sym: '♥', name: 'Hearts',   color: 'red' },
  { id: 'diamonds', sym: '♦', name: 'Diamonds', color: 'red' },
  { id: 'clubs',    sym: '♣', name: 'Clubs',    color: 'dark' },
];

export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export function buildDeckCards(includeJokers = false) {
  const cards = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      cards.push({
        id: `${suit.id}-${rank}`,
        suit: suit.id,
        sym: suit.sym,
        rank,
        color: suit.color,
        isCourt: rank === 'J' || rank === 'Q' || rank === 'K',
        isAce: rank === 'A',
        isJoker: false,
        label: `${rank}${suit.sym}`,
      });
    }
  }
  if (includeJokers) {
    cards.push({ id: 'joker-red', suit: 'joker', sym: '★', rank: 'JOKER', color: 'red', isCourt: false, isAce: false, isJoker: true, label: 'Joker R' });
    cards.push({ id: 'joker-blk', suit: 'joker', sym: '★', rank: 'JOKER', color: 'dark', isCourt: false, isAce: false, isJoker: true, label: 'Joker B' });
  }
  return cards;
}

export const BACK_TEMPLATES = [
  { id: 'mandala',   name: 'Royal Mandala',  tag: 'Indian Ornate' },
  { id: 'filigree',  name: 'Classic Casino', tag: 'Diamond Border' },
  { id: 'deco',      name: 'Art Deco Fan',   tag: 'Brass Arcs' },
  { id: 'geo',       name: 'Modern Weave',   tag: 'Minimal Geo' },
  { id: 'toystars',  name: 'Toy Block Stars',tag: 'Gift Pop' },
  { id: 'luxe',      name: 'Solid Luxe',     tag: 'Clean Frame' },
];

export const FRONT_STYLES = [
  {
    id: 'classic',
    name: 'Classic Casino',
    paper: '#fffdf9',
    inkDark: '#1c1b22',
    inkRed: '#c82333',
    accent: '#c79b44',
    frame: 'rgba(28,27,34,0.12)',
    fontFamily: 'Georgia, "Times New Roman", serif',
    cornerBold: '800',
  },
  {
    id: 'royal',
    name: 'Royal Gold',
    paper: '#fdf8ec',
    inkDark: '#1b1a24',
    inkRed: '#9e1c2b',
    accent: '#c5932a',
    frame: '#c5932a',
    fontFamily: 'Georgia, "Palatino Linotype", serif',
    cornerBold: '800',
  },
  {
    id: 'modern',
    name: 'Modern Minimal',
    paper: '#ffffff',
    inkDark: '#14171f',
    inkRed: '#e11d48',
    accent: '#2563eb',
    frame: 'rgba(20,23,31,0.08)',
    fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
    cornerBold: '900',
  },
  {
    id: 'vintage',
    name: 'Retro Ivory',
    paper: '#f6eedb',
    inkDark: '#2f241c',
    inkRed: '#a9382a',
    accent: '#8a6236',
    frame: 'rgba(138,98,54,0.38)',
    fontFamily: 'Georgia, "Book Antiqua", serif',
    cornerBold: '700',
  },
  {
    id: 'pop',
    name: 'Toy Block Pop',
    paper: '#fffaf4',
    inkDark: '#4d36c7',
    inkRed: '#ff476e',
    accent: '#14b8a6',
    frame: '#ffcf5c',
    fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
    cornerBold: '900',
  },
];

export const BOX_TEMPLATES = [
  { id: 'crest',    name: 'Classic Crest' },
  { id: 'mandala',  name: 'Royal Mandala' },
  { id: 'deco',     name: 'Art Deco' },
  { id: 'toy',      name: 'Toy Block Pop' },
  { id: 'minimal',  name: 'Minimal Luxe' },
  { id: 'velvet',   name: 'Velvet Solid' },
];

export const COLOR_PALETTES = [
  { id: 'navy',    name: 'Casino Navy',   primary: '#1b2b48', secondary: '#2f4b7c', foil: '#e0b85c', text: '#fff7e0' },
  { id: 'maroon',  name: 'Royal Maroon',  primary: '#641a2b', secondary: '#8e273e', foil: '#ecc46a', text: '#fff6e4' },
  { id: 'emerald', name: 'Emerald Club',  primary: '#144438', secondary: '#1f6452', foil: '#e8c468', text: '#f6fffb' },
  { id: 'coral',   name: 'Toy Coral',     primary: '#e04467', secondary: '#ff718f', foil: '#fff3c4', text: '#ffffff' },
  { id: 'violet',  name: 'Studio Violet', primary: '#4c3599', secondary: '#7c5cff', foil: '#ffd56b', text: '#ffffff' },
  { id: 'obsidian',name: 'Midnight Gold', primary: '#17171f', secondary: '#2b2b38', foil: '#e6bd5a', text: '#fff5d6' },
];

export const FINISH_TYPES = [
  { id: 'linen',  name: 'Linen Cushion', roughness: 0.62, metalness: 0.04, env: 0.45 },
  { id: 'matte',  name: 'Smooth Matte',  roughness: 0.88, metalness: 0.0,  env: 0.25 },
  { id: 'glossy', name: 'Glossy Casino', roughness: 0.28, metalness: 0.08, env: 0.72 },
];

export const PHOTO_FRAMES = [
  { id: 'rounded', name: 'Rounded Box' },
  { id: 'oval',    name: 'Oval Cameo' },
  { id: 'circle',  name: 'Circle' },
  { id: 'bleed',   name: 'Full Frame' },
];

// Standard Poker pip layout coordinates in normalized card-center box [-1..1, -1..1]
// `flip: true` indicates pip is printed upside-down (bottom half of traditional playing cards)
export const PIP_LAYOUTS = {
  '2':  [{ x: 0, y: -0.78 }, { x: 0, y: 0.78, flip: true }],
  '3':  [{ x: 0, y: -0.78 }, { x: 0, y: 0 }, { x: 0, y: 0.78, flip: true }],
  '4':  [{ x: -0.58, y: -0.78 }, { x: 0.58, y: -0.78 }, { x: -0.58, y: 0.78, flip: true }, { x: 0.58, y: 0.78, flip: true }],
  '5':  [{ x: -0.58, y: -0.78 }, { x: 0.58, y: -0.78 }, { x: 0, y: 0 }, { x: -0.58, y: 0.78, flip: true }, { x: 0.58, y: 0.78, flip: true }],
  '6':  [{ x: -0.58, y: -0.78 }, { x: 0.58, y: -0.78 }, { x: -0.58, y: 0 }, { x: 0.58, y: 0 }, { x: -0.58, y: 0.78, flip: true }, { x: 0.58, y: 0.78, flip: true }],
  '7':  [{ x: -0.58, y: -0.78 }, { x: 0.58, y: -0.78 }, { x: 0, y: -0.39 }, { x: -0.58, y: 0 }, { x: 0.58, y: 0 }, { x: -0.58, y: 0.78, flip: true }, { x: 0.58, y: 0.78, flip: true }],
  '8':  [{ x: -0.58, y: -0.78 }, { x: 0.58, y: -0.78 }, { x: 0, y: -0.39 }, { x: -0.58, y: 0 }, { x: 0.58, y: 0 }, { x: 0, y: 0.39, flip: true }, { x: -0.58, y: 0.78, flip: true }, { x: 0.58, y: 0.78, flip: true }],
  '9':  [{ x: -0.58, y: -0.82 }, { x: 0.58, y: -0.82 }, { x: -0.58, y: -0.28 }, { x: 0.58, y: -0.28 }, { x: 0, y: 0 }, { x: -0.58, y: 0.28, flip: true }, { x: 0.58, y: 0.28, flip: true }, { x: -0.58, y: 0.82, flip: true }, { x: 0.58, y: 0.82, flip: true }],
  '10': [{ x: -0.58, y: -0.82 }, { x: 0.58, y: -0.82 }, { x: 0, y: -0.54 }, { x: -0.58, y: -0.28 }, { x: 0.58, y: -0.28 }, { x: -0.58, y: 0.28, flip: true }, { x: 0.58, y: 0.28, flip: true }, { x: 0, y: 0.54, flip: true }, { x: -0.58, y: 0.82, flip: true }, { x: 0.58, y: 0.82, flip: true }],
};
