const $ = (id) => document.getElementById(id);

let colors = [
  { hex: '#E4F0EC', ratio: 60, role: '背景色' },
  { hex: '#2E7D6B', ratio: 30, role: '主色' },
  { hex: '#E07A5F', ratio: 10, role: '強調色' },
];
let editingId = null;
let authMode = 'login';

function hexToHsl(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: l * 100 };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return { h, s: s * 100, l: l * 100 };
}

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s /= 100;
  l /= 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let rgb;
  if (h < 60) rgb = [c, x, 0];
  else if (h < 120) rgb = [x, c, 0];
  else if (h < 180) rgb = [0, c, x];
  else if (h < 240) rgb = [0, x, c];
  else if (h < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  const toHex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return ('#' + rgb.map(toHex).join('')).toUpperCase();
}

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

function generatePalette() {
  const baseHex = $('baseHex').value.trim().toUpperCase();
  if (!/^#[0-9A-F]{6}$/.test(baseHex)) {
    $('studioError').textContent = 'HEX 色碼格式不正確，要像 #2E7D6B 這樣';
    return;
  }
  $('studioError').textContent = '';

  const { h, s } = hexToHsl(baseHex);
  const scheme = $('scheme').value;

  const bg = hslToHex(h, clamp(s, 10, 45), 92);
  const primary = baseHex;
  let accent;
  if (scheme === 'analogous') accent = hslToHex(h + 40, clamp(s, 40, 80), 55);
  else if (scheme === 'complementary') accent = hslToHex(h + 180, clamp(s, 40, 80), 55);
  else if (scheme === 'triad') accent = hslToHex(h + 120, clamp(s, 40, 80), 55);
  else accent = hslToHex(h, clamp(s, 30, 80), 25);

  colors = [
    { hex: bg, ratio: 60, role: '背景色' },
    { hex: primary, ratio: 30, role: '主色' },
    { hex: accent, ratio: 10, role: '強調色' },
  ];
  renderColors();
}

function renderColors() {
  const box = $('colorCards');
  box.innerHTML = '';

  colors.forEach((color, i) => {
    const card = document.createElement('div');
    card.className = 'color-card';
    card.style.background = color.hex;

    const label = document.createElement('div');
    label.textContent = `${color.role} · ${color.ratio}%`;

    const picker = document.createElement('input');
    picker.type = 'color';
    picker.value = color.hex;
    picker.addEventListener('input', () => {
      colors[i].hex = picker.value.toUpperCase();
      card.style.background = colors[i].hex;
      hexText.value = colors[i].hex;
      renderBarAndPreview();
    });

    const hexText = document.createElement('input');
    hexText.type = 'text';
    hexText.value = color.hex;
    hexText.maxLength = 7;
    hexText.addEventListener('change', () => {
      const value = hexText.value.trim().toUpperCase();
      if (/^#[0-9A-F]{6}$/.test(value)) {
        colors[i].hex = value;
        $('studioError').textContent = '';
      } else {
        $('studioError').textContent = 'HEX 色碼格式不正確，要像 #2E7D6B 這樣';
      }
      renderColors();
    });

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.textContent = '複製';
    copyBtn.addEventListener('click', () => copyText(color.hex, `已複製 ${color.hex}`));

    card.append(label, picker, hexText, copyBtn);
    box.appendChild(card);
  });

  renderBarAndPreview();
}

function renderBarAndPreview() {
  const bar = $('ratioBar');
  bar.innerHTML = '';
  colors.forEach((color) => {
    const seg = document.createElement('div');
    seg.style.width = color.ratio + '%';
    seg.style.background = color.hex;
    bar.appendChild(seg);
  });

  const preview = $('preview');
  preview.style.setProperty('--p-bg', colors[0].hex);
  preview.style.setProperty('--p-primary', colors[1].hex);
  preview.style.setProperty('--p-accent', colors[2].hex);
}

async function copyText(text, message) {
  try {
    await navigator.clipboard.writeText(text);
    $('saveMessage').textContent = message;
  } catch {
    $('saveMessage').textContent = '複製失敗，請手動複製：' + text;
  }
}

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem('token');
  if (token) headers.Authorization = 'Bearer ' + token;

  const res = await fetch(path, { ...options, headers });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || '發生錯誤，請稍後再試');
  return data;
}

function updateAuthUI() {
  const name = localStorage.getItem('userName');
  $('loginLink').hidden = !!name;
  $('userArea').hidden = !name;
  $('userName').textContent = name ? `Hi, ${name}` : '';
}

