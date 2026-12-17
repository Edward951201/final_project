(() => {
  'use strict';

  const MAX_COLORS = 6;
  const MIN_COLORS = 2;
  const MAX_HISTORY = 50;

  const DEFAULT_PALETTE = [
    { hex: '#EAE5DA', locked: false, ratio: 60 },
    { hex: '#405B50', locked: false, ratio: 30 },
    { hex: '#BF9163', locked: false, ratio: 10 },
  ];

  const DEVICE_SIZES = {
    desktop: { width: 1280, height: 760, label: '電腦' },
    tablet: { width: 768, height: 860, label: '平板' },
    mobile: { width: 375, height: 740, label: '手機' },
  };

  const SCHEME_LABELS = {
    random: '隨機配色',
    mono: '單色配色',
    analogous: '類似色',
    complement: '互補色',
    split: '分裂互補色',
    triad: '三角色',
    square: '四方配色',
    rectangle: '矩形配色',
  };

  const ROLE_GROUPS = [
    {
      title: '背景與區塊',
      items: [
        { key: 'bg', label: '頁面背景' },
        { key: 'surface', label: '卡片表面' },
        { key: 'border', label: '邊框分隔' },
      ],
    },
    {
      title: '文字與品牌',
      items: [
        { key: 'text', label: '主要文字' },
        { key: 'muted', label: '次要文字' },
        { key: 'primary', label: '品牌主色' },
        { key: 'accent', label: '強調按鈕' },
        { key: 'accentText', label: '按鈕文字' },
      ],
    },
  ];

  const CONTRAST_PAIRS = [
    { fg: 'text', bg: 'bg', label: '主要文字 / 頁面背景', minAA: 4.5 },
    { fg: 'muted', bg: 'bg', label: '次要文字 / 頁面背景', minAA: 4.5 },
    { fg: 'accentText', bg: 'accent', label: '按鈕文字 / 強調按鈕', minAA: 4.5 },
    { fg: 'primary', bg: 'bg', label: '品牌主色 / 頁面背景', minAA: 3.0 },
  ];

  const LEARN_TOPICS = {
    hue: {
      category: '色彩基礎',
      title: '色相 Hue（0°–360°）',
      desc: '色相決定顏色的基本相貌，在色環上以角度表示：0° 為正紅、60° 黃、120° 綠、180° 青、240° 藍、300° 洋紅。拖動色圈指針可觀察不同角度的色相變化。',
      defaultHue: 155,
      mode: 'hue',
    },
    saturation: {
      category: '色彩基礎',
      title: '飽和度 Saturation（0%–100%）',
      desc: '色環圓心代表 0%（無彩色灰階），越往外緣移動色彩越純粹鮮豔（100%）。降低飽和度能讓畫面更柔和耐看。',
      defaultHue: 28,
      mode: 'saturation',
      extraLabel: '飽和度半徑',
      extraDefault: 72,
    },
    lightness: {
      category: '色彩基礎',
      title: '明度 Lightness（0%–100%）',
      desc: '明度控制顏色的明暗程度：0% 為純黑、50% 為該色相最純正的亮度、100% 為純白。同一色相透過明度變化即可建立視覺層次。',
      defaultHue: 210,
      mode: 'lightness',
      extraLabel: '明度層次',
      extraDefault: 52,
    },
    hex: {
      category: '色彩模型',
      title: 'HEX 十六進位色碼',
      desc: 'HEX 以 #RRGGBB 六位十六進位數字表示紅、綠、藍強度（00 代表 0，FF 代表 255），是網頁 CSS 最常用的色碼格式。',
      defaultHue: 155,
      mode: 'model-hex',
    },
    rgb: {
      category: '色彩模型',
      title: 'RGB 三原色光模型',
      desc: '色環上的 0°（紅）、120°（綠）、240°（藍）構成螢幕顯示的三原色光，透過 0–255 數值疊加出各種色彩。',
      defaultHue: 0,
      mode: 'model-rgb',
    },
    hsl: {
      category: '色彩模型',
      title: 'HSL 直覺色彩模型',
      desc: 'HSL 對應色環的三個維度：H 為圓周角度（0–359°）、S 為離圓心的距離（0–100%）、L 為明暗程度（0–100%），最適合設計師微調配色。',
      defaultHue: 155,
      mode: 'model-hsl',
    },
    mono: {
      category: '色環與配色理論',
      title: '單色配色 Monochromatic',
      desc: '鎖定色環上的同一個色相角度，僅調整明度（L）與飽和度（S），能創造高度統一、極具專業質感的視覺風格。',
      defaultHue: 155,
      mode: 'scheme',
      scheme: 'mono',
    },
    analogous: {
      category: '色環與配色理論',
      title: '類似色 Analogous（±30°）',
      desc: '選取色環上相鄰的色相（基準色與左右各 30°），色彩過渡自然和諧，常見於自然主題與舒適閱讀介面。',
      defaultHue: 140,
      mode: 'scheme',
      scheme: 'analogous',
    },
    complement: {
      category: '色環與配色理論',
      title: '互補色 Complementary（180°）',
      desc: '連接色環正對面相隔 180° 的兩個色相，冷暖或明暗對比最強烈，適合用來突顯行動呼籲按鈕（CTA）。',
      defaultHue: 205,
      mode: 'scheme',
      scheme: 'complement',
    },
    split: {
      category: '色環與配色理論',
      title: '分裂互補色 Split-Complementary',
      desc: '保留基準色，並選取其互補色兩側（150° 與 210°）的顏色，既保有鮮明對比，又比直接互補色更柔和易控。',
      defaultHue: 32,
      mode: 'scheme',
      scheme: 'split',
    },
    triad: {
      category: '色環與配色理論',
      title: '三角色 Triadic（120° 等距）',
      desc: '在色環上以 120° 為間隔取出三個色相，形成正三角形，色彩豐富且視覺張力均衡。',
      defaultHue: 155,
      mode: 'scheme',
      scheme: 'triad',
    },
    square: {
      category: '色環與配色理論',
      title: '四方配色 Square（90° 等距）',
      desc: '四個色相在色環上以 90° 平均分布形成正方形，包含兩組互補色，建議讓其中一色為主色、其餘作為點綴。',
      defaultHue: 15,
      mode: 'scheme',
      scheme: 'square',
    },
    rectangle: {
      category: '色環與配色理論',
      title: '矩形配色 Rectangle（0°/60°/180°/240°）',
      desc: '由兩組相距 60° 的互補色組成矩形，兼顧冷暖平衡與層次變化，適合資訊較豐富的品牌網站。',
      defaultHue: 210,
      mode: 'scheme',
      scheme: 'rectangle',
    },
    ratio: {
      category: '比例與網頁應用',
      title: '60–30–10 黃金比例法則',
      desc: '將色環依視覺面積分配為 60% 主背景色、30% 輔助結構色、10% 強調焦點色，避免畫面色彩互相搶戲。',
      defaultHue: 155,
      mode: 'ratio',
    },
    roles: {
      category: '比例與網頁應用',
      title: '主色、輔助色與強調色定位',
      desc: '主色通常位於高明度低飽和區域（保護眼睛）；輔助色取中明度建立卡片與導覽；強調色取高飽和度吸引點擊。',
      defaultHue: 155,
      mode: 'roles',
    },
    'warm-cool': {
      category: '比例與網頁應用',
      title: '冷暖色系分布',
      desc: '色環右側與上方（紅、橙、黃）屬於暖色系，傳遞熱情與活力；左側與下方（綠、青、藍）屬於冷色系，傳遞沉穩與科技感。',
      defaultHue: 24,
      mode: 'warm-cool',
    },
    readability: {
      category: '比例與網頁應用',
      title: '文字與背景閱讀性（WCAG 對比度）',
      desc: '網頁內文與背景的亮度對比度建議至少達到 4.5 : 1（AA 標準），確保在各種螢幕與光線下都能清晰閱讀。',
      defaultHue: 155,
      mode: 'readability',
      extraLabel: '背景明度',
      extraDefault: 92,
    },
  };

  // ---------- 色彩轉換與計算工具 ----------
  const clamp = (val, min, max) => Math.min(max, Math.max(min, val));

  function normalizeHex(input) {
    if (typeof input !== 'string') return null;
    let raw = input.trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(raw)) {
      raw = raw.split('').map((c) => c + c).join('');
    }
    if (!/^[0-9a-fA-F]{6}$/.test(raw)) return null;
    return `#${raw.toUpperCase()}`;
  }

  function hexToRgb(hex) {
    const norm = normalizeHex(hex);
    if (!norm) return null;
    const num = parseInt(norm.slice(1), 16);
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255,
    };
  }

  function rgbToHex(r, g, b) {
    const toHex = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
  }

  function isTransparentColor(val) {
    if (!val) return false;
    const s = String(val).trim().toLowerCase();
    if (s === 'transparent') return true;
    const m = s.match(/^rgba?\(\s*[\d.]+[,\s]+[\d.]+[,\s]+[\d.]+(?:\s*[,/]\s*([\d.]+)(%?))?\s*\)$/);
    if (!m || m[1] === undefined) return false;
    return parseFloat(m[1]) === 0;
  }

  function rgbStringToHex(rgbStr) {
    if (!rgbStr || isTransparentColor(rgbStr)) return null;
    const m = String(rgbStr)
      .trim()
      .match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+)%?)?\s*\)$/i);
    if (!m) return null;
    if (m[4] !== undefined && parseFloat(m[4]) === 0) return null;
    return rgbToHex(Number(m[1]), Number(m[2]), Number(m[3]));
  }

  function rgbToHsl(r, g, b) {
    const rn = clamp(r, 0, 255) / 255;
    const gn = clamp(g, 0, 255) / 255;
    const bn = clamp(b, 0, 255) / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    let h = 0;
    let s = 0;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case rn:
          h = (gn - bn) / d + (gn < bn ? 6 : 0);
          break;
        case gn:
          h = (bn - rn) / d + 2;
          break;
        case bn:
          h = (rn - gn) / d + 4;
          break;
      }
      h *= 60;
    }

    return {
      h: Math.round(h) % 360,
      s: Math.round(s * 100),
      l: Math.round(l * 100),
    };
  }

  function hslToRgb(h, s, l) {
    const hn = (((h % 360) + 360) % 360) / 360;
    const sn = clamp(s, 0, 100) / 100;
    const ln = clamp(l, 0, 100) / 100;

    if (sn === 0) {
      const v = Math.round(ln * 255);
      return { r: v, g: v, b: v };
    }

    const hue2rgb = (p, q, t) => {
      let tn = t;
      if (tn < 0) tn += 1;
      if (tn > 1) tn -= 1;
      if (tn < 1 / 6) return p + (q - p) * 6 * tn;
      if (tn < 1 / 2) return q;
      if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
      return p;
    };

    const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
    const p = 2 * ln - q;

    return {
      r: Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
      g: Math.round(hue2rgb(p, q, hn) * 255),
      b: Math.round(hue2rgb(p, q, hn - 1 / 3) * 255),
    };
  }

  function hslToHex(h, s, l) {
    const { r, g, b } = hslToRgb(h, s, l);
    return rgbToHex(r, g, b);
  }

  function getLuminance(hex) {
    const rgb = hexToRgb(hex) || { r: 0, g: 0, b: 0 };
    const channel = (v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
  }

  function getContrast(hex1, hex2) {
    const l1 = getLuminance(hex1);
    const l2 = getLuminance(hex2);
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
  }

  function readableTextOn(bgHex) {
    return getContrast(bgHex, '#181C1A') >= getContrast(bgHex, '#FFFFFF') ? '#181C1A' : '#FFFFFF';
  }

  function createColorItem(hex, locked = false, ratio = 0) {
    const norm = normalizeHex(hex) || '#405B50';
    const rgb = hexToRgb(norm);
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    return {
      id: `c_${Math.random().toString(36).slice(2, 9)}`,
      hex: norm,
      h: hsl.h,
      s: hsl.s,
      l: hsl.l,
      locked,
      ratio,
    };
  }

  function flashButtonLabel(btn, message, ms = 1200) {
    if (!btn) return;
    if (!btn.dataset.origLabel) {
      btn.dataset.origLabel = btn.textContent;
    }
    if (btn._flashTimer) {
      clearTimeout(btn._flashTimer);
    }
    btn.textContent = message;
    btn._flashTimer = setTimeout(() => {
      btn.textContent = btn.dataset.origLabel;
      btn._flashTimer = null;
    }, ms);
  }

  // ---------- 應用程式狀態 ----------
  const state = {
    colors: DEFAULT_PALETTE.map((c) => createColorItem(c.hex, c.locked, c.ratio)),
    activeIndex: 0,
    baseIndex: 1,
    scheme: 'triad',
    ratioMode: 'auto',
    preset: '60-30-10',
    device: 'desktop',
    linkMode: 'linked',
    roles: {
      bg: 0,
      surface: 0,
      border: 1,
      text: 1,
      muted: 1,
      primary: 1,
      accent: 2,
      accentText: 0,
    },
    dark: false,
  };

  let history = [];
  let historyIndex = -1;
  let fallbackInjected = false;

  // ---------- DOM 參照 ----------
  const els = {
    studioLink: document.getElementById('studioLink'),
    learnLink: document.getElementById('learnLink'),
    editorLink: document.getElementById('editorLink'),
    studio: document.getElementById('studio'),
    learn: document.getElementById('learn'),
    editor: document.getElementById('editor'),
    undo: document.getElementById('undo'),
    redo: document.getElementById('redo'),
    reset: document.getElementById('reset'),
    theme: document.getElementById('theme'),
    count: document.getElementById('count'),
    palette: document.getElementById('palette'),
    add: document.getElementById('add'),
    base: document.getElementById('base'),
    scheme: document.getElementById('scheme'),
    generate: document.getElementById('generate'),
    generationMessage: document.getElementById('generationMessage'),
    editorLabel: document.getElementById('editorLabel'),
    wheel: document.getElementById('wheel'),
    wheelCenter: document.getElementById('wheelCenter'),
    wheelDot: document.getElementById('wheelDot'),
    picker: document.getElementById('picker'),
    hex: document.getElementById('hex'),
    colorError: document.getElementById('colorError'),
    r: document.getElementById('r'),
    g: document.getElementById('g'),
    b: document.getElementById('b'),
    h: document.getElementById('h'),
    s: document.getElementById('s'),
    l: document.getElementById('l'),
    sat: document.getElementById('sat'),
    satValue: document.getElementById('satValue'),
    light: document.getElementById('light'),
    lightValue: document.getElementById('lightValue'),
    ratioMode: document.getElementById('ratioMode'),
    ratioBar: document.getElementById('ratioBar'),
    preset: document.getElementById('preset'),
    sum: document.getElementById('sum'),
    ratioMessage: document.getElementById('ratioMessage'),
    deviceSize: document.getElementById('deviceSize'),
    device: document.getElementById('device'),
    linkMode: document.getElementById('linkMode'),
    linkHint: document.getElementById('linkHint'),
    frameArea: document.getElementById('frameArea'),
    frameShell: document.getElementById('frameShell'),
    preview: document.getElementById('preview'),
    autoRoles: document.getElementById('autoRoles'),
    roles: document.getElementById('roles'),
    contrastChecks: document.getElementById('contrastChecks'),
    values: document.getElementById('values'),
    copyCss: document.getElementById('copyCss'),
    downloadCss: document.getElementById('downloadCss'),
    cssOutput: document.getElementById('cssOutput'),
    learnModal: document.getElementById('learnModal'),
    modalCategory: document.getElementById('modalCategory'),
    modalTitle: document.getElementById('modalTitle'),
    modalClose: document.getElementById('modalClose'),
    modalDone: document.getElementById('modalDone'),
    modalWheel: document.getElementById('modalWheel'),
    modalDesc: document.getElementById('modalDesc'),
    modalHue: document.getElementById('modalHue'),
    modalHueValue: document.getElementById('modalHueValue'),
    modalExtraControl: document.getElementById('modalExtraControl'),
    modalExtraLabel: document.getElementById('modalExtraLabel'),
    modalExtraSlider: document.getElementById('modalExtraSlider'),
    modalExtraValue: document.getElementById('modalExtraValue'),
    modalSwatches: document.getElementById('modalSwatches'),
    modalApply: document.getElementById('modalApply'),
    // 網頁編輯分頁元素
    weBackStudio: document.getElementById('weBackStudio'),
    weAddBox: document.getElementById('weAddBox'),
    weAddGrid: document.getElementById('weAddGrid'),
    weAddHeading: document.getElementById('weAddHeading'),
    weAddText: document.getElementById('weAddText'),
    weAddBtn: document.getElementById('weAddBtn'),
    weMoveUp: document.getElementById('weMoveUp'),
    weMoveDown: document.getElementById('weMoveDown'),
    weDuplicate: document.getElementById('weDuplicate'),
    weDelete: document.getElementById('weDelete'),
    weReset: document.getElementById('weReset'),
    weDownloadHtml: document.getElementById('weDownloadHtml'),
    weColorTarget: document.getElementById('weColorTarget'),
    weSwatches: document.getElementById('weSwatches'),
    wePickBg: document.getElementById('wePickBg'),
    wePickText: document.getElementById('wePickText'),
    wePickBorder: document.getElementById('wePickBorder'),
    weTransparentBg: document.getElementById('weTransparentBg'),
    weStatus: document.getElementById('weStatus'),
    weScopedStyle: document.getElementById('weScopedStyle'),
    weCanvas: document.getElementById('weCanvas'),
  };

  // ---------- 歷史紀錄 (Undo / Redo) ----------
  function snapshot() {
    return JSON.stringify({
      colors: state.colors,
      activeIndex: state.activeIndex,
      baseIndex: state.baseIndex,
      scheme: state.scheme,
      ratioMode: state.ratioMode,
      preset: state.preset,
      linkMode: state.linkMode,
      roles: state.roles,
    });
  }

  function pushHistory() {
    const snap = snapshot();
    if (history[historyIndex] === snap) return;
    history = history.slice(0, historyIndex + 1);
    history.push(snap);
    if (history.length > MAX_HISTORY) history.shift();
    historyIndex = history.length - 1;
    updateHistoryButtons();
  }

  function restoreSnapshot(snap) {
    const data = JSON.parse(snap);
    state.colors = data.colors;
    state.activeIndex = clamp(data.activeIndex, 0, state.colors.length - 1);
    state.baseIndex = clamp(data.baseIndex, 0, state.colors.length - 1);
    state.scheme = data.scheme;
    state.ratioMode = data.ratioMode;
    state.preset = data.preset;
    state.linkMode = data.linkMode;
    state.roles = data.roles;
    clampRoleIndices();
    els.colorError.textContent = '';
    renderAll();
  }

  function undo() {
    if (historyIndex <= 0) return;
    historyIndex -= 1;
    restoreSnapshot(history[historyIndex]);
    updateHistoryButtons();
  }

  function redo() {
    if (historyIndex >= history.length - 1) return;
    historyIndex += 1;
    restoreSnapshot(history[historyIndex]);
    updateHistoryButtons();
  }

  function updateHistoryButtons() {
    els.undo.disabled = historyIndex <= 0;
    els.redo.disabled = historyIndex >= history.length - 1;
  }

  // ---------- 比例計算邏輯 ----------
  function getPresetRatios(count, presetKey) {
    if (presetKey === 'equal') {
      const base = Math.floor(100 / count);
      const rem = 100 - base * count;
      return Array.from({ length: count }, (_, i) => base + (i < rem ? 1 : 0));
    }

    const patterns = {
      '60-30-10': [60, 30, 10],
      '50-35-15': [50, 35, 15],
      '70-20-10': [70, 20, 10],
    };

    const basePattern = patterns[presetKey] || patterns['60-30-10'];
    if (count === 2) return [70, 30];
    if (count === 3) return [...basePattern];

    const extraCount = count - 2;
    const pool = basePattern[2];
    const each = Math.max(1, Math.floor(pool / extraCount));
    const arr = [basePattern[0], basePattern[1]];
    let used = basePattern[0] + basePattern[1];
    for (let i = 0; i < extraCount; i++) {
      if (i === extraCount - 1) {
        arr.push(Math.max(1, 100 - used));
      } else {
        arr.push(each);
        used += each;
      }
    }
    const diff = 100 - arr.reduce((a, b) => a + b, 0);
    arr[0] += diff;
    return arr;
  }

  function applyPreset(presetKey) {
    state.preset = presetKey;
    if (presetKey === 'custom') return;
    const ratios = getPresetRatios(state.colors.length, presetKey);
    state.colors.forEach((c, i) => {
      c.ratio = ratios[i] ?? 0;
    });
  }

  function setAutoRatio(changedIndex, newValue) {
    const val = clamp(Math.round(newValue), 0, 100);
    const others = state.colors
      .map((c, idx) => ({ c, idx }))
      .filter(({ idx }) => idx !== changedIndex);

    state.colors[changedIndex].ratio = val;
    const remaining = 100 - val;

    if (others.length === 0) {
      state.colors[changedIndex].ratio = 100;
      return;
    }

    const otherSum = others.reduce((sum, item) => sum + item.c.ratio, 0);
    if (otherSum === 0) {
      const even = Math.floor(remaining / others.length);
      let rem = remaining - even * others.length;
      others.forEach(({ c }) => {
        c.ratio = even + (rem > 0 ? 1 : 0);
        if (rem > 0) rem -= 1;
      });
    } else {
      // 使用最大餘數法分配整數百分比，確保自動模式永遠精確合計 100%。
      const rawShares = others.map(({ c }) =>
        ((Math.max(0, Number(c.ratio) || 0) / otherSum) * remaining)
      );
      const shares = rawShares.map((share) => Math.floor(share));
      const unitsLeft = remaining - shares.reduce((sum, share) => sum + share, 0);
      const remainderOrder = rawShares
        .map((share, index) => ({ index, remainder: share - shares[index] }))
        .sort((a, b) => b.remainder - a.remainder || a.index - b.index);

      for (let i = 0; i < unitsLeft; i++) {
        shares[remainderOrder[i].index] += 1;
      }
      others.forEach(({ c }, index) => {
        c.ratio = shares[index];
      });
    }
    state.preset = 'custom';
  }

  function getNormalizedRatios() {
    const total = state.colors.reduce((sum, c) => sum + (Number(c.ratio) || 0), 0);
    if (total <= 0) {
      const even = 100 / state.colors.length;
      return state.colors.map(() => even);
    }
    return state.colors.map((c) => ((Number(c.ratio) || 0) / total) * 100);
  }

  // ---------- 自動配色演算法 ----------
  function generatePalette() {
    const baseColor = state.colors[state.baseIndex] || state.colors[0];
    const baseH = baseColor.h;
    const baseS = clamp(baseColor.s || 45, 25, 85);
    const baseL = clamp(baseColor.l || 48, 25, 72);
    const scheme = state.scheme;
    const n = state.colors.length;

    const candidates = [];

    if (scheme === 'random') {
      const startH = Math.floor(Math.random() * 360);
      for (let i = 0; i < n; i++) {
        const h = (startH + i * Math.round(360 / n) + Math.floor(Math.random() * 24 - 12) + 360) % 360;
        const s = i === 0 ? Math.floor(Math.random() * 20 + 12) : Math.floor(Math.random() * 45 + 35);
        const l = i === 0 ? Math.floor(Math.random() * 14 + 82) : Math.floor(Math.random() * 42 + 28);
        candidates.push({ h, s, l });
      }
    } else if (scheme === 'mono') {
      for (let i = 0; i < n; i++) {
        const t = n === 1 ? 0.5 : i / (n - 1);
        const l = Math.round(88 - t * 62);
        const s = clamp(Math.round(baseS * (0.45 + t * 0.65)), 12, 90);
        candidates.push({ h: baseH, s, l });
      }
    } else {
      const hueOffsets = {
        analogous: [0, -30, 30, -60, 60, 15],
        complement: [0, 180, 0, 180, 15, 195],
        split: [0, 150, 210, 30, 180, 330],
        triad: [0, 120, 240, 60, 180, 300],
        square: [0, 90, 180, 270, 45, 225],
        rectangle: [0, 60, 180, 240, 120, 300],
      }[scheme] || [0, 120, 240];

      for (let i = 0; i < n; i++) {
        const offset = hueOffsets[i % hueOffsets.length];
        const cycle = Math.floor(i / hueOffsets.length);
        const h = (baseH + offset + 360) % 360;
        const s = clamp(baseS + (i % 2 === 0 ? -8 : 10) - cycle * 12, 18, 92);
        const l = clamp(
          i === 0 ? Math.max(baseL, 84) : baseL + (i % 3 === 1 ? -12 : 10) - cycle * 14,
          18,
          92
        );
        candidates.push({ h, s, l });
      }
    }

    let lockedCount = 0;
    state.colors.forEach((c, idx) => {
      if (c.locked) {
        lockedCount += 1;
        return;
      }
      const next = candidates[idx];
      c.h = next.h;
      c.s = next.s;
      c.l = next.l;
      c.hex = hslToHex(next.h, next.s, next.l);
    });

    if (state.linkMode === 'linked') {
      assignRolesByRatio();
    }

    const label = SCHEME_LABELS[scheme] || scheme;
    els.generationMessage.textContent =
      lockedCount > 0
        ? `已保留 ${lockedCount} 個鎖定顏色，並依「${label}」更新其餘配色。`
        : `已依「${label}」產生新配色。`;

    pushHistory();
    renderAll();
  }

  // ---------- 元素角色自動對應 ----------
  function assignRolesSmart() {
    const n = state.colors.length;
    const byLumDesc = state.colors
      .map((c, idx) => ({ idx, lum: getLuminance(c.hex), sat: c.s, ratio: c.ratio }))
      .sort((a, b) => b.lum - a.lum);

    const lightest = byLumDesc[0].idx;
    const darkest = byLumDesc[n - 1].idx;

    const bySatDesc = [...byLumDesc].sort((a, b) => b.sat - a.sat);
    const mostVibrant = bySatDesc.find((x) => x.idx !== lightest)?.idx ?? bySatDesc[0].idx;
    const secondary =
      byLumDesc.find((x) => x.idx !== lightest && x.idx !== darkest)?.idx ?? darkest;

    state.roles.bg = lightest;
    state.roles.surface = lightest;
    state.roles.text = darkest;
    state.roles.muted = secondary;
    state.roles.border = secondary;
    state.roles.primary = secondary;
    state.roles.accent = mostVibrant;

    const accentHex = state.colors[mostVibrant].hex;
    let bestTextIdx = lightest;
    let bestContrast = -1;
    state.colors.forEach((c, idx) => {
      const contrast = getContrast(accentHex, c.hex);
      if (contrast > bestContrast) {
        bestContrast = contrast;
        bestTextIdx = idx;
      }
    });
    state.roles.accentText = bestTextIdx;
  }

  function assignRolesByRatio() {
    const n = state.colors.length;
    const ranked = state.colors
      .map((c, idx) => ({ idx, ratio: c.ratio, lum: getLuminance(c.hex) }))
      .sort((a, b) => b.ratio - a.ratio);

    const primaryBg = ranked[0].idx;
    const secondary = ranked[1] ? ranked[1].idx : primaryBg;
    const accent = ranked[ranked.length - 1].idx;

    const bgHex = state.colors[primaryBg].hex;
    let textIdx = secondary;
    let maxBgContrast = -1;
    state.colors.forEach((c, idx) => {
      const contrast = getContrast(bgHex, c.hex);
      if (contrast > maxBgContrast) {
        maxBgContrast = contrast;
        textIdx = idx;
      }
    });

    const accentHex = state.colors[accent].hex;
    let accentTextIdx = primaryBg;
    let maxAccentContrast = -1;
    state.colors.forEach((c, idx) => {
      const contrast = getContrast(accentHex, c.hex);
      if (contrast > maxAccentContrast) {
        maxAccentContrast = contrast;
        accentTextIdx = idx;
      }
    });

    state.roles = {
      bg: primaryBg,
      surface: n >= 4 ? ranked[2].idx : primaryBg,
      border: secondary,
      text: textIdx,
      muted: secondary,
      primary: secondary,
      accent: accent,
      accentText: accentTextIdx,
    };
  }

  function clampRoleIndices() {
    const maxIdx = state.colors.length - 1;
    Object.keys(state.roles).forEach((key) => {
      state.roles[key] = clamp(state.roles[key] ?? 0, 0, maxIdx);
    });
  }

  function getRoleHex(key) {
    const idx = clamp(state.roles[key] ?? 0, 0, state.colors.length - 1);
    return state.colors[idx].hex;
  }

  // ---------- 畫面渲染函式 ----------
  function syncPaletteRowLabels(skipPctIdx = -1) {
    els.palette.querySelectorAll('.color-row').forEach((rEl, rIdx) => {
      const c = state.colors[rIdx];
      if (!c) return;
      const small = rEl.querySelector('.color-name small');
      if (small) small.textContent = `${c.hex} · ${c.ratio}%`;
      if (rIdx !== skipPctIdx) {
        const pct = rEl.querySelector('.pct');
        if (pct) pct.value = String(c.ratio);
      }
      const range = rEl.querySelector('.row-range');
      if (range) range.value = String(c.ratio);
    });
  }

  function syncRoleSelectValues() {
    if (!els.roles) return;
    els.roles.querySelectorAll('select[data-role]').forEach((select) => {
      const key = select.dataset.role;
      select.value = String(clamp(state.roles[key] ?? 0, 0, state.colors.length - 1));
    });
  }

  function applyRatioChange(idx, val, commitHistory = false, skipPctSync = false) {
    if (state.ratioMode === 'auto') {
      setAutoRatio(idx, val);
    } else {
      state.colors[idx].ratio = val;
      state.preset = 'custom';
    }
    if (state.linkMode === 'linked') assignRolesByRatio();

    syncPaletteRowLabels(skipPctSync ? idx : -1);
    renderRatios();
    renderValues();
    syncRoleSelectValues();
    renderContrastChecks();
    updatePreview();
    if (commitHistory) {
      pushHistory();
      renderRoles();
    }
  }

  function renderPalette() {
    els.count.textContent = `${state.colors.length} / ${MAX_COLORS} 色`;
    els.add.disabled = state.colors.length >= MAX_COLORS;

    els.palette.innerHTML = '';
    state.colors.forEach((color, idx) => {
      const row = document.createElement('div');
      row.className = `color-row${idx === state.activeIndex ? ' active' : ''}`;

      const swatch = document.createElement('button');
      swatch.type = 'button';
      swatch.className = 'swatch';
      swatch.style.background = color.hex;
      swatch.setAttribute('aria-label', `選擇顏色 ${idx + 1} (${color.hex})`);
      swatch.addEventListener('click', () => {
        state.activeIndex = idx;
        els.colorError.textContent = '';
        renderAll();
      });

      const nameBtn = document.createElement('button');
      nameBtn.type = 'button';
      nameBtn.className = 'color-name';
      nameBtn.innerHTML = `顏色 ${idx + 1}<small>${color.hex} · ${color.ratio}%</small>`;
      nameBtn.addEventListener('click', () => {
        state.activeIndex = idx;
        els.colorError.textContent = '';
        renderAll();
      });

      const pctInput = document.createElement('input');
      pctInput.type = 'number';
      pctInput.className = 'pct';
      pctInput.min = '0';
      pctInput.max = '100';
      pctInput.step = '1';
      pctInput.value = String(color.ratio);
      pctInput.setAttribute('aria-label', `顏色 ${idx + 1} 比例百分比`);
      pctInput.addEventListener('input', () => {
        const raw = pctInput.value.trim();
        if (raw === '') return;
        const parsed = Number(raw);
        if (!Number.isFinite(parsed)) return;
        const val = clamp(Math.round(parsed), 0, 100);
        applyRatioChange(idx, val, false, true);
      });
      pctInput.addEventListener('change', () => {
        const parsed = Number(pctInput.value);
        const val = clamp(Math.round(Number.isFinite(parsed) ? parsed : 0), 0, 100);
        pctInput.value = String(val);
        applyRatioChange(idx, val, true, false);
      });

      const lockBtn = document.createElement('button');
      lockBtn.type = 'button';
      lockBtn.className = 'mini';
      lockBtn.setAttribute('aria-pressed', String(color.locked));
      lockBtn.title = color.locked ? '解除鎖定' : '鎖定顏色';
      lockBtn.setAttribute('aria-label', lockBtn.title);
      lockBtn.textContent = color.locked ? '🔒' : '🔓';
      lockBtn.addEventListener('click', () => {
        color.locked = !color.locked;
        pushHistory();
        renderPalette();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'mini';
      delBtn.title = '刪除顏色';
      delBtn.setAttribute('aria-label', `刪除顏色 ${idx + 1}`);
      delBtn.textContent = '×';
      delBtn.disabled = state.colors.length <= MIN_COLORS;
      delBtn.addEventListener('click', () => {
        if (state.colors.length <= MIN_COLORS) return;
        const deletedHex = state.colors[idx].hex;
        state.colors.splice(idx, 1);
        const remapped = remapEditorColorVarsOnDelete(idx, deletedHex);
        const remapIndexAfterDelete = (currentIndex) => {
          if (currentIndex > idx) return currentIndex - 1;
          if (currentIndex === idx) return Math.min(idx, state.colors.length - 1);
          return currentIndex;
        };
        state.activeIndex = remapIndexAfterDelete(state.activeIndex);
        state.baseIndex = remapIndexAfterDelete(state.baseIndex);
        Object.keys(state.roles).forEach((key) => {
          state.roles[key] = remapIndexAfterDelete(state.roles[key] ?? 0);
        });
        if (state.ratioMode === 'auto') {
          if (state.preset !== 'custom') {
            applyPreset(state.preset);
          } else {
            setAutoRatio(0, state.colors[0].ratio);
          }
        }
        clampRoleIndices();
        if (state.linkMode === 'linked') assignRolesByRatio();
        pushHistory();
        renderAll();
        if (remapped && webEditorState.initialized) {
          syncEditorToPreview({ markCustom: webEditorState.hasCustomMarkup });
        }
      });

      const range = document.createElement('input');
      range.type = 'range';
      range.className = 'row-range';
      range.min = '0';
      range.max = '100';
      range.value = String(color.ratio);
      range.setAttribute('aria-label', `調整顏色 ${idx + 1} 比例滑桿`);
      range.addEventListener('input', () => {
        applyRatioChange(idx, Number(range.value), false, false);
      });
      range.addEventListener('change', () => {
        pushHistory();
        renderRoles();
      });

      row.append(swatch, nameBtn, pctInput, lockBtn, delBtn, range);
      els.palette.appendChild(row);
    });
  }

  function renderBaseSelect() {
    els.base.innerHTML = '';
    state.colors.forEach((c, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = `顏色 ${idx + 1} (${c.hex})`;
      els.base.appendChild(opt);
    });
    state.baseIndex = clamp(state.baseIndex, 0, state.colors.length - 1);
    els.base.value = String(state.baseIndex);
    els.scheme.value = state.scheme;
  }

  function renderEditor(force = false) {
    const active = state.colors[state.activeIndex] || state.colors[0];
    const rgb = hexToRgb(active.hex);

    els.editorLabel.textContent = `顏色 ${state.activeIndex + 1} · ${active.hex}`;
    els.wheelCenter.style.background = active.hex;
    els.picker.value = active.hex;
    if (force || document.activeElement !== els.hex) {
      els.hex.value = active.hex;
    }

    const rad = (active.h * Math.PI) / 180;
    const trackRadius = 40.5;
    const dotX = 50 + trackRadius * Math.sin(rad);
    const dotY = 50 - trackRadius * Math.cos(rad);
    els.wheelDot.style.left = `${dotX}%`;
    els.wheelDot.style.top = `${dotY}%`;
    els.wheel.setAttribute('aria-valuenow', String(active.h));

    if (force || document.activeElement !== els.r) els.r.value = String(rgb.r);
    if (force || document.activeElement !== els.g) els.g.value = String(rgb.g);
    if (force || document.activeElement !== els.b) els.b.value = String(rgb.b);

    if (force || document.activeElement !== els.h) els.h.value = String(active.h);
    if (force || document.activeElement !== els.s) els.s.value = String(active.s);
    if (force || document.activeElement !== els.l) els.l.value = String(active.l);

    els.sat.value = String(active.s);
    els.satValue.textContent = `${active.s}%`;
    els.light.value = String(active.l);
    els.lightValue.textContent = `${active.l}%`;
  }

  function renderRatios() {
    els.ratioMode.querySelectorAll('button').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.mode === state.ratioMode));
    });

    const presetOptions = [
      { value: '60-30-10', label: '60–30–10 經典比例' },
      { value: '50-35-15', label: '50–35–15 均衡比例' },
      { value: '70-20-10', label: '70–20–10 主色突出' },
      { value: 'equal', label: '平均分配' },
      { value: 'custom', label: '自訂比例' },
    ];
    els.preset.innerHTML = '';
    presetOptions.forEach((p) => {
      const opt = document.createElement('option');
      opt.value = p.value;
      opt.textContent = p.label;
      els.preset.appendChild(opt);
    });
    els.preset.value = state.preset;

    const total = state.colors.reduce((acc, c) => acc + (Number(c.ratio) || 0), 0);
    const normalized = getNormalizedRatios();

    els.ratioBar.innerHTML = '';
    state.colors.forEach((c, idx) => {
      const seg = document.createElement('div');
      seg.className = 'ratio-segment';
      const widthPct = normalized[idx];
      seg.style.width = `${widthPct}%`;
      seg.style.background = c.hex;
      seg.style.color = readableTextOn(c.hex);
      seg.title = `顏色 ${idx + 1} (${c.hex})：${c.ratio}%`;
      if (widthPct >= 9) {
        seg.textContent = `${c.ratio}%`;
      }
      els.ratioBar.appendChild(seg);
    });

    els.sum.textContent = `總計：${total}%`;
    const isValid = total === 100;
    els.sum.classList.toggle('invalid', !isValid);

    if (state.ratioMode === 'manual' && !isValid) {
      els.ratioMessage.textContent =
        total < 100
          ? `手動模式目前總和為 ${total}%，還差 ${100 - total}% 達到 100%。`
          : `手動模式目前總和為 ${total}%，超出 ${total - 100}%。`;
    } else if (state.ratioMode === 'auto') {
      els.ratioMessage.textContent = '自動分配模式：調整任一顏色時，其餘顏色會自動按比例平衡至 100%。';
    } else {
      els.ratioMessage.textContent = '手動輸入模式：可自由設定各色百分比。';
    }
  }

  function renderContrastChecks() {
    if (!els.contrastChecks) return;
    els.contrastChecks.innerHTML = '';

    CONTRAST_PAIRS.forEach((pair) => {
      const fgHex = getRoleHex(pair.fg);
      const bgHex = getRoleHex(pair.bg);
      const ratio = getContrast(fgHex, bgHex);
      const ratioText = `${ratio.toFixed(2)} : 1`;

      let levelText = '對比不足';
      let badgeClass = 'fail';
      if (ratio >= 7.0) {
        levelText = 'AAA 優良';
        badgeClass = 'pass';
      } else if (ratio >= pair.minAA) {
        levelText = 'AA 通過';
        badgeClass = 'pass';
      } else if (ratio >= 3.0) {
        levelText = '僅大字 AA';
        badgeClass = 'warn';
      }

      const item = document.createElement('div');
      item.className = 'contrast-item';

      const sample = document.createElement('div');
      sample.className = 'contrast-sample';
      sample.style.background = bgHex;
      sample.style.color = fgHex;
      sample.textContent = 'Aa';

      const info = document.createElement('div');
      info.className = 'contrast-info';
      info.innerHTML = `
        <div class="contrast-title">${pair.label}</div>
        <div class="contrast-meta">
          <span>${ratioText}</span>
          <span class="contrast-badge ${badgeClass}">${levelText}</span>
        </div>
      `;

      item.append(sample, info);
      els.contrastChecks.appendChild(item);
    });
  }

  function renderRoles() {
    els.roles.innerHTML = '';
    ROLE_GROUPS.forEach((group) => {
      const box = document.createElement('div');
      box.className = 'role-group';

      const heading = document.createElement('h3');
      heading.textContent = group.title;
      box.appendChild(heading);

      group.items.forEach(({ key, label }) => {
        const rowLabel = document.createElement('label');
        rowLabel.textContent = label;

        const select = document.createElement('select');
        select.dataset.role = key;
        state.colors.forEach((c, idx) => {
          const opt = document.createElement('option');
          opt.value = String(idx);
          opt.textContent = `顏色 ${idx + 1} (${c.hex})`;
          select.appendChild(opt);
        });
        select.value = String(clamp(state.roles[key] ?? 0, 0, state.colors.length - 1));

        select.addEventListener('change', () => {
          state.roles[key] = Number(select.value);
          if (state.linkMode === 'linked') {
            state.linkMode = 'independent';
            renderPreviewControls();
          }
          pushHistory();
          renderContrastChecks();
          renderCssOutput();
          updatePreview();
        });

        rowLabel.appendChild(select);
        box.appendChild(rowLabel);
      });

      els.roles.appendChild(box);
    });

    renderContrastChecks();
  }

  function buildCssVariablesText() {
    const paletteLines = state.colors
      .map((c, idx) => `  --color-${idx + 1}: ${c.hex}; /* ${c.ratio}% */`)
      .join('\n');

    const roleLines = [
      `  --bg: ${getRoleHex('bg')};`,
      `  --surface: ${getRoleHex('surface')};`,
      `  --border: ${getRoleHex('border')};`,
      `  --text: ${getRoleHex('text')};`,
      `  --muted: ${getRoleHex('muted')};`,
      `  --primary: ${getRoleHex('primary')};`,
      `  --accent: ${getRoleHex('accent')};`,
      `  --accent-text: ${getRoleHex('accentText')};`,
    ].join('\n');

    return `:root {\n  /* 調色盤色票 */\n${paletteLines}\n\n  /* 網頁元素語意變數 */\n${roleLines}\n}`;
  }

  function renderCssOutput() {
    if (!els.cssOutput) return;
    els.cssOutput.textContent = buildCssVariablesText();
  }

  function renderValues() {
    els.values.innerHTML = '';
    state.colors.forEach((c, idx) => {
      const rgb = hexToRgb(c.hex);
      const card = document.createElement('div');
      card.className = 'value-card';

      const sample = document.createElement('div');
      sample.className = 'sample';
      sample.style.background = c.hex;
      sample.title = '點擊複製 HEX 色碼';
      sample.style.cursor = 'pointer';

      const details = document.createElement('div');
      details.className = 'details';
      details.innerHTML = `
        <strong>${c.hex}</strong>
        <span>RGB(${rgb.r}, ${rgb.g}, ${rgb.b})</span>
        <span>HSL(${c.h}°, ${c.s}%, ${c.l}%)</span>
        <span class="muted">顏色 ${idx + 1} · ${c.ratio}%</span>
      `;

      const strong = details.querySelector('strong');
      card.addEventListener('click', () => {
        copyText(c.hex);
        flashButtonLabel(strong, '已複製！', 900);
      });

      card.append(sample, details);
      els.values.appendChild(card);
    });

    renderCssOutput();
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopyText(text));
    }
    fallbackCopyText(text);
    return Promise.resolve();
  }

  function fallbackCopyText(text) {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand('copy');
    } catch (_) {
      // 忽略複製失敗
    }
    document.body.removeChild(area);
  }

  function renderPreviewControls() {
    els.device.querySelectorAll('button').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.device === state.device));
    });

    els.linkMode.querySelectorAll('button').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.link === state.linkMode));
    });

    els.linkHint.textContent =
      state.linkMode === 'linked'
        ? '依顏色比例自動對應主色、輔助色與強調色'
        : '各網頁元素可獨立指定配色，不受比例變動覆蓋';

    resizePreviewFrame();
  }

  function resizePreviewFrame() {
    if (!els.frameArea || !els.preview || !els.frameShell) return;
    if (els.studio?.hidden) return;
    const spec = DEVICE_SIZES[state.device] || DEVICE_SIZES.desktop;
    const style = getComputedStyle(els.frameArea);
    const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
    const availW = Math.max(240, els.frameArea.clientWidth - padX);
    const scale = Math.min(1, availW / spec.width);

    els.preview.style.width = `${spec.width}px`;
    els.preview.style.height = `${spec.height}px`;
    els.preview.style.transform = `scale(${scale})`;

    els.frameShell.style.width = `${Math.round(spec.width * scale)}px`;
    els.frameShell.style.height = `${Math.round(spec.height * scale)}px`;

    els.deviceSize.textContent = `${spec.width} × ${spec.height} px (${Math.round(scale * 100)}%)`;
  }

  function buildFallbackPreviewHTML() {
    return `<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  :root{--bg:#EAE5DA;--surface:#FFFFFF;--border:#D0D5D2;--text:#202522;--muted:#5B6660;--primary:#405B50;--accent:#BF9163;--accent-text:#FFFFFF}
  *{box-sizing:border-box}
  body{margin:0;font-family:system-ui,-apple-system,"Noto Sans TC",sans-serif;background:var(--bg);color:var(--text);transition:background .2s,color .2s}
  header{display:flex;justify-content:space-between;align-items:center;padding:18px 6%;border-bottom:1px solid var(--border);background:var(--surface)}
  .logo{font-weight:800;font-size:18px;color:var(--primary);display:flex;align-items:center;gap:8px}
  .dot{width:12px;height:12px;border-radius:50%;background:var(--accent)}
  nav{display:flex;gap:20px;font-size:14px;color:var(--muted)}
  .hero{padding:56px 6%;display:grid;grid-template-columns:1.2fr .8fr;gap:28px;align-items:center}
  .badge{display:inline-block;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;background:var(--surface);border:1px solid var(--border);color:var(--primary);margin-bottom:12px}
  h1{margin:0 0 12px;font-size:clamp(26px,4vw,40px);line-height:1.2;color:var(--text)}
  p{margin:0 0 20px;line-height:1.7;color:var(--muted)}
  .actions{display:flex;gap:12px;flex-wrap:wrap}
  .btn{padding:11px 20px;border-radius:8px;border:1px solid transparent;font-weight:650;font-size:14px}
  .btn-accent{background:var(--accent);color:var(--accent-text)}
  .btn-outline{background:var(--surface);color:var(--primary);border-color:var(--border)}
  .showcase{background:var(--primary);color:var(--surface);border-radius:16px;padding:28px;display:grid;gap:14px}
  .showcase strong{font-size:22px}
  .cards{padding:0 6% 48px;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px}
  .card{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:20px}
  .card h3{margin:0 0 8px;color:var(--primary);font-size:16px}
  .card p{margin:0;font-size:13px}
  @media(max-width:680px){.hero{grid-template-columns:1fr;padding:32px 6%}nav{display:none}}
</style>
</head>
<body>
  <header><div class="logo"><span class="dot"></span>ATELIER NORD</div><nav><span>產品系列</span><span>設計理念</span><span>門市據點</span></nav></header>
  <section class="hero">
    <div>
      <span class="badge">2026 春夏色彩企劃</span>
      <h1>讓空間與品牌回歸純粹的色彩比例</h1>
      <p>透過主色、輔助色與強調色的層次分配，建立清晰且具記憶點的視覺識別系統。</p>
      <div class="actions"><button class="btn btn-accent">立即探索系列</button><button class="btn btn-outline">閱讀設計誌</button></div>
    </div>
    <div class="showcase"><span>品牌主色識別卡</span><strong>60 · 30 · 10</strong><span style="opacity:.85;font-size:13px">主背景 × 結構色 × 視覺焦點</span></div>
  </section>
  <section class="cards">
    <div class="card"><h3>主色空間感</h3><p>大面積背景決定整體氛圍與閱讀舒適度。</p></div>
    <div class="card"><h3>輔助色層次</h3><p>用於導覽、卡片與標題，建立資訊結構。</p></div>
    <div class="card"><h3>強調色焦點</h3><p>引導使用者點擊主要行動按鈕與關鍵提示。</p></div>
  </section>
</body>
</html>`;
  }

  // ==========================================================================
  // 站內「網頁編輯」分頁（載入原預覽網站、視覺化新增框/文字/改色、雙向即時同步與下載 HTML）
  // ==========================================================================
  const webEditorState = {
    initialized: false,
    hasCustomMarkup: false,
    needsPreviewSync: false,
    loadedFromRealPreview: false,
    isComposing: false,
    selectedEl: null,
    rawOriginalCss: '',
    originalBodyHtml: '',
    syncTimer: null,
  };

  function scopeCssToContainer(rawCss, containerSelector) {
    const cleaned = rawCss.replace(/\/\*[\s\S]*?\*\//g, '');
    const prefixSelectorList = (selectorList) =>
      selectorList
        .split(',')
        .map((sel) => {
          const s = sel.trim();
          if (!s) return '';
          if (s === ':root' || s === 'html' || s === 'body') return containerSelector;
          if (s.startsWith('body ')) return `${containerSelector} ${s.slice(5)}`;
          if (s.startsWith(':root ')) return `${containerSelector} ${s.slice(6)}`;
          return `${containerSelector} ${s}`;
        })
        .filter(Boolean)
        .join(', ');

    return cleaned.replace(/([^{}]+)\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g, (match, header, body) => {
      const trimmedHeader = header.trim();
      if (trimmedHeader.startsWith('@media') || trimmedHeader.startsWith('@supports')) {
        const innerScoped = body.replace(/([^{}]+)\{([^{}]*)\}/g, (_, innerSel, innerRules) => {
          return `${prefixSelectorList(innerSel)} { ${innerRules} }`;
        });
        return `${trimmedHeader} {\n${innerScoped}\n}`;
      }
      if (trimmedHeader.startsWith('@')) return match;
      return `${prefixSelectorList(trimmedHeader)} { ${body} }`;
    });
  }

  function extractOriginalPreviewData() {
    try {
      const doc = els.preview?.contentDocument;
      if (doc && doc.body && doc.body.innerHTML.trim()) {
        const cssParts = [];
        doc.querySelectorAll('style').forEach((st) => cssParts.push(st.textContent));
        const bodyClone = doc.body.cloneNode(true);
        bodyClone.querySelectorAll('script').forEach((s) => s.remove());
        return {
          cssText: cssParts.join('\n'),
          bodyHtml: bodyClone.innerHTML,
          isFallback: fallbackInjected,
        };
      }
    } catch (_) {
      // 若本機 file:// 限制 iframe 讀取則改用內建預覽結構
    }
    const parser = new DOMParser();
    const fallbackDoc = parser.parseFromString(buildFallbackPreviewHTML(), 'text/html');
    const cssParts = [];
    fallbackDoc.querySelectorAll('style').forEach((st) => cssParts.push(st.textContent));
    fallbackDoc.body.querySelectorAll('script').forEach((s) => s.remove());
    return {
      cssText: cssParts.join('\n'),
      bodyHtml: fallbackDoc.body.innerHTML,
      isFallback: true,
    };
  }

  function enhanceCanvasElements() {
    if (!els.weCanvas) return;
    els.weCanvas
      .querySelectorAll('header, section, footer, nav, article, aside, .card, .showcase, .hero > div, .actions')
      .forEach((el) => {
        if (!el.hasAttribute('data-we-editable')) {
          el.setAttribute('data-we-editable', 'box');
          const cls = typeof el.className === 'string' && el.className.trim() ? el.className.trim().split(/\s+/)[0] : '';
          const label = cls || el.tagName.toLowerCase();
          el.setAttribute('data-we-name', `區塊 (${label})`);
        }
      });

    els.weCanvas
      .querySelectorAll('h1, h2, h3, h4, p, span.badge, a, button, li, strong')
      .forEach((el) => {
        if (el.children.length > 0 && el.tagName !== 'STRONG') return;
        el.setAttribute('data-we-editable', 'text');
        el.setAttribute('contenteditable', 'true');
        if (!el.hasAttribute('data-we-name')) {
          el.setAttribute('data-we-name', `文字 (${el.tagName.toLowerCase()})`);
        }
      });
  }

  function syncEditorColorInputs(el) {
    if (!els.weCanvas) return;
    const target = el && (el === els.weCanvas || els.weCanvas.contains(el)) ? el : els.weCanvas;
    const type = target.getAttribute('data-we-editable') || 'page';
    const name =
      target === els.weCanvas
        ? '整體頁面背景'
        : target.getAttribute('data-we-name') || '元素';
    const hasInlineTransBg = isTransparentColor(target.style.backgroundColor);

    if (els.weStatus) {
      els.weStatus.textContent = `目前選取：${name}${hasInlineTransBg ? '（背景透明）' : ''}`;
    }

    const comp = getComputedStyle(target);
    const bgHex = rgbStringToHex(comp.backgroundColor);
    const textHex = rgbStringToHex(comp.color);
    const borderHex = rgbStringToHex(comp.borderTopColor);
    if (bgHex && els.wePickBg) els.wePickBg.value = bgHex;
    if (textHex && els.wePickText) els.wePickText.value = textHex;
    if (borderHex && els.wePickBorder) els.wePickBorder.value = borderHex;

  }

  function selectEditorElement(el) {
    if (!els.weCanvas) return;
    const target = el && els.weCanvas.contains(el) ? el : els.weCanvas;
    els.weCanvas.querySelectorAll('[data-we-selected="true"]').forEach((node) => {
      node.removeAttribute('data-we-selected');
    });
    webEditorState.selectedEl = target;
    if (target !== els.weCanvas) {
      target.setAttribute('data-we-selected', 'true');
    }

    const type = target.getAttribute('data-we-editable') || 'page';
    if (els.weColorTarget) {
      els.weColorTarget.value = type === 'text' ? 'text' : 'bg';
    }

    syncEditorColorInputs(target);

    const isRootPage = target === els.weCanvas;
    if (els.weMoveUp) els.weMoveUp.disabled = isRootPage;
    if (els.weMoveDown) els.weMoveDown.disabled = isRootPage;
    if (els.weDuplicate) els.weDuplicate.disabled = isRootPage;
    if (els.weDelete) els.weDelete.disabled = isRootPage;
  }

  function getEditorSelection() {
    const selected = webEditorState.selectedEl;
    if (!els.weCanvas) return null;
    if (selected === els.weCanvas || (selected && els.weCanvas.contains(selected))) {
      return selected;
    }
    return els.weCanvas;
  }

  function applyEditorColor(mode, hex, paletteIndex = -1, options = {}) {
    const immediate = options.immediate !== false;
    const target = getEditorSelection();
    if (!target) return;

    const validPaletteIndex = Number.isInteger(paletteIndex) &&
      paletteIndex >= 0 && paletteIndex < state.colors.length;
    const cssColorValue = validPaletteIndex ? `var(--color-${paletteIndex + 1})` : hex;

    if (mode === 'bg') {
      target.style.removeProperty('background-color');
      target.style.removeProperty('background-image');
      target.style.backgroundColor = cssColorValue;
      target.style.backgroundImage = 'none';
      if (els.wePickBg) els.wePickBg.value = hex;
      if (els.weStatus) {
        const name =
          target === els.weCanvas
            ? '整體頁面背景'
            : target.getAttribute('data-we-name') || '元素';
        els.weStatus.textContent = `目前選取：${name}`;
      }
    } else if (mode === 'text') {
      target.style.removeProperty('color');
      target.style.color = cssColorValue;
      if (els.wePickText) els.wePickText.value = hex;
    } else if (mode === 'border') {
      if (target === els.weCanvas) {
        if (els.weStatus) {
          els.weStatus.textContent = '目前選取：整體頁面背景（邊框請先選取內部區塊或卡片）';
        }
        return;
      }
      target.style.borderColor = cssColorValue;
      const computedWidth = parseFloat(getComputedStyle(target).borderTopWidth) || 0;
      if (computedWidth === 0 && (!target.style.borderWidth || target.style.borderWidth === '0px')) {
        target.style.borderStyle = 'solid';
        target.style.borderWidth = '1px';
      }
      if (els.wePickBorder) els.wePickBorder.value = hex;
    }

    if (immediate) {
      syncEditorToPreview();
    } else {
      scheduleEditorSync(80);
    }
  }

  function remapEditorColorVarsOnDelete(deletedIdx, deletedHex) {
    if (!els.weCanvas) return false;
    const deletedNum = deletedIdx + 1;
    let changed = false;
    const nodes = [els.weCanvas, ...els.weCanvas.querySelectorAll('[style]')];
    nodes.forEach((node) => {
      const rawStyle = node.getAttribute('style');
      if (!rawStyle || rawStyle.indexOf('--color-') === -1) return;
      const nextStyle = rawStyle.replace(/var\(\s*--color-(\d+)\s*\)/g, (match, numStr) => {
        const num = Number(numStr);
        if (num === deletedNum) {
          changed = true;
          return deletedHex;
        }
        if (num > deletedNum && num <= MAX_COLORS) {
          changed = true;
          return `var(--color-${num - 1})`;
        }
        return match;
      });
      if (nextStyle !== rawStyle) {
        node.setAttribute('style', nextStyle);
      }
    });
    return changed;
  }

  function getEditorInsertContainer() {
    const sel = webEditorState.selectedEl;
    if (sel && sel !== els.weCanvas && els.weCanvas?.contains(sel)) {
      if (sel.getAttribute('data-we-editable') === 'box') return sel;
      if (sel.parentElement && sel.parentElement.closest('#weCanvas')) return sel.parentElement;
    }
    return els.weCanvas;
  }

  function createEditorBox(isTopLevel) {
    const box = document.createElement('div');
    box.className = isTopLevel ? 'we-new-box we-top-box' : 'we-new-box';
    box.setAttribute('data-we-editable', 'box');
    box.setAttribute('data-we-name', '新增內容框');

    const h3 = document.createElement('h3');
    h3.className = 'we-new-heading';
    h3.contentEditable = 'true';
    h3.setAttribute('data-we-editable', 'text');
    h3.setAttribute('data-we-name', '框內標題');
    h3.textContent = '新增區塊標題';

    const p = document.createElement('p');
    p.className = 'we-new-text';
    p.contentEditable = 'true';
    p.setAttribute('data-we-editable', 'text');
    p.setAttribute('data-we-name', '框內文字');
    p.textContent = '點擊這裡直接修改文字，或使用上方按鈕繼續新增文字與調整顏色。';

    box.append(h3, p);
    return box;
  }

  function syncPreviewTransparencyFlag() {
    if (!els.preview || !els.weCanvas) return;
    const isCanvasTransparent = isTransparentColor(els.weCanvas.style.backgroundColor);
    if (isCanvasTransparent) {
      els.preview.style.background = 'transparent';
      if (els.frameShell) els.frameShell.setAttribute('data-transparent-bg', 'true');
    } else {
      els.preview.style.background = '';
      if (els.frameShell) els.frameShell.removeAttribute('data-transparent-bg');
    }
  }

  function syncEditorThemeVars() {
    if (!els.weCanvas) return;
    const style = els.weCanvas.style;
    style.setProperty('--bg', getRoleHex('bg'));
    style.setProperty('--surface', getRoleHex('surface'));
    style.setProperty('--border', getRoleHex('border'));
    style.setProperty('--text', getRoleHex('text'));
    style.setProperty('--muted', getRoleHex('muted'));
    style.setProperty('--primary', getRoleHex('primary'));
    style.setProperty('--accent', getRoleHex('accent'));
    style.setProperty('--accent-text', getRoleHex('accentText'));
    state.colors.forEach((c, idx) => {
      style.setProperty(`--color-${idx + 1}`, c.hex);
    });
    for (let i = state.colors.length; i < MAX_COLORS; i++) {
      style.removeProperty(`--color-${i + 1}`);
    }
  }

  function renderEditorSwatches() {
    if (!els.weSwatches) return;
    els.weSwatches.innerHTML = '';
    state.colors.forEach((c, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'we-swatch-btn';
      btn.style.backgroundColor = c.hex;
      btn.title = `顏色 ${idx + 1} (${c.hex})`;
      btn.addEventListener('click', () => {
        applyEditorColor(els.weColorTarget?.value || 'bg', c.hex, idx, { immediate: true });
      });
      els.weSwatches.appendChild(btn);
    });

  }

  function buildEditedHtmlDocument(includeLiveBridge = false) {
    if (!els.weCanvas) return buildFallbackPreviewHTML();
    const cleanRoot = els.weCanvas.cloneNode(true);
    const stripAttrs = (node) => {
      if (node.nodeType !== 1) return;
      node.removeAttribute('contenteditable');
      node.removeAttribute('data-we-editable');
      node.removeAttribute('data-we-name');
      node.removeAttribute('data-we-selected');
      node.removeAttribute('spellcheck');
      Array.from(node.children).forEach(stripAttrs);
    };
    stripAttrs(cleanRoot);

    const extraComponentCss = `
    .we-new-box { background-color: var(--surface); color: var(--text); border: 1px solid var(--border); border-radius: 12px; padding: 22px; display: grid; gap: 10px; }
    .we-top-box { margin: 0 6% 24px; }
    .we-new-grid { margin: 0 6% 24px; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
    .we-new-heading { margin: 0; font-size: 20px; line-height: 1.3; color: var(--primary); }
    .we-new-text { margin: 0; font-size: 14px; line-height: 1.7; color: var(--text); }
    .we-new-btn { display: inline-block; width: fit-content; padding: 10px 18px; border-radius: 8px; background-color: var(--accent); color: var(--accent-text); border: 1px solid transparent; font-weight: 650; font-size: 14px; text-decoration: none; }
    `;

    const customBg = els.weCanvas.style.backgroundColor;
    const customBgPriority = els.weCanvas.style.getPropertyPriority('background-color');
    const customBgImg = els.weCanvas.style.backgroundImage;
    const customBgImgPriority = els.weCanvas.style.getPropertyPriority('background-image');
    const customText = els.weCanvas.style.color;
    const customTextPriority = els.weCanvas.style.getPropertyPriority('color');

    const bodyInlineParts = [];
    let transparentRootCss = '';
    if (customBg) {
      bodyInlineParts.push(
        `background-color: ${customBg}${customBgPriority ? ' !' + customBgPriority : ''};`
      );
      if (isTransparentColor(customBg)) {
        transparentRootCss =
          'html, body { background: transparent !important; background-image: none !important; }';
      }
    }
    if (customBgImg) {
      bodyInlineParts.push(
        `background-image: ${customBgImg}${customBgImgPriority ? ' !' + customBgImgPriority : ''};`
      );
    }
    if (customText) {
      bodyInlineParts.push(
        `color: ${customText}${customTextPriority ? ' !' + customTextPriority : ''};`
      );
    }
    const bodyStyleAttr = bodyInlineParts.length ? ` style="${bodyInlineParts.join(' ')}"` : '';

    const bridgeScript = includeLiveBridge
      ? `<script>
window.addEventListener('message', function(e) {
  if (!e.data || e.data.type !== 'color-studio:update') return;
  var r = e.data.roles || {};
  var root = document.documentElement.style;
  var map = {
    bg: '--bg',
    surface: '--surface',
    border: '--border',
    text: '--text',
    muted: '--muted',
    primary: '--primary',
    accent: '--accent',
    accentText: '--accent-text'
  };
  Object.keys(map).forEach(function(k) {
    if (r[k]) root.setProperty(map[k], r[k]);
  });
  var pal = e.data.palette || [];
  pal.forEach(function(c, i) {
    root.setProperty('--color-' + (i + 1), c.hex);
  });
  for (var j = pal.length; j < ${MAX_COLORS}; j++) {
    root.removeProperty('--color-' + (j + 1));
  }
});
<\/script>`
      : '';

    return [
      '<!doctype html>',
      '<html lang="zh-Hant">',
      '<head>',
      '  <meta charset="utf-8">',
      '  <meta name="viewport" content="width=device-width, initial-scale=1">',
      '  <title>品牌網站預覽</title>',
      '  <style>',
      webEditorState.rawOriginalCss.trim(),
      buildCssVariablesText(),
      extraComponentCss.trim(),
      transparentRootCss,
      '  </style>',
      '</head>',
      `<body${bodyStyleAttr}>`,
      cleanRoot.innerHTML.trim(),
      bridgeScript,
      '</body>',
      '</html>',
    ]
      .filter(Boolean)
      .join('\n');
  }

  function syncEditorToPreview(options = {}) {
    if (webEditorState.syncTimer) {
      clearTimeout(webEditorState.syncTimer);
      webEditorState.syncTimer = null;
    }
    if (!webEditorState.initialized || !els.preview) return;
    const markCustom = options.markCustom !== false;
    webEditorState.hasCustomMarkup = markCustom;
    webEditorState.needsPreviewSync = false;
    syncPreviewTransparencyFlag();
    els.preview.srcdoc = buildEditedHtmlDocument(true);
  }

  function scheduleEditorSync(delay = 120) {
    webEditorState.hasCustomMarkup = true;
    webEditorState.needsPreviewSync = true;
    syncPreviewTransparencyFlag();
    if (webEditorState.syncTimer) clearTimeout(webEditorState.syncTimer);
    webEditorState.syncTimer = setTimeout(() => {
      syncEditorToPreview({ markCustom: true });
    }, delay);
  }

  function resetWebEditorCanvas(options = {}) {
    if (!els.weCanvas) return;
    if (webEditorState.syncTimer) {
      clearTimeout(webEditorState.syncTimer);
      webEditorState.syncTimer = null;
    }
    webEditorState.isComposing = false;

    const shouldSyncPreview =
      options.syncPreview !== false &&
      (webEditorState.hasCustomMarkup || webEditorState.needsPreviewSync);

    if (!webEditorState.originalBodyHtml) {
      const extracted = extractOriginalPreviewData();
      webEditorState.rawOriginalCss = extracted.cssText;
      webEditorState.originalBodyHtml = extracted.bodyHtml;
      webEditorState.loadedFromRealPreview = !extracted.isFallback;
    }
    if (els.weScopedStyle) {
      els.weScopedStyle.textContent = scopeCssToContainer(webEditorState.rawOriginalCss, '#weCanvas');
    }
    els.weCanvas.removeAttribute('style');
    els.weCanvas.innerHTML = webEditorState.originalBodyHtml;
    syncEditorThemeVars();
    enhanceCanvasElements();
    selectEditorElement(els.weCanvas);
    syncPreviewTransparencyFlag();

    if (shouldSyncPreview) {
      syncEditorToPreview({ markCustom: false });
    } else {
      webEditorState.hasCustomMarkup = false;
      webEditorState.needsPreviewSync = false;
    }
  }

  function initWebEditorIfNeeded() {
    if (webEditorState.initialized || !els.weCanvas) return;
    webEditorState.initialized = true;
    resetWebEditorCanvas({ syncPreview: false });
  }

  function downloadEditedHtml() {
    if (!els.weCanvas) return;
    const outputHtml = buildEditedHtmlDocument(false);
    const blob = new Blob([outputHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'brand-preview.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function updatePreview() {
    const roleColors = {
      bg: getRoleHex('bg'),
      surface: getRoleHex('surface'),
      border: getRoleHex('border'),
      text: getRoleHex('text'),
      muted: getRoleHex('muted'),
      primary: getRoleHex('primary'),
      accent: getRoleHex('accent'),
      accentText: getRoleHex('accentText'),
    };

    const payload = {
      type: 'color-studio:update',
      palette: state.colors.map((c) => ({ hex: c.hex, ratio: c.ratio, locked: c.locked })),
      roles: roleColors,
    };

    syncEditorThemeVars();
    renderEditorSwatches();
    syncPreviewTransparencyFlag();
    if (webEditorState.initialized) {
      syncEditorColorInputs(webEditorState.selectedEl || els.weCanvas);
    }

    try {
      if (els.preview?.contentWindow) {
        els.preview.contentWindow.postMessage(payload, '*');
      }
      const doc = els.preview?.contentDocument;
      if (doc && doc.documentElement) {
        const root = doc.documentElement.style;
        root.setProperty('--bg', roleColors.bg);
        root.setProperty('--surface', roleColors.surface);
        root.setProperty('--border', roleColors.border);
        root.setProperty('--text', roleColors.text);
        root.setProperty('--muted', roleColors.muted);
        root.setProperty('--primary', roleColors.primary);
        root.setProperty('--accent', roleColors.accent);
        root.setProperty('--accent-text', roleColors.accentText);
        state.colors.forEach((c, i) => {
          root.setProperty(`--color-${i + 1}`, c.hex);
        });
        for (let i = state.colors.length; i < MAX_COLORS; i++) {
          root.removeProperty(`--color-${i + 1}`);
        }
      }
    } catch (_) {
      // 忽略跨來源存取限制
    }
  }

  function renderAll() {
    renderPalette();
    renderBaseSelect();
    renderEditor();
    renderRatios();
    renderRoles();
    renderValues();
    renderPreviewControls();
    updatePreview();
  }

  // ---------- 色彩編輯更新邏輯 ----------
  function updateActiveColorFromHsl(h, s, l, commit = false) {
    const active = state.colors[state.activeIndex];
    active.h = ((Math.round(h) % 360) + 360) % 360;
    active.s = clamp(Math.round(s), 0, 100);
    active.l = clamp(Math.round(l), 0, 100);
    active.hex = hslToHex(active.h, active.s, active.l);
    els.colorError.textContent = '';

    renderPalette();
    renderBaseSelect();
    renderEditor();
    renderRatios();
    renderRoles();
    renderValues();
    updatePreview();

    if (commit) {
      pushHistory();
      renderEditor(true);
    }
  }

  function updateActiveColorFromRgb(r, g, b, commit = false) {
    const active = state.colors[state.activeIndex];
    const rn = clamp(Math.round(r), 0, 255);
    const gn = clamp(Math.round(g), 0, 255);
    const bn = clamp(Math.round(b), 0, 255);
    const hsl = rgbToHsl(rn, gn, bn);
    active.hex = rgbToHex(rn, gn, bn);
    active.h = hsl.h;
    active.s = hsl.s;
    active.l = hsl.l;
    els.colorError.textContent = '';

    renderAll();
    if (commit) {
      pushHistory();
      renderEditor(true);
    }
  }

  function updateActiveColorFromHex(rawHex, commit = true) {
    const norm = normalizeHex(rawHex);
    if (!norm) {
      els.colorError.textContent = '請輸入有效的 3 位或 6 位 HEX 色碼（例如 #405B50）';
      return false;
    }
    const rgb = hexToRgb(norm);
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    const active = state.colors[state.activeIndex];
    active.hex = norm;
    active.h = hsl.h;
    active.s = hsl.s;
    active.l = hsl.l;
    els.colorError.textContent = '';

    renderAll();
    if (commit) {
      pushHistory();
      renderEditor(true);
    }
    return true;
  }

  // ---------- 工作台色環互動 ----------
  function setHueFromPointer(clientX, clientY, commit = false) {
    const rect = els.wheel.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    let deg = Math.round((Math.atan2(dx, -dy) * 180) / Math.PI);
    if (deg < 0) deg += 360;
    const active = state.colors[state.activeIndex];
    updateActiveColorFromHsl(deg, active.s, active.l, commit);
  }

  let draggingWheel = false;
  els.wheel.addEventListener('pointerdown', (e) => {
    draggingWheel = true;
    els.wheel.setPointerCapture(e.pointerId);
    setHueFromPointer(e.clientX, e.clientY, false);
  });
  els.wheel.addEventListener('pointermove', (e) => {
    if (!draggingWheel) return;
    setHueFromPointer(e.clientX, e.clientY, false);
  });
  els.wheel.addEventListener('pointerup', (e) => {
    if (!draggingWheel) return;
    draggingWheel = false;
    setHueFromPointer(e.clientX, e.clientY, true);
  });
  els.wheel.addEventListener('pointercancel', () => {
    if (!draggingWheel) return;
    draggingWheel = false;
    pushHistory();
  });
  els.wheel.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 10 : 1;
    const active = state.colors[state.activeIndex];
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      updateActiveColorFromHsl(active.h + step, active.s, active.l, true);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      updateActiveColorFromHsl(active.h - step, active.s, active.l, true);
    }
  });

  // ==========================================================================
  // 教學頁面互動色圈視窗 (Learn Modal)
  // ==========================================================================
  const modalState = {
    topicKey: 'triad',
    hue: 155,
    extra: 70,
    demoColors: [],
  };

  function getModalNodes(topic, h, extra) {
    switch (topic.mode) {
      case 'hue':
        return [{ h, s: 78, l: 50, tag: `${h}° 色相`, radiusRatio: 0.78 }];
      case 'saturation':
        return [
          { h, s: extra, l: 50, tag: `飽和度 ${extra}%`, radiusRatio: 0.12 + (extra / 100) * 0.74 },
          { h, s: 100, l: 50, tag: '100% 純色', radiusRatio: 0.86 },
          { h, s: 0, l: 50, tag: '0% 灰階', radiusRatio: 0.08 },
        ];
      case 'lightness':
        return [
          { h, s: 72, l: 82, tag: '淺色 82%', radiusRatio: 0.78 },
          { h, s: 72, l: extra, tag: `目前 ${extra}%`, radiusRatio: 0.78 },
          { h, s: 72, l: 24, tag: '深色 24%', radiusRatio: 0.78 },
        ];
      case 'model-hex':
      case 'model-hsl':
        return [{ h, s: 68, l: 48, tag: `${h}° / 68% / 48%`, radiusRatio: 0.78 }];
      case 'model-rgb':
        return [
          { h: 0, s: 88, l: 50, tag: 'R 紅 (0°)', radiusRatio: 0.78 },
          { h: 120, s: 82, l: 42, tag: 'G 綠 (120°)', radiusRatio: 0.78 },
          { h: 240, s: 88, l: 55, tag: 'B 藍 (240°)', radiusRatio: 0.78 },
        ];
      case 'scheme': {
        if (topic.scheme === 'mono') {
          return [
            { h, s: 25, l: 86, tag: '淺調 L86%', radiusRatio: 0.42 },
            { h, s: 48, l: 64, tag: '中淺 L64%', radiusRatio: 0.6 },
            { h, s: 68, l: 44, tag: '基準 L44%', radiusRatio: 0.76 },
            { h, s: 76, l: 24, tag: '深調 L24%', radiusRatio: 0.88 },
          ];
        }
        const map = {
          analogous: [
            { offset: -30, tag: '-30° 鄰色', s: 62, l: 56 },
            { offset: 0, tag: '0° 基準', s: 68, l: 46 },
            { offset: 30, tag: '+30° 鄰色', s: 62, l: 56 },
          ],
          complement: [
            { offset: 0, tag: '0° 基準色', s: 68, l: 46 },
            { offset: 180, tag: '180° 互補色', s: 74, l: 50 },
          ],
          split: [
            { offset: 0, tag: '0° 基準色', s: 68, l: 46 },
            { offset: 150, tag: '150° 分裂側', s: 66, l: 52 },
            { offset: 210, tag: '210° 分裂側', s: 66, l: 52 },
          ],
          triad: [
            { offset: 0, tag: '0° 基準色', s: 68, l: 46 },
            { offset: 120, tag: '+120° 第二角', s: 65, l: 50 },
            { offset: 240, tag: '+240° 第三角', s: 65, l: 50 },
          ],
          square: [
            { offset: 0, tag: '0° 基準色', s: 68, l: 46 },
            { offset: 90, tag: '+90°', s: 64, l: 50 },
            { offset: 180, tag: '+180°', s: 64, l: 50 },
            { offset: 270, tag: '+270°', s: 64, l: 50 },
          ],
          rectangle: [
            { offset: 0, tag: '0° 基準色', s: 68, l: 46 },
            { offset: 60, tag: '+60°', s: 64, l: 52 },
            { offset: 180, tag: '+180°', s: 64, l: 48 },
            { offset: 240, tag: '+240°', s: 64, l: 52 },
          ],
        };
        const items = map[topic.scheme] || map.triad;
        return items.map((it) => ({
          h: (h + it.offset + 360) % 360,
          s: it.s,
          l: it.l,
          tag: it.tag,
          radiusRatio: 0.78,
        }));
      }
      case 'ratio':
        return [
          { h, s: 22, l: 90, tag: '主色 60%', ratio: 60, radiusRatio: 0.78 },
          { h: (h + 150) % 360, s: 36, l: 34, tag: '輔助 30%', ratio: 30, radiusRatio: 0.78 },
          { h: (h + 35) % 360, s: 68, l: 54, tag: '強調 10%', ratio: 10, radiusRatio: 0.78 },
        ];
      case 'roles':
        return [
          { h, s: 18, l: 91, tag: '主背景（低飽和）', radiusRatio: 0.34 },
          { h: (h + 18) % 360, s: 34, l: 36, tag: '輔助結構色', radiusRatio: 0.58 },
          { h: (h + 165) % 360, s: 78, l: 50, tag: '強調按鈕（高飽和）', radiusRatio: 0.84 },
        ];
      case 'warm-cool': {
        const isWarm = h < 90 || h >= 300;
        return [
          { h, s: 76, l: 50, tag: isWarm ? '目前：暖色系' : '目前：冷色系', radiusRatio: 0.78 },
          { h: 25, s: 85, l: 52, tag: '暖色代表 25°', radiusRatio: 0.78 },
          { h: 205, s: 78, l: 48, tag: '冷色代表 205°', radiusRatio: 0.78 },
        ];
      }
      case 'readability':
        return [
          { h, s: 20, l: extra, tag: `背景 L${extra}%`, radiusRatio: 0.52 },
          { h: (h + 180) % 360, s: 42, l: extra > 55 ? 16 : 94, tag: '文字對比色', radiusRatio: 0.82 },
        ];
      default:
        return [{ h, s: 70, l: 50, tag: `${h}°`, radiusRatio: 0.78 }];
    }
  }

  function renderModalWheel() {
    const canvas = els.modalWheel;
    if (!canvas) return;
    const topic = LEARN_TOPICS[modalState.topicKey] || LEARN_TOPICS.triad;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 250;
    if (canvas.width !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    canvas.style.maxWidth = '100%';

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const outerR = 112;
    const innerR = topic.mode === 'saturation' || topic.mode === 'roles' ? 0 : 62;

    const styles = getComputedStyle(document.body);
    const surfaceColor = styles.getPropertyValue('--surface').trim() || '#ffffff';
    const textColor = styles.getPropertyValue('--text').trim() || '#202522';
    const lineColor = styles.getPropertyValue('--line').trim() || '#d0d5d2';

    if (topic.mode === 'ratio') {
      const nodes = getModalNodes(topic, modalState.hue, modalState.extra);
      let startAngle = -Math.PI / 2;
      nodes.forEach((node) => {
        const sweep = ((node.ratio || 33.3) / 100) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, startAngle, startAngle + sweep);
        ctx.arc(cx, cy, 56, startAngle + sweep, startAngle, true);
        ctx.closePath();
        ctx.fillStyle = hslToHex(node.h, node.s, node.l);
        ctx.fill();
        ctx.strokeStyle = surfaceColor;
        ctx.lineWidth = 3;
        ctx.stroke();

        const mid = startAngle + sweep / 2;
        const lx = cx + 84 * Math.cos(mid);
        const ly = cy + 84 * Math.sin(mid);
        ctx.fillStyle = readableTextOn(hslToHex(node.h, node.s, node.l));
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${node.ratio}%`, lx, ly);

        startAngle += sweep;
      });
    } else {
      const ringLight = topic.mode === 'lightness' ? modalState.extra : 50;
      for (let deg = 0; deg < 360; deg += 1) {
        const a0 = ((deg - 90.6) * Math.PI) / 180;
        const a1 = ((deg - 89.4) * Math.PI) / 180;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, outerR, a0, a1);
        ctx.closePath();
        ctx.fillStyle = `hsl(${deg}, 88%, ${ringLight}%)`;
        ctx.fill();
      }

      if (topic.mode === 'saturation' || topic.mode === 'roles') {
        const radGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, outerR);
        radGrad.addColorStop(0, 'rgba(135, 138, 136, 1)');
        radGrad.addColorStop(1, 'rgba(135, 138, 136, 0)');
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
        ctx.fillStyle = radGrad;
        ctx.fill();

        const targetR = (0.12 + (modalState.extra / 100) * 0.74) * outerR;
        ctx.beginPath();
        ctx.arc(cx, cy, targetR, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.beginPath();
        ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
        ctx.fillStyle = surfaceColor;
        ctx.fill();
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    if (topic.mode === 'warm-cool') {
      const aTop = (-90 * Math.PI) / 180;
      const aBot = (90 * Math.PI) / 180;
      ctx.beginPath();
      ctx.moveTo(cx + outerR * Math.cos(aTop), cy + outerR * Math.sin(aTop));
      ctx.lineTo(cx + outerR * Math.cos(aBot), cy + outerR * Math.sin(aBot));
      ctx.strokeStyle = textColor;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.fillText('暖色 →', cx + 30, cy - 8);
      ctx.fillText('← 冷色', cx - 30, cy + 14);
    }

    const nodes = getModalNodes(topic, modalState.hue, modalState.extra);
    modalState.demoColors = nodes.map((n) => ({
      hex: hslToHex(n.h, n.s, n.l),
      tag: n.tag,
      ratio: n.ratio || Math.round(100 / nodes.length),
      h: n.h,
      s: n.s,
      l: n.l,
    }));

    if (topic.mode !== 'ratio') {
      const pts = nodes.map((n) => {
        const rad = (n.h * Math.PI) / 180;
        const r = outerR * (n.radiusRatio ?? 0.78);
        return {
          x: cx + r * Math.sin(rad),
          y: cy - r * Math.cos(rad),
          hex: hslToHex(n.h, n.s, n.l),
          h: n.h,
        };
      });

      if (pts.length >= 2) {
        ctx.beginPath();
        pts.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        if (pts.length >= 3) ctx.closePath();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        if (pts.length >= 3) ctx.fill();
        ctx.strokeStyle = textColor;
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (pts.length === 1) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(pts[0].x, pts[0].y);
        ctx.strokeStyle = textColor;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      pts.forEach((p, idx) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, idx === 0 ? 10 : 8, 0, Math.PI * 2);
        ctx.fillStyle = p.hex;
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      if (innerR > 0) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (topic.mode === 'readability' && modalState.demoColors.length >= 2) {
          const bgHex = modalState.demoColors[0].hex;
          const fgHex = modalState.demoColors[1].hex;
          const contrast = getContrast(fgHex, bgHex);
          ctx.beginPath();
          ctx.arc(cx, cy, innerR - 6, 0, Math.PI * 2);
          ctx.fillStyle = bgHex;
          ctx.fill();
          ctx.fillStyle = fgHex;
          ctx.font = 'bold 18px system-ui, sans-serif';
          ctx.fillText('Aa 閱讀', cx, cy - 8);
          ctx.font = '11px monospace';
          ctx.fillText(`${contrast.toFixed(1)} : 1`, cx, cy + 12);
        } else {
          const primaryHex = modalState.demoColors[0].hex;
          ctx.beginPath();
          ctx.arc(cx, cy, 22, 0, Math.PI * 2);
          ctx.fillStyle = primaryHex;
          ctx.fill();
          ctx.strokeStyle = lineColor;
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.fillStyle = textColor;
          ctx.font = 'bold 12px monospace';
          ctx.fillText(`${modalState.hue}°`, cx, cy + 35);
        }
      }
    }

    els.modalSwatches.innerHTML = '';
    modalState.demoColors.forEach((item) => {
      const rgb = hexToRgb(item.hex);
      const card = document.createElement('div');
      card.className = 'modal-swatch';

      const colorBox = document.createElement('div');
      colorBox.className = 'modal-swatch-color';
      colorBox.style.background = item.hex;
      colorBox.style.color = readableTextOn(item.hex);
      colorBox.textContent = item.tag;

      const meta = document.createElement('div');
      meta.className = 'modal-swatch-meta';
      meta.innerHTML = `
        <strong>${item.hex}</strong>
        <span class="muted">RGB(${rgb.r}, ${rgb.g}, ${rgb.b})</span>
        <span class="muted">HSL(${item.h}°, ${item.s}%, ${item.l}%)</span>
      `;

      card.append(colorBox, meta);
      els.modalSwatches.appendChild(card);
    });
  }

  function openLearnTopic(topicKey) {
    const topic = LEARN_TOPICS[topicKey];
    if (!topic || !els.learnModal) return;

    modalState.topicKey = topicKey;
    modalState.hue = topic.defaultHue ?? 155;
    modalState.extra = topic.extraDefault ?? 70;

    els.modalCategory.textContent = topic.category;
    els.modalTitle.textContent = topic.title;
    els.modalDesc.textContent = topic.desc;

    els.modalHue.value = String(modalState.hue);
    els.modalHueValue.textContent = `${modalState.hue}°`;

    if (topic.extraLabel) {
      els.modalExtraControl.hidden = false;
      els.modalExtraLabel.textContent = topic.extraLabel;
      els.modalExtraSlider.value = String(modalState.extra);
      els.modalExtraValue.textContent = `${modalState.extra}%`;
    } else {
      els.modalExtraControl.hidden = true;
    }

    renderModalWheel();

    if (typeof els.learnModal.showModal === 'function') {
      if (!els.learnModal.open) els.learnModal.showModal();
    } else {
      els.learnModal.setAttribute('open', '');
    }
  }

  function closeLearnModal() {
    if (!els.learnModal) return;
    if (typeof els.learnModal.close === 'function') {
      els.learnModal.close();
    } else {
      els.learnModal.removeAttribute('open');
    }
  }

  function initLearnInteractions() {
    if (!els.learn) return;

    els.learn.querySelectorAll('dt[data-topic]').forEach((dt) => {
      const topicKey = dt.dataset.topic;
      const dd = dt.nextElementSibling && dt.nextElementSibling.tagName === 'DD' ? dt.nextElementSibling : null;

      dt.setAttribute('tabindex', '0');
      dt.setAttribute('role', 'button');

      const trigger = () => openLearnTopic(topicKey);
      dt.addEventListener('click', trigger);
      dt.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          trigger();
        }
      });

      if (dd) {
        dd.setAttribute('data-topic-desc', topicKey);
        dd.addEventListener('click', trigger);
        dd.addEventListener('mouseenter', () => dt.classList.add('is-hovered'));
        dd.addEventListener('mouseleave', () => dt.classList.remove('is-hovered'));
        dt.addEventListener('mouseenter', () => dd.classList.add('is-hovered'));
        dt.addEventListener('mouseleave', () => dd.classList.remove('is-hovered'));
      }
    });

    if (els.modalClose) els.modalClose.addEventListener('click', closeLearnModal);
    if (els.modalDone) els.modalDone.addEventListener('click', closeLearnModal);

    if (els.learnModal) {
      els.learnModal.addEventListener('click', (e) => {
        if (e.target === els.learnModal) closeLearnModal();
      });
    }

    if (els.modalHue) {
      els.modalHue.addEventListener('input', () => {
        modalState.hue = Number(els.modalHue.value);
        els.modalHueValue.textContent = `${modalState.hue}°`;
        renderModalWheel();
      });
    }

    if (els.modalExtraSlider) {
      els.modalExtraSlider.addEventListener('input', () => {
        modalState.extra = Number(els.modalExtraSlider.value);
        els.modalExtraValue.textContent = `${modalState.extra}%`;
        renderModalWheel();
      });
    }

    if (els.modalWheel) {
      let draggingModalWheel = false;
      const updateFromModalWheel = (clientX, clientY) => {
        const rect = els.modalWheel.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        let deg = Math.round((Math.atan2(clientX - cx, -(clientY - cy)) * 180) / Math.PI);
        if (deg < 0) deg += 360;
        modalState.hue = deg;
        els.modalHue.value = String(deg);
        els.modalHueValue.textContent = `${deg}°`;
        renderModalWheel();
      };

      els.modalWheel.addEventListener('pointerdown', (e) => {
        draggingModalWheel = true;
        els.modalWheel.setPointerCapture(e.pointerId);
        updateFromModalWheel(e.clientX, e.clientY);
      });
      els.modalWheel.addEventListener('pointermove', (e) => {
        if (!draggingModalWheel) return;
        updateFromModalWheel(e.clientX, e.clientY);
      });
      els.modalWheel.addEventListener('pointerup', () => {
        draggingModalWheel = false;
      });
      els.modalWheel.addEventListener('pointercancel', () => {
        draggingModalWheel = false;
      });
    }

    if (els.modalApply) {
      els.modalApply.addEventListener('click', () => {
        const samples = modalState.demoColors;
        if (!samples || samples.length === 0) return;

        let nextColors;
        if (samples.length === 1) {
          const base = samples[0];
          nextColors = [
            createColorItem(hslToHex(base.h, 16, 92), false, 60),
            createColorItem(base.hex, false, 30),
            createColorItem(hslToHex((base.h + 180) % 360, 68, 48), false, 10),
          ];
        } else {
          nextColors = samples.slice(0, MAX_COLORS).map((c) => createColorItem(c.hex, false, c.ratio));
          const sum = nextColors.reduce((a, b) => a + b.ratio, 0);
          if (sum !== 100) {
            nextColors[0].ratio += 100 - sum;
          }
        }

        const topic = LEARN_TOPICS[modalState.topicKey];
        state.colors = nextColors;
        state.activeIndex = 0;
        state.baseIndex = 0;
        if (topic?.scheme) state.scheme = topic.scheme;
        state.preset = 'custom';
        state.linkMode = 'linked';
        assignRolesSmart();
        pushHistory();
        closeLearnModal();
        window.location.hash = '#studio';
        renderAll();
      });
    }
  }

  // ---------- 導覽分頁切換 (#studio / #learn / #editor) ----------
  function syncRoute() {
    const hash = window.location.hash;
    const route = hash === '#learn' ? 'learn' : hash === '#editor' ? 'editor' : 'studio';

    if (els.studio) els.studio.hidden = route !== 'studio';
    if (els.learn) els.learn.hidden = route !== 'learn';
    if (els.editor) els.editor.hidden = route !== 'editor';

    [
      [els.studioLink, route === 'studio'],
      [els.learnLink, route === 'learn'],
      [els.editorLink, route === 'editor'],
    ].forEach(([linkEl, isActive]) => {
      if (!linkEl) return;
      if (isActive) linkEl.setAttribute('aria-current', 'page');
      else linkEl.removeAttribute('aria-current');
    });

    if (route === 'studio') {
      if (webEditorState.needsPreviewSync) {
        syncEditorToPreview({ markCustom: true });
      }
      resizePreviewFrame();
    } else if (route === 'editor') {
      initWebEditorIfNeeded();
      syncEditorThemeVars();
      renderEditorSwatches();
      syncEditorColorInputs(webEditorState.selectedEl || els.weCanvas);
    }
  }

  // ---------- 深色模式 ----------
  function setDarkMode(isDark) {
    state.dark = isDark;
    document.body.classList.toggle('dark', isDark);
    els.theme.setAttribute('aria-label', isDark ? '切換淺色模式' : '切換深色模式');
    els.theme.innerHTML = isDark ? '☀ <span>淺色</span>' : '☾ <span>深色</span>';
    if (els.learnModal && els.learnModal.open) {
      renderModalWheel();
    }
  }

  // ---------- 事件綁定 ----------
  window.addEventListener('hashchange', syncRoute);

  els.theme.addEventListener('click', () => {
    setDarkMode(!state.dark);
  });

  els.undo.addEventListener('click', undo);
  els.redo.addEventListener('click', redo);

  document.addEventListener('keydown', (e) => {
    const activeEl = document.activeElement;
    const tag = activeEl?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || activeEl?.isContentEditable) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      redo();
    }
  });

  els.reset.addEventListener('click', () => {
    state.colors = DEFAULT_PALETTE.map((c) => createColorItem(c.hex, c.locked, c.ratio));
    state.activeIndex = 0;
    state.baseIndex = 1;
    state.scheme = 'triad';
    state.ratioMode = 'auto';
    state.preset = '60-30-10';
    state.linkMode = 'linked';
    assignRolesByRatio();
    els.generationMessage.textContent = '已重設為預設配色。';
    els.colorError.textContent = '';
    pushHistory();
    renderAll();
  });

  els.add.addEventListener('click', () => {
    if (state.colors.length >= MAX_COLORS) return;
    const last = state.colors[state.colors.length - 1];
    const nextH = (last.h + 45) % 360;
    const nextS = clamp(last.s + 8, 25, 85);
    const nextL = clamp(last.l + (last.l > 55 ? -15 : 15), 22, 85);
    state.colors.push(createColorItem(hslToHex(nextH, nextS, nextL), false, 0));
    state.activeIndex = state.colors.length - 1;

    if (state.ratioMode === 'auto') {
      if (state.preset !== 'custom') {
        applyPreset(state.preset);
      } else {
        setAutoRatio(state.activeIndex, 10);
      }
    }
    if (state.linkMode === 'linked') assignRolesByRatio();
    pushHistory();
    renderAll();
  });

  els.base.addEventListener('change', () => {
    state.baseIndex = Number(els.base.value);
  });

  els.scheme.addEventListener('change', () => {
    state.scheme = els.scheme.value;
  });

  els.generate.addEventListener('click', generatePalette);

  els.picker.addEventListener('input', () => {
    updateActiveColorFromHex(els.picker.value, false);
  });
  els.picker.addEventListener('change', () => {
    pushHistory();
  });

  els.hex.addEventListener('input', () => {
    const norm = normalizeHex(els.hex.value);
    if (norm) {
      updateActiveColorFromHex(norm, false);
    }
  });
  els.hex.addEventListener('change', () => {
    updateActiveColorFromHex(els.hex.value, true);
  });

  [els.r, els.g, els.b].forEach((input) => {
    input.addEventListener('input', () => {
      if (els.r.value === '' || els.g.value === '' || els.b.value === '') return;
      const rv = Number(els.r.value);
      const gv = Number(els.g.value);
      const bv = Number(els.b.value);
      if (!Number.isFinite(rv) || !Number.isFinite(gv) || !Number.isFinite(bv)) return;
      updateActiveColorFromRgb(rv, gv, bv, false);
    });
    input.addEventListener('change', () => {
      const rv = Number(els.r.value);
      const gv = Number(els.g.value);
      const bv = Number(els.b.value);
      updateActiveColorFromRgb(
        Number.isFinite(rv) ? rv : 0,
        Number.isFinite(gv) ? gv : 0,
        Number.isFinite(bv) ? bv : 0,
        true
      );
    });
  });

  [els.h, els.s, els.l].forEach((input) => {
    input.addEventListener('input', () => {
      if (els.h.value === '' || els.s.value === '' || els.l.value === '') return;
      const hv = Number(els.h.value);
      const sv = Number(els.s.value);
      const lv = Number(els.l.value);
      if (!Number.isFinite(hv) || !Number.isFinite(sv) || !Number.isFinite(lv)) return;
      updateActiveColorFromHsl(hv, sv, lv, false);
    });
    input.addEventListener('change', () => {
      const hv = Number(els.h.value);
      const sv = Number(els.s.value);
      const lv = Number(els.l.value);
      updateActiveColorFromHsl(
        Number.isFinite(hv) ? hv : 0,
        Number.isFinite(sv) ? sv : 0,
        Number.isFinite(lv) ? lv : 0,
        true
      );
    });
  });

  els.sat.addEventListener('input', () => {
    const active = state.colors[state.activeIndex];
    updateActiveColorFromHsl(active.h, Number(els.sat.value), active.l, false);
  });
  els.sat.addEventListener('change', pushHistory);

  els.light.addEventListener('input', () => {
    const active = state.colors[state.activeIndex];
    updateActiveColorFromHsl(active.h, active.s, Number(els.light.value), false);
  });
  els.light.addEventListener('change', pushHistory);

  els.ratioMode.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-mode]');
    if (!btn) return;
    state.ratioMode = btn.dataset.mode;
    if (state.ratioMode === 'auto') {
      const total = state.colors.reduce((sum, c) => sum + (Number(c.ratio) || 0), 0);
      if (total !== 100) {
        setAutoRatio(0, state.colors[0].ratio);
      }
      if (state.linkMode === 'linked') {
        assignRolesByRatio();
      }
    }
    pushHistory();
    renderAll();
  });

  els.preset.addEventListener('change', () => {
    const val = els.preset.value;
    if (val === 'custom') return;
    state.ratioMode = 'auto';
    applyPreset(val);
    if (state.linkMode === 'linked') assignRolesByRatio();
    pushHistory();
    renderAll();
  });

  els.device.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-device]');
    if (!btn) return;
    state.device = btn.dataset.device;
    renderPreviewControls();
  });

  els.linkMode.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-link]');
    if (!btn) return;
    state.linkMode = btn.dataset.link;
    if (state.linkMode === 'linked') {
      assignRolesByRatio();
    }
    pushHistory();
    renderAll();
  });

  els.autoRoles.addEventListener('click', () => {
    assignRolesSmart();
    if (state.linkMode === 'linked') {
      state.linkMode = 'independent';
      renderPreviewControls();
    }
    pushHistory();
    renderRoles();
    renderCssOutput();
    updatePreview();
  });

  if (els.copyCss) {
    els.copyCss.addEventListener('click', () => {
      copyText(buildCssVariablesText());
      flashButtonLabel(els.copyCss, '已複製 CSS！', 1200);
    });
  }

  if (els.downloadCss) {
    els.downloadCss.addEventListener('click', () => {
      const blob = new Blob([buildCssVariablesText() + '\n'], { type: 'text/css;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'color-studio-palette.css';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }

  // 網頁編輯分頁事件綁定
  if (els.weBackStudio) {
    els.weBackStudio.addEventListener('click', () => {
      if (webEditorState.hasCustomMarkup || webEditorState.needsPreviewSync) {
        syncEditorToPreview({ markCustom: webEditorState.hasCustomMarkup });
      }
      window.location.hash = '#studio';
    });
  }

  if (els.weAddBox) {
    els.weAddBox.addEventListener('click', () => {
      if (!els.weCanvas) return;
      const container = getEditorInsertContainer();
      const box = createEditorBox(container === els.weCanvas);
      container.appendChild(box);
      selectEditorElement(box);
      box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      syncEditorToPreview();
    });
  }

  if (els.weAddGrid) {
    els.weAddGrid.addEventListener('click', () => {
      if (!els.weCanvas) return;
      const grid = document.createElement('div');
      grid.className = 'we-new-grid';
      grid.setAttribute('data-we-editable', 'box');
      grid.setAttribute('data-we-name', '雙欄並排框');
      grid.append(createEditorBox(false), createEditorBox(false));
      els.weCanvas.appendChild(grid);
      selectEditorElement(grid);
      grid.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      syncEditorToPreview();
    });
  }

  if (els.weAddHeading) {
    els.weAddHeading.addEventListener('click', () => {
      if (!els.weCanvas) return;
      const container = getEditorInsertContainer();
      const h2 = document.createElement('h2');
      h2.className = 'we-new-heading';
      if (container === els.weCanvas) h2.style.margin = '0 6% 12px';
      h2.contentEditable = 'true';
      h2.setAttribute('data-we-editable', 'text');
      h2.setAttribute('data-we-name', '新增標題');
      h2.textContent = '新標題文字';
      container.appendChild(h2);
      selectEditorElement(h2);
      h2.focus();
      syncEditorToPreview();
    });
  }

  if (els.weAddText) {
    els.weAddText.addEventListener('click', () => {
      if (!els.weCanvas) return;
      const container = getEditorInsertContainer();
      const p = document.createElement('p');
      p.className = 'we-new-text';
      if (container === els.weCanvas) p.style.margin = '0 6% 16px';
      p.contentEditable = 'true';
      p.setAttribute('data-we-editable', 'text');
      p.setAttribute('data-we-name', '新增文字');
      p.textContent = '這是一段新增的文字內容，點擊即可直接編輯。';
      container.appendChild(p);
      selectEditorElement(p);
      p.focus();
      syncEditorToPreview();
    });
  }

  if (els.weAddBtn) {
    els.weAddBtn.addEventListener('click', () => {
      if (!els.weCanvas) return;
      const container = getEditorInsertContainer();
      const btn = document.createElement('a');
      btn.className = 'we-new-btn';
      if (container === els.weCanvas) btn.style.margin = '0 6% 16px';
      btn.href = '#';
      btn.contentEditable = 'true';
      btn.setAttribute('data-we-editable', 'text');
      btn.setAttribute('data-we-name', '新增按鈕');
      btn.textContent = '按鈕文字';
      container.appendChild(btn);
      selectEditorElement(btn);
      btn.focus();
      syncEditorToPreview();
    });
  }

  if (els.weMoveUp) {
    els.weMoveUp.addEventListener('click', () => {
      const sel = webEditorState.selectedEl;
      if (!sel || sel === els.weCanvas) return;
      const prev = sel.previousElementSibling;
      if (prev) {
        sel.parentNode.insertBefore(sel, prev);
        syncEditorToPreview();
      }
    });
  }

  if (els.weMoveDown) {
    els.weMoveDown.addEventListener('click', () => {
      const sel = webEditorState.selectedEl;
      if (!sel || sel === els.weCanvas) return;
      const next = sel.nextElementSibling;
      if (next) {
        sel.parentNode.insertBefore(next, sel);
        syncEditorToPreview();
      }
    });
  }

  if (els.weDuplicate) {
    els.weDuplicate.addEventListener('click', () => {
      const sel = webEditorState.selectedEl;
      if (!sel || sel === els.weCanvas) return;
      const clone = sel.cloneNode(true);
      clone.removeAttribute('data-we-selected');
      clone.querySelectorAll('[data-we-selected]').forEach((node) => {
        node.removeAttribute('data-we-selected');
      });
      sel.parentNode.insertBefore(clone, sel.nextSibling);
      selectEditorElement(clone);
      syncEditorToPreview();
    });
  }

  if (els.weDelete) {
    els.weDelete.addEventListener('click', () => {
      const sel = webEditorState.selectedEl;
      if (!sel || sel === els.weCanvas) return;
      selectEditorElement(els.weCanvas);
      sel.remove();
      syncEditorToPreview();
    });
  }

  if (els.weReset) {
    els.weReset.addEventListener('click', () => resetWebEditorCanvas({ syncPreview: true }));
  }

  if (els.weDownloadHtml) {
    els.weDownloadHtml.addEventListener('click', downloadEditedHtml);
  }

  if (els.wePickBg) {
    els.wePickBg.addEventListener('input', () =>
      applyEditorColor('bg', els.wePickBg.value, -1, { immediate: false })
    );
    els.wePickBg.addEventListener('change', () =>
      applyEditorColor('bg', els.wePickBg.value, -1, { immediate: true })
    );
  }
  if (els.wePickText) {
    els.wePickText.addEventListener('input', () =>
      applyEditorColor('text', els.wePickText.value, -1, { immediate: false })
    );
    els.wePickText.addEventListener('change', () =>
      applyEditorColor('text', els.wePickText.value, -1, { immediate: true })
    );
  }
  if (els.wePickBorder) {
    els.wePickBorder.addEventListener('input', () =>
      applyEditorColor('border', els.wePickBorder.value, -1, { immediate: false })
    );
    els.wePickBorder.addEventListener('change', () =>
      applyEditorColor('border', els.wePickBorder.value, -1, { immediate: true })
    );
  }

  if (els.weTransparentBg) {
    els.weTransparentBg.addEventListener('click', () => {
      const sel = webEditorState.selectedEl && els.weCanvas?.contains(webEditorState.selectedEl)
        ? webEditorState.selectedEl
        : els.weCanvas;
      if (!sel) return;
      sel.style.setProperty('background-color', 'transparent', 'important');
      sel.style.setProperty('background-image', 'none', 'important');
      if (els.weStatus) {
        const name =
          sel === els.weCanvas
            ? '整體頁面背景'
            : sel.getAttribute('data-we-name') || '元素';
        els.weStatus.textContent = `目前選取：${name}（背景透明）`;
      }
      syncEditorToPreview();
    });
  }

  if (els.weColorTarget) {
    els.weColorTarget.addEventListener('change', () => {
      syncEditorColorInputs(webEditorState.selectedEl || els.weCanvas);
    });
  }

  if (els.weCanvas) {
    els.weCanvas.addEventListener('click', (e) => {
      const editable = e.target.closest('[data-we-editable]');
      if (editable) {
        if (editable.tagName === 'A') e.preventDefault();
        selectEditorElement(editable);
      } else {
        selectEditorElement(els.weCanvas);
      }
    });

    els.weCanvas.addEventListener('compositionstart', () => {
      webEditorState.isComposing = true;
    });

    els.weCanvas.addEventListener('compositionend', () => {
      webEditorState.isComposing = false;
      scheduleEditorSync(60);
    });

    els.weCanvas.addEventListener('input', () => {
      if (!webEditorState.isComposing) {
        scheduleEditorSync(120);
      }
    });
  }

  if (els.preview) {
    els.preview.addEventListener('load', () => {
      try {
        const doc = els.preview.contentDocument;
        const bodyHtml = doc?.body?.innerHTML?.trim();
        const bodyText = doc?.body?.innerText?.trim();
        const hasSrcdoc = Boolean(els.preview.getAttribute('srcdoc'));

        if (!webEditorState.hasCustomMarkup && !hasSrcdoc) {
          if (!bodyText && !fallbackInjected) {
            fallbackInjected = true;
            els.preview.srcdoc = buildFallbackPreviewHTML();
            return;
          }
          if (
            bodyHtml &&
            !fallbackInjected &&
            webEditorState.initialized &&
            !webEditorState.loadedFromRealPreview
          ) {
            const extracted = extractOriginalPreviewData();
            webEditorState.rawOriginalCss = extracted.cssText;
            webEditorState.originalBodyHtml = extracted.bodyHtml;
            webEditorState.loadedFromRealPreview = true;
            resetWebEditorCanvas({ syncPreview: false });
          }
        }
      } catch (_) {
        // 若為跨來源頁面則直接送出 postMessage
      }
      updatePreview();
    });
  }

  window.addEventListener('resize', resizePreviewFrame);
  if ('ResizeObserver' in window && els.frameArea) {
    new ResizeObserver(resizePreviewFrame).observe(els.frameArea);
  }

  // ---------- 初始化 ----------
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    setDarkMode(true);
  }
  initLearnInteractions();
  assignRolesByRatio();
  pushHistory();
  syncRoute();
  renderAll();
})();
