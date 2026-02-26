/* ═══════════════════════════════════════════════════════════════
   PORTFOLIO BUILDER – JAVASCRIPT  (fixed)
   ═══════════════════════════════════════════════════════════════ */
'use strict';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

/* ── State ──────────────────────────────────────────────────── */
let currentStep = 1;
const TOTAL_STEPS = 5;

const state = {
  name: '', title: '', location: '', email: '', phone: '',
  about: '', github: '', linkedin: '', website: '', twitter: '', initials: '',
  photo: '',  // base64 data URL for profile photo
  skills: [],
  tools: '',
  projects: [],
  experience: [],
  education: [],
  accent: '#7c3aed',
  theme: 'dark',
  font: 'inter',
};

/* ══════════════════════════════════════════════════════════════
   INIT
══════════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  initCharCount();
  initPhotoUpload();
  initSkillsSection();
  initProjectsSection();
  initExperienceSection();
  initStyleSection();
  initNavButtons();
  initStep1LiveListeners();
  initPreviewControls();
  addDefaultItems();
});

/* ══════════════════════════════════════════════════════════════
   COLLECT ALL DATA FROM DOM  (called before every preview / generate)
══════════════════════════════════════════════════════════════ */
function collectAllData() {
  // Step 1 – profile fields
  state.name     = val('#p_name');
  state.title    = val('#p_title');
  state.location = val('#p_location');
  state.email    = val('#p_email');
  state.phone    = val('#p_phone');
  state.about    = val('#p_about');
  state.github   = val('#p_github');
  state.linkedin = val('#p_linkedin');
  state.website  = val('#p_website');
  state.twitter  = val('#p_twitter');
  state.initials = val('#p_initials');
  // Step 2 – tools
  state.tools    = val('#p_tools');
  // skills / projects / experience / education are kept in state[] arrays
  // via updateItem() already – nothing extra needed here
}

function val(sel) {
  const el = $(sel);
  return el ? el.value.trim() : '';
}

/* ══════════════════════════════════════════════════════════════
   STEP-1 LIVE LISTENERS  – update preview on every keystroke
══════════════════════════════════════════════════════════════ */
function initStep1LiveListeners() {
  const ids = [
    'p_name','p_title','p_about','p_location','p_email',
    'p_phone','p_github','p_linkedin','p_website','p_twitter',
    'p_initials','p_tools'
  ];
  ids.forEach(id => {
    $(`#${id}`)?.addEventListener('input', () => {
      collectAllData();
      schedulePreview();
    });
  });
}

/* ── Char counter ───────────────────────────────────────────── */
function initCharCount() {
  const about = $('#p_about');
  const count = $('#aboutCount');
  if (!about) return;
  about.addEventListener('input', () => {
    count.textContent = `${about.value.length} / 400`;
    count.style.color = about.value.length > 380 ? '#ef4444' : '';
  });
}

/* ── Photo upload ───────────────────────────────────────────── */
function initPhotoUpload() {
  const input = $('#p_photo');
  const preview = $('#photoPreview');
  const removeBtn = $('#photoRemove');
  if (!input || !preview) return;

  input.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    if (file.size > 2 * 1024 * 1024) { toast('Image must be under 2MB'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      state.photo = reader.result;
      preview.classList.add('has-photo');
      preview.innerHTML = `<img src="${state.photo}" alt="Profile">`;
      removeBtn?.classList.remove('hidden');
      schedulePreview();
    };
    reader.readAsDataURL(file);
  });

  removeBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    state.photo = '';
    input.value = '';
    preview.classList.remove('has-photo');
    preview.innerHTML = '<i class="fas fa-user"></i><span>Click to upload photo</span>';
    removeBtn.classList.add('hidden');
    schedulePreview();
  });
}

/* ══════════════════════════════════════════════════════════════
   SKILLS
══════════════════════════════════════════════════════════════ */
function initSkillsSection() {
  $('#addSkillBtn').addEventListener('click', () => addSkill());
}

function addSkill(data = {}) {
  const id    = Date.now();
  const skill = { id, name: data.name || '', level: data.level || 80 };
  state.skills.push(skill);
  renderSkill(skill);
  schedulePreview();
}

