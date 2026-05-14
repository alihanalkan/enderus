/* =========================================================
   ENDERUS — Inter-School Visit Platform
   Main Application Script
   ========================================================= */

'use strict';

/* =========================================================
   EMAILJS YAPILANDIRMASI
   ========================================================= */
const EMAILJS_CONFIG = {
  publicKey:  'YOUR_PUBLIC_KEY',
  serviceId:  'YOUR_SERVICE_ID',
  templateId: 'YOUR_TEMPLATE_ID'
};

/* =========================================================
   YÖNETİM PANELİ KİMLİK DOĞRULAMA
   ========================================================= */
const ADMIN_CREDENTIALS = {
  username: 'enderusplus34',
  password: 'endo+340'
};

/* =========================================================
   KURUM OTURUMU SİSTEMİ
   ========================================================= */
const LS_INST_SESSION = 'enderus_inst_session'; // { institutionId, institutionName }
const LS_INST_CREDENTIALS = 'enderus_inst_credentials'; // [{id, username, password}, ...]

function getInstitutionCredentials() {
  try {
    const stored = localStorage.getItem(LS_INST_CREDENTIALS);
    return stored ? JSON.parse(stored) : [];
  } catch { return []; }
}

function saveInstitutionCredentials(list) {
  localStorage.setItem(LS_INST_CREDENTIALS, JSON.stringify(list));
}

function getLoggedInInstitution() {
  try {
    const s = sessionStorage.getItem(LS_INST_SESSION);
    return s ? JSON.parse(s) : null;
  } catch { return null; }
}

function institutionLogin(username, password) {
  const creds = getInstitutionCredentials();
  const match = creds.find(c => c.username === username && c.password === password);
  if (match) {
    const inst = INSTITUTIONS.find(i => i.id === match.institutionId) ||
                 getInstitutions().find(i => i.id === match.institutionId);
    if (inst) {
      sessionStorage.setItem(LS_INST_SESSION, JSON.stringify({
        institutionId: inst.id,
        institutionName: inst.name
      }));
      return { success: true, institution: inst };
    }
  }
  return { success: false };
}

function institutionLogout() {
  sessionStorage.removeItem(LS_INST_SESSION);
  window.location.reload();
}

/* =========================================================
   SONUÇLAR SİSTEMİ
   ========================================================= */
const LS_RESULTS = 'enderus_results';
// [{id, institutionId, institutionName, destination, students:[{name}], note, addedAt}]
const LS_PENDING_LOTTERY = 'enderus_pending_lottery';
// [{id, inst1, inst2, submittedAt, status:'pending'|'approved'|'rejected'}]

function getPendingLottery() {
  try { return JSON.parse(localStorage.getItem(LS_PENDING_LOTTERY)) || []; }
  catch { return []; }
}
function savePendingLottery(list) {
  localStorage.setItem(LS_PENDING_LOTTERY, JSON.stringify(list));
}
function addPendingLotteryResult(inst1, inst2) {
  const list = getPendingLottery();
  list.push({ id: Date.now().toString(), inst1, inst2, submittedAt: new Date().toISOString(), status: 'pending' });
  savePendingLottery(list);
}
function resetEligibleInstitutions() {
  savePendingLottery([]);
}

function getResults() {
  try {
    return JSON.parse(localStorage.getItem(LS_RESULTS)) || [];
  } catch { return []; }
}

function saveResults(list) {
  localStorage.setItem(LS_RESULTS, JSON.stringify(list));
}

function initResultsPage() {
  const content = document.getElementById('resultsContent');
  if (!content) return;
  renderResultsPage(content);
}

function renderResultsPage(content) {
  const results = getResults();
  const institutions = getInstitutions();

  if (!results.length) {
    content.innerHTML = `
      <div class="empty-state" style="padding:4rem 2rem;text-align:center;">
        <div class="empty-icon" style="font-size:3.5rem;margin-bottom:1rem;">🏆</div>
        <div class="empty-title" style="font-family:var(--font-display);font-size:1.3rem;font-weight:700;color:var(--text-primary);margin-bottom:0.5rem;">Henüz Sonuç Yok</div>
        <p style="color:var(--text-secondary);font-size:0.9rem;max-width:400px;margin:0 auto;">Çekiliş sonuçları yönetim panelinden eklendikten sonra burada görüntülenecektir.</p>
      </div>`;
    return;
  }

  // Kuruma göre grupla
  const grouped = {};
  results.forEach(r => {
    if (!grouped[r.institutionId]) grouped[r.institutionId] = [];
    grouped[r.institutionId].push(r);
  });

  let html = `<div class="row g-4">`;
  Object.entries(grouped).forEach(([instId, instResults]) => {
    const inst = institutions.find(i => i.id === parseInt(instId));
    const instName = inst ? inst.name : (instResults[0].institutionName || 'Bilinmeyen Kurum');
    const emoji = inst ? (inst.emoji || '🏫') : '🏫';

    html += `
      <div class="col-12">
        <div class="card-enderus" style="border-radius:var(--radius-xl);overflow:hidden;">
          <div style="background:linear-gradient(135deg,var(--primary),#7209b7);padding:1.25rem 1.5rem;display:flex;align-items:center;gap:12px;">
            <div style="width:44px;height:44px;border-radius:var(--radius-lg);background:rgba(255,255,255,0.2);display:flex;align-items:center;justify-content:center;font-size:1.3rem;">${emoji}</div>
            <div>
              <div style="font-family:var(--font-display);font-weight:700;font-size:1.05rem;color:#fff;">${instName}</div>
              <div style="font-size:0.78rem;color:rgba(255,255,255,0.75);">${instResults.reduce((s,r)=>s+(r.students||[]).length,0)} talebe · ${instResults.length} destinasyon</div>
            </div>
          </div>
          <div style="padding:1.25rem 1.5rem;">`;

    instResults.forEach(r => {
      const studentList = (r.students || []);
      html += `
            <div style="border:1px solid var(--border-color);border-radius:var(--radius-lg);padding:1rem 1.25rem;margin-bottom:1rem;">
              <div style="display:flex;align-items:center;justify-content:between;flex-wrap:wrap;gap:8px;margin-bottom:0.75rem;">
                <div style="flex:1;">
                  <div style="display:flex;align-items:center;gap:8px;">
                    <i class="bi bi-geo-alt-fill" style="color:var(--primary);font-size:1rem;"></i>
                    <span style="font-family:var(--font-display);font-weight:700;font-size:1rem;color:var(--text-primary);">${r.destination}</span>
                  </div>
                  ${r.note ? `<div style="font-size:0.8rem;color:var(--text-secondary);margin-top:4px;padding-left:24px;">${r.note}</div>` : ''}
                </div>
                <span style="background:rgba(67,97,238,0.1);color:var(--primary);border-radius:var(--radius-full);padding:0.25rem 0.75rem;font-size:0.78rem;font-weight:600;">${studentList.length} talebe</span>
              </div>
              ${studentList.length > 0 ? `
              <div style="background:var(--bg-body);border-radius:var(--radius-md);padding:0.75rem 1rem;">
                <div style="font-size:0.78rem;font-weight:600;color:var(--text-muted);margin-bottom:0.5rem;text-transform:uppercase;letter-spacing:0.05em;">Hak Kazanan Talebelerin Listesi</div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;">
                  ${studentList.map((s,idx) => `<span style="background:var(--bg-surface);border:1px solid var(--border-color);border-radius:var(--radius-full);padding:0.2rem 0.65rem;font-size:0.82rem;color:var(--text-primary);">
                    <i class="bi bi-person" style="font-size:0.75rem;color:var(--primary);"></i> ${s.name || s}
                  </span>`).join('')}
                </div>
              </div>` : ''}
              <div style="font-size:0.72rem;color:var(--text-muted);margin-top:0.5rem;text-align:right;"><i class="bi bi-clock-history"></i> ${new Date(r.addedAt).toLocaleDateString('tr-TR',{day:'2-digit',month:'long',year:'numeric'})}</div>
            </div>`;
    });

    html += `</div></div></div>`;
  });

  html += `</div>`;
  content.innerHTML = html;
}

function isAdminLoggedIn() {
  return sessionStorage.getItem('enderus_admin_logged_in') === 'true';
}

function adminLogin(username, password) {
  if (username === ADMIN_CREDENTIALS.username && password === ADMIN_CREDENTIALS.password) {
    sessionStorage.setItem('enderus_admin_logged_in', 'true');
    return true;
  }
  return false;
}

function adminLogout() {
  sessionStorage.removeItem('enderus_admin_logged_in');
  window.location.href = 'admin.html';
}

/* =========================================================
   KURUMLAR VERİSİ
   ========================================================= */
const DEFAULT_INSTITUTIONS = [
  {
    id: 1,
    name: 'Ferhatlar Enderun Bilişim',
    city: 'İstanbul',
    type: 'bilisim',
    emoji: '💻',
    coverGradient: 'linear-gradient(135deg, #4361ee22, #06d6a022)',
    tags: ['Bilişim', 'Teknoloji', 'Yazılım'],
    description: 'Bilişim teknolojileri alanında yenilikçi eğitim anlayışıyla öğrencilerini dijital geleceğe hazırlayan, İstanbul Ferhatlar bölgesinde hizmet veren Enderun bünyesi okulu.',
    students: 480,
    founded: 2015,
    email: 'akbalomerfaruk51@gmail.com',
    rating: 4.9,
    photo: null
  },
  {
    id: 2,
    name: 'Yamanevler Enderun Bilişim',
    city: 'İstanbul',
    type: 'bilisim',
    emoji: '🖥️',
    coverGradient: 'linear-gradient(135deg, #7209b722, #4361ee22)',
    tags: ['Bilişim', 'Yazılım', 'Dijital'],
    description: 'Modern bilişim altyapısı ve proje tabanlı öğrenme modeliyle öğrencilerine 21. yüzyıl becerilerini kazandıran Yamanevler Enderun Bilişim okulu.',
    students: 390,
    founded: 2016,
    email: 'alprngrgn8167@gmail.com',
    rating: 4.8,
    photo: null
  },
  {
    id: 3,
    name: 'Kartal Enderun Bilişim',
    city: 'İstanbul',
    type: 'bilisim',
    emoji: '⚡',
    coverGradient: 'linear-gradient(135deg, #06d6a022, #4361ee22)',
    tags: ['Bilişim', 'Kodlama', 'Teknoloji'],
    description: 'Kartal ilçesinde bilişim ve yazılım eğitimini ön plana çıkaran, öğrencilerini teknoloji sektörüne hazırlayan Enderun bünyesi okulu.',
    students: 355,
    founded: 2017,
    email: 'akbalomerfaruk51@gmail.com',
    rating: 4.7,
    photo: null
  },
  {
    id: 4,
    name: 'Ferhatlar Enderun',
    city: 'İstanbul',
    type: 'akademik',
    emoji: '📚',
    coverGradient: 'linear-gradient(135deg, #4361ee22, #7209b722)',
    tags: ['Akademik', 'Fen', 'Enderun'],
    description: 'Güçlü akademik kadrosu ve özgün müfredatıyla öğrencilerini nitelikli bir geleceğe taşıyan Ferhatlar Enderun Lisesi.',
    students: 520,
    founded: 2012,
    email: 'akbalomerfaruk51@gmail.com',
    rating: 4.7,
    photo: null
  },
  {
    id: 5,
    name: 'Osmangazi Enderun',
    city: 'İstanbul',
    type: 'akademik',
    emoji: '🎓',
    coverGradient: 'linear-gradient(135deg, #3a0ca322, #4361ee22)',
    tags: ['Akademik', 'Lise', 'Enderun'],
    description: 'Köklü eğitim geleneğini modern pedagoji anlayışıyla buluşturan, İstanbul\'da güçlü akademik başarısıyla öne çıkan Osmangazi Enderun Lisesi.',
    students: 610,
    founded: 2010,
    email: 'akbalomerfaruk51@gmail.com',
    rating: 4.8,
    photo: null
  },
  {
    id: 6,
    name: 'Elvan Karacan Enderun',
    city: 'İstanbul',
    type: 'akademik',
    emoji: '🌟',
    coverGradient: 'linear-gradient(135deg, #febc2e22, #4361ee22)',
    tags: ['Akademik', 'Fen-Sosyal', 'Enderun'],
    description: 'İstanbul\'da geniş öğrenci kitlesine yüksek kaliteli akademik eğitim sunan, Enderun zincirinin köklü kurumlarından Elvan Karacan Enderun Lisesi.',
    students: 720,
    founded: 2008,
    email: 'akbalomerfaruk51@gmail.com',
    rating: 4.9,
    photo: null
  }
];

