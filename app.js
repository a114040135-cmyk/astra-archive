/**
 * 星象圖書館 Astra Archive — 互動邏輯
 * 包含：完整 78 張塔羅原創幾何 SVG 牌面線稿、多視圖路由切換（桌機＋手機漢堡選單）、
 *       三張翻牌抽卡、78 張圖鑑分類篩選／搜尋／分頁瀏覽、詳細牌義燈箱、FAQ 手風琴、表單即時驗證。
 */

(() => {
  'use strict';

  const CARDS = Array.isArray(window.TAROT_CARDS) ? window.TAROT_CARDS : [];
  const CATEGORIES = Array.isArray(window.TAROT_CATEGORIES) ? window.TAROT_CATEGORIES : [];
  const SLOT_LABELS = ['晨光・起點', '當下・提醒', '夜色・沉澱'];
  const PAGE_SIZE = 12;
  const VALID_VIEWS = ['home', 'concept', 'daily-draw', 'archive', 'faq', 'contact'];

  // ---------- Original Fine-Line Celestial SVG Artwork ----------
  function getCardBackSVG() {
    return `
      <svg class="card-back-svg" viewBox="0 0 200 290" fill="none" aria-hidden="true">
        <rect x="6" y="6" width="188" height="278" rx="12" stroke="currentColor" stroke-width="1" opacity="0.5"/>
        <rect x="14" y="14" width="172" height="262" rx="8" stroke="currentColor" stroke-width="0.7" stroke-dasharray="3 4" opacity="0.4"/>
        <path d="M28 40 L40 28 M172 40 L160 28 M28 250 L40 262 M172 250 L160 262" stroke="currentColor" stroke-width="0.9" opacity="0.65"/>
        <circle cx="100" cy="145" r="56" stroke="currentColor" stroke-width="0.9" opacity="0.55"/>
        <circle cx="100" cy="145" r="42" stroke="currentColor" stroke-width="0.65" stroke-dasharray="2 3" opacity="0.45"/>
        <ellipse cx="100" cy="145" rx="64" ry="24" transform="rotate(-32 100 145)" stroke="currentColor" stroke-width="0.7" opacity="0.45"/>
        <ellipse cx="100" cy="145" rx="64" ry="24" transform="rotate(32 100 145)" stroke="currentColor" stroke-width="0.7" opacity="0.45"/>
        <path d="M100 84 L105 138 L156 145 L105 152 L100 206 L95 152 L44 145 L95 138 Z" stroke="currentColor" stroke-width="0.95" stroke-linejoin="round" fill="rgba(212,175,55,0.08)"/>
        <circle cx="100" cy="145" r="5" fill="currentColor"/>
        <path d="M100 44 A12 12 0 1 0 100 66 A9 9 0 1 1 100 44 Z" stroke="currentColor" stroke-width="0.9" fill="rgba(212,175,55,0.12)"/>
        <path d="M100 224 L102.5 232.5 L111 235 L102.5 237.5 L100 246 L97.5 237.5 L89 235 L97.5 232.5 Z" stroke="currentColor" stroke-width="0.9"/>
      </svg>
    `;
  }

  // Suit symbol micro-glyphs for procedural Minor Arcana pips (2–10) & court cards
  function getSuitGlyph(suit, x, y, s = 1) {
    const t = `transform="translate(${x} ${y}) scale(${s})"`;
    if (suit === 'wands') {
      return `<g ${t}>
        <path d="M0 -11 V11" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M0 -3 Q-6 -6 -6.5 -10 Q-2 -10 0 -6" stroke="currentColor" stroke-width="1" fill="rgba(212,175,55,0.12)"/>
        <path d="M0 3 Q6 0 6.5 -4 Q2 -4 0 0" stroke="currentColor" stroke-width="1" fill="rgba(212,175,55,0.12)"/>
        <circle cx="0" cy="-11" r="1.8" fill="currentColor"/>
      </g>`;
    }
    if (suit === 'cups') {
      return `<g ${t}>
        <path d="M-7 -6 H7 L5 3 C4 7 -4 7 -5 3 Z M0 6 V11 M-5 11 H5" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round" fill="rgba(212,175,55,0.09)"/>
      </g>`;
    }
    if (suit === 'swords') {
      return `<g ${t}>
        <path d="M0 -12 V7 M-6 5 H6 M0 7 V12 M-2.5 12 H2.5" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>
        <path d="M0 -13 L2.8 -6 H-2.8 Z" fill="currentColor"/>
      </g>`;
    }
    // pentacles
    return `<g ${t}>
      <circle cx="0" cy="0" r="8.5" stroke="currentColor" stroke-width="1.2" fill="rgba(212,175,55,0.09)"/>
      <polygon points="0,-6 1.6,-1.6 6,-1.6 2.5,1 3.8,5.5 0,2.8 -3.8,5.5 -2.5,1 -6,-1.6 -1.6,-1.6" stroke="currentColor" stroke-width="0.9" stroke-linejoin="round" fill="none"/>
    </g>`;
  }

  const PIP_LAYOUTS = {
    2: [[42, 68], [78, 68]],
    3: [[60, 46], [40, 88], [80, 88]],
    4: [[42, 50], [78, 50], [42, 92], [78, 92]],
    5: [[40, 48], [80, 48], [60, 72], [40, 96], [80, 96]],
    6: [[40, 44], [80, 44], [40, 72], [80, 72], [40, 100], [80, 100]],
    7: [[40, 42], [80, 42], [60, 58], [40, 76], [80, 76], [40, 102], [80, 102]],
    8: [[40, 40], [80, 40], [40, 62], [80, 62], [40, 84], [80, 84], [40, 106], [80, 106]],
    9: [[38, 40], [82, 40], [60, 56], [38, 68], [82, 68], [38, 92], [82, 92], [60, 106], [60, 78]],
    10: [[36, 38], [84, 38], [60, 52], [36, 66], [84, 66], [36, 86], [84, 86], [60, 100], [36, 110], [84, 110]]
  };

  function buildMinorPipSVG(suit, count) {
    const coords = PIP_LAYOUTS[count] || PIP_LAYOUTS[2];
    const scale = count >= 8 ? 0.68 : count >= 6 ? 0.78 : count >= 4 ? 0.9 : 1.05;
    const decor = `
      <circle cx="60" cy="72" r="34" stroke="currentColor" stroke-width="0.65" stroke-dasharray="2 4" opacity="0.28"/>
      <path d="M22 118 H98" stroke="currentColor" stroke-width="0.7" opacity="0.3"/>
    `;
    return decor + coords.map(([x, y]) => getSuitGlyph(suit, x, y, scale)).join('');
  }

  function buildCourtSVG(suit, rank) {
    const motif = {
      page: `
        <path d="M40 34 L60 22 L80 34" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="60" cy="22" r="2.2" fill="currentColor"/>
        <circle cx="60" cy="76" r="28" stroke="currentColor" stroke-width="0.85" stroke-dasharray="3 3" opacity="0.5"/>
        ${getSuitGlyph(suit, 60, 76, 1.45)}
        <path d="M36 116 Q60 106 84 116" stroke="currentColor" stroke-width="0.9" opacity="0.55"/>
      `,
      knight: `
        <path d="M34 42 L60 22 L86 42" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M44 46 L60 32 L76 46" stroke="currentColor" stroke-width="0.9" opacity="0.65"/>
        <polygon points="60,44 92,76 60,108 28,76" stroke="currentColor" stroke-width="0.95" fill="rgba(212,175,55,0.05)"/>
        ${getSuitGlyph(suit, 60, 76, 1.35)}
        <path d="M26 118 H94" stroke="currentColor" stroke-width="0.9" opacity="0.5"/>
      `,
      queen: `
        <path d="M38 40 L44 26 L54 34 L60 20 L66 34 L76 26 L82 40 Z" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round" fill="rgba(212,175,55,0.1)"/>
        <circle cx="60" cy="78" r="30" stroke="currentColor" stroke-width="0.95" opacity="0.6"/>
        <circle cx="60" cy="78" r="24" stroke="currentColor" stroke-width="0.6" stroke-dasharray="2 3" opacity="0.45"/>
        ${getSuitGlyph(suit, 60, 78, 1.4)}
        <path d="M32 118 Q60 110 88 118" stroke="currentColor" stroke-width="0.9" opacity="0.55"/>
      `,
      king: `
        <path d="M34 42 L38 24 L50 34 L60 18 L70 34 L82 24 L86 42 Z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" fill="rgba(212,175,55,0.12)"/>
        <rect x="30" y="48" width="60" height="60" rx="6" stroke="currentColor" stroke-width="0.95" opacity="0.55"/>
        <circle cx="60" cy="78" r="26" stroke="currentColor" stroke-width="0.7" opacity="0.4"/>
        ${getSuitGlyph(suit, 60, 78, 1.45)}
        <path d="M24 118 H96" stroke="currentColor" stroke-width="1" opacity="0.6"/>
      `
    };
    return motif[rank] || motif.page;
  }

  function getEmblemSVG(type, className = 'tarot-emblem') {
    const bespoke = {
      fool: `
        <circle cx="60" cy="36" r="14" stroke="currentColor" stroke-width="1.2"/>
        <path d="M60 15 V19 M60 53 V57 M39 36 H43 M77 36 H81 M45 21 L48 24 M72 48 L75 51 M75 21 L72 24 M48 48 L45 51" stroke="currentColor" stroke-width="1" stroke-linecap="round"/>
        <path d="M22 108 Q42 74 60 88 Q78 102 98 68" stroke="currentColor" stroke-width="1.2" fill="none" stroke-linecap="round"/>
        <circle cx="60" cy="88" r="3" fill="currentColor"/>
        <path d="M40 112 L40 96 L48 104 L56 96" stroke="currentColor" stroke-width="0.9" stroke-linejoin="round" opacity="0.7"/>
        <path d="M26 118 H94" stroke="currentColor" stroke-width="0.8" opacity="0.45"/>
      `,
      magician: `
        <path d="M42 32 C42 22 56 22 60 32 C64 22 78 22 78 32 C78 42 64 42 60 32 C56 42 42 42 42 32 Z" stroke="currentColor" stroke-width="1.15" fill="rgba(212,175,55,0.08)"/>
        <path d="M26 66 H94" stroke="currentColor" stroke-width="1.3"/>
        <path d="M36 66 V108 M84 66 V108" stroke="currentColor" stroke-width="1" opacity="0.65"/>
        <circle cx="42" cy="54" r="5" stroke="currentColor" stroke-width="1"/>
        <path d="M60 44 V60" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
        <path d="M74 52 H84 L82 60 H76 Z" stroke="currentColor" stroke-width="1"/>
        <path d="M60 76 L63 87 L74 90 L63 93 L60 104 L57 93 L46 90 L57 87 Z" fill="currentColor" opacity="0.85"/>
      `,
      priestess: `
        <path d="M30 28 V116 M90 28 V116" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
        <path d="M24 28 H36 M84 28 H96 M24 116 H36 M84 116 H96" stroke="currentColor" stroke-width="1.1"/>
        <path d="M60 32 C48 46 48 64 60 76 C72 64 72 46 60 32 Z" stroke="currentColor" stroke-width="1.1" fill="rgba(212,175,55,0.08)"/>
        <path d="M65 86 A13 13 0 1 0 65 110 A10 10 0 1 1 65 86 Z" stroke="currentColor" stroke-width="1.2" fill="rgba(212,175,55,0.12)"/>
        <circle cx="60" cy="54" r="3" fill="currentColor"/>
        <circle cx="60" cy="98" r="2" fill="currentColor" opacity="0.7"/>
      `,
      empress: `
        <circle cx="60" cy="52" r="20" stroke="currentColor" stroke-width="1.25" fill="rgba(212,175,55,0.08)"/>
        <path d="M60 72 V110 M46 92 H74" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>
        <path d="M34 32 L38 22 L46 28 M86 32 L82 22 L74 28" stroke="currentColor" stroke-width="1" stroke-linecap="round"/>
        <circle cx="60" cy="52" r="4" fill="currentColor"/>
        <path d="M26 116 Q60 102 94 116" stroke="currentColor" stroke-width="0.9" opacity="0.55"/>
      `,
      emperor: `
        <path d="M34 34 L42 22 L60 30 L78 22 L86 34 Z" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round" fill="rgba(212,175,55,0.1)"/>
        <rect x="36" y="44" width="48" height="48" stroke="currentColor" stroke-width="1.2"/>
        <path d="M60 44 V92 M36 68 H84" stroke="currentColor" stroke-width="1" opacity="0.6"/>
        <circle cx="60" cy="68" r="9" stroke="currentColor" stroke-width="1.1" fill="rgba(212,175,55,0.12)"/>
        <path d="M28 112 H92" stroke="currentColor" stroke-width="1.2"/>
      `,
      hierophant: `
        <path d="M60 22 V112 M44 42 H76 M38 58 H82 M48 74 H72" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
        <circle cx="60" cy="22" r="3" fill="currentColor"/>
        <path d="M28 112 L60 92 L92 112" stroke="currentColor" stroke-width="1" opacity="0.6"/>
        <path d="M30 28 V112 M90 28 V112" stroke="currentColor" stroke-width="0.8" opacity="0.35"/>
      `,
      lovers: `
        <circle cx="46" cy="70" r="18" stroke="currentColor" stroke-width="1.2" fill="rgba(212,175,55,0.06)"/>
        <circle cx="74" cy="70" r="18" stroke="currentColor" stroke-width="1.2" fill="rgba(212,175,55,0.06)"/>
        <path d="M60 22 L63 32 L73 35 L63 38 L60 48 L57 38 L47 35 L57 32 Z" stroke="currentColor" stroke-width="1.05" fill="rgba(212,175,55,0.12)"/>
        <path d="M28 112 H92" stroke="currentColor" stroke-width="0.9" opacity="0.5"/>
      `,
      chariot: `
        <path d="M34 52 H86 L80 96 H40 Z" stroke="currentColor" stroke-width="1.25" fill="rgba(212,175,55,0.07)"/>
        <path d="M30 34 L60 20 L90 34" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round"/>
        <circle cx="38" cy="106" r="9" stroke="currentColor" stroke-width="1.2"/>
        <circle cx="82" cy="106" r="9" stroke="currentColor" stroke-width="1.2"/>
        <path d="M60 62 L63 72 L73 75 L63 78 L60 88 L57 78 L47 75 L57 72 Z" fill="currentColor"/>
      `,
      strength: `
        <path d="M38 38 C38 26 54 26 60 38 C66 26 82 26 82 38 C82 50 66 50 60 38 C54 50 38 50 38 38 Z" stroke="currentColor" stroke-width="1.2" fill="rgba(212,175,55,0.08)"/>
        <circle cx="60" cy="84" r="22" stroke="currentColor" stroke-width="1.15"/>
        <path d="M46 84 C46 74 74 74 74 84 C74 96 60 100 60 100 C60 100 46 96 46 84 Z" stroke="currentColor" stroke-width="1" fill="rgba(212,175,55,0.08)"/>
        <circle cx="60" cy="82" r="2.5" fill="currentColor"/>
      `,
      hermit: `
        <path d="M60 18 L60 34" stroke="currentColor" stroke-width="1" stroke-linecap="round"/>
        <path d="M44 46 L60 28 L76 46 L68 78 H52 Z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" fill="rgba(212,175,55,0.07)"/>
        <path d="M60 44 L62.5 52.5 L71 55 L62.5 57.5 L60 66 L57.5 57.5 L49 55 L57.5 52.5 Z" fill="currentColor"/>
        <path d="M22 114 L48 88 L60 98 L76 80 L98 114 Z" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/>
        <path d="M18 114 H102" stroke="currentColor" stroke-width="0.9" opacity="0.5"/>
      `,
      wheel: `
        <circle cx="60" cy="70" r="34" stroke="currentColor" stroke-width="1.25"/>
        <circle cx="60" cy="70" r="22" stroke="currentColor" stroke-width="0.85" stroke-dasharray="3 3"/>
        <circle cx="60" cy="70" r="7" stroke="currentColor" stroke-width="1.1" fill="rgba(212,175,55,0.16)"/>
        <path d="M60 36 V104 M26 70 H94 M36 46 L84 94 M84 46 L36 94" stroke="currentColor" stroke-width="0.9" opacity="0.7"/>
        <circle cx="60" cy="24" r="2.5" fill="currentColor"/>
      `,
      justice: `
        <path d="M60 26 V108 M44 108 H76 M28 48 H92" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>
        <path d="M34 48 L24 74 H44 Z" stroke="currentColor" stroke-width="1.1" fill="rgba(212,175,55,0.08)"/>
        <path d="M86 48 L76 74 H96 Z" stroke="currentColor" stroke-width="1.1" fill="rgba(212,175,55,0.08)"/>
        <circle cx="60" cy="26" r="4" stroke="currentColor" stroke-width="1.1" fill="currentColor"/>
      `,
      'hanged-man': `
        <path d="M26 30 H94 M60 30 V48" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>
        <path d="M40 50 L80 50 L60 90 Z" stroke="currentColor" stroke-width="1.2" fill="rgba(212,175,55,0.08)"/>
        <circle cx="60" cy="98" r="12" stroke="currentColor" stroke-width="1.15" stroke-dasharray="2 2"/>
        <circle cx="60" cy="98" r="5" fill="currentColor" opacity="0.8"/>
      `,
      death: `
        <path d="M22 86 Q60 66 98 86" stroke="currentColor" stroke-width="1" opacity="0.5"/>
        <path d="M42 84 A18 18 0 0 1 78 84" stroke="currentColor" stroke-width="1.2" fill="rgba(212,175,55,0.12)"/>
        <path d="M60 24 V60 M46 42 H74 M52 54 L60 62 L68 54" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M28 102 Q44 96 60 102 T92 102" stroke="currentColor" stroke-width="0.9" opacity="0.6"/>
        <path d="M36 114 H84" stroke="currentColor" stroke-width="0.8" opacity="0.4"/>
      `,
      temperance: `
        <path d="M34 42 H54 L50 60 H38 Z" stroke="currentColor" stroke-width="1.15" fill="rgba(212,175,55,0.08)"/>
        <path d="M66 76 H86 L82 94 H70 Z" stroke="currentColor" stroke-width="1.15" fill="rgba(212,175,55,0.08)"/>
        <path d="M52 54 Q66 56 72 76" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>
        <circle cx="60" cy="24" r="7" stroke="currentColor" stroke-width="1"/>
        <polygon points="60,100 68,114 52,114" stroke="currentColor" stroke-width="1.05" fill="rgba(212,175,55,0.08)"/>
      `,
      devil: `
        <polygon points="60,102 28,44 92,44" stroke="currentColor" stroke-width="1.2" fill="rgba(212,175,55,0.07)"/>
        <circle cx="60" cy="64" r="10" stroke="currentColor" stroke-width="1.1"/>
        <path d="M40 30 L48 44 M80 30 L72 44" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M38 112 H52 M68 112 H82" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" opacity="0.65"/>
        <circle cx="60" cy="64" r="2.5" fill="currentColor"/>
      `,
      tower: `
        <path d="M42 114 V44 H78 V114" stroke="currentColor" stroke-width="1.25"/>
        <path d="M38 44 L46 30 L60 36 L74 30 L82 44 Z" stroke="currentColor" stroke-width="1.1" fill="rgba(212,175,55,0.08)"/>
        <path d="M84 18 L66 42 L76 46 L54 78" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="52" y="64" width="16" height="22" stroke="currentColor" stroke-width="0.95" opacity="0.7"/>
        <path d="M26 114 H94" stroke="currentColor" stroke-width="1"/>
      `,
      star: `
        <path d="M60 20 L65.5 42.5 L88 48 L65.5 53.5 L60 76 L54.5 53.5 L32 48 L54.5 42.5 Z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" fill="rgba(212,175,55,0.12)"/>
        <circle cx="34" cy="28" r="2" fill="currentColor"/>
        <circle cx="88" cy="26" r="1.8" fill="currentColor"/>
        <circle cx="28" cy="64" r="1.6" fill="currentColor" opacity="0.7"/>
        <circle cx="92" cy="68" r="1.8" fill="currentColor" opacity="0.8"/>
        <path d="M24 96 Q42 88 60 96 T96 96" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/>
        <path d="M30 108 Q45 102 60 108 T90 108" stroke="currentColor" stroke-width="0.9" stroke-linecap="round" opacity="0.65"/>
        <path d="M44 118 Q52 114 60 118 T76 118" stroke="currentColor" stroke-width="0.8" stroke-linecap="round" opacity="0.45"/>
      `,
      moon: `
        <path d="M66 26 A22 22 0 1 0 66 70 A16 16 0 1 1 66 26 Z" stroke="currentColor" stroke-width="1.25" fill="rgba(212,175,55,0.12)"/>
        <circle cx="34" cy="36" r="2" fill="currentColor"/>
        <circle cx="90" cy="40" r="1.6" fill="currentColor" opacity="0.7"/>
        <path d="M22 108 Q44 92 60 102 Q76 112 98 90" stroke="currentColor" stroke-width="1.1" fill="none"/>
        <path d="M26 116 H94" stroke="currentColor" stroke-width="0.9" opacity="0.5"/>
      `,
      sun: `
        <circle cx="60" cy="66" r="20" stroke="currentColor" stroke-width="1.35" fill="rgba(212,175,55,0.14)"/>
        <path d="M60 28 V38 M60 94 V104 M22 66 H32 M88 66 H98 M33 39 L40 46 M80 86 L87 93 M87 39 L80 46 M40 86 L33 93" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
        <circle cx="60" cy="66" r="5" fill="currentColor"/>
        <path d="M28 116 H92" stroke="currentColor" stroke-width="0.8" opacity="0.45"/>
      `,
      judgement: `
        <path d="M60 20 L60 72" stroke="currentColor" stroke-width="1.25"/>
        <path d="M46 66 L60 96 L74 66 Z" stroke="currentColor" stroke-width="1.15" fill="rgba(212,175,55,0.1)"/>
        <path d="M32 34 L60 20 L88 34" stroke="currentColor" stroke-width="1.05" stroke-dasharray="3 3" opacity="0.7"/>
        <circle cx="60" cy="20" r="3" fill="currentColor"/>
        <path d="M24 112 H96" stroke="currentColor" stroke-width="1" opacity="0.6"/>
        <path d="M40 104 Q60 94 80 104" stroke="currentColor" stroke-width="0.9" opacity="0.55"/>
      `,
      world: `
        <ellipse cx="60" cy="70" rx="28" ry="38" stroke="currentColor" stroke-width="1.25" fill="rgba(212,175,55,0.06)"/>
        <ellipse cx="60" cy="70" rx="34" ry="14" transform="rotate(-24 60 70)" stroke="currentColor" stroke-width="0.9" opacity="0.65"/>
        <path d="M60 44 L64 64 L84 70 L64 76 L60 96 L56 76 L36 70 L56 64 Z" stroke="currentColor" stroke-width="1.1" fill="rgba(212,175,55,0.14)"/>
        <circle cx="60" cy="70" r="3.5" fill="currentColor"/>
      `,
      'wands-1': `
        <path d="M60 24 V118" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M60 54 Q42 46 40 34 Q54 34 60 46" stroke="currentColor" stroke-width="1.1" fill="rgba(212,175,55,0.12)"/>
        <path d="M60 72 Q78 64 80 52 Q66 52 60 64" stroke="currentColor" stroke-width="1.1" fill="rgba(212,175,55,0.12)"/>
        <path d="M60 90 Q46 84 44 76 Q56 76 60 85" stroke="currentColor" stroke-width="1" opacity="0.85"/>
        <path d="M46 28 L49 31 M74 28 L71 31 M60 14 V19" stroke="currentColor" stroke-width="1" stroke-linecap="round"/>
        <circle cx="60" cy="24" r="3" fill="currentColor"/>
      `,
      'cups-1': `
        <path d="M36 48 H84 L79 80 C77 92 43 92 41 80 Z" stroke="currentColor" stroke-width="1.3" fill="rgba(212,175,55,0.1)"/>
        <path d="M60 90 V112 M44 112 H76" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>
        <path d="M46 48 Q60 26 74 48" stroke="currentColor" stroke-width="1.05" stroke-dasharray="2 3"/>
        <path d="M60 22 L62.5 29.5 L70 32 L62.5 34.5 L60 42 L57.5 34.5 L50 32 L57.5 29.5 Z" fill="currentColor"/>
      `,
      'swords-1': `
        <path d="M60 22 V96" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M60 18 L66 32 H54 Z" stroke="currentColor" stroke-width="1.1" fill="rgba(212,175,55,0.14)"/>
        <path d="M42 88 H78" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M60 96 V112 M55 112 H65" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M40 44 C40 30 80 30 80 44" stroke="currentColor" stroke-width="1" stroke-dasharray="3 3"/>
        <circle cx="40" cy="44" r="2" fill="currentColor"/>
        <circle cx="80" cy="44" r="2" fill="currentColor"/>
        <path d="M32 62 H46 M74 62 H88" stroke="currentColor" stroke-width="0.9" opacity="0.6"/>
      `,
      'pentacles-1': `
        <circle cx="60" cy="64" r="34" stroke="currentColor" stroke-width="1.4" fill="rgba(212,175,55,0.08)"/>
        <circle cx="60" cy="64" r="26" stroke="currentColor" stroke-width="0.8" stroke-dasharray="2 3" opacity="0.65"/>
        <polygon points="60,40 66,57 84,57 69,68 75,85 60,74 45,85 51,68 36,57 54,57" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round" fill="none"/>
        <path d="M32 110 Q60 98 88 110" stroke="currentColor" stroke-width="1" opacity="0.55"/>
        <circle cx="60" cy="20" r="2" fill="currentColor"/>
      `
    };

    let artwork = bespoke[type];
    if (!artwork && typeof type === 'string') {
      const match = type.match(/^(wands|cups|swords|pentacles)-(\d+|page|knight|queen|king)$/);
      if (match) {
        const [, suit, rank] = match;
        artwork = /^\d+$/.test(rank)
          ? buildMinorPipSVG(suit, Number(rank))
          : buildCourtSVG(suit, rank);
      }
    }

    if (!artwork) artwork = bespoke.star;

    return `
      <svg class="${className}" viewBox="0 0 120 136" fill="none" aria-hidden="true">
        <path d="M12 126 V52 C12 27 33 8 60 8 C87 8 108 27 108 52 V126 Z" stroke="currentColor" stroke-width="0.9" opacity="0.45"/>
        ${artwork}
      </svg>
    `;
  }

  // ---------- Utility ----------
  function shuffle(list) {
    const arr = [...list];
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function escapeHTML(str) {
    return String(str).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[ch]));
  }

  // ---------- Header, Mobile Drawer & Multi-View Router ----------
  const header = document.getElementById('site-header');
  const navToggle = document.getElementById('nav-toggle');
  const mobileDrawer = document.getElementById('mobile-drawer');
  const viewSections = document.querySelectorAll('main section[data-view]');
  const viewLinks = document.querySelectorAll('[data-view-link]');
  const backToTopBtn = document.getElementById('back-to-top');

  let currentView = 'home';

  function setDrawerOpen(isOpen) {
    if (!navToggle || !mobileDrawer) return;
    navToggle.setAttribute('aria-expanded', String(isOpen));
    navToggle.setAttribute('aria-label', isOpen ? '關閉導覽選單' : '開啟導覽選單');
    mobileDrawer.classList.toggle('is-open', isOpen);
    mobileDrawer.setAttribute('aria-hidden', String(!isOpen));
  }

  function resolveViewFromHash(hashValue) {
    const raw = String(hashValue || '').replace(/^#/, '').trim().toLowerCase();
    if (VALID_VIEWS.includes(raw)) return raw;
    if (raw === 'hero' || raw === 'top') return 'home';
    return 'home';
  }

  function revealViewItems(section) {
    if (!section) return;
    section.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
  }

  function switchView(viewName, { updateHash = true, scrollToTop = true } = {}) {
    const nextView = VALID_VIEWS.includes(viewName) ? viewName : 'home';
    currentView = nextView;

    // Close lightbox if switching views
    if (lightbox && !lightbox.hidden) {
      closeLightbox();
    }

    viewSections.forEach((sec) => {
      const isTarget = sec.getAttribute('data-view') === nextView;
      sec.hidden = !isTarget;
      sec.classList.toggle('is-active-view', isTarget);
      if (isTarget) {
        revealViewItems(sec);
      }
    });

    // Update active state on both desktop & mobile nav links
    document.querySelectorAll('.nav-link, .mobile-nav-link').forEach((link) => {
      const isActive = link.getAttribute('data-view-link') === nextView;
      link.classList.toggle('is-active', isActive);
      if (isActive) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });

    // Always close mobile drawer on navigation
    setDrawerOpen(false);

    if (updateHash) {
      const targetHash = `#${nextView}`;
      if (window.location.hash !== targetHash) {
        history.pushState(null, '', targetHash);
      }
    }

    if (scrollToTop) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }

  // Bind all view-switching links (header nav, mobile drawer, hero CTA, brand, footer)
  viewLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      const targetView = link.getAttribute('data-view-link');
      if (!targetView) return;
      event.preventDefault();
      switchView(targetView, { updateHash: true, scrollToTop: true });
    });
  });

  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  window.addEventListener('hashchange', () => {
    const viewFromHash = resolveViewFromHash(window.location.hash);
    if (viewFromHash !== currentView) {
      switchView(viewFromHash, { updateHash: false, scrollToTop: true });
    }
  });

  if (navToggle && mobileDrawer) {
    navToggle.addEventListener('click', () => {
      const expanded = navToggle.getAttribute('aria-expanded') === 'true';
      setDrawerOpen(!expanded);
    });

    document.addEventListener('click', (event) => {
      const isOpen = navToggle.getAttribute('aria-expanded') === 'true';
      if (!isOpen) return;
      if (header && !header.contains(event.target)) {
        setDrawerOpen(false);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
        setDrawerOpen(false);
        navToggle.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 768) setDrawerOpen(false);
    });
  }

  window.addEventListener('scroll', () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 24);
  }, { passive: true });

  // ---------- 3. Daily 3-Card Draw (draws 3 distinct cards from all 78) ----------
  const drawGrid = document.getElementById('draw-grid');
  const drawStatus = document.getElementById('draw-status');
  const revealAllBtn = document.getElementById('reveal-all-btn');
  const redrawBtn = document.getElementById('redraw-btn');

  let drawnCards = [];
  let flippedStates = [false, false, false];
  let reversedStates = [false, false, false];
  let isRedrawing = false;

  function updateDrawStatus() {
    if (!drawStatus) return;
    const count = flippedStates.filter(Boolean).length;
    if (count === 0) {
      drawStatus.textContent = '已翻開 0 / 3 張牌卡 — 點擊牌背展開訊息';
    } else if (count < 3) {
      drawStatus.textContent = `已翻開 ${count} / 3 張牌卡 — 可繼續點擊其餘牌背`;
    } else {
      drawStatus.textContent = '已翻開全部 3 張牌卡 — 帶走最有共鳴的那句提醒吧';
    }
    if (revealAllBtn) {
      revealAllBtn.disabled = count === 3;
      revealAllBtn.style.opacity = count === 3 ? '0.45' : '1';
      revealAllBtn.style.cursor = count === 3 ? 'default' : 'pointer';
    }
  }

  function renderDrawDeck() {
    if (!drawGrid) return;
    drawnCards = shuffle(CARDS).slice(0, 3);
    flippedStates = [false, false, false];
reversedStates = [0, 1, 2].map(() => Math.random() < 0.5);
  drawGrid.innerHTML = drawnCards.map((card, index) => {
  const isReversed = Boolean(reversedStates[index]);
  const posLabel = isReversed ? '逆位' : '正位';
  return `
      <div class="draw-slot">
        <span class="slot-label">${SLOT_LABELS[index]}</span>
        <button
          type="button"
        class="flip-card${reversedStates[index] ? ' is-reversed' : ''}"
          data-slot-index="${index}"
          aria-pressed="false"
          aria-label="翻開第 ${index + 1} 張牌卡（${SLOT_LABELS[index]}）"
        >
          <span class="flip-card-inner">
            <span class="flip-face flip-back">
              ${getCardBackSVG()}
              <span class="card-back-hint">點擊翻開牌卡</span>
            </span>
            <span class="flip-face flip-front">
              <div class="draw-card-top">
                <span class="draw-numeral">${escapeHTML(card.numeral)}</span>
                <span class="badge-upright">${posLabel}・${escapeHTML(card.dailyTag)}</span>
              </div>
             <div class="draw-emblem-wrap" style="${isReversed ? 'transform: rotate(180deg);' : ''}">
                ${getEmblemSVG(card.emblem, 'tarot-emblem')}
              </div>
              <h3 class="draw-card-title">${escapeHTML(card.nameZh)}</h3>
              <p class="draw-card-en">${escapeHTML(card.nameEn)}</p>
              <div class="keyword-row">
                ${card.keywords.map((kw) => `<span class="keyword-tag">${escapeHTML(kw)}</span>`).join('')}
              </div>
              <div class="draw-advice-box">
                <strong>今日小建議</strong>
                <p>${escapeHTML(card.dailyAdvice)}</p>
              </div>
            </span>
          </span>
        </button>
        <button
          type="button"
          class="slot-detail-btn"
          data-open-card="${escapeHTML(card.id)}"
          aria-label="查看「${escapeHTML(card.nameZh)}」完整牌義"
        >
          查看完整牌義 →
        </button>
      </div>
    `;
}).join('');

    drawGrid.querySelectorAll('.flip-card').forEach((cardBtn) => {
      cardBtn.addEventListener('click', () => {
        const idx = Number(cardBtn.getAttribute('data-slot-index'));
        if (flippedStates[idx]) {
          openLightboxById(drawnCards[idx].id, CARDS.map((c) => c.id), cardBtn);
          return;
        }
        flipSlot(idx);
      });
    });

    drawGrid.querySelectorAll('.slot-detail-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cardId = btn.getAttribute('data-open-card');
        openLightboxById(cardId, CARDS.map((c) => c.id), btn);
      });
    });

    updateDrawStatus();
  }

 function isMajorArcana(card) {
  if (!card) return false;
  const arcana = String(card.arcana || card.suit || card.category || card.type || '').toLowerCase();
  return (
    card.isMajor === true ||
    arcana === 'major' ||
    arcana === 'major-arcana' ||
    arcana.includes('大阿爾克那') ||
    arcana.includes('大牌')
  );
}