function renderSkill(skill) {
  const card = document.createElement('div');
  card.className = 'item-card';
  card.dataset.id = skill.id;
  card.innerHTML = `
    <div class="item-card-header">
      <div class="item-card-title"><i class="fas fa-code"></i> Skill</div>
      <button class="item-remove" onclick="removeItem('skills',${skill.id})"><i class="fas fa-times"></i></button>
    </div>
    <div class="item-grid">
      <div class="fg fg-full">
        <label>Skill Name</label>
        <input type="text" placeholder="e.g. JavaScript" value="${esc(skill.name)}"
          oninput="updateItem('skills',${skill.id},'name',this.value)"/>
      </div>
      <div class="fg fg-full">
        <label>Proficiency</label>
        <div class="skill-slider-wrap">
          <input type="range" min="10" max="100" value="${skill.level}"
            oninput="updateItem('skills',${skill.id},'level',+this.value);this.nextElementSibling.textContent=this.value+'%'"/>
          <span>${skill.level}%</span>
        </div>
      </div>
    </div>`;
  $('#skillsList').appendChild(card);
}

/* ══════════════════════════════════════════════════════════════
   PROJECTS
══════════════════════════════════════════════════════════════ */
function initProjectsSection() {
  $('#addProjectBtn').addEventListener('click', () => addProject());
}

function addProject(data = {}) {
  const id   = Date.now();
  const proj = {
    id,
    title:       data.title       || '',
    description: data.description || '',
    tags:        data.tags        || '',
    github:      data.github      || '',
    live:        data.live        || '',
  };
  state.projects.push(proj);
  renderProject(proj);
  schedulePreview();
}

function renderProject(proj) {
  const card = document.createElement('div');
  card.className = 'item-card';
  card.dataset.id = proj.id;
  card.innerHTML = `
    <div class="item-card-header">
      <div class="item-card-title"><i class="fas fa-briefcase"></i> Project</div>
      <button class="item-remove" onclick="removeItem('projects',${proj.id})"><i class="fas fa-times"></i></button>
    </div>
    <div class="item-grid">
      <div class="fg fg-full">
        <label>Project Title</label>
        <input type="text" placeholder="e.g. E-Commerce App" value="${esc(proj.title)}"
          oninput="updateItem('projects',${proj.id},'title',this.value)"/>
      </div>
      <div class="fg fg-full">
        <label>Description</label>
        <textarea rows="2" placeholder="What does this project do?"
          oninput="updateItem('projects',${proj.id},'description',this.value)">${esc(proj.description)}</textarea>
      </div>
      <div class="fg fg-full">
        <label>Tags <span class="hint">(comma-separated)</span></label>
        <input type="text" placeholder="React, Node.js, MongoDB" value="${esc(proj.tags)}"
          oninput="updateItem('projects',${proj.id},'tags',this.value)"/>
      </div>
      <div class="fg">
        <label>GitHub URL</label>
        <input type="url" placeholder="https://github.com/..." value="${esc(proj.github)}"
          oninput="updateItem('projects',${proj.id},'github',this.value)"/>
      </div>
      <div class="fg">
        <label>Live URL</label>
        <input type="url" placeholder="https://..." value="${esc(proj.live)}"
          oninput="updateItem('projects',${proj.id},'live',this.value)"/>
      </div>
    </div>`;
  $('#projectsList').appendChild(card);
}

/* ══════════════════════════════════════════════════════════════
   EXPERIENCE & EDUCATION
══════════════════════════════════════════════════════════════ */
function initExperienceSection() {
  $('#addExpBtn').addEventListener('click', () => addExperience());
  $('#addEduBtn').addEventListener('click', () => addEducation());
}

function addExperience(data = {}) {
  const id  = Date.now();
  const exp = {
    id,
    role:        data.role        || '',
    company:     data.company     || '',
    period:      data.period      || '',
    description: data.description || '',
  };
  state.experience.push(exp);
  renderExperience(exp);
  schedulePreview();
}