function getInstitutions() {
  try {
    const stored = localStorage.getItem('enderus_institutions');
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch(e) {}
  return DEFAULT_INSTITUTIONS.map(i => ({...i}));
}

function saveInstitutions(list) {
  localStorage.setItem('enderus_institutions', JSON.stringify(list));
}

let INSTITUTIONS = getInstitutions();

/* =========================================================
   YORUMLAR (COMMENTS) SİSTEMİ
   ========================================================= */
const LS_COMMENTS = 'enderus_comments';

function getComments() {
  try {
    return JSON.parse(localStorage.getItem(LS_COMMENTS)) || [];
  } catch { return []; }
}

function saveComments(list) {
  localStorage.setItem(LS_COMMENTS, JSON.stringify(list));
}

function addComment(institutionId, authorName, text, photos = [], fromInstitution = null) {
  const comments = getComments();
  const comment = {
    id: Date.now().toString(),
    institutionId,
    authorName,
    text,
    photos,
    fromInstitutionId: fromInstitution ? fromInstitution.institutionId : null,
    fromInstitutionName: fromInstitution ? fromInstitution.institutionName : null,
    submittedAt: new Date().toISOString(),
    approved: false
  };
  comments.push(comment);
  saveComments(comments);
  return comment;
}

/* =========================================================
   GALERİ — FOTOĞRAF YÜKLEME
   ========================================================= */
let _commentPhotos = []; // geçici fotoğraf listesi (base64)

function handleCommentPhotoSelect(event) {
  const files = Array.from(event.target.files);
  _addCommentPhotos(files);
}

function handleCommentPhotoDrop(event) {
  event.preventDefault();
  document.getElementById('commentPhotoDropzone').style.borderColor = 'var(--border-color)';
  const files = Array.from(event.dataTransfer.files).filter(f => f.type.startsWith('image/'));
  _addCommentPhotos(files);
}

function _addCommentPhotos(files) {
  const remaining = 5 - _commentPhotos.length;
  if (remaining <= 0) { showToast('warning', 'Limit', 'En fazla 5 fotoğraf ekleyebilirsiniz.'); return; }
  const toAdd = files.slice(0, remaining);
  toAdd.forEach(file => {
    const reader = new FileReader();
    reader.onload = e => {
      _commentPhotos.push({ name: file.name, data: e.target.result });
      _renderCommentPhotoPreviews();
    };
    reader.readAsDataURL(file);
  });
}

function _renderCommentPhotoPreviews() {
  const preview = document.getElementById('commentPhotoPreview');
  if (!preview) return;
  preview.innerHTML = _commentPhotos.map((p, i) => `
    <div style="position:relative;width:70px;height:70px;border-radius:8px;overflow:hidden;border:2px solid var(--border-color);">
      <img src="${p.data}" alt="${p.name}" style="width:100%;height:100%;object-fit:cover;" />
      <button onclick="_removeCommentPhoto(${i})" title="Kaldır" style="position:absolute;top:2px;right:2px;background:rgba(0,0,0,0.65);border:none;color:#fff;border-radius:50%;width:18px;height:18px;font-size:10px;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;">
        <i class="bi bi-x"></i>
      </button>
    </div>`).join('');
}

function _removeCommentPhoto(index) {
  _commentPhotos.splice(index, 1);
  _renderCommentPhotoPreviews();
}

function getApprovedComments(institutionId) {
  return getComments().filter(c => c.institutionId === institutionId && c.approved);
}

/* =========================================================
   UTILITY: LOCAL STORAGE KEYS
   ========================================================= */
const LS = {
  THEME:       'enderus_theme',
  INSTITUTION: 'enderus_selected_institution',
  FORM_DRAFT:  'enderus_form_draft',
  REQUESTS:    'enderus_requests'
};

/* =========================================================
   UTILITY: TOAST SYSTEM
   ========================================================= */
function showToast(type, title, message, duration = 4000) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const icons = { success: 'bi-check-circle-fill', error: 'bi-x-circle-fill', warning: 'bi-exclamation-triangle-fill', info: 'bi-info-circle-fill' };

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
  toast.innerHTML = `
    <i class="bi ${icons[type] || icons.info} toast-icon" aria-hidden="true"></i>
    <div class="toast-body">
      <div class="toast-title">${title}</div>
      ${message ? `<div class="toast-message">${message}</div>` : ''}
    </div>
    <button class="toast-close" aria-label="Close notification">×</button>
  `;

  toast.querySelector('.toast-close').addEventListener('click', () => dismissToast(toast));
  container.appendChild(toast);

  const timer = setTimeout(() => dismissToast(toast), duration);
  toast._timer = timer;
}

function dismissToast(toast) {
  clearTimeout(toast._timer);
  toast.classList.add('hiding');
  toast.addEventListener('animationend', () => toast.remove(), { once: true });
}

/* =========================================================
   UTILITY: DARK MODE TOGGLE
   ========================================================= */
function initTheme() {
  const savedTheme = localStorage.getItem(LS.THEME) || 'light';
  applyTheme(savedTheme);

  const toggleBtn = document.getElementById('themeToggle');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      const next    = current === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      localStorage.setItem(LS.THEME, next);
      showToast('info', next === 'dark' ? 'Karanlık Mod Açık' : 'Aydınlık Mod Açık', null, 2000);
    });
  }
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const icon = document.getElementById('themeIcon');
  if (icon) {
    icon.className = theme === 'dark' ? 'bi bi-sun-fill' : 'bi bi-moon-stars-fill';
  }
}

/* =========================================================
   UTILITY: MOBILE NAV HAMBURGER
   ========================================================= */
function initNavHamburger() {
  const btn  = document.getElementById('navHamburger');
  const menu = document.getElementById('mobileMenu');
  if (!btn || !menu) return;

  btn.addEventListener('click', () => {
    const isOpen = menu.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(isOpen));
    btn.querySelector('i').className = isOpen ? 'bi bi-x-lg' : 'bi bi-list';
  });

  document.addEventListener('click', e => {
    if (!btn.contains(e.target) && !menu.contains(e.target)) {
      menu.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
      btn.querySelector('i').className = 'bi bi-list';
    }
  });
}

/* =========================================================
   UTILITY: SCROLL REVEAL
   ========================================================= */
function initReveal() {
  const els = document.querySelectorAll('.reveal');
  if (!els.length) return;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  els.forEach(el => observer.observe(el));
}

/* =========================================================
   INSTITUTION CARD RENDERER
   ========================================================= */
