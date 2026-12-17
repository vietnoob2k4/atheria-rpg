const PORTRAITS = {
  snow_ranger:{bg:'#355b72,#142b3b',skin:'#edc4aa',hair:'#263646',hair2:'#4a627b',eyes:'#6cbce6',outfit:'#638da7',trim:'#e1f0ef',prop:'rifle'},
  pham_duc: { bg: '#1e3248,#101a26', skin: '#f6d5b8', hair: '#1d273b', hair2: '#39527a', eyes: '#38b6ff', outfit: '#2f5b88', trim: '#e8c468', prop: 'spear' },
  sakura_samurai: { bg: '#3e2036,#1b1020', skin: '#fce0d2', hair: '#e6ecf8', hair2: '#b6c4e0', eyes: '#ff6fa8', outfit: '#c95682', trim: '#f5d27a', prop: 'sakura' },
  sakura_shrine: { bg: '#3a1d34,#160b18', skin: '#fce0d2', hair: '#ff9ac8', hair2: '#ffd6eb', eyes: '#ff6fa8', outfit: '#b8324c', trim: '#ffd66b', prop: 'sakura' },
  demon_queen: { bg: '#3b1018,#14060b', skin: '#d93842', hair: '#1e141a', hair2: '#ff5e2b', eyes: '#ffd24d', outfit: '#4a1520', trim: '#ff7038', prop: 'staff' },
  healer: { bg: '#2d2145,#161124', skin: '#fbe0d0', hair: '#693f78', hair2: '#9a65ad', eyes: '#7af0d8', outfit: '#8d6bb5', trim: '#f2dc96', prop: 'staff' },
  mercenary: { bg: '#253322,#121a11', skin: '#e8c09c', hair: '#3b4a2e', hair2: '#566b43', eyes: '#b8d96c', outfit: '#5a6e41', trim: '#c7b882', prop: 'helmet' },
  elara: { bg: '#34243d,#191221', skin: '#f9dcc8', hair: '#b894cc', hair2: '#dfc2f0', eyes: '#a878e8', outfit: '#7b538f', trim: '#ffe08a', prop: 'brooch' },
  merchant: { bg: '#3d2b18,#1f150c', skin: '#ecc49e', hair: '#75492b', hair2: '#a66b42', eyes: '#f2a649', outfit: '#9e5c2c', trim: '#ffd269', prop: 'coin' },
  alchemist: { bg: '#193833,#0e1f1c', skin: '#fae0ce', hair: '#3c8575', hair2: '#68bfa9', eyes: '#6ef2d6', outfit: '#2e6357', trim: '#e8c86a', prop: 'vial' },
  smith: { bg: '#3b211c,#1d100e', skin: '#e0b08a', hair: '#4a2f28', hair2: '#754b3e', eyes: '#ff8a4c', outfit: '#5c3c31', trim: '#c9cfd6', prop: 'beard' },
  gifter: { bg: '#3d2022,#1f1012', skin: '#f7d6be', hair: '#8c3b34', hair2: '#c4584d', eyes: '#ffd05a', outfit: '#b5483e', trim: '#f4e0a0', prop: 'ribbon' },
  daily: { bg: '#302042,#171022', skin: '#fce0d0', hair: '#573670', hair2: '#8e5fb0', eyes: '#ffd966', outfit: '#6e458c', trim: '#ffe48f', prop: 'star' },
  petkeeper: { bg: '#2b273d,#15131f', skin: '#f7d8c2', hair: '#7d5a4f', hair2: '#ab8072', eyes: '#8ad878', outfit: '#6f6594', trim: '#f2d99b', prop: 'paw' },
  stable: { bg: '#362b1c,#1b150e', skin: '#e6be98', hair: '#5e4328', hair2: '#8a643d', eyes: '#d9a45b', outfit: '#7d5c38', trim: '#d9c08c', prop: 'hat' }
};

const PNG_NPCS = new Set(['snow_ranger','pham_duc', 'sakura_samurai', 'healer', 'mercenary', 'elara', 'merchant', 'alchemist', 'smith', 'gifter', 'stable', 'petkeeper', 'daily', 'demon_queen']);

export function npcPortraitHtml(id) {
  if (PNG_NPCS.has(id)) {
    return `<img src="assets/npc/${id}.png" alt="Chân dung ${id}">`;
  }
  return npcPortraitSvg(id);
}