function renderExperience(exp) {
  const card = document.createElement('div');
  card.className = 'item-card';
  card.dataset.id = exp.id;
  card.innerHTML = `
    <div class="item-card-header">
      <div class="item-card-title"><i class="fas fa-building"></i> Experience</div>
      <button class="item-remove" onclick="removeItem('experience',${exp.id})"><i class="fas fa-times"></i></button>
    </div>
    <div class="item-grid">
      <div class="fg">
        <label>Job Title</label>
        <input type="text" placeholder="Senior Developer" value="${esc(exp.role)}"
          oninput="updateItem('experience',${exp.id},'role',this.value)"/>
      </div>
      <div class="fg">
        <label>Company</label>
        <input type="text" placeholder="TechCorp Inc." value="${esc(exp.company)}"
          oninput="updateItem('experience',${exp.id},'company',this.value)"/>
      </div>
      <div class="fg fg-full">
        <label>Period</label>
        <input type="text" placeholder="2022 – Present" value="${esc(exp.period)}"
          oninput="updateItem('experience',${exp.id},'period',this.value)"/>
      </div>
      <div class="fg fg-full">
        <label>Description</label>
        <textarea rows="2" placeholder="What did you accomplish?"
          oninput="updateItem('experience',${exp.id},'description',this.value)">${esc(exp.description)}</textarea>
      </div>
    </div>`;
  $('#expList').appendChild(card);
}

function addEducation(data = {}) {
  const id  = Date.now();
  const edu = {
    id,
    degree:      data.degree      || '',
    institution: data.institution || '',
    period:      data.period      || '',
  };
  state.education.push(edu);
  renderEducation(edu);
  schedulePreview();
}

function renderEducation(edu) {
  const card = document.createElement('div');
  card.className = 'item-card';
  card.dataset.id = edu.id;
  card.innerHTML = `
    <div class="item-card-header">
      <div class="item-card-title"><i class="fas fa-graduation-cap"></i> Education</div>
      <button class="item-remove" onclick="removeItem('education',${edu.id})"><i class="fas fa-times"></i></button>
    </div>
    <div class="item-grid">
      <div class="fg fg-full">
        <label>Degree / Qualification</label>
        <input type="text" placeholder="B.Sc. Computer Science" value="${esc(edu.degree)}"
          oninput="updateItem('education',${edu.id},'degree',this.value)"/>
      </div>
      <div class="fg">
        <label>Institution</label>
        <input type="text" placeholder="MIT" value="${esc(edu.institution)}"
          oninput="updateItem('education',${edu.id},'institution',this.value)"/>
      </div>
      <div class="fg">
        <label>Period</label>
        <input type="text" placeholder="2016 – 2020" value="${esc(edu.period)}"
          oninput="updateItem('education',${edu.id},'period',this.value)"/>
      </div>
    </div>`;
  $('#eduList').appendChild(card);
}

/* ── Generic item helpers ───────────────────────────────────── */
function updateItem(arr, id, key, val) {
  const item = state[arr].find(x => x.id === id);
  if (item) {
    item[key] = val;
    schedulePreview();
  }
}

function removeItem(arr, id) {
  state[arr] = state[arr].filter(x => x.id !== id);
  const card = $(`.item-card[data-id="${id}"]`);
  if (card) {
    card.style.transition = 'all .25s ease';
    card.style.opacity    = '0';
    card.style.transform  = 'scale(.9)';
    setTimeout(() => card.remove(), 260);
  }
  schedulePreview();
}

/* ══════════════════════════════════════════════════════════════
   STYLE SECTION
══════════════════════════════════════════════════════════════ */
function initStyleSection() {
  $$('.swatch:not(.custom-swatch)').forEach(sw => {
    sw.addEventListener('click', () => {
      $$('.swatch').forEach(s => s.classList.remove('active'));
      sw.classList.add('active');
      state.accent = sw.dataset.color;
      schedulePreview();
    });
  });

  const customInput = $('#customColor');
  customInput?.addEventListener('input', () => {
    $$('.swatch').forEach(s => s.classList.remove('active'));
    $('.custom-swatch')?.classList.add('active');
    state.accent = customInput.value;
    schedulePreview();
  });

  $$('.theme-opt').forEach(opt => {
    opt.addEventListener('click', () => {
      $$('.theme-opt').forEach(o => o.classList.remove('active'));
      opt.classList.add('active');
      state.theme = opt.dataset.theme;
      schedulePreview();
    });
  });

  $$('.font-opt').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.font-opt').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.font = btn.dataset.font;
      schedulePreview();
    });
  });
}