function renderInstitutionCard(inst, wrapInCol = true) {
  const stars = '★'.repeat(Math.floor(inst.rating)) + (inst.rating % 1 >= 0.5 ? '½' : '');
  const tagsHtml = inst.tags.map(t => `<span class="institution-tag">${t}</span>`).join('');
  const approvedComments = getApprovedComments(inst.id);
  const commentCount = approvedComments.length;

  // Cover: fotoğraf varsa göster, yoksa gradient + emoji
  let coverHtml;
  if (inst.photo) {
    coverHtml = `<div class="institution-cover" style="background:${inst.coverGradient};padding:0;overflow:hidden;">
      <img src="${inst.photo}" alt="${inst.name}" style="width:100%;height:100%;object-fit:cover;display:block;" />
    </div>`;
  } else {
    coverHtml = `<div class="institution-cover" style="background:${inst.coverGradient};">
      <div class="institution-cover-emoji" aria-hidden="true">${inst.emoji}</div>
    </div>`;
  }

  const card = `
    <div class="institution-card" data-id="${inst.id}" data-type="${inst.type}">
      ${coverHtml}
      <div class="institution-body">
        <h3 class="institution-name">${inst.name}</h3>
        <span class="institution-city">
          <i class="bi bi-geo-alt" aria-hidden="true"></i> ${inst.city}
        </span>
        <div class="institution-tags" aria-label="Etiketler: ${inst.tags.join(', ')}">${tagsHtml}</div>
        <p class="institution-desc">${inst.description}</p>

        ${commentCount > 0 ? `
        <div style="margin-bottom:0.75rem;">
          <div style="font-size:0.8rem;font-weight:600;color:var(--text-secondary);margin-bottom:0.4rem;"><i class="bi bi-chat-quote"></i> Yorumlar (${commentCount})</div>
          ${approvedComments.slice(0,2).map(c => `
            <div style="background:var(--bg-body);border-radius:var(--radius-md);padding:0.5rem 0.75rem;margin-bottom:0.35rem;font-size:0.8rem;color:var(--text-secondary);border-left:3px solid var(--primary);">
              <span style="font-weight:600;color:var(--text-primary);">${c.authorName}</span>: ${c.text}
              ${c.photos && c.photos.length > 0 ? `<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:0.4rem;">${c.photos.slice(0,3).map(p => `<img src="${p.data}" alt="galeri" style="width:40px;height:40px;object-fit:cover;border-radius:4px;border:1px solid var(--border-color);" />`).join('')}${c.photos.length > 3 ? `<div style="width:40px;height:40px;border-radius:4px;background:var(--bg-card);border:1px solid var(--border-color);display:flex;align-items:center;justify-content:center;font-size:0.7rem;color:var(--text-muted);">+${c.photos.length-3}</div>` : ''}</div>` : ''}
            </div>
          `).join('')}
          ${commentCount > 2 ? `<button onclick="openAllCommentsModal(${inst.id})" style="background:none;border:none;cursor:pointer;font-size:0.75rem;color:var(--primary);font-weight:600;padding:0;"><i class="bi bi-eye"></i> Tüm ${commentCount} yorumu gör</button>` : ''}
        </div>` : ''}

        <div class="institution-footer">
          <div class="institution-meta" aria-label="${inst.students} öğrenci">
            <i class="bi bi-people" aria-hidden="true"></i>
            ${inst.students.toLocaleString()} öğrenci
          </div>
          <button
            class="btn-enderus btn-primary-enderus"
            style="font-size:0.8rem;padding:0.4rem 1rem;"
            onclick="openCommentModal(${inst.id})"
            aria-label="${inst.name} kurumuna yorum yap"
          >
            <i class="bi bi-chat-dots" aria-hidden="true"></i> Yorum Yap
          </button>
        </div>
      </div>
    </div>
  `;

  if (!wrapInCol) return card;
  return `<div class="col-md-4 col-sm-6">${card}</div>`;
}

/* =========================================================
   YORUM MODAL
   ========================================================= */
function openCommentModal(institutionId) {
  const inst = INSTITUTIONS.find(i => i.id === institutionId);
  if (!inst) return;

  // Oturum yoksa giriş ekranı göster
  const loggedInst = getLoggedInInstitution();
  if (!loggedInst) {
    showInstLoginModal(institutionId);
    return;
  }

  // Modal yoksa oluştur
  let modal = document.getElementById('commentModalBackdrop');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'commentModalBackdrop';
    modal.className = 'confirm-modal-backdrop';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.5);backdrop-filter:blur(4px);z-index:9990;display:none;align-items:center;justify-content:center;';
    modal.innerHTML = `
      <div class="confirm-modal" style="max-width:480px;text-align:left;">
        <div class="d-flex align-items-center justify-content-between mb-3">
          <h3 id="commentModalTitle" style="font-family:var(--font-display);font-size:1.1rem;font-weight:700;color:var(--text-primary);margin:0;"></h3>
          <button onclick="document.getElementById('commentModalBackdrop').classList.remove('open');document.getElementById('commentModalBackdrop').style.display='none';" style="background:none;border:none;cursor:pointer;font-size:1.2rem;color:var(--text-muted);">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>
        <div id="commentInstInfo" style="display:none;background:rgba(67,97,238,0.08);border:1px solid rgba(67,97,238,0.2);border-radius:var(--radius-md);padding:0.6rem 0.9rem;margin-bottom:1rem;font-size:0.85rem;color:var(--primary);"></div>
        <div class="mb-3">
          <label style="font-size:0.85rem;font-weight:600;color:var(--text-primary);display:block;margin-bottom:0.4rem;">Adınız <span style="color:var(--danger);">*</span></label>
          <input type="text" id="commentAuthorName" class="field-input" placeholder="Adınızı girin..." style="width:100%;" />
        </div>
        <div class="mb-4">
          <label style="font-size:0.85rem;font-weight:600;color:var(--text-primary);display:block;margin-bottom:0.4rem;">Yorumunuz <span style="color:var(--danger);">*</span></label>
          <textarea id="commentText" class="field-input" rows="4" placeholder="Kurum hakkındaki görüşlerinizi paylaşın..." style="width:100%;resize:vertical;"></textarea>
        </div>
        <div class="mb-4">
          <label style="font-size:0.85rem;font-weight:600;color:var(--text-primary);display:block;margin-bottom:0.4rem;"><i class="bi bi-images"></i> Galeri — Fotoğraf Ekle <span style="font-weight:400;color:var(--text-muted);">(isteğe bağlı, maks. 5)</span></label>
          <div id="commentPhotoDropzone" style="border:2px dashed var(--border-color);border-radius:var(--radius-lg);padding:1.2rem;text-align:center;cursor:pointer;background:var(--bg-body);transition:border-color 0.2s;" onclick="document.getElementById('commentPhotoInput').click()" ondragover="event.preventDefault();this.style.borderColor=\'var(--primary)\';" ondragleave="this.style.borderColor=\'var(--border-color)\';" ondrop="handleCommentPhotoDrop(event)">
            <i class="bi bi-cloud-arrow-up" style="font-size:1.5rem;color:var(--text-muted);"></i>
            <p style="font-size:0.82rem;color:var(--text-muted);margin:0.4rem 0 0;">Tıkla veya fotoğraf sürükle bırak</p>
          </div>
          <input type="file" id="commentPhotoInput" accept="image/*" multiple style="display:none;" onchange="handleCommentPhotoSelect(event)" />
          <div id="commentPhotoPreview" style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-top:0.75rem;"></div>
        </div>
        <p style="font-size:0.78rem;color:var(--text-muted);margin-bottom:1rem;"><i class="bi bi-info-circle"></i> Yorumunuz incelendikten sonra yayınlanacaktır.</p>
        <div class="d-flex justify-content-end gap-2">
          <button class="btn-enderus btn-ghost-enderus" onclick="document.getElementById('commentModalBackdrop').classList.remove('open');document.getElementById('commentModalBackdrop').style.display='none';">İptal</button>
          <button class="btn-enderus btn-primary-enderus" id="commentSubmitBtn"><i class="bi bi-send"></i> Gönder</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
  }

  document.getElementById('commentModalTitle').textContent = `${inst.name} — Yorum Yap`;
  document.getElementById('commentAuthorName').value = '';

  // Kurum oturumu varsa göster (loggedInst üstte tanımlandı)
  const instInfoEl = document.getElementById('commentInstInfo');
  if (instInfoEl) {
    if (loggedInst) {
      instInfoEl.style.display = 'block';
      instInfoEl.innerHTML = `<i class="bi bi-building-check"></i> <strong>${loggedInst.institutionName}</strong> kurumu adına yorum yapıyorsunuz.`;
    } else {
      instInfoEl.style.display = 'none';
    }
  }
  document.getElementById('commentText').value = '';
  // Fotoğrafları sıfırla
  _commentPhotos = [];
  const prevEl = document.getElementById('commentPhotoPreview');
  if (prevEl) prevEl.innerHTML = '';
  const photoInp = document.getElementById('commentPhotoInput');
  if (photoInp) photoInp.value = '';

  modal.style.display = 'flex';

  modal.addEventListener('click', function(e) {
    if (e.target === modal) { modal.style.display='none'; }
  }, { once: true });

  const submitBtn = document.getElementById('commentSubmitBtn');
  const newBtn = submitBtn.cloneNode(true);
  submitBtn.parentNode.replaceChild(newBtn, submitBtn);

  newBtn.addEventListener('click', () => {
    const authorName = document.getElementById('commentAuthorName').value.trim();
    const text = document.getElementById('commentText').value.trim();
    if (!authorName || !text) {
      showToast('error', 'Hata', 'Ad ve yorum alanları zorunludur.');
      return;
    }
    addComment(institutionId, authorName, text, [..._commentPhotos], getLoggedInInstitution());
    modal.style.display = 'none';
    showToast('success', 'Yorum Gönderildi', 'Yorumunuz incelendikten sonra yayınlanacaktır.', 4000);
  });
}

/* =========================================================
   SELECT INSTITUTION → localStorage → redirect to form
   ========================================================= */
function selectInstitution(id) {
  const inst = INSTITUTIONS.find(i => i.id === id);
  if (!inst) return;
  localStorage.setItem(LS.INSTITUTION, JSON.stringify(inst));
  showToast('success', 'Kurum Seçildi', `${inst.name} için başvuru formuna yönlendiriliyorsunuz…`, 2000);
  setTimeout(() => { window.location.href = 'form.html'; }, 1200);
}

/* =========================================================
   TÜM YORUMLAR MODAL
   ========================================================= */
function openAllCommentsModal(institutionId) {
  const inst = INSTITUTIONS.find(i => i.id === institutionId) || getInstitutions().find(i => i.id === institutionId);
  if (!inst) return;
  const comments = getApprovedComments(institutionId);

  let modal = document.getElementById('allCommentsModalBackdrop');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'allCommentsModalBackdrop';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.55);backdrop-filter:blur(4px);z-index:9990;display:flex;align-items:center;justify-content:center;';
    document.body.appendChild(modal);
  }

  modal.innerHTML = `
    <div style="background:var(--bg-surface);border:1px solid var(--border-color);border-radius:var(--radius-2xl);padding:2rem;max-width:600px;width:92%;max-height:85vh;overflow-y:auto;box-shadow:var(--shadow-xl);">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.5rem;gap:1rem;">
        <div>
          <h3 style="font-family:var(--font-display);font-size:1.1rem;font-weight:700;color:var(--text-primary);margin:0;">${inst.emoji || '🏫'} ${inst.name}</h3>
          <div style="font-size:0.8rem;color:var(--text-muted);margin-top:3px;"><i class="bi bi-chat-quote"></i> ${comments.length} onaylı yorum</div>
        </div>
        <button onclick="document.getElementById('allCommentsModalBackdrop').style.display='none';" style="background:none;border:none;cursor:pointer;font-size:1.2rem;color:var(--text-muted);flex-shrink:0;"><i class="bi bi-x-lg"></i></button>
      </div>
      ${comments.length === 0 ? `<div style="text-align:center;padding:2rem;color:var(--text-muted);">Henüz onaylı yorum yok.</div>` :
        comments.sort((a,b) => new Date(b.submittedAt) - new Date(a.submittedAt)).map(c => `
          <div style="background:var(--bg-body);border-radius:var(--radius-lg);padding:0.85rem 1rem;margin-bottom:0.75rem;border-left:3px solid var(--primary);">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:0.4rem;">
              <span style="font-weight:700;font-size:0.88rem;color:var(--text-primary);"><i class="bi bi-person-fill" style="color:var(--primary);font-size:0.8rem;"></i> ${c.authorName}</span>
              <span style="font-size:0.7rem;color:var(--text-muted);">${new Date(c.submittedAt).toLocaleDateString('tr-TR',{day:'2-digit',month:'long',year:'numeric'})}</span>
            </div>
            <div style="font-size:0.86rem;color:var(--text-secondary);line-height:1.6;">${c.text}</div>
            ${c.photos && c.photos.length > 0 ? `<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:0.6rem;">${c.photos.map(p => `<img src="${p.data}" alt="galeri" style="width:52px;height:52px;object-fit:cover;border-radius:6px;border:1px solid var(--border-color);cursor:pointer;" onclick="window.open(this.src)" />`).join('')}</div>` : ''}
          </div>`).join('')}
    </div>`;

  modal.style.display = 'flex';
  modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
}

/* =========================================================
   INSTITUTIONS PAGE
   ========================================================= */
function initInstitutionsPage() {
  let currentFilter = 'all';
  let currentSearch = '';
  let currentSort   = 'name';

  const grid         = document.getElementById('institutionsGrid');
  const emptyState   = document.getElementById('emptyState');
  const resultsNum   = document.getElementById('resultsNum');
  const searchInput  = document.getElementById('searchInput');
  const sortSelect   = document.getElementById('sortSelect');
  const clearBtn     = document.getElementById('clearSearchBtn');
  const filterLabel  = document.getElementById('activeFilterLabel');

  function getFiltered() {
    let list = [...INSTITUTIONS];

    if (currentFilter !== 'all') {
      list = list.filter(i => {
        const nameLower = i.name.toLowerCase();
        const tagsLower = i.tags.map(t => t.toLowerCase());
        if (currentFilter === 'bilisim')  return i.type === 'bilisim' || nameLower.includes('bili') || tagsLower.some(t => t.includes('bili'));
        if (currentFilter === 'akademik') return i.type === 'akademik' || tagsLower.includes('akademik');
        return i.type === currentFilter || tagsLower.includes(currentFilter);
      });
    }

    if (currentSearch.trim()) {
      const q = currentSearch.toLowerCase();
      list = list.filter(i =>
        i.name.toLowerCase().includes(q) ||
        i.city.toLowerCase().includes(q) ||
        i.tags.some(t => t.toLowerCase().includes(q)) ||
        i.description.toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => {
      if (currentSort === 'name')     return a.name.localeCompare(b.name);
      if (currentSort === 'city')     return a.city.localeCompare(b.city);
      if (currentSort === 'students') return b.students - a.students;
      return 0;
    });

    return list;
  }

  function render() {
    const list = getFiltered();
    if (resultsNum) resultsNum.textContent = list.length;

    if (!list.length) {
      grid.innerHTML = '';
      emptyState && emptyState.classList.remove('d-none');
      grid.setAttribute('aria-label', 'Sonuç yok');
      return;
    }

    emptyState && emptyState.classList.add('d-none');
    grid.innerHTML = list.map(inst => renderInstitutionCard(inst, true)).join('');
    grid.setAttribute('aria-label', `${list.length} kurum`);

    grid.querySelectorAll('.col-md-4, .col-sm-6').forEach((el, i) => {
      el.classList.add('reveal');
      el.style.transitionDelay = `${(i % 6) * 0.07}s`;
    });
    initReveal();
  }

  document.querySelectorAll('.filter-chip').forEach(chip => {
    chip.addEventListener('click', function () {
      document.querySelectorAll('.filter-chip').forEach(c => {
        c.classList.remove('active');
        c.setAttribute('aria-pressed', 'false');
      });
      this.classList.add('active');
      this.setAttribute('aria-pressed', 'true');
      currentFilter = this.dataset.filter;
      filterLabel && (filterLabel.textContent = currentFilter === 'all' ? 'Tüm Kurumlar' : `${this.textContent} kurumları`);
      render();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', function () {
      currentSearch = this.value;
      render();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener('change', function () {
      currentSort = this.value;
      render();
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (searchInput) { searchInput.value = ''; currentSearch = ''; }
      currentFilter = 'all';
      document.querySelectorAll('.filter-chip').forEach(c => {
        c.classList.remove('active');
        c.setAttribute('aria-pressed', 'false');
      });
      const allChip = document.querySelector('.filter-chip[data-filter="all"]');
      if (allChip) { allChip.classList.add('active'); allChip.setAttribute('aria-pressed', 'true'); }
      render();
    });
  }

  render();
}

/* =========================================================
   FORM PAGE
   ========================================================= */
function initFormPage() {
  let currentStep = 1;
  const TOTAL_STEPS = 4;

  const savedInst = localStorage.getItem(LS.INSTITUTION);
  if (savedInst) {
    try {
      const inst = JSON.parse(savedInst);
      const banner = document.getElementById('selectedInstitutionBanner');
      if (banner) {
        banner.classList.remove('d-none');
        document.getElementById('selectedInstIcon').textContent = inst.emoji || '🏫';
        document.getElementById('selectedInstIcon').style.background = inst.coverGradient || 'rgba(67,97,238,0.1)';
        document.getElementById('selectedInstName').textContent = inst.name;
        document.getElementById('selectedInstCity').textContent = `📍 ${inst.city}`;
      }
    } catch (e) { }
  } else {
    const warn = document.getElementById('noInstitutionWarning');
    if (warn) warn.classList.remove('d-none');
  }

  loadFormDraft();

  const dateInput = document.getElementById('visitDate');
  if (dateInput) {
    const minDate = new Date();
    minDate.setDate(minDate.getDate() + 7);
    dateInput.min = minDate.toISOString().split('T')[0];
    const maxDate = new Date();
    maxDate.setFullYear(maxDate.getFullYear() + 1);
    dateInput.max = maxDate.toISOString().split('T')[0];
  }

  const notesInput   = document.getElementById('notes');
  const notesCounter = document.getElementById('notes-counter');
  if (notesInput && notesCounter) {
    notesInput.addEventListener('input', function () {
      const len = this.value.length;
      notesCounter.textContent = `${len} / 500`;
      if (len > 500) {
        this.value = this.value.slice(0, 500);
        notesCounter.textContent = '500 / 500';
        notesCounter.style.color = 'var(--danger)';
      } else {
        notesCounter.style.color = 'var(--text-muted)';
      }
    });
  }

  const formInputs = document.querySelectorAll('#visitForm input, #visitForm select, #visitForm textarea');
  formInputs.forEach(input => {
    input.addEventListener('change', saveFormDraft);
  });
}

function loadFormDraft() {
  try {
    const draft = JSON.parse(localStorage.getItem(LS.FORM_DRAFT));
    if (!draft) return;
    Object.entries(draft).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) el.value = val;
    });
  } catch(e) {}
}

function saveFormDraft() {
  const ids = ['firstName','lastName','email','phone','schoolName','schoolCity','grade','studentCount','schoolType','visitDate','visitDuration','visitPurpose','notes'];
  const draft = {};
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (el) draft[id] = el.value;
  });
  localStorage.setItem(LS.FORM_DRAFT, JSON.stringify(draft));
}