export function npcPortraitSvg(id) {
  const p = PORTRAITS[id] || PORTRAITS.elara;
  const [c1, c2] = p.bg.split(',');
  return `<svg viewBox="0 0 160 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Chân dung ${id}">
    <defs>
      <linearGradient id="bg-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient>
      <linearGradient id="out-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${p.outfit}"/><stop offset="100%" stop-color="#141824"/></linearGradient>
    </defs>
    <rect width="160" height="190" rx="12" fill="url(#bg-${id})"/>
    <circle cx="80" cy="72" r="56" fill="${p.trim}" opacity="0.09"/>
    ${p.prop === 'spear' ? `<line x1="132" y1="186" x2="132" y2="18" stroke="#8a6845" stroke-width="5"/><polygon points="132,4 123,28 141,28" fill="#bfe8ff"/>` : ''}
    ${p.prop === 'staff' ? `<line x1="28" y1="186" x2="34" y2="34" stroke="#b48a60" stroke-width="5"/><polygon points="34,14 25,34 43,34" fill="#82f7df"/>` : ''}
    <path d="M24 190 C26 142 50 124 80 124 C110 124 134 142 136 190 Z" fill="url(#out-${id})"/>
    <path d="M56 128 L80 156 L104 128" fill="none" stroke="${p.trim}" stroke-width="3.5" stroke-linecap="round"/>
    <rect x="69" y="102" width="22" height="26" rx="8" fill="${p.skin}"/>
    <path d="M44 74 C44 42 116 42 116 74 C116 102 98 116 80 116 C62 116 44 102 44 74 Z" fill="${p.skin}"/>
    ${p.prop==='rifle'?'<path d="M40 58 Q20 90 42 140 L57 124 L49 65" fill="#263646"/>':''}
    <!-- Anime eyes -->
    <ellipse cx="64" cy="78" rx="7.5" ry="9" fill="#ffffff"/>
    <ellipse cx="96" cy="78" rx="7.5" ry="9" fill="#ffffff"/>
    <ellipse cx="64.5" cy="79" rx="5.2" ry="7" fill="${p.eyes}"/>
    <ellipse cx="95.5" cy="79" rx="5.2" ry="7" fill="${p.eyes}"/>
    <circle cx="64.5" cy="80" r="2.6" fill="#141824"/>
    <circle cx="95.5" cy="80" r="2.6" fill="#141824"/>
    <circle cx="62.5" cy="75.5" r="2" fill="#ffffff"/>
    <circle cx="93.5" cy="75.5" r="2" fill="#ffffff"/>
    <path d="M55 68 Q64 64 72 68 M88 68 Q96 64 105 68" stroke="#2a2028" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M74 98 Q80 102 86 98" stroke="#b57063" stroke-width="2" fill="none" stroke-linecap="round"/>
    <!-- Anime hair -->
    <path d="M38 78 C36 32 62 20 80 20 C98 20 124 32 122 78 C118 56 106 46 94 54 C86 44 74 44 66 54 C54 46 42 56 38 78 Z" fill="${p.hair}"/>
    <path d="M48 42 Q80 26 112 42" stroke="${p.hair2}" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.65"/>
    ${p.prop === 'sakura' ? `<circle cx="108" cy="48" r="7" fill="#ff85b3"/><circle cx="108" cy="48" r="2.5" fill="#fff0b8"/>` : ''}
    ${p.prop === 'star' ? `<polygon points="108,38 111,45 118,45 112,49 114,56 108,52 102,56 104,49 98,45 105,45" fill="#ffe48f"/>` : ''}
    ${p.prop === 'helmet' ? `<path d="M38 56 C42 26 118 26 122 56 Z" fill="#4f663c" stroke="#2d3b22" stroke-width="2"/>` : ''}
    ${p.prop==='rifle'?'<path d="M44 140 L124 160" stroke="#233744" stroke-width="8"/><path d="M110 157 L151 167" stroke="#233744" stroke-width="4"/><path d="M77 146 L98 151" stroke="#8e674b" stroke-width="10"/><path d="M94 136 L114 141" stroke="#1b2c39" stroke-width="5"/>':''}
    ${p.prop === 'beard' ? `<path d="M54 96 Q80 124 106 96 L96 114 Q80 122 64 114 Z" fill="${p.hair}"/>` : ''}
  </svg>`;
}