/* ══════════════════════════════════════════════════════════════
   STEP NAVIGATION  (FIXED)
══════════════════════════════════════════════════════════════ */
function initNavButtons() {
  $('#nextBtn').addEventListener('click', () => {
    if (!validateStep(currentStep)) return;
    collectAllData();                        // always collect before moving
    schedulePreview();                       // refresh preview with latest data
    if (currentStep < TOTAL_STEPS) goToStep(currentStep + 1);
  });

  $('#backBtn').addEventListener('click', () => {
    collectAllData();
    if (currentStep > 1) goToStep(currentStep - 1);
  });

  $('#generateBtn').addEventListener('click', generatePortfolio);
}

function goToStep(n) {
  // Deactivate current step UI
  $(`#step-${currentStep}`)?.classList.remove('active');
  const prevDot = $(`.step[data-step="${currentStep}"]`);
  prevDot?.classList.remove('active');
  if (n > currentStep) prevDot?.classList.add('done');

  // Mark connectors
  $$('.step-connector').forEach((conn, i) => {
    conn.classList.toggle('done', i < n - 1);
  });

  currentStep = n;

  // Activate new step UI
  $(`#step-${currentStep}`)?.classList.add('active');
  const newDot = $(`.step[data-step="${currentStep}"]`);
  newDot?.classList.add('active');
  newDot?.classList.remove('done');

  // Header counter
  $('#headerStep').textContent = currentStep;

  // Show/hide buttons
  $('#backBtn').disabled = currentStep === 1;
  if (currentStep === TOTAL_STEPS) {
    $('#nextBtn').classList.add('hidden');
    $('#generateBtn').classList.remove('hidden');
    buildSummary();
  } else {
    $('#nextBtn').classList.remove('hidden');
    $('#generateBtn').classList.add('hidden');
  }

  // Always refresh preview when changing step
  refreshPreviewNow();

  $('.builder-form-panel').scrollTo({ top: 0, behavior: 'smooth' });
}

/* ── Validation ─────────────────────────────────────────────── */
function validateStep(step) {
  if (step === 1) {
    const name  = val('#p_name');
    const title = val('#p_title');
    const about = val('#p_about');
    if (!name)  { shake('#p_name');  toast('Please enter your name.');      return false; }
    if (!title) { shake('#p_title'); toast('Please enter your job title.'); return false; }
    if (!about) { shake('#p_about'); toast('Please write a short bio.');    return false; }
  }
  return true;
}

function shake(selector) {
  const el = $(selector);
  if (!el) return;
  el.style.animation  = 'none';
  el.offsetHeight;                          // force reflow
  el.style.animation  = 'shake .4s ease';
  el.style.borderColor = '#ef4444';
  setTimeout(() => { el.style.borderColor = ''; el.style.animation = ''; }, 1200);
  if (!$('#shakeStyle')) {
    const s = document.createElement('style');
    s.id = 'shakeStyle';
    s.textContent = `@keyframes shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-6px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(4px)}}`;
    document.head.appendChild(s);
  }
}

function toast(msg, color = '#ef4444') {
  let t = $('#toastEl');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toastEl';
    t.style.cssText = `
      position:fixed;bottom:90px;left:50%;transform:translateX(-50%);
      padding:10px 22px;border-radius:99px;font-size:.85rem;font-weight:600;
      z-index:9999;transition:opacity .3s;white-space:nowrap;color:#fff;
    `;
    document.body.appendChild(t);
  }
  t.style.background = color;
  t.textContent = msg;
  t.style.opacity = '1';
  clearTimeout(t._timer);
  t._timer = setTimeout(() => { t.style.opacity = '0'; }, 2800);
}

/* ── Summary (Step 5) ───────────────────────────────────────── */
function buildSummary() {
  collectAllData();
  const rows = [
    ['fa-user',      'Name',       state.name  || '—'],
    ['fa-briefcase', 'Title',      state.title || '—'],
    ['fa-code',      'Skills',     `${state.skills.length} added`],
    ['fa-folder',    'Projects',   `${state.projects.length} added`],
    ['fa-history',   'Experience', `${state.experience.length} jobs, ${state.education.length} education`],
    ['fa-palette',   'Theme',      `${state.theme} · ${state.font}`],
  ];
  $('#summaryContent').innerHTML = rows.map(([icon, label, v]) =>
    `<div class="summary-row"><i class="fas ${icon}"></i><span><strong>${label}:</strong> ${v}</span></div>`
  ).join('');
}