/* =========================================================
   ADMIN PAGE — ŞİFRE KORUMALICALI
   ========================================================= */
function initAdminPage() {
  // Giriş durumunu kontrol et
  if (!isAdminLoggedIn()) {
    showAdminLoginScreen();
    return;
  }

  showAdminDashboard();
}

function showAdminLoginScreen() {
  const main = document.querySelector('main.admin-page');
  if (!main) return;

  main.innerHTML = `
    <div class="container" style="max-width:420px;padding-top:3rem;">
      <div class="card-enderus" style="padding:2.5rem;border-radius:var(--radius-2xl);text-align:center;">
        <div style="font-size:3rem;margin-bottom:1rem;">🔐</div>
        <h2 style="font-family:var(--font-display);font-size:1.5rem;font-weight:800;color:var(--text-primary);margin-bottom:0.5rem;">Yönetim Paneli</h2>
        <p style="color:var(--text-secondary);font-size:0.88rem;margin-bottom:1.5rem;">Devam etmek için giriş yapın.</p>

        <div style="text-align:left;margin-bottom:1rem;">
          <label style="font-size:0.85rem;font-weight:600;color:var(--text-primary);display:block;margin-bottom:0.4rem;">Kullanıcı Adı</label>
          <input type="text" id="adminLoginUser" class="field-input" placeholder="Kullanıcı adı" style="width:100%;" autocomplete="username" />
        </div>
        <div style="text-align:left;margin-bottom:1.5rem;">
          <label style="font-size:0.85rem;font-weight:600;color:var(--text-primary);display:block;margin-bottom:0.4rem;">Şifre</label>
          <input type="password" id="adminLoginPass" class="field-input" placeholder="Şifre" style="width:100%;" autocomplete="current-password" />
        </div>
        <div id="adminLoginError" style="color:var(--danger);font-size:0.83rem;margin-bottom:1rem;display:none;">
          <i class="bi bi-exclamation-triangle"></i> Kullanıcı adı veya şifre hatalı.
        </div>
        <button class="btn-enderus btn-primary-enderus" id="adminLoginBtn" style="width:100%;justify-content:center;">
          <i class="bi bi-box-arrow-in-right"></i> Giriş Yap
        </button>
      </div>
    </div>
  `;

  const loginBtn = document.getElementById('adminLoginBtn');
  const userInput = document.getElementById('adminLoginUser');
  const passInput = document.getElementById('adminLoginPass');
  const errEl = document.getElementById('adminLoginError');

  function tryLogin() {
    const user = userInput.value.trim();
    const pass = passInput.value;
    if (adminLogin(user, pass)) {
      showAdminDashboard();
    } else {
      errEl.style.display = 'block';
      passInput.value = '';
      passInput.focus();
    }
  }

  loginBtn.addEventListener('click', tryLogin);
  passInput.addEventListener('keydown', e => { if (e.key === 'Enter') tryLogin(); });
  userInput.addEventListener('keydown', e => { if (e.key === 'Enter') passInput.focus(); });

  userInput.focus();
}

function showAdminDashboard() {
  const main = document.querySelector('main.admin-page');
  if (!main) return;

  main.innerHTML = `
    <div class="container">
      <!-- Admin Header -->
      <div class="admin-header">
        <div class="d-flex align-items-center justify-content-between flex-wrap gap-3">
          <div>
            <div class="admin-title">
              <i class="bi bi-shield-check" style="color:var(--primary);" aria-hidden="true"></i>
              Yönetim Paneli
            </div>
            <p style="color:var(--text-secondary);font-size:0.875rem;margin-top:var(--space-xs);">
              Kurumları ve hakkında içeriğini yönetin. Yorumları onaylayın.
            </p>
          </div>
          <div class="d-flex gap-2 flex-wrap">
            <button class="btn-enderus btn-ghost-enderus" id="adminLogoutBtn">
              <i class="bi bi-box-arrow-right"></i> Çıkış Yap
            </button>
          </div>
        </div>
      </div>

      <!-- Tab Bar -->
      <div class="admin-filter-bar" role="toolbar">
        <div class="admin-tabs" role="group" style="flex-wrap:wrap;">
          <button class="admin-tab active" data-panel="kurumlar">
            <i class="bi bi-building-gear"></i> Kurum Yönetimi
          </button>
          <button class="admin-tab" data-panel="yorumlar">
            <i class="bi bi-chat-dots"></i> Yorumlar
            <span class="tab-count" id="pendingCommentsCount" style="background:var(--danger);color:#fff;">0</span>
          </button>
          <button class="admin-tab" data-panel="sifreler">
            <i class="bi bi-key"></i> Kurum Şifreleri
          </button>
          <button class="admin-tab" data-panel="cekilis">
            <i class="bi bi-dice-6"></i> Çekiliş Onayı
            <span class="tab-count" id="pendingLotteryCount" style="background:var(--accent-warm);color:#fff;">0</span>
          </button>
          <button class="admin-tab" data-panel="sonuclar">
            <i class="bi bi-trophy"></i> Sonuçlar
          </button>
          <button class="admin-tab" data-panel="hakkinda">
            <i class="bi bi-info-circle"></i> Hakkında
          </button>
        </div>
      </div>

      <!-- Panels -->
      <div id="panelKurumlar">
        <div class="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-4">
          <div>
            <h2 style="font-family:var(--font-display);font-size:1.4rem;font-weight:800;color:var(--text-primary);margin:0;">
              <i class="bi bi-building-gear" style="color:var(--primary);"></i> Kurum Yönetimi
            </h2>
            <p style="color:var(--text-secondary);font-size:0.875rem;margin-top:4px;">Kurumları ekleyin, düzenleyin veya silin.</p>
          </div>
          <button class="btn-enderus btn-primary-enderus" id="addInstitutionBtn">
            <i class="bi bi-plus-lg"></i> Yeni Kurum Ekle
          </button>
        </div>
        <div class="row g-3" id="adminInstitutionsGrid"></div>
      </div>

      <div id="panelYorumlar" class="d-none">
        <h2 style="font-family:var(--font-display);font-size:1.4rem;font-weight:800;color:var(--text-primary);margin-bottom:1.5rem;">
          <i class="bi bi-chat-dots" style="color:var(--primary);"></i> Yorum Yönetimi
        </h2>
        <div id="adminCommentsList"></div>
      </div>

      <div id="panelSifreler" class="d-none">
        <h2 style="font-family:var(--font-display);font-size:1.4rem;font-weight:800;color:var(--text-primary);margin-bottom:1rem;">
          <i class="bi bi-key" style="color:var(--primary);"></i> Kurum Şifreleri
        </h2>
        <p style="color:var(--text-secondary);font-size:0.875rem;margin-bottom:1.5rem;">Her kuruma özel kullanıcı adı ve şifre atayın. Kurumlar bu bilgilerle oturum açarak yorum yapabilir.</p>
        <div id="adminCredentialsList"></div>
      </div>

      <div id="panelCekilis" class="d-none">
        <div class="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-4">
          <div>
            <h2 style="font-family:var(--font-display);font-size:1.4rem;font-weight:800;color:var(--text-primary);margin:0;">
              <i class="bi bi-dice-6" style="color:var(--primary);"></i> Çekiliş Sonucu Onayı
            </h2>
            <p style="color:var(--text-secondary);font-size:0.875rem;margin-top:4px;">Çekilişten gönderilen kurum çiftlerini onaylayın veya reddedin.</p>
          </div>
        </div>
        <div id="adminPendingLotteryList"></div>
      </div>

      <div id="panelSonuclar" class="d-none">
        <div class="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-4">
          <div>
            <h2 style="font-family:var(--font-display);font-size:1.4rem;font-weight:800;color:var(--text-primary);margin:0;">
              <i class="bi bi-trophy" style="color:var(--primary);"></i> Çekiliş Sonuçları
            </h2>
            <p style="color:var(--text-secondary);font-size:0.875rem;margin-top:4px;">Hak kazanan talebeleri kurum kurum ekleyin.</p>
          </div>
          <button class="btn-enderus btn-primary-enderus" id="addResultBtn">
            <i class="bi bi-plus-lg"></i> Sonuç Ekle
          </button>
        </div>
        <div id="adminResultsList"></div>
      </div>

      <div id="panelHakkinda" class="d-none">
        <h2 style="font-family:var(--font-display);font-size:1.4rem;font-weight:800;color:var(--text-primary);margin-bottom:1rem;">
          <i class="bi bi-info-circle" style="color:var(--primary);"></i> Hakkında Sayfası İçeriği
        </h2>
        <div class="card-enderus" style="padding:2rem;border-radius:var(--radius-xl);">
          <div class="mb-3">
            <label style="font-weight:600;font-size:0.9rem;color:var(--text-primary);display:block;margin-bottom:0.5rem;">Başlık</label>
            <input type="text" id="aboutTitle" class="field-input" style="width:100%;" placeholder="ENDERUS Nedir?" />
          </div>
          <div class="mb-3">
            <label style="font-weight:600;font-size:0.9rem;color:var(--text-primary);display:block;margin-bottom:0.5rem;">Giriş Paragrafı</label>
            <textarea id="aboutIntro" class="field-input" rows="3" style="width:100%;resize:vertical;" placeholder="Kısa giriş metni..."></textarea>
          </div>
          <div class="mb-3">
            <label style="font-weight:600;font-size:0.9rem;color:var(--text-primary);display:block;margin-bottom:0.5rem;">Misyon</label>
            <textarea id="aboutMission" class="field-input" rows="3" style="width:100%;resize:vertical;" placeholder="Misyonunuz..."></textarea>
          </div>
          <div class="mb-3">
            <label style="font-weight:600;font-size:0.9rem;color:var(--text-primary);display:block;margin-bottom:0.5rem;">Vizyon</label>
            <textarea id="aboutVision" class="field-input" rows="3" style="width:100%;resize:vertical;" placeholder="Vizyonunuz..."></textarea>
          </div>
          <div class="mb-4">
            <label style="font-weight:600;font-size:0.9rem;color:var(--text-primary);display:block;margin-bottom:0.5rem;">İletişim Bilgisi</label>
            <input type="text" id="aboutContact" class="field-input" style="width:100%;" placeholder="e-posta veya adres..." />
          </div>
          <button class="btn-enderus btn-primary-enderus" id="saveAboutBtn">
            <i class="bi bi-check-lg"></i> Kaydet
          </button>
        </div>
      </div>

    </div>
  `;

  // Çıkış
  document.getElementById('adminLogoutBtn').addEventListener('click', adminLogout);

  // Tab geçişleri
  const allPanels = ['Kurumlar','Yorumlar','Sifreler','Cekilis','Sonuclar','Hakkinda'];
  document.querySelectorAll('.admin-tab').forEach(tab => {
    tab.addEventListener('click', function() {
      document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
      this.classList.add('active');
      const panel = this.dataset.panel;
      allPanels.forEach(p => {
        const el = document.getElementById('panel' + p);
        if (el) el.classList.add('d-none');
      });
      const active = document.getElementById('panel' + panel.charAt(0).toUpperCase() + panel.slice(1));
      if (active) active.classList.remove('d-none');
      if (panel === 'yorumlar') renderAdminComments();
      if (panel === 'hakkinda') loadAboutEditor();
      if (panel === 'sifreler') renderAdminCredentials();
      if (panel === 'sonuclar') renderAdminResults();
      if (panel === 'cekilis') renderAdminPendingLottery();
    });
  });

  // Kurum yönetimi
  document.getElementById('addInstitutionBtn').addEventListener('click', () => openInstModal(null));
  renderAdminInstitutions();
  updatePendingCommentsBadge();
  updatePendingLotteryBadge();

  // Hakkında kaydet
  document.getElementById('saveAboutBtn').addEventListener('click', saveAboutContent);

  // Sonuç ekle
  document.getElementById('addResultBtn').addEventListener('click', openResultModal);
}

