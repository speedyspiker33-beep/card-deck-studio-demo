/* Card Deck Studio V2 — Core Definitions, 10 Templates, 8 Frame Slots & Per-Panel Box Specs
 * Standard Poker Size: 2.5 × 3.5 in (63.5 × 88.9 mm)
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

export const TEMPLATES = [
  { id: 'mandala',   name: 'Mandala',     tag: 'Royal Wheel' },
  { id: 'wedding',   name: 'Wedding Arch',tag: 'Festive Gold' },
  { id: 'paisley',   name: 'Paisley',     tag: 'Heritage' },
  { id: 'filigree',  name: 'Casino',      tag: 'Diamond Net' },
  { id: 'deco',      name: 'Art Deco',    tag: 'Brass Fans' },
  { id: 'marble',    name: 'Marble Foil', tag: 'Luxury Stone' },
  { id: 'polaroid',  name: 'Pastel Pop',  tag: 'Gift Card' },
  { id: 'toystars',  name: 'Toy Stars',   tag: 'Party Pop' },
  { id: 'geo',       name: 'Chevron',     tag: 'Modern Geo' },
  { id: 'luxe',      name: 'Velvet Luxe', tag: 'Clean Frame' },
];

export const FRAME_SLOTS = [
  { id: 'rounded',  name: 'Rounded' },
  { id: 'arch',     name: 'Royal Arch' },
  { id: 'oval',     name: 'Oval Cameo' },
  { id: 'circle',   name: 'Circle' },
  { id: 'diamond',  name: 'Diamond' },
  { id: 'polaroid', name: 'Polaroid' },
  { id: 'double',   name: 'Gold Frame' },
  { id: 'bleed',    name: 'Full Bleed' },
];

export const ICON_POSITIONS = [
  { id: 'bottom', name: 'Bottom' },
  { id: 'top',    name: 'Top' },
  { id: 'corner', name: 'Corner Only' },
  { id: 'hidden', name: 'Hidden' },
];

export const FRONT_STYLES = [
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
    id: 'classic',
    name: 'Classic',
    paper: '#fffdf9',
    inkDark: '#1c1b22',
    inkRed: '#c82333',
    accent: '#c79b44',
    frame: 'rgba(28,27,34,0.14)',
    fontFamily: 'Georgia, "Times New Roman", serif',
    cornerBold: '800',
  },
  {
    id: 'modern',
    name: 'Minimal',
    paper: '#ffffff',
    inkDark: '#14171f',
    inkRed: '#e11d48',
    accent: '#2563eb',
    frame: 'rgba(20,23,31,0.10)',
    fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
    cornerBold: '900',
  },
  {
    id: 'vintage',
    name: 'Ivory Retro',
    paper: '#f6eedb',
    inkDark: '#2f241c',
    inkRed: '#a9382a',
    accent: '#8a6236',
    frame: 'rgba(138,98,54,0.40)',
    fontFamily: 'Georgia, "Book Antiqua", serif',
    cornerBold: '700',
  },
  {
    id: 'pop',
    name: 'Toy Pop',
    paper: '#fffaf4',
    inkDark: '#4d36c7',
    inkRed: '#ff476e',
    accent: '#14b8a6',
    frame: '#ffcf5c',
    fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
    cornerBold: '900',
  },
];

export const COLOR_PALETTES = [
  { id: 'navy',     name: 'Casino Navy',   primary: '#1b2b48', secondary: '#2f4b7c', foil: '#e2bd62', text: '#fff8e4' },
  { id: 'maroon',   name: 'Royal Maroon',  primary: '#641a2b', secondary: '#8e273e', foil: '#ecc46a', text: '#fff6e4' },
  { id: 'emerald',  name: 'Emerald Club',  primary: '#144438', secondary: '#1f6452', foil: '#e8c468', text: '#f6fffb' },
  { id: 'coral',    name: 'Toy Coral',     primary: '#e04467', secondary: '#ff718f', foil: '#fff3c4', text: '#ffffff' },
  { id: 'violet',   name: 'Studio Violet', primary: '#4c3599', secondary: '#7c5cff', foil: '#ffd56b', text: '#ffffff' },
  { id: 'ivory',    name: 'Wedding Ivory', primary: '#efe6d8', secondary: '#faf6ef', foil: '#b88b32', text: '#3a2b1c' },
  { id: 'obsidian', name: 'Midnight Gold', primary: '#17171f', secondary: '#2b2b38', foil: '#e6bd5a', text: '#fff5d6' },
];

export const FINISH_TYPES = [
  { id: 'linen',  name: 'Linen',  roughness: 0.56, metalness: 0.05, env: 0.52 },
  { id: 'matte',  name: 'Matte',  roughness: 0.88, metalness: 0.0,  env: 0.25 },
  { id: 'glossy', name: 'Glossy', roughness: 0.24, metalness: 0.09, env: 0.78 },
];

export const BOX_PANELS = [
  { id: 'front',  label: 'Front',   yaw: 0.0,             pitch: 0.12 },
  { id: 'back',   label: 'Back',    yaw: Math.PI,         pitch: 0.12 },
  { id: 'left',   label: 'L-Spine', yaw: -Math.PI / 2,    pitch: 0.08 },
  { id: 'right',  label: 'R-Spine', yaw: Math.PI / 2,     pitch: 0.08 },
  { id: 'top',    label: 'Top Lid', yaw: 0.0,             pitch: 1.15 },
  { id: 'bottom', label: 'Bottom',  yaw: 0.0,             pitch: -1.10 },
];

export function createDefaultBoxPanels() {
  return {
    front:  { template: 'mandala', palette: 'navy', frame: 'double',   photo: null, zoom: 1, panX: 0, panY: 0, title: 'ROYAL DECK',       sub: 'CUSTOM EDITION' },
    back:   { template: 'mandala', palette: 'navy', frame: 'oval',     photo: null, zoom: 1, panX: 0, panY: 0, title: 'SEALED EDITION',   sub: '52 PLAYING CARDS' },
    left:   { template: 'mandala', palette: 'navy', frame: 'rounded',  photo: null, zoom: 1, panX: 0, panY: 0, title: 'CITY GIFT STUDIO', sub: '' },
    right:  { template: 'mandala', palette: 'navy', frame: 'rounded',  photo: null, zoom: 1, panX: 0, panY: 0, title: 'HANDCRAFTED DECK', sub: '' },
    top:    { template: 'mandala', palette: 'navy', frame: 'rounded',  photo: null, zoom: 1, panX: 0, panY: 0, title: 'ROYAL DECK',       sub: '' },
    bottom: { template: 'luxe',    palette: 'navy', frame: 'rounded',  photo: null, zoom: 1, panX: 0, panY: 0, title: '52 POKER CARDS',   sub: '' },
  };
}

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