/* ══════════════════════════════════════════════════════════════
   LIVE PREVIEW  (FIXED)
══════════════════════════════════════════════════════════════ */
let previewTimer = null;
let previewToken = null;
let previewBusy  = false;

function schedulePreview() {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(refreshPreviewNow, 600);
}

async function refreshPreviewNow() {
  if (previewBusy) return;          // don't stack requests
  collectAllData();                 // always grab latest DOM values

  const payload = buildPayload();

  // Need at least a name to render something useful
  if (!payload.name) {
    showPreviewPlaceholder('Fill in your name to see a live preview');
    return;
  }

  previewBusy = true;
  spinRefreshIcon(true);

  try {
    const res  = await fetch('/api/generate', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(payload),
    });

    if (!res.ok) throw new Error(`Server ${res.status}`);
    const data = await res.json();

    if (!data.success) throw new Error(data.message || 'Generate failed');

    previewToken = data.token;

    const iframe = $('#previewIframe');
    const placeholder = $('#previewPlaceholder');

    // Use a cache-busting timestamp so the iframe actually reloads
    iframe.src = `/api/preview-data/${data.token}?t=${Date.now()}`;
    iframe.classList.remove('hidden');
    placeholder.style.display = 'none';

  } catch (e) {
    console.warn('Preview error:', e);
    showPreviewPlaceholder('Preview unavailable – check the server is running');
  } finally {
    previewBusy = false;
    spinRefreshIcon(false);
  }
}

function showPreviewPlaceholder(msg) {
  const ph = $('#previewPlaceholder');
  if (ph) {
    ph.style.display = '';
    ph.querySelector('p').innerHTML = msg;
  }
  $('#previewIframe').classList.add('hidden');
}

function spinRefreshIcon(on) {
  const icon = $('#refreshPreview i');
  if (icon) icon.style.animation = on ? 'spin .6s linear infinite' : '';
}

/* ── Preview controls ───────────────────────────────────────── */
function initPreviewControls() {
  $('#refreshPreview')?.addEventListener('click', () => {
    collectAllData();
    refreshPreviewNow();
  });

  $('#mobileToggle')?.addEventListener('click', () => {
    const iframe = $('#previewIframe');
    const icon   = $('#mobileToggle i');
    iframe.classList.toggle('mobile-view');
    icon.className = iframe.classList.contains('mobile-view')
      ? 'fas fa-desktop' : 'fas fa-mobile-alt';
  });
}