/* =========================================================
   ADMIN — YORUM YÖNETİMİ
   ========================================================= */
function updatePendingCommentsBadge() {
  const badge = document.getElementById('pendingCommentsCount');
  if (!badge) return;
  const count = getComments().filter(c => !c.approved).length;
  badge.textContent = count;
  badge.style.display = count > 0 ? 'inline-flex' : 'none';
}

function renderAdminComments() {
  const list = document.getElementById('adminCommentsList');
  if (!list) return;
  const comments = getComments();

  if (!comments.length) {
    list.innerHTML = `<div class="empty-state" style="padding:3rem;"><div class="empty-icon">💬</div><div class="empty-title">Henüz yorum yok</div><p class="empty-desc">Kurumlar sayfasından yapılan yorumlar burada görünecek.</p></div>`;
    return;
  }

  list.innerHTML = comments.sort((a,b) => new Date(b.submittedAt) - new Date(a.submittedAt)).map(c => {
    const inst = INSTITUTIONS.find(i => i.id === c.institutionId);
    return `
      <div class="request-card status-${c.approved ? 'approved' : 'pending'}" style="margin-bottom:1rem;" id="comment-${c.id}">
        <div class="request-header">
          <div>
            <div class="request-name"><i class="bi bi-person"></i> ${c.authorName}</div>
            <div class="request-institution"><i class="bi bi-building"></i> ${inst ? inst.name : 'Bilinmeyen Kurum'}</div>
          </div>
          <span class="status-badge ${c.approved ? 'approved' : 'pending'}">
            ${c.approved ? '✅ Onaylandı' : '🕐 Beklemede'}
          </span>
        </div>
        <div style="background:var(--bg-body);border-radius:var(--radius-md);padding:0.75rem 1rem;margin:0.75rem 0;font-size:0.9rem;color:var(--text-primary);line-height:1.6;">${c.text}</div>
        ${c.photos && c.photos.length > 0 ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:0.5rem 0 0.75rem;"><span style="font-size:0.78rem;color:var(--text-muted);align-self:center;"><i class="bi bi-images"></i> Galeri (${c.photos.length}):</span>${c.photos.map(p => `<img src="${p.data}" alt="galeri" style="width:56px;height:56px;object-fit:cover;border-radius:6px;border:1px solid var(--border-color);" />`).join('')}</div>` : ''}
        <div style="font-size:0.72rem;color:var(--text-muted);margin-bottom:0.75rem;"><i class="bi bi-clock-history"></i> ${new Date(c.submittedAt).toLocaleString('tr-TR')}</div>
        <div class="request-actions">
          ${!c.approved ? `<button class="btn-enderus btn-success-enderus" style="font-size:0.82rem;padding:0.4rem 0.9rem;" onclick="approveComment('${c.id}')"><i class="bi bi-check-circle"></i> Onayla</button>` : ''}
          <button class="btn-enderus btn-danger-enderus" style="font-size:0.82rem;padding:0.4rem 0.9rem;" onclick="deleteComment('${c.id}')"><i class="bi bi-trash3"></i> Sil</button>
        </div>
      </div>
    `;
  }).join('');
}

function approveComment(id) {
  const comments = getComments();
  const idx = comments.findIndex(c => c.id === id);
  if (idx === -1) return;
  comments[idx].approved = true;
  saveComments(comments);
  renderAdminComments();
  updatePendingCommentsBadge();
  showToast('success', 'Onaylandı', 'Yorum onaylandı ve yayınlandı.', 3000);
}

function deleteComment(id) {
  openConfirmModal({
    icon: '🗑️',
    title: 'Yorumu Sil',
    msg: 'Bu yorum kalıcı olarak silinecek. Emin misiniz?',
    confirmText: 'Sil',
    confirmClass: 'btn-danger-enderus',
    onConfirm: () => {
      let comments = getComments().filter(c => c.id !== id);
      saveComments(comments);
      renderAdminComments();
      updatePendingCommentsBadge();
      showToast('success', 'Silindi', 'Yorum kaldırıldı.', 2500);
    }
  });
}

/* =========================================================
   ADMIN — HAKKINDA İÇERİĞİ
   ========================================================= */
const LS_ABOUT = 'enderus_about';

function loadAboutEditor() {
  try {
    const data = JSON.parse(localStorage.getItem(LS_ABOUT)) || {};
    document.getElementById('aboutTitle').value = data.title || '';
    document.getElementById('aboutIntro').value = data.intro || '';
    document.getElementById('aboutMission').value = data.mission || '';
    document.getElementById('aboutVision').value = data.vision || '';
    document.getElementById('aboutContact').value = data.contact || '';
  } catch(e) {}
}

function saveAboutContent() {
  const data = {
    title: document.getElementById('aboutTitle').value.trim(),
    intro: document.getElementById('aboutIntro').value.trim(),
    mission: document.getElementById('aboutMission').value.trim(),
    vision: document.getElementById('aboutVision').value.trim(),
    contact: document.getElementById('aboutContact').value.trim(),
  };
  localStorage.setItem(LS_ABOUT, JSON.stringify(data));
  showToast('success', 'Kaydedildi', 'Hakkında sayfası içeriği güncellendi.', 3000);
}

/* =========================================================
   ABOUT PAGE — İçerik Yükleyici
   ========================================================= */
function initAboutPage() {
  try {
    const data = JSON.parse(localStorage.getItem(LS_ABOUT));
    if (!data) return;

    const mainEl = document.querySelector('main .container');
    if (!mainEl) return;

    if (data.title || data.intro) {
      const h1 = mainEl.querySelector('h1');
      if (h1 && data.title) h1.textContent = data.title;
      const subtitle = mainEl.querySelector('p');
      if (subtitle && data.intro) subtitle.textContent = data.intro;
    }

    // İçerik kutusunu güncelle
    const contentBox = mainEl.querySelector('.card-enderus');
    if (contentBox && (data.mission || data.vision || data.contact)) {
      contentBox.innerHTML = `
        ${data.mission ? `<div style="margin-bottom:2rem;"><h3 style="font-family:var(--font-display);font-weight:700;color:var(--text-primary);font-size:1.1rem;margin-bottom:0.5rem;"><i class="bi bi-bullseye" style="color:var(--primary);"></i> Misyon</h3><p style="color:var(--text-secondary);line-height:1.7;">${data.mission}</p></div>` : ''}
        ${data.vision ? `<div style="margin-bottom:2rem;"><h3 style="font-family:var(--font-display);font-weight:700;color:var(--text-primary);font-size:1.1rem;margin-bottom:0.5rem;"><i class="bi bi-eye" style="color:var(--primary);"></i> Vizyon</h3><p style="color:var(--text-secondary);line-height:1.7;">${data.vision}</p></div>` : ''}
        ${data.contact ? `<div><h3 style="font-family:var(--font-display);font-weight:700;color:var(--text-primary);font-size:1.1rem;margin-bottom:0.5rem;"><i class="bi bi-envelope" style="color:var(--primary);"></i> İletişim</h3><p style="color:var(--text-secondary);">${data.contact}</p></div>` : ''}
      `;
    }
  } catch(e) {}
}

/* =========================================================
   ADMIN — KURUM YÖNETİMİ
   ========================================================= */
function initInstitutionManagement() {
  renderAdminInstitutions();
  document.getElementById('addInstitutionBtn')?.addEventListener('click', () => openInstModal(null));
  document.getElementById('instModalClose')?.addEventListener('click', closeInstModal);
  document.getElementById('instModalCancel')?.addEventListener('click', closeInstModal);
  document.getElementById('instModalBackdrop')?.addEventListener('click', function(e) {
    if (e.target === this) closeInstModal();
  });
  document.getElementById('instModalSave')?.addEventListener('click', saveInstModal);
}

function renderAdminInstitutions() {
  const grid = document.getElementById('adminInstitutionsGrid');
  if (!grid) return;

  INSTITUTIONS = getInstitutions();

  if (INSTITUTIONS.length === 0) {
    grid.innerHTML = `
      <div class="col-12 text-center py-5">
        <div style="font-size:3rem;opacity:0.3;margin-bottom:1rem;">🏫</div>
        <div style="font-family:var(--font-display);font-weight:700;color:var(--text-primary);">Henüz kurum yok</div>
        <p style="color:var(--text-secondary);font-size:0.9rem;">Yeni kurum ekle butonuna tıklayın.</p>
      </div>`;
    return;
  }

  grid.innerHTML = INSTITUTIONS.map(inst => `
    <div class="col-md-6 col-lg-4">
      <div class="request-card" style="padding:var(--space-lg);">
        <div class="d-flex align-items-start gap-3 mb-3">
          <div style="width:56px;height:56px;border-radius:var(--radius-lg);background:${inst.coverGradient};display:flex;align-items:center;justify-content:center;font-size:1.4rem;flex-shrink:0;overflow:hidden;">
            ${inst.photo ? `<img src="${inst.photo}" style="width:100%;height:100%;object-fit:cover;" />` : (inst.emoji || '🏫')}
          </div>
          <div style="flex:1;min-width:0;">
            <div style="font-family:var(--font-display);font-weight:700;font-size:1rem;color:var(--text-primary);line-height:1.2;">${inst.name}</div>
            <div style="font-size:0.78rem;color:var(--text-muted);margin-top:2px;"><i class="bi bi-geo-alt"></i> ${inst.city}</div>
          </div>
          <span class="status-badge ${inst.type === 'bilisim' ? 'approved' : 'pending'}" style="flex-shrink:0;">
            ${inst.type === 'bilisim' ? 'Bilişim' : 'Akademik'}
          </span>
        </div>

        <div class="request-details" style="grid-template-columns:repeat(3,1fr);margin-bottom:var(--space-md);">
          <div class="request-detail-item">
            <span class="request-detail-key">Öğrenci</span>
            <span class="request-detail-val">${(inst.students || 0).toLocaleString()}</span>
          </div>
          <div class="request-detail-item">
            <span class="request-detail-key">Kuruluş</span>
            <span class="request-detail-val">${inst.founded || '—'}</span>
          </div>
          <div class="request-detail-item">
            <span class="request-detail-key">Puan</span>
            <span class="request-detail-val">${inst.rating || '—'} ★</span>
          </div>
        </div>

        ${inst.description ? `<p style="font-size:0.82rem;color:var(--text-secondary);line-height:1.55;margin-bottom:var(--space-md);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${inst.description}</p>` : ''}

        <div class="request-actions">
          <button class="btn-enderus btn-ghost-enderus" style="font-size:0.8rem;padding:0.35rem 0.85rem;" onclick="openInstModal(${inst.id})">
            <i class="bi bi-pencil"></i> Düzenle
          </button>
          <button class="btn-enderus btn-danger-enderus" style="font-size:0.8rem;padding:0.35rem 0.85rem;" onclick="deleteInstitution(${inst.id})">
            <i class="bi bi-trash3"></i> Sil
          </button>
        </div>
      </div>
    </div>
  `).join('');
}

function openInstModal(id) {
  const backdrop = document.getElementById('instModalBackdrop');
  if (!backdrop) return;
  const title = document.getElementById('instModalTitle');

  // Reset photo preview
  const photoPreview = document.getElementById('instModalPhotoPreview');
  if (photoPreview) { photoPreview.style.display = 'none'; photoPreview.src = ''; }
  const photoInput = document.getElementById('instModalPhoto');
  if (photoInput) photoInput.value = '';
  window._instModalPhotoBase64 = null;

  if (id === null) {
    title.textContent = 'Yeni Kurum Ekle';
    document.getElementById('instModalId').value = '';
    document.getElementById('instModalName').value = '';
    document.getElementById('instModalCity').value = 'İstanbul';
    document.getElementById('instModalType').value = 'bilisim';
    document.getElementById('instModalStudents').value = '';
    document.getElementById('instModalFounded').value = '';
    document.getElementById('instModalEmail').value = '';
    document.getElementById('instModalRating').value = '4.7';
    document.getElementById('instModalTags').value = '';
    document.getElementById('instModalDesc').value = '';
    document.getElementById('instModalHistory').value = '';
  } else {
    const inst = INSTITUTIONS.find(i => i.id === id);
    if (!inst) return;
    title.textContent = 'Kurumu Düzenle';
    document.getElementById('instModalId').value = inst.id;
    document.getElementById('instModalName').value = inst.name;
    document.getElementById('instModalCity').value = inst.city;
    document.getElementById('instModalType').value = inst.type;
    document.getElementById('instModalStudents').value = inst.students || '';
    document.getElementById('instModalFounded').value = inst.founded || '';
    document.getElementById('instModalEmail').value = inst.email || '';
    document.getElementById('instModalRating').value = inst.rating || 4.7;
    document.getElementById('instModalTags').value = (inst.tags || []).join(', ');
    document.getElementById('instModalDesc').value = inst.description || '';
    document.getElementById('instModalHistory').value = inst.history || '';

    if (inst.photo && photoPreview) {
      photoPreview.src = inst.photo;
      photoPreview.style.display = 'block';
      window._instModalPhotoBase64 = inst.photo;
    }
  }

  backdrop.classList.add('open');
  document.getElementById('instModalName').focus();
}

function closeInstModal() {
  document.getElementById('instModalBackdrop')?.classList.remove('open');
}

function saveInstModal() {
  const name = document.getElementById('instModalName').value.trim();
  const city = document.getElementById('instModalCity').value.trim();
  if (!name || !city) {
    showToast('error', 'Hata', 'Kurum adı ve şehir zorunludur.');
    return;
  }

  const idVal = document.getElementById('instModalId').value;
  const tags = document.getElementById('instModalTags').value
    .split(',').map(t => t.trim()).filter(Boolean);

  const instData = {
    id: idVal ? parseInt(idVal) : Date.now(),
    name,
    city,
    type: document.getElementById('instModalType').value,
    emoji: document.getElementById('instModalType').value === 'bilisim' ? '💻' : '📚',
    coverGradient: document.getElementById('instModalType').value === 'bilisim'
      ? 'linear-gradient(135deg, #4361ee22, #06d6a022)'
      : 'linear-gradient(135deg, #4361ee22, #7209b722)',
    tags: tags.length ? tags : [document.getElementById('instModalType').value === 'bilisim' ? 'Bilişim' : 'Akademik'],
    description: document.getElementById('instModalDesc').value.trim(),
    history: document.getElementById('instModalHistory').value.trim(),
    students: parseInt(document.getElementById('instModalStudents').value) || 0,
    founded: parseInt(document.getElementById('instModalFounded').value) || new Date().getFullYear(),
    email: document.getElementById('instModalEmail').value.trim(),
    rating: parseFloat(document.getElementById('instModalRating').value) || 4.7,
    photo: window._instModalPhotoBase64 || null,
  };

  let list = getInstitutions();

  if (idVal) {
    const idx = list.findIndex(i => i.id === parseInt(idVal));
    if (idx > -1) list[idx] = instData;
    showToast('success', 'Kaydedildi', `${name} güncellendi.`);
  } else {
    list.push(instData);
    showToast('success', 'Eklendi', `${name} kurumlar listesine eklendi.`);
  }

  saveInstitutions(list);
  INSTITUTIONS = list;
  closeInstModal();
  renderAdminInstitutions();
}

function deleteInstitution(id) {
  const inst = INSTITUTIONS.find(i => i.id === id);
  if (!inst) return;

  openConfirmModal({
    icon: '🗑️',
    title: 'Kurumu Sil',
    msg: `"${inst.name}" kurumunu silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.`,
    confirmClass: 'btn-danger-enderus',
    confirmText: 'Sil',
    onConfirm: () => {
      let list = getInstitutions().filter(i => i.id !== id);
      saveInstitutions(list);
      INSTITUTIONS = list;
      renderAdminInstitutions();
      showToast('success', 'Silindi', `${inst.name} kaldırıldı.`);
    }
  });
}

/* =========================================================
   CONFIRM MODAL
   ========================================================= */
function openConfirmModal({ icon, title, msg, confirmText, confirmClass, onConfirm }) {
  const backdrop = document.getElementById('confirmModalBackdrop');
  if (!backdrop) { if (onConfirm) onConfirm(); return; }

  document.getElementById('confirmModalIcon').textContent = icon;
  document.getElementById('confirmModalTitle').textContent = title;
  document.getElementById('confirmModalMsg').textContent = msg;

  const confirmBtn = document.getElementById('confirmModalConfirm');
  confirmBtn.textContent = confirmText;
  confirmBtn.className   = `btn-enderus ${confirmClass}`;

  const close = () => backdrop.classList.remove('open');

  const newConfirmBtn = confirmBtn.cloneNode(true);
  confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);
  newConfirmBtn.textContent = confirmText;
  newConfirmBtn.className   = `btn-enderus ${confirmClass}`;

  newConfirmBtn.addEventListener('click', () => {
    close();
    if (onConfirm) onConfirm();
  });

  document.getElementById('confirmModalCancel').addEventListener('click', close, { once: true });
  backdrop.addEventListener('click', e => { if (e.target === backdrop) close(); }, { once: true });

  backdrop.classList.add('open');
  newConfirmBtn.focus();
}

/* =========================================================
   SHARED HELPERS
   ========================================================= */
function getRequests() {
  try {
    return JSON.parse(localStorage.getItem(LS.REQUESTS)) || [];
  } catch { return []; }
}

function generateRefCode() {
  const prefix = 'ENDERUS';
  const ts     = Date.now().toString(36).toUpperCase();
  const rand   = Math.random().toString(36).substring(2, 5).toUpperCase();
  return `${prefix}-${ts}${rand}`;
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' });
  } catch { return dateStr; }
}

/* =========================================================
   VERİ SÜRÜM KONTROLÜ
   ========================================================= */
const DATA_VERSION = 'v3';
function checkDataVersion() {
  const stored = localStorage.getItem('enderus_data_version');
  if (stored !== DATA_VERSION) {
    localStorage.removeItem(LS.INSTITUTION);
    localStorage.removeItem(LS.FORM_DRAFT);
    localStorage.setItem('enderus_data_version', DATA_VERSION);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  checkDataVersion();
  initTheme();
  initNavHamburger();
  initReveal();
});

/* =========================================================
   ADMIN — KURUM ŞİFRE YÖNETİMİ
   ========================================================= */
function renderAdminCredentials() {
  const list = document.getElementById('adminCredentialsList');
  if (!list) return;
  const creds = getInstitutionCredentials();
  const institutions = getInstitutions();

  let html = `<div class="row g-3">`;
  institutions.forEach(inst => {
    const cred = creds.find(c => c.institutionId === inst.id);
    html += `
      <div class="col-md-6">
        <div class="card-enderus" style="padding:1.25rem;border-radius:var(--radius-xl);">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:1rem;">
            <div style="width:40px;height:40px;border-radius:var(--radius-lg);background:${inst.coverGradient};display:flex;align-items:center;justify-content:center;font-size:1.1rem;">
              ${inst.photo ? `<img src="${inst.photo}" style="width:100%;height:100%;object-fit:cover;border-radius:var(--radius-lg);" />` : (inst.emoji || '🏫')}
            </div>
            <div style="flex:1;min-width:0;">
              <div style="font-weight:700;font-size:0.95rem;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${inst.name}</div>
              <div style="font-size:0.75rem;color:${cred ? 'var(--success,#06d6a0)' : 'var(--text-muted)'};">
                <i class="bi bi-${cred ? 'check-circle-fill' : 'dash-circle'}"></i> ${cred ? 'Şifre tanımlı' : 'Şifre yok'}
              </div>
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            <input type="text" class="field-input" id="cred_user_${inst.id}" placeholder="Kullanıcı adı" value="${cred ? cred.username : ''}" style="font-size:0.85rem;" />
            <input type="password" class="field-input" id="cred_pass_${inst.id}" placeholder="${cred ? '••••••••' : 'Şifre girin'}" value="" style="font-size:0.85rem;" />
            <button class="btn-enderus btn-primary-enderus" style="font-size:0.82rem;padding:0.4rem 0.9rem;justify-content:center;" onclick="saveCredential(${inst.id})">
              <i class="bi bi-check-lg"></i> Kaydet
            </button>
            ${cred ? `<button class="btn-enderus btn-danger-enderus" style="font-size:0.8rem;padding:0.35rem 0.85rem;justify-content:center;" onclick="deleteCredential(${inst.id})"><i class="bi bi-trash3"></i> Sil</button>` : ''}
          </div>
        </div>
      </div>`;
  });
  html += `</div>`;
  list.innerHTML = html;
}

function saveCredential(instId) {
  const username = document.getElementById(`cred_user_${instId}`).value.trim();
  const passwordInput = document.getElementById(`cred_pass_${instId}`).value;
  if (!username) { showToast('error', 'Hata', 'Kullanıcı adı boş olamaz.'); return; }

  let creds = getInstitutionCredentials();
  const existingIdx = creds.findIndex(c => c.institutionId === instId);

  // Başka kurumda aynı kullanıcı adı var mı?
  const duplicate = creds.find(c => c.username === username && c.institutionId !== instId);
  if (duplicate) { showToast('error', 'Hata', 'Bu kullanıcı adı başka bir kurumda kullanılıyor.'); return; }

  if (existingIdx > -1) {
    creds[existingIdx].username = username;
    if (passwordInput) creds[existingIdx].password = passwordInput;
  } else {
    if (!passwordInput) { showToast('error', 'Hata', 'Yeni kayıt için şifre gereklidir.'); return; }
    creds.push({ institutionId: instId, username, password: passwordInput });
  }
  saveInstitutionCredentials(creds);
  showToast('success', 'Kaydedildi', 'Kurum giriş bilgileri güncellendi.');
  renderAdminCredentials();
}

function deleteCredential(instId) {
  openConfirmModal({
    icon: '🗑️',
    title: 'Şifreyi Sil',
    msg: 'Bu kurumun giriş bilgileri silinecek. Emin misiniz?',
    confirmText: 'Sil',
    confirmClass: 'btn-danger-enderus',
    onConfirm: () => {
      let creds = getInstitutionCredentials().filter(c => c.institutionId !== instId);
      saveInstitutionCredentials(creds);
      renderAdminCredentials();
      showToast('success', 'Silindi', 'Giriş bilgileri kaldırıldı.');
    }
  });
}

/* =========================================================
   ADMIN — SONUÇ YÖNETİMİ
   ========================================================= */
let _resultModalStudents = [];

function renderAdminResults() {
  const list = document.getElementById('adminResultsList');
  if (!list) return;
  const results = getResults();
  const institutions = getInstitutions();

  if (!results.length) {
    list.innerHTML = `<div class="empty-state" style="padding:3rem;text-align:center;"><div style="font-size:3rem;margin-bottom:1rem;">🏆</div><div style="font-family:var(--font-display);font-weight:700;color:var(--text-primary);">Henüz sonuç eklenmedi</div><p style="color:var(--text-secondary);font-size:0.9rem;">Sonuç Ekle butonuna tıklayın.</p></div>`;
    return;
  }

  list.innerHTML = results.sort((a,b) => new Date(b.addedAt)-new Date(a.addedAt)).map(r => {
    const inst = institutions.find(i => i.id === r.institutionId);
    return `
      <div class="request-card" style="margin-bottom:1rem;">
        <div class="request-header">
          <div>
            <div class="request-name"><i class="bi bi-building"></i> ${r.institutionName || (inst ? inst.name : '?')}</div>
            <div class="request-institution"><i class="bi bi-geo-alt-fill"></i> ${r.destination}</div>
          </div>
          <span class="status-badge approved">${(r.students||[]).length} talebe</span>
        </div>
        ${r.note ? `<div style="font-size:0.85rem;color:var(--text-secondary);margin:0.5rem 0;">${r.note}</div>` : ''}
        ${(r.students||[]).length > 0 ? `
          <div style="display:flex;flex-wrap:wrap;gap:5px;margin:0.5rem 0;">
            ${(r.students||[]).map(s=>`<span style="background:var(--bg-body);border:1px solid var(--border-color);border-radius:var(--radius-full);padding:0.15rem 0.6rem;font-size:0.78rem;color:var(--text-primary);"><i class="bi bi-person" style="font-size:0.7rem;"></i> ${s.name||s}</span>`).join('')}
          </div>` : ''}
        <div style="font-size:0.72rem;color:var(--text-muted);margin-bottom:0.5rem;"><i class="bi bi-clock-history"></i> ${new Date(r.addedAt).toLocaleString('tr-TR')}</div>
        <div class="request-actions">
          <button class="btn-enderus btn-danger-enderus" style="font-size:0.8rem;padding:0.35rem 0.85rem;" onclick="deleteResult('${r.id}')"><i class="bi bi-trash3"></i> Sil</button>
        </div>
      </div>`;
  }).join('');
}

function openResultModal() {
  _resultModalStudents = [];
  // Modal yoksa oluştur
  let modal = document.getElementById('resultModalBackdrop');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'resultModalBackdrop';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.55);backdrop-filter:blur(4px);z-index:9990;display:flex;align-items:center;justify-content:center;';
    modal.innerHTML = `
      <div style="background:var(--bg-surface);border:1px solid var(--border-color);border-radius:var(--radius-2xl);padding:2rem;max-width:560px;width:90%;max-height:90vh;overflow-y:auto;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1.5rem;">
          <h3 style="font-family:var(--font-display);font-size:1.15rem;font-weight:700;color:var(--text-primary);margin:0;"><i class="bi bi-trophy" style="color:var(--primary);"></i> Sonuç Ekle</h3>
          <button id="resultModalClose" style="background:none;border:none;cursor:pointer;font-size:1.2rem;color:var(--text-muted);"><i class="bi bi-x-lg"></i></button>
        </div>
        <div style="display:flex;flex-direction:column;gap:1rem;">
          <div>
            <label style="font-size:0.85rem;font-weight:600;color:var(--text-primary);display:block;margin-bottom:0.4rem;">Kurum <span style="color:var(--danger);">*</span></label>
            <select id="resultInstSelect" class="field-input" style="width:100%;"></select>
          </div>
          <div>
            <label style="font-size:0.85rem;font-weight:600;color:var(--text-primary);display:block;margin-bottom:0.4rem;">Gidilecek Yer / Destinasyon <span style="color:var(--danger);">*</span></label>
            <input type="text" id="resultDestination" class="field-input" placeholder="ör. Yamanevler Enderun Bilişim, Ankara..." style="width:100%;" />
          </div>
          <div>
            <label style="font-size:0.85rem;font-weight:600;color:var(--text-primary);display:block;margin-bottom:0.4rem;">Not / Açıklama</label>
            <textarea id="resultNote" class="field-input" rows="2" placeholder="ör. Ziyaret tarihi, program detayları..." style="width:100%;resize:vertical;"></textarea>
          </div>
          <div>
            <label style="font-size:0.85rem;font-weight:600;color:var(--text-primary);display:block;margin-bottom:0.4rem;">Hak Kazanan Talebelerin Listesi</label>
            <div style="display:flex;gap:8px;margin-bottom:0.5rem;">
              <input type="text" id="resultStudentInput" class="field-input" placeholder="Talebe adı ekle..." style="flex:1;" />
              <button class="btn-enderus btn-primary-enderus" style="padding:0.45rem 0.9rem;font-size:0.82rem;" onclick="addResultStudent()"><i class="bi bi-plus"></i> Ekle</button>
            </div>
            <div id="resultStudentList" style="display:flex;flex-wrap:wrap;gap:5px;"></div>
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:1.5rem;">
          <button id="resultModalCancel" class="btn-enderus btn-ghost-enderus">İptal</button>
          <button id="resultModalSave" class="btn-enderus btn-primary-enderus"><i class="bi bi-check-lg"></i> Kaydet</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
  }

  // Kurum listesini doldur
  const sel = document.getElementById('resultInstSelect');
  sel.innerHTML = getInstitutions().map(i => `<option value="${i.id}">${i.name}</option>`).join('');
  document.getElementById('resultDestination').value = '';
  document.getElementById('resultNote').value = '';
  document.getElementById('resultStudentInput').value = '';
  document.getElementById('resultStudentList').innerHTML = '';
  _resultModalStudents = [];

  modal.style.display = 'flex';

  document.getElementById('resultModalClose').onclick = () => { modal.style.display='none'; };
  document.getElementById('resultModalCancel').onclick = () => { modal.style.display='none'; };
  modal.onclick = (e) => { if(e.target===modal) modal.style.display='none'; };

  document.getElementById('resultStudentInput').onkeydown = (e) => { if(e.key==='Enter') { e.preventDefault(); addResultStudent(); } };

  const saveBtn = document.getElementById('resultModalSave');
  const newSaveBtn = saveBtn.cloneNode(true);
  saveBtn.parentNode.replaceChild(newSaveBtn, saveBtn);
  newSaveBtn.innerHTML = '<i class="bi bi-check-lg"></i> Kaydet';
  newSaveBtn.addEventListener('click', saveResult);
}

