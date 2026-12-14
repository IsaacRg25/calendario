const STORAGE_KEY = 'advent_paris_custom_opened';
const MODE_KEY = 'advent_paris_custom_preview_mode';

let openedDays = new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'));
let isPreviewMode = JSON.parse(localStorage.getItem(MODE_KEY) ?? 'true');
let activeGameLoop = null; // Para detener el juego al cerrar el modal

const gridEl = document.getElementById('calendar-grid');
const progressTextEl = document.getElementById('progress-text');
const toggleModeBtn = document.getElementById('toggle-mode-btn');
const modeIndicatorEl = document.getElementById('mode-indicator');
const modeLabelEl = document.getElementById('mode-label');
const resetBtn = document.getElementById('reset-btn');

const modalEl = document.getElementById('surprise-modal');
const closeModalBtn = document.getElementById('close-modal-btn');
const modalDoneBtn = document.getElementById('modal-done-btn');
const dynamicBodyEl = document.getElementById('modal-dynamic-body');
const toastEl = document.getElementById('toast-msg');

let toastTimer = null;

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

function isDayUnlocked(dayNumber) {
  if (isPreviewMode) return true;
  const now = new Date();
  if (now.getMonth() === 11) {
    return now.getDate() >= dayNumber;
  }
  return false;
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...openedDays]));
  localStorage.setItem(MODE_KEY, JSON.stringify(isPreviewMode));
}

function updateHeaderUI() {
  progressTextEl.textContent = `${openedDays.size} / 24 abiertos`;
  modeIndicatorEl.className = isPreviewMode ? 'dot preview' : 'dot strict';
  modeLabelEl.textContent = isPreviewMode ? 'Modo Vista Previa' : 'Modo Fecha Real';
}

/* =========================================================
   RENDERIZADO DE CADA TIPO DE REGALO DENTRO DEL MODAL
   ========================================================= */

function renderModalContent(item) {
  dynamicBodyEl.innerHTML = '';

  // 1. VÍDEO INTRODUCCIÓN
  if (item.type === 'video') {
    dynamicBodyEl.innerHTML = `
      <div class="video-box">
        <video id="intro-video" controls playsinline>
          <source src="${item.videoSrc}" type="video/mp4" />
        </video>
      </div>
      <p id="video-fallback" class="placeholder-box" hidden>${item.fallbackText}</p>
    `;
    const video = document.getElementById('intro-video');
    video.addEventListener('error', () => {
      video.parentElement.hidden = true;
      document.getElementById('video-fallback').hidden = false;
    }, true);
    return;
  }
// 2. FOTOMATÓN DESLIZANTE (FOTOS Y VÍDEOS)
  if (item.type === 'photobooth') {
    const slidesHTML = item.photos.map((p, i) => {
      const isVideo = p.type === 'video' || /\.(mp4|webm|ogg|mov)$/i.test(p.src);

      const mediaHTML = isVideo
        ? `<video src="${p.src}" controls playsinline preload="metadata" style="width:100%;height:260px;object-fit:cover;border-radius:8px;background:#0f172a;display:block;"></video>`
        : `<img src="${p.src}" alt="Recuerdo ${i + 1}" onerror="this.src='data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22400%22 height=%22260%22><rect width=%22100%25%22 height=%22100%25%22 fill=%22%23e2e8f0%22/><text x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 font-family=%22sans-serif%22 font-size=%2216%22 fill=%22%23475569%22>Pon aquí ${p.src}</text></svg>'" />`;

      return `
        <div class="photo-slide">
          ${mediaHTML}
          <div class="photo-caption">${p.caption}</div>
        </div>
      `;
    }).join('');

    dynamicBodyEl.innerHTML = `
      <div class="photobooth-container">
        <div class="photobooth-track" id="pb-track">${slidesHTML}</div>
        <div class="photobooth-nav">
          <button type="button" class="btn-small" id="pb-prev">◀ Anterior</button>
          <span id="pb-counter" style="font-weight:700;font-size:0.9rem;">1 / ${item.photos.length}</span>
          <button type="button" class="btn-small" id="pb-next">Siguiente ▶</button>
        </div>
      </div>
    `;

    const track = document.getElementById('pb-track');
    const counter = document.getElementById('pb-counter');
    let currentIdx = 0;

    function pauseAllSlideVideos() {
      track.querySelectorAll('video').forEach((v) => v.pause());
    }

    function goToSlide(idx) {
      pauseAllSlideVideos();
      currentIdx = Math.max(0, Math.min(item.photos.length - 1, idx));
      track.scrollTo({ left: track.clientWidth * currentIdx, behavior: 'smooth' });
      counter.textContent = `${currentIdx + 1} / ${item.photos.length}`;
    }

    document.getElementById('pb-prev').addEventListener('click', () => goToSlide(currentIdx - 1));
    document.getElementById('pb-next').addEventListener('click', () => goToSlide(currentIdx + 1));
    track.addEventListener('scroll', () => {
      const idx = Math.round(track.scrollLeft / track.clientWidth);
      if (idx !== currentIdx) {
        pauseAllSlideVideos();
        currentIdx = idx;
      }
      counter.textContent = `${idx + 1} / ${item.photos.length}`;
    });
    return;
  }
  // 5. MINIJUEGO FLAPPY DOG EN COCHE
  if (item.type === 'flappy') {
    dynamicBodyEl.innerHTML = `
      <div class="game-wrapper">
        <canvas id="flappy-canvas" width="540" height="310"></canvas>
        <div class="game-overlay" id="game-overlay">
          <h3 id="game-overlay-title">🐶 ¡Listo para conducir!</h3>
          <p id="game-overlay-text">${item.winHint}</p>
          <button type="button" class="btn-small" id="game-start-btn" style="padding:0.75rem 1.4rem;font-size:1rem;">¡Arrancar!</button>
        </div>
      </div>
    `;
    initFlappyGame(item);
    return;
  }

  // 6. HISTORIA RETRO POR CAPÍTULOS
  if (item.type === 'story') {
    let chapterIdx = 0;
    dynamicBodyEl.innerHTML = `
      <div class="story-card">
        <canvas id="story-canvas" width="520" height="250" style="width:100%;height:auto;border-radius:12px;border:2px solid #e6c373;margin-bottom:0.9rem;display:block;"></canvas>
        <p id="story-text" class="story-text"></p>
        <div class="photobooth-nav">
          <button type="button" class="btn-small" id="story-prev">◀ Atrás</button>
          <span id="story-counter" style="font-weight:700;font-size:0.9rem;"></span>
          <button type="button" class="btn-small" id="story-next">Siguiente ▶</button>
        </div>
      </div>
    `;

    const canvas = document.getElementById('story-canvas');
    const txtEl = document.getElementById('story-text');
    const cntEl = document.getElementById('story-counter');

    function renderChapter() {
      const ch = item.chapters[chapterIdx];
      drawRetroStoryScene(canvas, ch.scene);
      txtEl.textContent = ch.text;
      cntEl.textContent = `Capítulo ${chapterIdx + 1} de ${item.chapters.length}`;
    }

    document.getElementById('story-prev').addEventListener('click', () => {
      if (chapterIdx > 0) { chapterIdx--; renderChapter(); }
    });
    document.getElementById('story-next').addEventListener('click', () => {
      if (chapterIdx < item.chapters.length - 1) { chapterIdx++; renderChapter(); }
    });
    renderChapter();
    return;
  }

  // 10. RASCA Y GANA PARÍS
  if (item.type === 'scratch') {
    dynamicBodyEl.innerHTML = `
      <div class="scratch-container">
        <div class="scratch-prize">
          <div class="big-emoji">${item.prizeEmoji}</div>
          <h3>${item.prizeTitle}</h3>
          <p style="font-size:0.95rem;line-height:1.45;">${item.prizeText}</p>
        </div>
        <canvas id="scratch-canvas"></canvas>
      </div>
    `;
    initScratchCard();
    return;
  }

  // 11. PERSONAJE INTERACTIVO DE CROQUETA
  if (item.type === 'croqueta-character') {
    dynamicBodyEl.innerHTML = `
      <div class="gift-box" style="padding: 1rem;">
        <canvas id="croqueta-char-canvas" width="460" height="260" style="width:100%;height:auto;border-radius:14px;border:2px solid #e6c373;background:#13223f;cursor:pointer;display:block;margin-bottom:0.8rem;"></canvas>
        <p id="croqueta-speech" class="gift-note" style="text-align:center;font-weight:600;margin-bottom:0.8rem;">${item.phrases[0]}</p>
        <div style="display:flex;gap:0.5rem;justify-content:center;flex-wrap:wrap;">
          <button type="button" class="btn-small" id="btn-croq-pet">🤚 Dar mimo</button>
          <button type="button" class="btn-small" id="btn-croq-dance">💃 Bailar</button>
          <button type="button" class="btn-small" id="btn-croq-love">❤️ Lanzar amor</button>
        </div>
      </div>
    `;
    initCroquetaCharacter(item);
    return;
  }

  // REGALO ESTÁNDAR (Días 3, 4, 9, 11, 12, etc.)
  dynamicBodyEl.innerHTML = `
    <div class="gift-box">
      <div class="gift-emoji">${item.emoji}</div>
      <p class="gift-text">${item.text}</p>
      ${item.image ? `<img class="gift-image" src="${item.image}" alt="${item.title}" />` : ''}
      ${item.note ? `<div class="gift-note">${item.note}</div>` : ''}
    </div>
  `;
}