/* ══════════════════════════════════════════════════════════════
   GENERATE PORTFOLIO
══════════════════════════════════════════════════════════════ */
async function generatePortfolio() {
  collectAllData();
  const payload = buildPayload();

  if (!payload.name) {
    toast('Please fill in your name first!');
    goToStep(1);
    return;
  }

  const overlay = $('#modalOverlay');
  overlay.classList.remove('hidden');
  $('#modalGenerating').classList.remove('hidden');
  $('#modalDone').classList.add('hidden');

  let progress = 0;
  const fill = $('#modalProgressFill');
  const interval = setInterval(() => {
    progress = Math.min(progress + Math.random() * 12, 90);
    fill.style.width = progress + '%';
  }, 180);

  try {
    const res  = await fetch('/api/generate', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(payload),
    });
    const data = await res.json();

    clearInterval(interval);
    fill.style.width = '100%';
    await delay(350);

    if (data.success) {
      previewToken = data.token;
      // create safe username from name
    const username = (data.name || "portfolio")
      .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

    // clean public URL
      // clean public URL (NO TOKEN)
      const portfolioUrl = `${window.location.origin}/${username}`;
      $('#modalGenerating').classList.add('hidden');
      $('#modalDone').classList.remove('hidden');
      $('#modalName').textContent = `${data.name}'s portfolio is ready!`;
      const urlInput = $('#modalPortfolioUrl');
      const renameInput = $('#modalRenameInput');
      if (urlInput) { urlInput.value = portfolioUrl; }
      if (renameInput) { renameInput.value = data.name || ''; }
      $('#modalViewWebsite').href = `/portfolio/${data.token}`;
      $('#modalPreviewFull').href = `/api/preview-data/${data.token}`;
      $('#modalDownload').href    = `/api/download/${data.token}`;
    } else {
      overlay.classList.add('hidden');
      toast(data.message || 'Generation failed.');
    }
  } catch (e) {
    clearInterval(interval);
    overlay.classList.add('hidden');
    toast('Network error. Please try again.');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  $('#modalClose')?.addEventListener('click', () => {
    $('#modalOverlay').classList.add('hidden');
  });
  $('#modalOverlay')?.addEventListener('click', e => {
    if (e.target === $('#modalOverlay')) $('#modalOverlay').classList.add('hidden');
  });

  // Copy portfolio link
  $('#modalCopyLink')?.addEventListener('click', async () => {
    const input = $('#modalPortfolioUrl');
    if (!input?.value) return;
    try {
      await navigator.clipboard.writeText(input.value);
      toast('Link copied! Paste it anywhere to share.');
    } catch {
      input.select();
      document.execCommand('copy');
      toast('Link copied!');
    }
  });

  // Rename portfolio
  $('#modalRenameBtn')?.addEventListener('click', async () => {
    const input = $('#modalRenameInput');
    const viewLink = $('#modalViewWebsite');
    if (!input || !viewLink?.href) return;
    const name = input.value.trim();
    if (!name) { toast('Enter a name'); return; }
    const token = (viewLink.href.split('/portfolio/')[1] || '').split('/')[0].split('?')[0];
    if (!token) return;
    try {
      const res = await fetch('/api/portfolio/' + token + '/rename', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (data.success) {
        $('#modalName').textContent = name + "'s portfolio is ready!";
        toast('Portfolio renamed!');
      } else {
        toast(data.message || 'Rename failed');
      }
    } catch {
      toast('Network error');
    }
  });

  // Share portfolio (native share if available, else copy link)
  $('#modalShare')?.addEventListener('click', async () => {
    const urlInput = $('#modalPortfolioUrl');
    const nameEl = $('#modalName');
    const url = urlInput?.value || '';
    const title = (nameEl?.textContent || 'My Portfolio').replace(/'s portfolio is ready!.*$/, '') + ' Portfolio';
    if (!url) return;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        toast('Shared!');
      } else {
        await navigator.clipboard.writeText(url);
        toast('Link copied! Share it anywhere.');
      }
    } catch (e) {
      if (e.name !== 'AbortError') {
        try {
          await navigator.clipboard.writeText(url);
          toast('Link copied! Share it anywhere.');
        } catch {
          toast('Could not share');
        }
      }
    }
  });
});

/* ══════════════════════════════════════════════════════════════
   BUILD PAYLOAD
══════════════════════════════════════════════════════════════ */
function buildPayload() {
  return {
    name:       state.name,
    title:      state.title,
    location:   state.location,
    email:      state.email,
    phone:      state.phone,
    about:      state.about,
    github:     state.github,
    linkedin:   state.linkedin,
    website:    state.website,
    twitter:    state.twitter,
    initials:   state.initials ||
                (state.name
                  ? state.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
                  : ''),
    photo:      state.photo,
    skills:     state.skills,
    tools:      state.tools,
    projects:   state.projects,
    experience: state.experience,
    education:  state.education,
    accent:     state.accent,
    theme:      state.theme,
    font:       state.font,
  };
}

/* ══════════════════════════════════════════════════════════════
   DEFAULT EXAMPLE DATA
══════════════════════════════════════════════════════════════ */
function addDefaultItems() {
  addSkill({ name: 'HTML / CSS',  level: 90 });
  addSkill({ name: 'JavaScript',  level: 85 });
  addProject({
    title:       'My Awesome Project',
    description: 'A web application I built using React and Node.js.',
    tags:        'React, Node.js',
    github:      '',
    live:        '',
  });
  addExperience({
    role:        'Frontend Developer',
    company:     'My Company',
    period:      '2022 – Present',
    description: 'Built responsive UIs and improved performance.',
  });
  addEducation({
    degree:      'B.Sc. Computer Science',
    institution: 'My University',
    period:      '2018 – 2022',
  });
}

/* ══════════════════════════════════════════════════════════════
   UTILITIES
══════════════════════════════════════════════════════════════ */
function esc(str) {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

// Inject spin keyframe once
(function () {
  const s = document.createElement('style');
  s.textContent = `@keyframes spin { to { transform: rotate(360deg); } }`;
  document.head.appendChild(s);
})();