function addResultStudent() {
  const input = document.getElementById('resultStudentInput');
  const name = input.value.trim();
  if (!name) return;
  _resultModalStudents.push({ name });
  input.value = '';
  renderResultStudents();
}

function removeResultStudent(idx) {
  _resultModalStudents.splice(idx, 1);
  renderResultStudents();
}

function renderResultStudents() {
  const el = document.getElementById('resultStudentList');
  if (!el) return;
  el.innerHTML = _resultModalStudents.map((s,i) => `
    <span style="display:inline-flex;align-items:center;gap:4px;background:rgba(67,97,238,0.1);border:1px solid rgba(67,97,238,0.2);border-radius:var(--radius-full);padding:0.2rem 0.5rem 0.2rem 0.65rem;font-size:0.82rem;color:var(--primary);">
      ${s.name}
      <button onclick="removeResultStudent(${i})" style="background:none;border:none;cursor:pointer;color:var(--primary);font-size:0.75rem;padding:0;line-height:1;margin-left:2px;">&times;</button>
    </span>`).join('');
}

function saveResult() {
  const instId = parseInt(document.getElementById('resultInstSelect').value);
  const destination = document.getElementById('resultDestination').value.trim();
  if (!destination) { showToast('error', 'Hata', 'Destinasyon alanı zorunludur.'); return; }
  const inst = getInstitutions().find(i => i.id === instId);
  const results = getResults();
  results.push({
    id: Date.now().toString(),
    institutionId: instId,
    institutionName: inst ? inst.name : '?',
    destination,
    students: [..._resultModalStudents],
    note: document.getElementById('resultNote').value.trim(),
    addedAt: new Date().toISOString()
  });
  saveResults(results);
  document.getElementById('resultModalBackdrop').style.display = 'none';
  renderAdminResults();
  showToast('success', 'Kaydedildi', 'Sonuç eklendi.');
}