function flipSlot(index) {
  if (!drawGrid || flippedStates[index]) return;
  flippedStates[index] = true;
  const cardBtn = drawGrid.querySelector(`.flip-card[data-slot-index="${index}"]`);
  const slot = cardBtn ? cardBtn.closest('.draw-slot') : null;
  const detailBtn = slot ? slot.querySelector('.slot-detail-btn') : null;
  const card = drawnCards[index];
  const isReversed = Boolean(reversedStates[index]);

  if (cardBtn) {
    cardBtn.classList.add('is-flipped');
    cardBtn.classList.toggle('is-major', isMajorArcana(card));
    cardBtn.classList.toggle('is-reversed', isReversed);

    const badge = cardBtn.querySelector('.badge-upright');
    if (badge) {
      badge.textContent = isReversed ? '逆位' : '正位';
    }

    const adviceText = cardBtn.querySelector('.draw-advice-box p');
    if (adviceText) {
      const reversedMeaning =
        card.reversedAdvice ||
        card.reversedMeaning ||
        card.reversed ||
        '逆位提醒：放慢腳步，檢視是否有過度用力、逃避或卡住的地方，先調整節奏再行動。';
      const uprightMeaning = card.advice || card.uprightAdvice || card.meaning || '';
      adviceText.textContent = isReversed ? reversedMeaning : uprightMeaning;
    }

    const posLabel = isReversed ? '逆位' : '正位';
    cardBtn.setAttribute('aria-pressed', 'true');
    cardBtn.setAttribute('aria-label', `${card.nameZh}，${posLabel}關鍵字：${card.keywords.join('、')}。點擊可開啟完整牌義`);
  }
  if (detailBtn) {
    detailBtn.classList.add('is-visible');
  }
  updateDrawStatus();
}
  if (revealAllBtn) {
    revealAllBtn.addEventListener('click', () => {
      [0, 1, 2].forEach((idx, step) => {
        setTimeout(() => flipSlot(idx), step * 140);
      });
    });
  }

  if (redrawBtn) {
    redrawBtn.addEventListener('click', () => {
      if (isRedrawing || !drawGrid) return;
      const anyFlipped = flippedStates.some(Boolean);
      if (!anyFlipped) {
        renderDrawDeck();
        return;
      }
      isRedrawing = true;
      drawGrid.querySelectorAll('.flip-card').forEach((btn) => {
        btn.classList.remove('is-flipped', 'is-major', 'is-reversed');
        btn.setAttribute('aria-pressed', 'false');
      });
      drawGrid.querySelectorAll('.slot-detail-btn').forEach((btn) => {
        btn.classList.remove('is-visible');
      });
      setTimeout(() => {
        renderDrawDeck();
        isRedrawing = false;
      }, 480);
    });
  }

  renderDrawDeck();

  // ---------- 4. 78-Card Tarot Archive: Filter, Search & Pagination ----------
  const filterGroup = document.getElementById('filter-group');
  const archiveSearch = document.getElementById('archive-search');
  const archiveGrid = document.getElementById('archive-grid');
  const archivePagination = document.getElementById('archive-pagination');
  const archiveCount = document.getElementById('archive-count');
  const archiveEmpty = document.getElementById('archive-empty');
  const resetFilterBtn = document.getElementById('reset-filter-btn');

  let activeCategory = 'all';
  let searchTerm = '';
  let currentPage = 1;
  let filteredCards = [...CARDS];

  function renderFilterButtons() {
    if (!filterGroup) return;
    filterGroup.innerHTML = CATEGORIES.map((cat) => {
      const count = cat.id === 'all'
        ? CARDS.length
        : CARDS.filter((c) => c.category === cat.id).length;
      const isActive = cat.id === activeCategory;
      return `
        <button
          type="button"
          role="tab"
          aria-selected="${isActive}"
          class="filter-btn ${isActive ? 'is-active' : ''}"
          data-category="${escapeHTML(cat.id)}"
        >
          ${escapeHTML(cat.label)} (${count})
        </button>
      `;
    }).join('');

    filterGroup.querySelectorAll('.filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.getAttribute('data-category') || 'all';
        currentPage = 1;
        filterGroup.querySelectorAll('.filter-btn').forEach((b) => {
          const selected = b === btn;
          b.classList.toggle('is-active', selected);
          b.setAttribute('aria-selected', String(selected));
        });
        renderArchive();
      });
    });
  }

  function buildPageNumbers(current, total) {
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    const pages = new Set([1, total, current, current - 1, current + 1]);
    if (current <= 3) {
      pages.add(2);
      pages.add(3);
      pages.add(4);
    }
    if (current >= total - 2) {
      pages.add(total - 1);
      pages.add(total - 2);
      pages.add(total - 3);
    }
    const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
    const result = [];
    for (let i = 0; i < sorted.length; i += 1) {
      if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
        result.push('...');
      }
      result.push(sorted[i]);
    }
    return result;
  }

  function renderPagination(totalPages) {
    if (!archivePagination) return;
    if (totalPages <= 1) {
      archivePagination.hidden = true;
      archivePagination.innerHTML = '';
      return;
    }

    archivePagination.hidden = false;
    const pageItems = buildPageNumbers(currentPage, totalPages);

    const prevBtn = `<button type="button" class="pagination-btn" data-page="${currentPage - 1}" ${currentPage === 1 ? 'disabled' : ''} aria-label="上一頁">← 上一頁</button>`;
    const nextBtn = `<button type="button" class="pagination-btn" data-page="${currentPage + 1}" ${currentPage === totalPages ? 'disabled' : ''} aria-label="下一頁">下一頁 →</button>`;
    const nums = pageItems.map((item) => {
      if (item === '...') {
        return `<span class="pagination-ellipsis" aria-hidden="true">…</span>`;
      }
      const isCurrent = item === currentPage;
      return `<button type="button" class="pagination-btn ${isCurrent ? 'is-active' : ''}" data-page="${item}" ${isCurrent ? 'aria-current="page"' : ''} aria-label="第 ${item} 頁">${item}</button>`;
    }).join('');

    archivePagination.innerHTML = prevBtn + nums + nextBtn;

    archivePagination.querySelectorAll('.pagination-btn[data-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        const targetPage = Number(btn.getAttribute('data-page'));
        if (!Number.isFinite(targetPage) || targetPage === currentPage) return;
        currentPage = targetPage;
        renderArchive();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
  }

  function renderArchive() {
    if (!archiveGrid) return;
    const query = searchTerm.trim().toLowerCase();

    filteredCards = CARDS.filter((card) => {
      const matchesCat = activeCategory === 'all' || card.category === activeCategory;
      if (!matchesCat) return false;
      if (!query) return true;
      const haystack = [
        card.numeral,
        card.nameZh,
        card.nameEn,
        card.categoryLabel,
        card.element,
        card.astrology,
        card.dailyTag,
        ...card.keywords
      ].join(' ').toLowerCase();
      return haystack.includes(query);
    });

    const total = filteredCards.length;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    if (total === 0) {
      if (archiveCount) archiveCount.textContent = '目前顯示 0 張牌卡';
      archiveGrid.innerHTML = '';
      if (archiveEmpty) archiveEmpty.hidden = false;
      renderPagination(0);
      return;
    }

    const startIdx = (currentPage - 1) * PAGE_SIZE;
    const endIdx = Math.min(startIdx + PAGE_SIZE, total);
    const pageCards = filteredCards.slice(startIdx, endIdx);

    if (archiveCount) {
      archiveCount.textContent = `目前顯示第 ${startIdx + 1}–${endIdx} 張（共 ${total} 張牌卡・第 ${currentPage} / ${totalPages} 頁）`;
    }

    if (archiveEmpty) archiveEmpty.hidden = true;
    const listIds = filteredCards.map((c) => c.id);

    archiveGrid.innerHTML = pageCards.map((card) => `
      <button
        type="button"
        class="tarot-card"
        data-card-id="${escapeHTML(card.id)}"
        aria-label="查看 ${escapeHTML(card.nameZh)}（${escapeHTML(card.nameEn)}）完整牌義"
      >
        <span class="tarot-card-frame">
          <span class="tarot-numeral-corner">${escapeHTML(card.numeral)}</span>
          ${getEmblemSVG(card.emblem, 'tarot-emblem')}
        </span>
        <span class="tarot-suit-meta">
          <span>${escapeHTML(card.categoryLabel)}</span>
          <span>${escapeHTML(card.element)}元素</span>
        </span>
        <h3 class="tarot-card-name">${escapeHTML(card.nameZh)}</h3>
        <span class="tarot-card-en">${escapeHTML(card.nameEn)}</span>
        <span class="tarot-keywords">
          ${card.keywords.map((kw) => `<span class="tarot-kw">${escapeHTML(kw)}</span>`).join('')}
        </span>
        <span class="tarot-readmore">展開完整解讀 <span aria-hidden="true">→</span></span>
      </button>
    `).join('');

    archiveGrid.querySelectorAll('.tarot-card').forEach((cardBtn) => {
      cardBtn.addEventListener('click', () => {
        const cardId = cardBtn.getAttribute('data-card-id');
        openLightboxById(cardId, listIds, cardBtn);
      });
    });

    renderPagination(totalPages);
  }

  if (archiveSearch) {
    archiveSearch.addEventListener('input', (event) => {
      searchTerm = event.target.value;
      currentPage = 1;
      renderArchive();
    });
  }

  if (resetFilterBtn) {
    resetFilterBtn.addEventListener('click', () => {
      activeCategory = 'all';
      searchTerm = '';
      currentPage = 1;
      if (archiveSearch) archiveSearch.value = '';
      renderFilterButtons();
      renderArchive();
    });
  }

  renderFilterButtons();
  renderArchive();

  // ---------- Lightbox Modal ----------
  const lightbox = document.getElementById('card-lightbox');
  const lightboxContent = document.getElementById('lightbox-content');
  const lightboxClose = document.getElementById('lightbox-close');
  const lightboxPrev = document.getElementById('lightbox-prev');
  const lightboxNext = document.getElementById('lightbox-next');
  const lightboxPosition = document.getElementById('lightbox-position');

  let lightboxIds = CARDS.map((c) => c.id);
  let lightboxIndex = 0;
  let lastTriggerEl = null;

  function renderLightboxCard() {
    if (!lightboxContent || !lightboxIds.length) return;
    const cardId = lightboxIds[lightboxIndex];
    const card = CARDS.find((c) => c.id === cardId);
    if (!card) return;

    lightboxContent.innerHTML = `
      <div class="lb-grid">
        <div class="lb-visual">
          ${getEmblemSVG(card.emblem, 'lb-emblem')}
          <span class="lb-numeral">${escapeHTML(card.numeral)}</span>
          <span class="lb-astro">${escapeHTML(card.astrology)}</span>
        </div>
        <div class="lb-details">
          <div class="lb-meta">
            <span class="lb-pill">${escapeHTML(card.categoryLabel)}</span>
            <span class="lb-pill">${escapeHTML(card.element)}元素</span>
          </div>
          <h3 class="lb-title" id="lightbox-title">${escapeHTML(card.nameZh)}</h3>
          <p class="lb-title-en">${escapeHTML(card.nameEn)}</p>
          <div class="lb-keywords">
            ${card.keywords.map((kw) => `<span class="keyword-tag">${escapeHTML(kw)}</span>`).join('')}
          </div>
          <div class="lb-section">
            <h4>現代白話牌義</h4>
            <p>${escapeHTML(card.meaning)}</p>
          </div>
          <div class="lb-section">
            <h4>逆位溫和提醒</h4>
            <p>${escapeHTML(card.reversedNote)}</p>
          </div>
          <div class="lb-callout">
            <h4>自我對話提問</h4>
            <p>「${escapeHTML(card.reflection)}」</p>
          </div>
          <div class="lb-callout">
            <h4>今日小練習</h4>
            <p>${escapeHTML(card.actionTip)}</p>
          </div>
        </div>
      </div>
    `;

    if (lightboxPosition) {
      lightboxPosition.textContent = `${lightboxIndex + 1} / ${lightboxIds.length}`;
    }
    if (lightboxPrev && lightboxNext) {
      const single = lightboxIds.length <= 1;
      lightboxPrev.disabled = single;
      lightboxNext.disabled = single;
      lightboxPrev.style.opacity = single ? '0.4' : '1';
      lightboxNext.style.opacity = single ? '0.4' : '1';
    }
  }

  function openLightboxById(cardId, idList, triggerEl) {
    if (!lightbox) return;
    lightboxIds = Array.isArray(idList) && idList.length ? idList : CARDS.map((c) => c.id);
    const idx = lightboxIds.indexOf(cardId);
    lightboxIndex = idx >= 0 ? idx : 0;
    lastTriggerEl = triggerEl || document.activeElement;

    renderLightboxCard();
    lightbox.hidden = false;
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');

    requestAnimationFrame(() => {
      lightbox.classList.add('is-open');
      if (lightboxClose) lightboxClose.focus();
    });
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');

    setTimeout(() => {
      lightbox.hidden = true;
      if (lastTriggerEl && typeof lastTriggerEl.focus === 'function' && document.body.contains(lastTriggerEl)) {
        lastTriggerEl.focus();
      }
    }, 260);
  }

  function stepLightbox(delta) {
    if (lightboxIds.length <= 1) return;
    lightboxIndex = (lightboxIndex + delta + lightboxIds.length) % lightboxIds.length;
    renderLightboxCard();
    if (lightboxContent) lightboxContent.scrollTop = 0;
  }

  if (lightbox) {
    lightbox.querySelectorAll('[data-close-lightbox]').forEach((el) => {
      el.addEventListener('click', closeLightbox);
    });
  }
  if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
  if (lightboxPrev) lightboxPrev.addEventListener('click', () => stepLightbox(-1));
  if (lightboxNext) lightboxNext.addEventListener('click', () => stepLightbox(1));

  document.addEventListener('keydown', (event) => {
    if (!lightbox || lightbox.hidden) return;
    if (event.key === 'Escape') {
      closeLightbox();
    } else if (event.key === 'ArrowLeft') {
      stepLightbox(-1);
    } else if (event.key === 'ArrowRight') {
      stepLightbox(1);
    }
  });

  // ---------- 5. FAQ Accordion ----------
  const accordionTriggers = document.querySelectorAll('.accordion-trigger');
  accordionTriggers.forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const panelId = trigger.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      const isExpanded = trigger.getAttribute('aria-expanded') === 'true';

      trigger.setAttribute('aria-expanded', String(!isExpanded));
      if (panel) {
        panel.classList.toggle('is-open', !isExpanded);
      }
    });
  });

  // ---------- 6. Contact Form Real-time Validation ----------
  const contactForm = document.getElementById('contact-form');
  const formSuccess = document.getElementById('form-success');
  const successDetail = document.getElementById('success-detail');
  const sendAnotherBtn = document.getElementById('send-another-btn');
  const formSummary = document.getElementById('form-summary');
  const charCounter = document.getElementById('char-counter');

  if (contactForm) {
    const fields = {
      name: {
        el: document.getElementById('sender-name'),
        err: document.getElementById('name-error'),
        touched: false,
        validate(value) {
          const v = value.trim();
          if (!v) return '請填寫你的暱稱或稱呼。';
          if (v.length < 2) return '暱稱請至少輸入 2 個字元。';
          if (v.length > 30) return '暱稱請勿超過 30 個字元。';
          return '';
        }
      },
      email: {
        el: document.getElementById('sender-email'),
        err: document.getElementById('email-error'),
        touched: false,
        validate(value) {
          const v = value.trim();
          if (!v) return '請填寫電子信箱以便辨識來信。';
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
          if (!emailRegex.test(v)) return '電子信箱格式似乎不太正確，請檢查是否有遺漏 @ 或網域名稱。';
          return '';
        }
      },
      topic: {
        el: document.getElementById('feedback-topic'),
        err: document.getElementById('topic-error'),
        touched: false,
        validate(value) {
          if (!value) return '請選擇一個回饋類型。';
          return '';
        }
      },
      message: {
        el: document.getElementById('sender-message'),
        err: document.getElementById('message-error'),
        touched: false,
        validate(value) {
          const v = value.trim();
          if (!v) return '請輸入你想分享的訊息內容。';
          if (v.length < 10) return `訊息內容請至少輸入 10 個字（目前 ${v.length} 字）。`;
          return '';
        }
      }
    };

    function applyFieldState(field) {
      if (!field.el || !field.err) return true;
      const msg = field.validate(field.el.value);
      const wrapper = field.el.closest('.form-field');
      field.err.textContent = msg;
      field.el.setAttribute('aria-invalid', String(Boolean(msg)));
      if (wrapper) {
        wrapper.classList.toggle('is-invalid', Boolean(msg));
        wrapper.classList.toggle('is-valid', !msg && field.el.value.trim().length > 0);
      }
      return !msg;
    }

    Object.values(fields).forEach((field) => {
      if (!field.el) return;
      const eventName = field.el.tagName === 'SELECT' ? 'change' : 'input';

      field.el.addEventListener('blur', () => {
        field.touched = true;
        applyFieldState(field);
      });

      field.el.addEventListener(eventName, () => {
        if (field.el.id === 'sender-message' && charCounter) {
          charCounter.textContent = `${field.el.value.length} / 400`;
        }
        if (field.touched) {
          applyFieldState(field);
        }
        if (formSummary) formSummary.textContent = '';
      });
    });

    contactForm.addEventListener('submit', (event) => {
      event.preventDefault();
      let firstInvalid = null;
      let allValid = true;

      Object.values(fields).forEach((field) => {
        field.touched = true;
        const ok = applyFieldState(field);
        if (!ok) {
          allValid = false;
          if (!firstInvalid && field.el) firstInvalid = field.el;
        }
      });

      if (!allValid) {
        if (formSummary) {
          formSummary.textContent = '還有欄位需要修正，請確認上方的提示訊息後再送出。';
        }
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const senderName = fields.name.el.value.trim();
      const topic = fields.topic.el.value;

      if (successDetail) {
        successDetail.textContent = `親愛的 ${senderName}，我們已收到你關於「${topic}」的回饋訊息。願今晚的星光陪你度過輕鬆自在的時光。`;
      }

      contactForm.hidden = true;
      if (formSuccess) {
        formSuccess.hidden = false;
        formSuccess.focus();
      }
    });

    if (sendAnotherBtn) {
      sendAnotherBtn.addEventListener('click', () => {
        contactForm.reset();
        if (charCounter) charCounter.textContent = '0 / 400';
        if (formSummary) formSummary.textContent = '';

        Object.values(fields).forEach((field) => {
          field.touched = false;
          if (field.err) field.err.textContent = '';
          if (field.el) {
            field.el.setAttribute('aria-invalid', 'false');
            const wrapper = field.el.closest('.form-field');
            if (wrapper) {
              wrapper.classList.remove('is-invalid', 'is-valid');
            }
          }
        });

        if (formSuccess) formSuccess.hidden = true;
        contactForm.hidden = false;
        if (fields.name.el) fields.name.el.focus();
      });
    }
  }

  // ---------- Initialize initial view from URL hash ----------
  switchView(resolveViewFromHash(window.location.hash), { updateHash: false, scrollToTop: false });
})();