async function handleAuthSubmit(event) {
  event.preventDefault();
  const name = $('authName').value.trim();
  const email = $('authEmail').value.trim();
  const password = $('authPassword').value;

  if (authMode === 'register' && !name) return showAuthError('請輸入姓名');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showAuthError('Email 格式不正確');
  if (password.length < 8) return showAuthError('密碼至少 8 個字');
  showAuthError('');

  try {
    if (authMode === 'register') {
      await api('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
    }
    const { token, user } = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem('token', token);
    localStorage.setItem('userName', user.name);
    updateAuthUI();
    location.hash = '#my';
  } catch (err) {
    showAuthError(err.message);
  }
}

function showAuthError(message) {
  $('authError').textContent = message;
}

function toggleAuthMode() {
  authMode = authMode === 'login' ? 'register' : 'login';
  const isRegister = authMode === 'register';
  $('authTitle').textContent = isRegister ? '註冊' : '登入';
  $('authSubmit').textContent = isRegister ? '註冊並登入' : '登入';
  $('authToggle').textContent = isRegister ? '已經有帳號？去登入' : '還沒有帳號？去註冊';
  $('nameField').hidden = !isRegister;
  showAuthError('');
}

async function savePalette() {
  const name = $('paletteName').value.trim();
  if (!name) {
    $('saveMessage').textContent = '請先輸入配色名稱';
    return;
  }
  if (!localStorage.getItem('token')) {
    $('saveMessage').textContent = '儲存配色需要先登入';
    location.hash = '#login';
    return;
  }

  const body = JSON.stringify({
    name,
    colors: colors.map((c) => ({ hex: c.hex, ratio: c.ratio })),
  });

  try {
    const isEditing = editingId !== null;
    const saved = isEditing
      ? await api(`/api/palettes/${editingId}`, { method: 'PUT', body })
      : await api('/api/palettes', { method: 'POST', body });

    // 儲存或更新成功後結束編輯模式，避免下次儲存覆蓋既有配色。
    cancelEdit();
    $('saveMessage').textContent =
      `已${isEditing ? '更新' : '儲存'}「${saved.name}」，到「我的配色」可以查看；可繼續新增其他配色。`;
  } catch (err) {
    $('saveMessage').textContent = err.message;
  }
}

function cancelEdit() {
  editingId = null;
  $('paletteName').value = '';
  $('saveBtn').textContent = '儲存配色';
  $('cancelEditBtn').hidden = true;
  $('saveMessage').textContent = '';
}

async function loadMyPalettes() {
  const list = $('paletteList');
  list.innerHTML = '';

  if (!localStorage.getItem('token')) {
    $('myMessage').textContent = '請先登入，才能查看你儲存的配色。';
    return;
  }

  try {
    const palettes = await api('/api/palettes');
    $('myMessage').textContent = palettes.length
      ? `共 ${palettes.length} 組配色`
      : '還沒有儲存的配色，去工作台產生一組吧。';

    palettes.forEach((palette) => {
      const card = document.createElement('section');
      card.className = 'card palette-card';

      const title = document.createElement('h2');
      title.textContent = palette.name;

      const swatches = document.createElement('div');
      swatches.className = 'swatches';
      palette.colors.forEach((c) => {
        const sw = document.createElement('div');
        sw.style.background = c.hex;
        sw.style.flexGrow = c.ratio;
        sw.title = c.hex;
        swatches.appendChild(sw);
      });

      const hexLine = document.createElement('p');
      hexLine.className = 'muted';
      hexLine.textContent = palette.colors.map((c) => c.hex).join('　');

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.textContent = '載入編輯';
      editBtn.addEventListener('click', () => editPalette(palette._id));

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.textContent = '刪除';
      deleteBtn.addEventListener('click', () => deletePalette(palette));

      card.append(title, swatches, hexLine, editBtn, deleteBtn);
      list.appendChild(card);
    });
  } catch (err) {
    $('myMessage').textContent = err.message;
  }
}

async function editPalette(id) {
  try {
    const palette = await api(`/api/palettes/${id}`);
    const roles = ['背景色', '主色', '強調色'];
    colors = palette.colors.map((c, i) => ({
      hex: c.hex,
      ratio: c.ratio,
      role: roles[i] || `顏色 ${i + 1}`,
    }));
    editingId = palette._id;
    $('paletteName').value = palette.name;
    $('saveBtn').textContent = '更新配色';
    $('cancelEditBtn').hidden = false;
    $('saveMessage').textContent = `正在編輯「${palette.name}」，改完按更新配色`;
    renderColors();
    location.hash = '#studio';
  } catch (err) {
    $('myMessage').textContent = err.message;
  }
}

async function deletePalette(palette) {
  if (!confirm(`確定要刪除「${palette.name}」嗎？`)) return;
  try {
    await api(`/api/palettes/${palette._id}`, { method: 'DELETE' });
    if (editingId === palette._id) cancelEdit();
    loadMyPalettes();
  } catch (err) {
    $('myMessage').textContent = err.message;
  }
}

function showView() {
  const page = (location.hash || '#studio').slice(1);
  ['studio', 'learn', 'my', 'login'].forEach((name) => {
    $('view-' + name).hidden = name !== page;
  });
  if (page === 'my') loadMyPalettes();
}

window.addEventListener('hashchange', showView);

$('generateBtn').addEventListener('click', generatePalette);
$('baseColor').addEventListener('input', (e) => {
  $('baseHex').value = e.target.value.toUpperCase();
});
$('baseHex').addEventListener('change', (e) => {
  const value = e.target.value.trim().toUpperCase();
  if (/^#[0-9A-F]{6}$/.test(value)) $('baseColor').value = value;
});
$('saveBtn').addEventListener('click', savePalette);
$('cancelEditBtn').addEventListener('click', cancelEdit);
$('copyCssBtn').addEventListener('click', () => {
  const css = `:root {\n  --color-bg: ${colors[0].hex};\n  --color-primary: ${colors[1].hex};\n  --color-accent: ${colors[2].hex};\n}`;
  copyText(css, '已複製 CSS 變數');
});
$('authForm').addEventListener('submit', handleAuthSubmit);
$('authToggle').addEventListener('click', toggleAuthMode);
$('logoutBtn').addEventListener('click', () => {
  localStorage.removeItem('token');
  localStorage.removeItem('userName');
  cancelEdit();
  updateAuthUI();
  location.hash = '#studio';
});
document.querySelectorAll('.try-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    $('scheme').value = btn.dataset.scheme;
    generatePalette();
    location.hash = '#studio';
  });
});

updateAuthUI();
renderColors();
showView();