function deleteResult(id) {
  openConfirmModal({
    icon: '🗑️',
    title: 'Sonucu Sil',
    msg: 'Bu sonuç kaydı kalıcı olarak silinecek. Emin misiniz?',
    confirmText: 'Sil',
    confirmClass: 'btn-danger-enderus',
    onConfirm: () => {
      saveResults(getResults().filter(r => r.id !== id));
      renderAdminResults();
      showToast('success', 'Silindi', 'Sonuç kaldırıldı.');
    }
  });
}

/* =========================================================
   ADMIN — ÇEKİLİŞ ONAY SİSTEMİ
   ========================================================= */
function updatePendingLotteryBadge() {
  const badge = document.getElementById('pendingLotteryCount');
  if (!badge) return;
  const count = getPendingLottery().filter(p => p.status === 'pending').length;
  badge.textContent = count;
  badge.style.display = count > 0 ? 'inline-flex' : 'none';
}

function renderAdminPendingLottery() {
  const list = document.getElementById('adminPendingLotteryList');
  if (!list) return;
  const items = getPendingLottery().sort((a,b) => new Date(b.submittedAt) - new Date(a.submittedAt));
  if (!items.length) {
    list.innerHTML = `<div class="empty-state" style="padding:3rem;text-align:center;"><div style="font-size:3rem;margin-bottom:1rem;">🎡</div><div style="font-family:var(--font-display);font-weight:700;color:var(--text-primary);">Bekleyen çekiliş sonucu yok</div><p style="color:var(--text-secondary);font-size:0.9rem;">Çekilişten "Sonuçlara Ekle" butonuna basıldığında buraya gelir.</p></div>`;
    return;
  }
  list.innerHTML = items.map(p => {
    const statusMap = { pending: { label:'🕐 Beklemede', cls:'pending' }, approved: { label:'✅ Onaylandı', cls:'approved' }, rejected: { label:'❌ Reddedildi', cls:'rejected' } };
    const s = statusMap[p.status] || statusMap.pending;
    return `
      <div class="request-card status-${s.cls}" style="margin-bottom:1rem;" id="pending-${p.id}">
        <div class="request-header">
          <div>
            <div class="request-name"><i class="bi bi-dice-6"></i> Çekiliş Sonucu</div>
            <div class="request-institution" style="margin-top:4px;">
              <span style="background:rgba(67,97,238,0.1);border-radius:var(--radius-full);padding:3px 10px;font-size:0.82rem;font-weight:600;color:var(--primary);margin-right:6px;">🏫 ${p.inst1}</span>
              <span style="font-size:0.8rem;color:var(--text-muted);">vs</span>
              <span style="background:rgba(247,37,133,0.1);border-radius:var(--radius-full);padding:3px 10px;font-size:0.82rem;font-weight:600;color:#f72585;margin-left:6px;">🏫 ${p.inst2}</span>
            </div>
          </div>
          <span class="status-badge ${s.cls}">${s.label}</span>
        </div>
        <div style="font-size:0.72rem;color:var(--text-muted);margin:0.5rem 0;"><i class="bi bi-clock-history"></i> ${new Date(p.submittedAt).toLocaleString('tr-TR')}</div>
        ${p.status === 'pending' ? `
        <div class="request-actions">
          <button class="btn-enderus btn-success-enderus" style="font-size:0.82rem;padding:0.4rem 0.9rem;" onclick="approveLotteryResult('${p.id}')"><i class="bi bi-check-circle"></i> Onayla</button>
          <button class="btn-enderus btn-danger-enderus" style="font-size:0.82rem;padding:0.4rem 0.9rem;" onclick="rejectLotteryResult('${p.id}')"><i class="bi bi-x-circle"></i> Reddet</button>
        </div>` : `
        <div class="request-actions">
          <button class="btn-enderus btn-danger-enderus" style="font-size:0.82rem;padding:0.4rem 0.9rem;" onclick="deleteLotteryResult('${p.id}')"><i class="bi bi-trash3"></i> Sil</button>
        </div>`}
      </div>`;
  }).join('');
}