/* =========================================================
   ILUSTRADOR DE ESCENAS RETRO PARA LA HISTORIA (DÍA 6)
   ========================================================= */
function drawRetroStoryScene(canvas, scene) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);

  // Fondo pared y suelo estilo cómic/animación retro
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#1c253b');
  bg.addColorStop(0.74, '#2d3752');
  bg.addColorStop(0.74, '#4a3525');
  bg.addColorStop(1, '#36261a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Ventana parisina de fondo con la Torre Eiffel
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(28, 22, 96, 112);
  ctx.strokeStyle = '#e6c373';
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 22, 96, 112);
  ctx.beginPath();
  ctx.moveTo(76, 22); ctx.lineTo(76, 134);
  ctx.moveTo(28, 78); ctx.lineTo(124, 78);
  ctx.stroke();
  ctx.fillStyle = 'rgba(230, 195, 115, 0.45)';
  ctx.beginPath();
  ctx.moveTo(62, 132); ctx.lineTo(76, 42); ctx.lineTo(90, 132);
  ctx.closePath();
  ctx.fill();

  // Guirnalda navideña superior
  ctx.strokeStyle = '#1f5c3e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.quadraticCurveTo(w / 2, 28, w, 10);
  ctx.stroke();
  const bulbColors = ['#e63946', '#f4d35e', '#4cc9f0', '#f77f00'];
  for (let i = 0; i < 11; i++) {
    const bx = 25 + i * 47;
    const by = 16 + Math.sin((i / 10) * Math.PI) * 9;
    ctx.fillStyle = bulbColors[i % bulbColors.length];
    ctx.beginPath();
    ctx.arc(bx, by, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- PERSONAJES RETRO CON EXPRESIONES ---

  // Croqueta con gafas (mood: 'suspicious', 'shocked', 'evil')
  function drawCroqueta(x, y, scale = 1, mood = 'suspicious') {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Piernas
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, 26); ctx.lineTo(-10, 46);
    ctx.moveTo(10, 26); ctx.lineTo(10, 46);
    ctx.stroke();
    ctx.fillStyle = '#9f1d35';
    ctx.beginPath();
    ctx.ellipse(-13, 47, 7, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(13, 47, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cuerpo croqueta
    ctx.fillStyle = '#d98a2b';
    ctx.strokeStyle = '#291709';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-24, -26, 48, 54, 24);
    ctx.fill();
    ctx.stroke();

    // Rebozado
    ctx.fillStyle = '#9c5711';
    [[-12, -14], [14, -10], [-15, 12], [12, 15], [0, 19]].forEach(([px, py]) => {
      ctx.beginPath();
      ctx.arc(px, py, 1.8, 0, Math.PI * 2);
      ctx.fill();
    });

    // Gafas redondas
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-9, -4, 8, 0, Math.PI * 2);
    ctx.arc(9, -4, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-1, -4); ctx.lineTo(1, -4);
    ctx.stroke();

    // Pupilas según estado
    ctx.fillStyle = '#18181b';
    const lookX = mood === 'suspicious' ? 3 : 0;
    ctx.beginPath();
    ctx.arc(-9 + lookX, -4, 3, 0, Math.PI * 2);
    ctx.arc(9 + lookX, -4, 3, 0, Math.PI * 2);
    ctx.fill();

    // Cejas y boca según estado
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 2.2;
    if (mood === 'suspicious') {
      ctx.beginPath();
      ctx.moveTo(-16, -13); ctx.lineTo(-3, -10);
      ctx.moveTo(16, -13); ctx.lineTo(3, -10);
      ctx.moveTo(-6, 10); ctx.lineTo(6, 8);
      ctx.stroke();
    } else if (mood === 'shocked') {
      ctx.beginPath();
      ctx.arc(-9, -14, 6, Math.PI, 2 * Math.PI);
      ctx.arc(9, -14, 6, Math.PI, 2 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.ellipse(0, 11, 5, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (mood === 'evil') {
      ctx.beginPath();
      ctx.moveTo(-16, -14); ctx.lineTo(-2, -9);
      ctx.moveTo(16, -14); ctx.lineTo(2, -9);
      ctx.arc(0, 8, 6, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    }

    // Brazos
    ctx.beginPath();
    ctx.moveTo(-24, 2); ctx.lineTo(-35, 8);
    ctx.moveTo(24, 2); ctx.lineTo(35, 6);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-36, 9, 4.5, 0, Math.PI * 2);
    ctx.arc(36, 7, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  // Novio Ratón calmando a la croqueta
  function drawRaton(x, y, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Cola
    ctx.strokeStyle = '#f4a2b8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-16, 26);
    ctx.quadraticCurveTo(-36, 22, -32, 6);
    ctx.stroke();

    // Piernas
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-9, 28); ctx.lineTo(-9, 46);
    ctx.moveTo(9, 28); ctx.lineTo(9, 46);
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(-11, 47, 7, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(11, 47, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Orejas
    ctx.fillStyle = '#94a3b8';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-16, -24, 11, 0, Math.PI * 2);
    ctx.arc(16, -24, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f9a8d4';
    ctx.beginPath();
    ctx.arc(-16, -24, 6, 0, Math.PI * 2);
    ctx.arc(16, -24, 6, 0, Math.PI * 2);
    ctx.fill();

    // Cabeza/Cuerpo
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.ellipse(0, 4, 21, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bufanda roja
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.roundRect(-18, 12, 36, 8, 4);
    ctx.fill();

    // Ojos amables + sonrisa tranquila
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(-7, -5, 3, 0, Math.PI * 2);
    ctx.arc(7, -5, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(0, 2, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 6, 5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Brazo extendido hacia la croqueta para calmarla
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(20, 4); ctx.lineTo(38, 0);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(40, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  // Cucaracha viva (variant: 'glasses', 'mac', 'tall')
  function drawCucaracha(x, y, variant = 'glasses', scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const bodyHeight = variant === 'tall' ? 68 : 46;
    const topY = 26 - bodyHeight;

    ctx.strokeStyle = '#27150c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-8, 26); ctx.lineTo(-8, 46);
    ctx.moveTo(8, 26); ctx.lineTo(8, 46);
    ctx.moveTo(-16, topY + 24); ctx.lineTo(-25, topY + 18);
    ctx.moveTo(16, topY + 24); ctx.lineTo(25, topY + 18);
    ctx.stroke();

    // Antenas
    ctx.beginPath();
    ctx.moveTo(-6, topY); ctx.quadraticCurveTo(-18, topY - 18, -24, topY - 14);
    ctx.moveTo(6, topY); ctx.quadraticCurveTo(18, topY - 18, 24, topY - 14);
    ctx.stroke();

    // Cuerpo
    ctx.fillStyle = '#6b3e26';
    ctx.beginPath();
    ctx.roundRect(-16, topY, 32, bodyHeight, 16);
    ctx.fill();
    ctx.stroke();

    // Ojos
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-6, topY + 12, 4.5, 0, Math.PI * 2);
    ctx.arc(6, topY + 12, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(-6, topY + 12, 2, 0, Math.PI * 2);
    ctx.arc(6, topY + 12, 2, 0, Math.PI * 2);
    ctx.fill();

    // Sonrisa sospechosa
    ctx.beginPath();
    ctx.arc(0, topY + 20, 5, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();

    if (variant === 'glasses') {
      ctx.strokeStyle = '#e6c373';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-6, topY + 12, 6, 0, Math.PI * 2);
      ctx.arc(6, topY + 12, 6, 0, Math.PI * 2);
      ctx.moveTo(-1, topY + 12); ctx.lineTo(1, topY + 12);
      ctx.stroke();
    }

    if (variant === 'mac') {
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-17, 6, 34, 21, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 16, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // Cucaracha moribunda boca arriba (Viñeta 4)
  function drawDeadCucaracha(x, y, variant = 'glasses') {
    ctx.save();
    ctx.translate(x, y);

    const bodyW = variant === 'tall' ? 64 : 46;

    // Patas y antenas hacia arriba en el aire
    ctx.strokeStyle = '#27150c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-14, -10); ctx.lineTo(-18, -26);
    ctx.moveTo(-4, -10); ctx.lineTo(-2, -28);
    ctx.moveTo(6, -10); ctx.lineTo(8, -27);
    ctx.moveTo(15, -10); ctx.lineTo(20, -25);
    ctx.moveTo(-bodyW / 2, 2); ctx.quadraticCurveTo(-bodyW / 2 - 14, -6, -bodyW / 2 - 16, 8);
    ctx.stroke();

    // Cuerpo tumbado boca arriba
    ctx.fillStyle = '#6b3e26';
    ctx.beginPath();
    ctx.roundRect(-bodyW / 2, -12, bodyW, 24, 12);
    ctx.fill();
    ctx.stroke();

    // Barriguita más clara boca arriba
    ctx.fillStyle = '#9c6644';
    ctx.beginPath();
    ctx.roundRect(-bodyW / 2 + 6, -10, bodyW - 12, 9, 5);
    ctx.fill();

    // Ojos en X (moribunda)
    const headX = -bodyW / 2 + 12;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(headX - 4, -3); ctx.lineTo(headX + 2, 3);
    ctx.moveTo(headX + 2, -3); ctx.lineTo(headX - 4, 3);
    ctx.stroke();

    if (variant === 'glasses') {
      ctx.strokeStyle = '#e6c373';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(headX - 6, 15, 5, 0, Math.PI * 2);
      ctx.arc(headX + 6, 15, 5, 0, Math.PI * 2);
      ctx.stroke();
    } else if (variant === 'mac') {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(10, 8, 22, 12);
    }

    ctx.restore();
  }

  // --- ESCENAS DE LAS 4 VIÑETAS ---

  if (scene === 'desconfianza') {
    // Izquierda: Ratón calmando a la Croqueta desconfiada
    drawRaton(145, 162, 1.08);
    drawCroqueta(218, 164, 1.08, 'suspicious');

    // Bocadillo pequeño de calma del ratón
    ctx.fillStyle = '#fbf8f1';
    ctx.beginPath();
    ctx.roundRect(78, 84, 96, 28, 10);
    ctx.fill();
    ctx.fillStyle = '#182030';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('Tranquila... ❤️', 89, 102);

    // Derecha: Las 3 cucarachas cuchicheando
    drawCucaracha(335, 166, 'glasses', 0.96);
    drawCucaracha(398, 166, 'mac', 0.96);
    drawCucaracha(462, 166, 'tall', 0.96);
  }

  else if (scene === 'ordenador') {
    // Mesa con ordenador mostrando pruebas sospechosas
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(220, 175, 210, 14);
    ctx.fillRect(235, 189, 14, 48);
    ctx.fillRect(400, 189, 14, 48);

    // Portátil abierto
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(275, 92, 125, 80, 6);
    ctx.fill();
    ctx.stroke();
    // Base teclado
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(262, 170, 148, 6);

    // Pantalla con alerta roja
    ctx.fillStyle = '#fef2f2';
    ctx.fillRect(283, 100, 109, 64);
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('⚠ PLAN SECRETO', 290, 120);
    ctx.fillStyle = '#1e293b';
    ctx.font = '10px monospace';
    ctx.fillText('1. Sabotear piso', 290, 136);
    ctx.fillText('2. Abrir nevera', 290, 150);

    // Croqueta asustada mirando la pantalla
    drawCroqueta(205, 162, 1.15, 'shocked');
  }

  else if (scene === 'deathnote') {
    // Croqueta seria escribiendo en la Death Note
    drawCroqueta(205, 158, 1.25, 'evil');

    // Libreta negra DEATH NOTE grande en primer plano
    ctx.save();
    ctx.translate(345, 145);
    ctx.rotate(-0.08);
    ctx.fillStyle = '#09090b';
    ctx.strokeStyle = '#e4e4e7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-52, -64, 104, 128, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('DEATH', 0, -24);
    ctx.fillText('NOTE', 0, -6);

    // Líneas escritas debajo
    ctx.strokeStyle = '#a1a1aa';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-32, 16); ctx.lineTo(32, 16);
    ctx.moveTo(-32, 30); ctx.lineTo(26, 30);
    ctx.moveTo(-32, 44); ctx.lineTo(30, 44);
    ctx.stroke();
    ctx.restore();

    // Pluma estilográfica escribiendo
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(252, 162);
    ctx.lineTo(318, 155);
    ctx.stroke();
  }

  else if (scene === 'final') {
    // 1. Congelador abierto a la derecha con cosas derritiéndose
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(355, 62, 92, 145, 8);
    ctx.fill();
    ctx.stroke();

    // Interior frío azulado abierto
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(363, 72, 76, 125);
    // Estantes
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(363, 112, 76, 4);
    ctx.fillRect(363, 152, 76, 4);

    // Puerta abierta hacia la derecha
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(447, 62);
    ctx.lineTo(492, 74);
    ctx.lineTo(492, 198);
    ctx.lineTo(447, 207);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Charco de agua y comida derritiéndose en el suelo
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(395, 214, 65, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    // Gotas cayendo de los estantes
    ctx.fillRect(380, 116, 4, 18);
    ctx.fillRect(415, 156, 4, 22);

    // 2. Las 3 cucarachas moribundas boca arriba en el suelo
    drawDeadCucaracha(95, 205, 'glasses');
    drawDeadCucaracha(185, 208, 'mac');
    drawDeadCucaracha(278, 205, 'tall');
  }

  // Marco retro
  ctx.strokeStyle = 'rgba(230, 195, 115, 0.5)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);
}
/* =========================================================
   LÓGICA DEL JUEGO FLAPPY DOG EN COCHE POR PARÍS (DÍA 5)
   ========================================================= */
function initFlappyGame(item) {
  const canvas = document.getElementById('flappy-canvas');
  const ctx = canvas.getContext('2d');
  const overlay = document.getElementById('game-overlay');
  const overlayTitle = document.getElementById('game-overlay-title');
  const overlayText = document.getElementById('game-overlay-text');
  const startBtn = document.getElementById('game-start-btn');

  // Procesa la imagen del perro para quitarle el fondo negro automáticamente
  let cleanDogCanvas = null;
  if (item.dogCarImage) {
    const rawImg = new Image();
    rawImg.crossOrigin = 'anonymous';
    rawImg.onload = () => {
      const off = document.createElement('canvas');
      off.width = rawImg.width;
      off.height = rawImg.height;
      const octx = off.getContext('2d');
      octx.drawImage(rawImg, 0, 0);

      try {
        const imgData = octx.getImageData(0, 0, off.width, off.height);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i] < 42 && d[i + 1] < 42 && d[i + 2] < 42) {
            d[i + 3] = 0;
          }
        }
        octx.putImageData(imgData, 0, 0);
      } catch (e) {
        // Fallback si se abre en local sin servidor
      }
      cleanDogCanvas = off;
    };
    rawImg.src = item.dogCarImage;
  }

  let dog = { x: 95, y: 120, vy: 0, width: 64, height: 54 };
  let buildings = [];
  let score = 0;
  let frame = 0;
  let roadOffset = 0;
  let skylineOffset = 0;
  let isRunning = false;

  // Parámetros ajustados para una dificultad más relajada y divertida
  const roadHeight = 28;
  const gameSpeed = 1.8;       // Antes 2.8 (más lento)
  const spawnInterval = 148;   // Antes 102 (más distancia horizontal entre edificios)
  const buildingGap = 168;     // Antes 126 (hueco vertical mucho más amplio)
  const gravity = 0.24;        // Antes 0.34 (caída más suave)
  const jumpForce = -5.5;      // Antes -6.6 (salto más controlable)

  // Estrellas fijas del cielo nocturno
  const stars = Array.from({ length: 28 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * (canvas.height - 90),
    r: Math.random() * 1.5 + 0.5,
    phase: Math.random() * Math.PI * 2
  }));

  function resetGame() {
    dog = { x: 95, y: 115, vy: 0, width: 64, height: 54 };
    buildings = [];
    score = 0;
    frame = 0;
    isRunning = true;
    overlay.hidden = true;
    loop();
  }

  function flap() {
    if (!isRunning) return;
    dog.vy = jumpForce;
  }

  function gameOver() {
    isRunning = false;
    cancelAnimationFrame(activeGameLoop);
    overlayTitle.textContent = `💥 ¡Choque! Puntos: ${score}`;
    overlayText.textContent = item.crashMessage;
    startBtn.textContent = 'Volver a jugar 🔄';
    overlay.hidden = false;
  }

  // Fondo urbano de París (cielo, estrellas, Torre Eiffel, edificios lejanos y carretera)
  function drawCityBackground() {
    const playableHeight = canvas.height - roadHeight;

    // 1. Degradado cielo nocturno
    const skyGrad = ctx.createLinearGradient(0, 0, 0, playableHeight);
    skyGrad.addColorStop(0, '#070d1d');
    skyGrad.addColorStop(0.65, '#132342');
    skyGrad.addColorStop(1, '#1e355e');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, canvas.width, playableHeight);

    // 2. Estrellas parpadeando
    for (const s of stars) {
      s.phase += 0.03;
      const alpha = 0.35 + Math.sin(s.phase) * 0.35;
      ctx.fillStyle = `rgba(251, 248, 241, ${Math.max(0.1, alpha)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Silueta Torre Eiffel al fondo
    ctx.save();
    ctx.translate(canvas.width * 0.72, playableHeight);
    ctx.fillStyle = 'rgba(230, 195, 115, 0.16)';
    ctx.beginPath();
    ctx.moveTo(-42, 0);
    ctx.lineTo(-16, -95);
    ctx.lineTo(-7, -175);
    ctx.lineTo(-2, -215);
    ctx.lineTo(2, -215);
    ctx.lineTo(7, -175);
    ctx.lineTo(16, -95);
    ctx.lineTo(42, 0);
    ctx.lineTo(24, 0);
    ctx.quadraticCurveTo(0, -34, -24, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-26, -62, 52, 4);
    ctx.fillRect(-15, -122, 30, 4);
    ctx.restore();

    // 4. Silueta de edificios lejanos en movimiento lento (parallax)
    skylineOffset = (skylineOffset + 0.35) % 180;
    const bgBlocks = [
      { w: 46, h: 75 },
      { w: 38, h: 105 },
      { w: 52, h: 65 },
      { w: 44, h: 90 }
    ];
    ctx.fillStyle = '#0d172c';
    for (let x = -skylineOffset; x < canvas.width + 180; x += 180) {
      let cursor = x;
      for (const b of bgBlocks) {
        ctx.fillRect(cursor, playableHeight - b.h, b.w - 2, b.h);
        cursor += b.w;
      }
    }

    // 5. Carretera asfaltada inferior
    ctx.fillStyle = '#181c26';
    ctx.fillRect(0, playableHeight, canvas.width, roadHeight);

    // Bordillo dorado superior de la calle
    ctx.fillStyle = '#b89446';
    ctx.fillRect(0, playableHeight, canvas.width, 3);

    // Líneas discontinuas blancas de la carretera
    roadOffset = (roadOffset + gameSpeed) % 44;
    ctx.fillStyle = 'rgba(251, 248, 241, 0.75)';
    for (let rx = -roadOffset; rx < canvas.width; rx += 44) {
      ctx.fillRect(rx, playableHeight + 13, 24, 3);
    }
  }

  // Crea un edificio superior e inferior con patrón fijo de ventanas iluminadas
  function spawnBuildingPair() {
    const playableHeight = canvas.height - roadHeight;
    const maxTop = playableHeight - buildingGap - 28;
    const topHeight = Math.floor(Math.random() * Math.max(20, maxTop - 28)) + 28;
    const bottomY = topHeight + buildingGap;
    const bottomHeight = playableHeight - bottomY;
    const width = 52;

    const buildWindows = (h) => {
      const wins = [];
      const cols = 3;
      const rows = Math.floor((h - 16) / 18);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          wins.push({
            rx: 8 + c * 13,
            ry: 10 + r * 18,
            lit: Math.random() > 0.38
          });
        }
      }
      return wins;
    };

    buildings.push({
      x: canvas.width,
      width,
      topHeight,
      bottomY,
      bottomHeight,
      topWindows: buildWindows(topHeight),
      bottomWindows: buildWindows(bottomHeight),
      passed: false
    });
  }

  // Dibuja un edificio estilo Haussmann con tejado, ventanas y cornisa
  function drawSingleBuilding(x, y, w, h, windows, isTop) {
    if (h <= 0) return;

    const wallGrad = ctx.createLinearGradient(x, 0, x + w, 0);
    wallGrad.addColorStop(0, '#273a5e');
    wallGrad.addColorStop(1, '#1b2945');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = 'rgba(230, 195, 115, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

    for (const win of windows) {
      ctx.fillStyle = win.lit ? '#fde08d' : '#10192b';
      ctx.fillRect(x + win.rx, y + win.ry, 8, 11);
    }

    ctx.fillStyle = '#e6c373';
    if (isTop) {
      ctx.fillRect(x - 3, y + h - 7, w + 6, 7);
    } else {
      ctx.fillRect(x - 3, y, w + 6, 7);
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 6, y - 8);
      ctx.lineTo(x + w - 6, y - 8);
      ctx.lineTo(x + w, y);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawCarDog() {
    ctx.save();
    const angle = Math.max(-0.24, Math.min(0.3, dog.vy * 0.04));
    ctx.translate(dog.x + dog.width / 2, dog.y + dog.height / 2);
    ctx.rotate(angle);
    ctx.translate(-dog.width / 2, -dog.height / 2);

    // Perrito con bombona
    if (cleanDogCanvas) {
      ctx.drawImage(cleanDogCanvas, 8, -5, 48, 46);
    } else {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(26, 18, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    // Carrocería descapotable
    ctx.fillStyle = '#9f1d35';
    ctx.beginPath();
    ctx.roundRect(0, 31, 64, 17, [8, 12, 4, 4]);
    ctx.fill();

    // Franja dorada
    ctx.fillStyle = '#e6c373';
    ctx.fillRect(4, 38, 56, 3);

    // Faro delantero iluminando la calle
    ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
    ctx.beginPath();
    ctx.moveTo(64, 36);
    ctx.lineTo(105, 26);
    ctx.lineTo(105, 48);
    ctx.closePath();
    ctx.fill();

    // Parabrisas
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(46, 31);
    ctx.lineTo(41, 20);
    ctx.stroke();

    // Ruedas
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(15, 48, 7.5, 0, Math.PI * 2);
    ctx.arc(49, 48, 7.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e6c373';
    ctx.beginPath();
    ctx.arc(15, 48, 3, 0, Math.PI * 2);
    ctx.arc(49, 48, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function loop() {
    if (!isRunning) return;
    frame++;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Dibujar ciudad de fondo
    drawCityBackground();

    // 2. Generar edificios con mayor separación horizontal
    if (frame % spawnInterval === 0) {
      spawnBuildingPair();
    }

    // 3. Mover y dibujar edificios
    for (let i = buildings.length - 1; i >= 0; i--) {
      const b = buildings[i];
      b.x -= gameSpeed;

      drawSingleBuilding(b.x, 0, b.width, b.topHeight, b.topWindows, true);
      drawSingleBuilding(b.x, b.bottomY, b.width, b.bottomHeight, b.bottomWindows, false);

      // Colisión con edificios (con margen generoso para que no sea frustrante)
      const hitX = dog.x + dog.width - 13 > b.x && dog.x + 13 < b.x + b.width;
      const hitY = dog.y + 11 < b.topHeight || dog.y + dog.height - 9 > b.bottomY;
      if (hitX && hitY) {
        gameOver();
        return;
      }

      if (!b.passed && b.x + b.width < dog.x) {
        b.passed = true;
        score++;
      }

      if (b.x + b.width < -10) buildings.splice(i, 1);
    }

    // 4. Física del coche y colisión con techo o carretera
    dog.vy += gravity;
    dog.y += dog.vy;

    const maxBottom = canvas.height - roadHeight;
    if (dog.y < -12 || dog.y + dog.height > maxBottom + 2) {
      gameOver();
      return;
    }

    // 5. Dibujar coche con el perro
    drawCarDog();

    // 6. Marcador
    ctx.fillStyle = '#fbf8f1';
    ctx.font = 'bold 19px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`Puntos: ${score}`, 16, 28);

    activeGameLoop = requestAnimationFrame(loop);
  }

  startBtn.addEventListener('click', resetGame);
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    flap();
  });
}

/* =========================================================
   LÓGICA DEL RASCA Y GANA (DÍA 10)
   ========================================================= */
function initScratchCard() {
  const canvas = document.getElementById('scratch-canvas');
  const ctx = canvas.getContext('2d');
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width || 460;
  canvas.height = rect.height || 230;

  // Capa dorada para rascar
  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  grad.addColorStop(0, '#d4af37');
  grad.addColorStop(0.5, '#f3d98b');
  grad.addColorStop(1, '#b8860b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#182030';
  ctx.font = 'bold 20px "Cormorant Garamond", serif';
  ctx.textAlign = 'center';
  ctx.fillText('✦ RASCA AQUÍ CON EL DEDO ✦', canvas.width / 2, canvas.height / 2);

  let isDrawing = false;
  let revealed = false;

  function scratch(clientX, clientY) {
    if (revealed) return;
    const bounds = canvas.getBoundingClientRect();
    const x = clientX - bounds.left;
    const y = clientY - bounds.top;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.fill();

    checkPercentage();
  }

  function checkPercentage() {
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let transparent = 0;
    for (let i = 3; i < pixels.length; i += 16) {
      if (pixels[i] === 0) transparent++;
    }
    const ratio = transparent / (pixels.length / 16);
    if (ratio > 0.52) {
      revealed = true;
      canvas.style.opacity = '0';
      canvas.style.pointerEvents = 'none';
    }
  }

  canvas.addEventListener('pointerdown', (e) => { isDrawing = true; scratch(e.clientX, e.clientY); });
  canvas.addEventListener('pointermove', (e) => { if (isDrawing) scratch(e.clientX, e.clientY); });
  window.addEventListener('pointerup', () => { isDrawing = false; });
}
/* =========================================================
   PERSONAJE INTERACTIVO DE CROQUETA PARISINA (DÍA 11)
   ========================================================= */
function initCroquetaCharacter(item) {
  const canvas = document.getElementById('croqueta-char-canvas');
  const ctx = canvas.getContext('2d');
  const speechEl = document.getElementById('croqueta-speech');

  let mood = 'idle'; // 'idle' | 'happy' | 'dance' | 'love'
  let moodTimer = null;
  let frame = 0;
  let phraseIdx = 0;
  let hearts = [];

  function setMood(newMood, spawnHearts = false) {
    mood = newMood;
    phraseIdx = (phraseIdx + 1) % item.phrases.length;
    speechEl.textContent = item.phrases[phraseIdx];

    if (spawnHearts) {
      for (let i = 0; i < 7; i++) {
        hearts.push({
          x: canvas.width / 2 + (Math.random() * 80 - 40),
          y: 120 + (Math.random() * 30 - 15),
          vy: -(Math.random() * 1.6 + 0.8),
          vx: Math.random() * 1.4 - 0.7,
          alpha: 1,
          size: Math.random() * 8 + 12
        });
      }
    }

    clearTimeout(moodTimer);
    moodTimer = setTimeout(() => {
      mood = 'idle';
    }, 2200);
  }

  document.getElementById('btn-croq-pet').addEventListener('click', () => setMood('happy', true));
  document.getElementById('btn-croq-dance').addEventListener('click', () => setMood('dance', false));
  document.getElementById('btn-croq-love').addEventListener('click', () => setMood('love', true));
  canvas.addEventListener('pointerdown', () => setMood('happy', true));

  function drawScene() {
    frame++;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Fondo nocturno de París con Torre Eiffel
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#091122');
    bg.addColorStop(0.76, '#1b3154');
    bg.addColorStop(0.76, '#2d231c');
    bg.addColorStop(1, '#1c1510');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Torre Eiffel suave al fondo
    ctx.fillStyle = 'rgba(230, 195, 115, 0.14)';
    ctx.beginPath();
    ctx.moveTo(w / 2 - 45, h * 0.76);
    ctx.lineTo(w / 2 - 8, 28);
    ctx.lineTo(w / 2 + 8, 28);
    ctx.lineTo(w / 2 + 45, h * 0.76);
    ctx.closePath();
    ctx.fill();

    // Sombra bajo la croqueta
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(w / 2, 212, 34, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Animación de rebote / baile
    const bounceY = mood === 'dance'
      ? Math.abs(Math.sin(frame * 0.16)) * -16
      : Math.sin(frame * 0.06) * 3;
    const tilt = mood === 'dance' ? Math.sin(frame * 0.16) * 0.18 : 0;

    ctx.save();
    ctx.translate(w / 2, 142 + bounceY);
    ctx.rotate(tilt);

    // Piernas
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-12, 36); ctx.lineTo(-12, 62);
    ctx.moveTo(12, 36); ctx.lineTo(12, 62);
    ctx.stroke();

    // Zapatos burdeos
    ctx.fillStyle = '#8f223b';
    ctx.beginPath();
    ctx.ellipse(-16, 64, 9, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(16, 64, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cuerpo croqueta dorada crujiente
    const croqGrad = ctx.createRadialGradient(-8, -10, 6, 0, 0, 46);
    croqGrad.addColorStop(0, '#f3b34c');
    croqGrad.addColorStop(1, '#c6731b');
    ctx.fillStyle = croqGrad;
    ctx.strokeStyle = '#3b1e08';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-30, -34, 60, 72, 30);
    ctx.fill();
    ctx.stroke();

    // Textura crujiente del rebozado
    ctx.fillStyle = '#8c4a0d';
    [[-16, -18], [18, -12], [-19, 14], [16, 18], [0, 25], [-8, 22]].forEach(([px, py]) => {
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Boina parisina roja ladeada
    ctx.save();
    ctx.translate(-6, -34);
    ctx.rotate(-0.22);
    ctx.fillStyle = '#9f1d35';
    ctx.strokeStyle = '#29080e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Rabito de la boina
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(3, -16);
    ctx.stroke();
    ctx.restore();

    // Gafas redondas
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-11, -5, 10, 0, Math.PI * 2);
    ctx.arc(11, -5, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-1, -5); ctx.lineTo(1, -5);
    ctx.stroke();

    // Ojos según estado
    if (mood === 'happy') {
      // Ojos cerrados felices ^ ^
      ctx.beginPath();
      ctx.arc(-11, -4, 4.5, Math.PI, 2 * Math.PI);
      ctx.arc(11, -4, 4.5, Math.PI, 2 * Math.PI);
      ctx.stroke();
    } else if (mood === 'love') {
      // Corazones en los ojos
      ctx.fillStyle = '#e63946';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('♥', -11, -1);
      ctx.fillText('♥', 11, -1);
    } else {
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(-10, -5, 3.5, 0, Math.PI * 2);
      ctx.arc(12, -5, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Coloretes rosados
    ctx.fillStyle = 'rgba(244, 114, 182, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-18, 6, 5, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(18, 6, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sonrisa
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 7, 7, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();

    // Bufanda dorada parisina
    ctx.fillStyle = '#e6c373';
    ctx.beginPath();
    ctx.roundRect(-24, 18, 48, 9, 4);
    ctx.fill();
    ctx.fillRect(10, 24, 9, 16);

    // Brazos saludando
    const wave = mood === 'dance' || mood === 'happy' ? Math.sin(frame * 0.25) * 12 : 0;
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-30, 4); ctx.lineTo(-46, -8 - wave);
    ctx.moveTo(30, 4); ctx.lineTo(46, -8 + wave);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-47, -9 - wave, 5.5, 0, Math.PI * 2);
    ctx.arc(47, -9 + wave, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // Corazones flotantes al dar mimos o amor
    for (let i = hearts.length - 1; i >= 0; i--) {
      const ht = hearts[i];
      ht.y += ht.vy;
      ht.x += ht.vx;
      ht.alpha -= 0.016;

      ctx.fillStyle = `rgba(230, 57, 70, ${Math.max(0, ht.alpha)})`;
      ctx.font = `${ht.size}px serif`;
      ctx.fillText('♥', ht.x, ht.y);

      if (ht.alpha <= 0) hearts.splice(i, 1);
    }

    activeGameLoop = requestAnimationFrame(drawScene);
  }

  drawScene();
}

/* =========================================================
   APERTURA DE PUERTAS Y NAVEGACIÓN DEL CALENDARIO
   ========================================================= */
function openSurpriseModal(item) {
  cancelAnimationFrame(activeGameLoop);
  document.getElementById('modal-day-badge').textContent = `${item.day} Décembre • Paris`;
  document.getElementById('modal-title').textContent = item.title;
  document.getElementById('modal-subtitle').textContent = item.subtitle || '';
  renderModalContent(item);
  modalEl.hidden = false;
}

function closeSurpriseModal() {
  cancelAnimationFrame(activeGameLoop);
  const vid = document.getElementById('intro-video');
  if (vid) vid.pause();
  modalEl.hidden = true;
}

function handleCardClick(item, cardEl) {
  if (!isDayUnlocked(item.day)) {
    cardEl.classList.remove('shake');
    void cardEl.offsetWidth;
    cardEl.classList.add('shake');
    showToast(`🔒 Disponible el ${item.day} de diciembre`);
    return;
  }

  if (!openedDays.has(item.day)) {
    openedDays.add(item.day);
    cardEl.classList.add('opened');
    saveState();
    updateHeaderUI();
    setTimeout(() => openSurpriseModal(item), 380);
  } else {
    openSurpriseModal(item);
  }
}

function renderCalendar() {
  gridEl.innerHTML = '';

  REGALOS.forEach((item) => {
    const unlocked = isDayUnlocked(item.day);
    const opened = openedDays.has(item.day);

    const card = document.createElement('article');
    card.className = `day-card${opened ? ' opened' : ''}${!unlocked ? ' locked' : ''}`;
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');

    card.innerHTML = `
      <div class="day-inner">
        <span class="day-preview-emoji">${item.emoji}</span>
        <span class="day-preview-title">${item.title}</span>
      </div>
      <div class="day-door">
        <span class="day-number">${item.day}</span>
        ${!unlocked ? '<span class="day-lock-icon">🔒</span>' : ''}
      </div>
    `;

    card.addEventListener('click', () => handleCardClick(item, card));
    gridEl.appendChild(card);
  });

  updateHeaderUI();
}

toggleModeBtn.addEventListener('click', () => {
  isPreviewMode = !isPreviewMode;
  saveState();
  renderCalendar();
});

resetBtn.addEventListener('click', () => {
  openedDays.clear();
  saveState();
  renderCalendar();
  showToast('🔄 Calendario reiniciado');
});

closeModalBtn.addEventListener('click', closeSurpriseModal);
modalDoneBtn.addEventListener('click', closeSurpriseModal);
modalEl.addEventListener('click', (e) => {
  if (e.target === modalEl) closeSurpriseModal();
});

// Nieve + destellos dorados de fondo
function initSnowAndSparkles() {
  const canvas = document.getElementById('snow-canvas');
  const ctx = canvas.getContext('2d');
  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  const particles = Array.from({ length: 65 }, (_, i) => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: Math.random() * 2.3 + 0.9,
    speedY: Math.random() * 0.75 + 0.25,
    speedX: Math.random() * 0.35 - 0.175,
    isGold: i % 4 === 0,
    phase: Math.random() * Math.PI * 2
  }));

  window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  function animate() {
    ctx.clearRect(0, 0, width, height);
    for (const p of particles) {
      p.phase += 0.04;
      const alpha = p.isGold ? 0.35 + Math.sin(p.phase) * 0.3 : 0.5;
      ctx.fillStyle = p.isGold
        ? `rgba(230, 195, 115, ${Math.max(0.1, alpha)})`
        : `rgba(255, 255, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();

      p.y += p.speedY;
      p.x += p.speedX;
      if (p.y > height) { p.y = -5; p.x = Math.random() * width; }
    }
    requestAnimationFrame(animate);
  }
  animate();
}

renderCalendar();
initSnowAndSparkles();