function approveLotteryResult(id) {
  const list = getPendingLottery();
  const idx = list.findIndex(p => p.id === id);
  if (idx === -1) return;
  list[idx].status = 'approved';
  savePendingLottery(list);
  renderAdminPendingLottery();
  updatePendingLotteryBadge();
  showToast('success', 'Onaylandı', `Çekiliş sonucu onaylandı: ${list[idx].inst1} & ${list[idx].inst2}`, 3500);
}

function rejectLotteryResult(id) {
  const list = getPendingLottery();
  const idx = list.findIndex(p => p.id === id);
  if (idx === -1) return;
  list[idx].status = 'rejected';
  savePendingLottery(list);
  renderAdminPendingLottery();
  updatePendingLotteryBadge();
  showToast('warning', 'Reddedildi', 'Çekiliş sonucu reddedildi.', 3000);
}

function deleteLotteryResult(id) {
  openConfirmModal({
    icon: '🗑️',
    title: 'Çekiliş Kaydını Sil',
    msg: 'Bu çekiliş kaydı kalıcı olarak silinecek. Emin misiniz?',
    confirmText: 'Sil',
    confirmClass: 'btn-danger-enderus',
    onConfirm: () => {
      savePendingLottery(getPendingLottery().filter(p => p.id !== id));
      renderAdminPendingLottery();
      updatePendingLotteryBadge();
      showToast('success', 'Silindi', 'Çekiliş kaydı kaldırıldı.');
    }
  });
}

/* =========================================================
   KURUM GİRİŞ SAYFASI (institutions.html üzerinde)
   ========================================================= */
function initInstitutionLoginBar() {
  // Sayfa üstüne kurum giriş bandı ekle
  const loggedInst = getLoggedInInstitution();
  let bar = document.getElementById('instLoginBar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'instLoginBar';
    bar.style.cssText = 'background:linear-gradient(90deg,var(--primary),#7209b7);padding:0.6rem 1.5rem;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;';
    const main = document.querySelector('main') || document.body.firstElementChild;
    document.body.insertBefore(bar, document.querySelector('.hero-section') || main);
  }

  if (loggedInst) {
    bar.innerHTML = `
      <div style="color:#fff;font-size:0.85rem;display:flex;align-items:center;gap:8px;">
        <i class="bi bi-building-check"></i>
        <strong>${loggedInst.institutionName}</strong> olarak giriş yaptınız. Yorum yapabilirsiniz.
      </div>
      <button onclick="institutionLogout()" style="background:rgba(255,255,255,0.2);border:1px solid rgba(255,255,255,0.4);color:#fff;border-radius:var(--radius-full);padding:0.25rem 0.75rem;font-size:0.8rem;cursor:pointer;">
        <i class="bi bi-box-arrow-right"></i> Çıkış
      </button>`;
  } else {
    bar.innerHTML = `
      <div style="color:rgba(255,255,255,0.9);font-size:0.85rem;">
        <i class="bi bi-info-circle"></i> Yorum yapmak için kurumunuzla giriş yapın.
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <input type="text" id="instBarUser" placeholder="Kullanıcı adı" style="background:rgba(255,255,255,0.15);border:1px solid rgba(255,255,255,0.3);color:#fff;border-radius:var(--radius-full);padding:0.3rem 0.75rem;font-size:0.82rem;width:140px;outline:none;" />
        <input type="password" id="instBarPass" placeholder="Şifre" style="background:rgba(255,255,255,0.15);border:1px solid rgba(255,255,255,0.3);color:#fff;border-radius:var(--radius-full);padding:0.3rem 0.75rem;font-size:0.82rem;width:120px;outline:none;" />
        <button onclick="handleInstBarLogin()" style="background:rgba(255,255,255,0.9);border:none;color:var(--primary);border-radius:var(--radius-full);padding:0.3rem 0.85rem;font-size:0.82rem;font-weight:600;cursor:pointer;">
          <i class="bi bi-box-arrow-in-right"></i> Giriş
        </button>
      </div>`;

    setTimeout(() => {
      const passEl = document.getElementById('instBarPass');
      if (passEl) passEl.addEventListener('keydown', e => { if(e.key==='Enter') handleInstBarLogin(); });
    }, 100);
  }
}

function handleInstBarLogin() {
  const user = (document.getElementById('instBarUser')?.value || '').trim();
  const pass = document.getElementById('instBarPass')?.value || '';
  if (!user || !pass) { showToast('warning', 'Uyarı', 'Kullanıcı adı ve şifre girin.'); return; }
  // getInstitutions INSTITUTIONS'dan önce yüklendi mi kontrol et
  INSTITUTIONS = getInstitutions();
  const result = institutionLogin(user, pass);
  if (result.success) {
    showToast('success', 'Giriş Başarılı', `${result.institution.name} olarak giriş yapıldı.`, 3000);
    setTimeout(() => initInstitutionLoginBar(), 500);
  } else {
    showToast('error', 'Hata', 'Kullanıcı adı veya şifre hatalı.');
  }
}

/* =========================================================
   KURUM GİRİŞ MODALI (yorum yapmak için)
   ========================================================= */
function showInstLoginModal(pendingInstitutionId) {
  let modal = document.getElementById('instLoginModalBackdrop');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'instLoginModalBackdrop';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.55);backdrop-filter:blur(4px);z-index:9995;display:flex;align-items:center;justify-content:center;';
    modal.innerHTML = `
      <div style="background:var(--bg-surface);border:1px solid var(--border-color);border-radius:var(--radius-2xl);padding:2.5rem 2rem;max-width:400px;width:90%;text-align:center;box-shadow:var(--shadow-xl);">
        <div style="font-size:3rem;margin-bottom:0.75rem;">🔐</div>
        <h3 style="font-family:var(--font-display);font-size:1.25rem;font-weight:800;color:var(--text-primary);margin-bottom:0.4rem;">Kurum Girişi Gerekli</h3>
        <p style="color:var(--text-secondary);font-size:0.875rem;margin-bottom:1.75rem;line-height:1.55;">Yorum yapabilmek için kurumunuzun kullanıcı adı ve şifresiyle giriş yapmanız gerekmektedir.</p>
        <div style="text-align:left;margin-bottom:1rem;">
          <label style="font-size:0.83rem;font-weight:600;color:var(--text-primary);display:block;margin-bottom:0.35rem;">Kullanıcı Adı</label>
          <input type="text" id="instLoginModalUser" class="field-input" placeholder="Kullanıcı adınız" style="width:100%;" autocomplete="username" />
        </div>
        <div style="text-align:left;margin-bottom:0.75rem;">
          <label style="font-size:0.83rem;font-weight:600;color:var(--text-primary);display:block;margin-bottom:0.35rem;">Şifre</label>
          <input type="password" id="instLoginModalPass" class="field-input" placeholder="Şifreniz" style="width:100%;" autocomplete="current-password" />
        </div>
        <div id="instLoginModalError" style="display:none;background:rgba(220,53,69,0.08);border:1px solid rgba(220,53,69,0.2);border-radius:var(--radius-md);padding:0.5rem 0.75rem;font-size:0.82rem;color:var(--danger,#dc3545);margin-bottom:0.75rem;text-align:left;">
          <i class="bi bi-exclamation-triangle"></i> Kullanıcı adı veya şifre hatalı.
        </div>
        <button id="instLoginModalBtn" class="btn-enderus btn-primary-enderus" style="width:100%;justify-content:center;margin-bottom:0.75rem;">
          <i class="bi bi-box-arrow-in-right"></i> Giriş Yap
        </button>
        <button id="instLoginModalClose" style="background:none;border:none;color:var(--text-muted);font-size:0.82rem;cursor:pointer;width:100%;">İptal</button>
      </div>`;
    document.body.appendChild(modal);
  }

  // Alanları sıfırla
  document.getElementById('instLoginModalUser').value = '';
  document.getElementById('instLoginModalPass').value = '';
  document.getElementById('instLoginModalError').style.display = 'none';
  modal.style.display = 'flex';

  // Kapama
  document.getElementById('instLoginModalClose').onclick = () => { modal.style.display = 'none'; };
  modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };

  // Giriş butonu
  const btn = document.getElementById('instLoginModalBtn');
  const newBtn = btn.cloneNode(true);
  btn.parentNode.replaceChild(newBtn, btn);
  newBtn.innerHTML = '<i class="bi bi-box-arrow-in-right"></i> Giriş Yap';

  function tryLogin() {
    const user = document.getElementById('instLoginModalUser').value.trim();
    const pass = document.getElementById('instLoginModalPass').value;
    const errEl = document.getElementById('instLoginModalError');
    if (!user || !pass) { errEl.style.display = 'block'; errEl.innerHTML = '<i class="bi bi-exclamation-triangle"></i> Lütfen tüm alanları doldurun.'; return; }
    INSTITUTIONS = getInstitutions();
    const result = institutionLogin(user, pass);
    if (result.success) {
      modal.style.display = 'none';
      // Login bar varsa güncelle
      if (typeof initInstitutionLoginBar === 'function') initInstitutionLoginBar();
      showToast('success', 'Giriş Başarılı', `${result.institution.name} olarak giriş yapıldı.`, 2500);
      // Yorum modalını aç
      setTimeout(() => openCommentModal(pendingInstitutionId), 400);
    } else {
      errEl.style.display = 'block';
      errEl.innerHTML = '<i class="bi bi-exclamation-triangle"></i> Kullanıcı adı veya şifre hatalı.';
      document.getElementById('instLoginModalPass').value = '';
      document.getElementById('instLoginModalPass').focus();
    }
  }

  newBtn.addEventListener('click', tryLogin);
  document.getElementById('instLoginModalPass').addEventListener('keydown', e => { if (e.key === 'Enter') tryLogin(); });
  document.getElementById('instLoginModalUser').addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('instLoginModalPass').focus(); });
  setTimeout(() => document.getElementById('instLoginModalUser').focus(), 100);
}
