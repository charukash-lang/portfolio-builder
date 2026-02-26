/* ═══════════════════════════════════════════════════════════════
   PORTFOLIO – MAIN JAVASCRIPT
   ═══════════════════════════════════════════════════════════════ */

'use strict';

/* ── Helpers ────────────────────────────────────────────────── */
const $ = (s, ctx = document) => ctx.querySelector(s);
const $$ = (s, ctx = document) => [...ctx.querySelectorAll(s)];

/* ══════════════════════════════════════════════════════════════
   1. LOADER
══════════════════════════════════════════════════════════════ */
window.addEventListener('load', () => {
  setTimeout(() => {
    const loader = $('#loader');
    if (loader) {
      loader.classList.add('done');
      setTimeout(() => loader.remove(), 700);
    }
    initAll();
  }, 1800);
});

function initAll() {
  initParticles();
  initCursorGlow();
  initNavbar();
  initMobileMenu();
  initThemeToggle();
  initTypingEffect();
  initAOS();
  initSkillBars();
  initCounters();
  initProjectFilter();
  initContactForm(getPortfolioToken());
  initSmoothScroll();
  initScrollProgress();
}

/* ══════════════════════════════════════════════════════════════
   2. PARTICLE CANVAS
══════════════════════════════════════════════════════════════ */
function initParticles() {
  const canvas = $('#particleCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let particles = [];
  let W, H, animId;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  class Particle {
    constructor() { this.reset(true); }
    reset(initial = false) {
      this.x  = Math.random() * W;
      this.y  = initial ? Math.random() * H : H + 10;
      this.r  = Math.random() * 2 + .5;
      this.vx = (Math.random() - .5) * .4;
      this.vy = -(Math.random() * .5 + .2);
      this.alpha = Math.random() * .6 + .1;
      this.color = Math.random() > .5 ? '124,58,237' : '6,182,212';
    }
    update() {
      this.x += this.vx;
      this.y += this.vy;
      if (this.y < -10) this.reset();
    }
    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${this.color},${this.alpha})`;
      ctx.fill();
    }
  }

  function init() {
    resize();
    particles = Array.from({ length: 80 }, () => new Particle());
  }

  function animate() {
    ctx.clearRect(0, 0, W, H);
    particles.forEach(p => { p.update(); p.draw(); });

    // Draw connecting lines
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 100) {
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(124,58,237,${.15 * (1 - dist / 100)})`;
          ctx.lineWidth = .5;
          ctx.stroke();
        }
      }
    }
    animId = requestAnimationFrame(animate);
  }

  init();
  animate();
  window.addEventListener('resize', () => { resize(); });
}

/* ══════════════════════════════════════════════════════════════
   3. CURSOR GLOW
══════════════════════════════════════════════════════════════ */
function initCursorGlow() {
  const glow = $('#cursorGlow');
  if (!glow || window.matchMedia('(hover: none)').matches) return;

  let mx = 0, my = 0, cx = 0, cy = 0;

  document.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
  });

  (function loop() {
    cx += (mx - cx) * .08;
    cy += (my - cy) * .08;
    glow.style.left = cx + 'px';
    glow.style.top  = cy + 'px';
    requestAnimationFrame(loop);
  })();
}

/* ══════════════════════════════════════════════════════════════
   4. NAVBAR
══════════════════════════════════════════════════════════════ */
function initNavbar() {
  const navbar = $('#navbar');
  const links  = $$('.nav-link');

  // Scroll shrink
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 50);
    updateActiveLink();
  }, { passive: true });

  // Active section highlight
  function updateActiveLink() {
    const sections = $$('section[id]');
    const scrollY  = window.scrollY + 120;

    sections.forEach(sec => {
      const top    = sec.offsetTop;
      const bottom = top + sec.offsetHeight;
      const id     = sec.getAttribute('id');
      const link   = $(`.nav-link[data-section="${id}"]`);
      if (link) link.classList.toggle('active', scrollY >= top && scrollY < bottom);
    });
  }
}

/* ══════════════════════════════════════════════════════════════
   5. MOBILE MENU
══════════════════════════════════════════════════════════════ */
function initMobileMenu() {
  const hamburger = $('#hamburger');
  const navLinks  = $('#navLinks');

  hamburger?.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    hamburger.classList.toggle('open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  });

  // Close on link click
  $$('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      hamburger.classList.remove('open');
      document.body.style.overflow = '';
    });
  });
}

/* ══════════════════════════════════════════════════════════════
   6. THEME TOGGLE
══════════════════════════════════════════════════════════════ */
function initThemeToggle() {
  const btn  = $('#themeToggle');
  const icon = $('#themeIcon');
  const saved = localStorage.getItem('portfolio-theme') || 'dark';

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    icon.className = theme === 'light' ? 'fas fa-sun' : 'fas fa-moon';
    localStorage.setItem('portfolio-theme', theme);
  }

  applyTheme(saved);

  btn?.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    applyTheme(current === 'light' ? 'dark' : 'light');
  });
}

/* ══════════════════════════════════════════════════════════════
   7. TYPING EFFECT
══════════════════════════════════════════════════════════════ */
function initTypingEffect() {
  const el = $('#dynamicTitle');
  if (!el) return;

  const titles = [
    'Full Stack Developer',
    'UI/UX Designer',
    'Python Engineer',
    'Open Source Enthusiast',
    'Problem Solver',
  ];

  let titleIdx = 0, charIdx = 0, deleting = false;

  function type() {
    const current = titles[titleIdx];
    if (deleting) {
      el.textContent = current.substring(0, charIdx--);
      if (charIdx < 0) {
        deleting = false;
        titleIdx = (titleIdx + 1) % titles.length;
        setTimeout(type, 400);
        return;
      }
    } else {
      el.textContent = current.substring(0, charIdx++);
      if (charIdx > current.length) {
        deleting = true;
        setTimeout(type, 1800);
        return;
      }
    }
    setTimeout(type, deleting ? 50 : 90);
  }
  type();
}

/* ══════════════════════════════════════════════════════════════
   8. AOS (Animate On Scroll)
══════════════════════════════════════════════════════════════ */
function initAOS() {
  const elements = $$('[data-aos]');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el    = entry.target;
        const delay = parseInt(el.dataset.aosDelay || 0);
        setTimeout(() => el.classList.add('aos-animate'), delay);
        observer.unobserve(el);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });

  elements.forEach(el => observer.observe(el));
}

/* ══════════════════════════════════════════════════════════════
   9. SKILL BARS
══════════════════════════════════════════════════════════════ */
function initSkillBars() {
  const bars = $$('.skill-fill');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const bar = entry.target;
        bar.style.width = bar.dataset.width + '%';
        observer.unobserve(bar);
      }
    });
  }, { threshold: 0.3 });

  bars.forEach(bar => observer.observe(bar));
}

/* ══════════════════════════════════════════════════════════════
   10. COUNTERS
══════════════════════════════════════════════════════════════ */
function initCounters() {
  const counters = $$('.stat-number');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el     = entry.target;
        const target = parseInt(el.dataset.target);
        animateCounter(el, target);
        observer.unobserve(el);
      }
    });
  }, { threshold: 0.5 });

  counters.forEach(c => observer.observe(c));
}

function animateCounter(el, target) {
  const duration = 1800;
  const start    = performance.now();
  const suffix   = target >= 1000 ? '+' : (target >= 50 ? '+' : '');

  function update(now) {
    const elapsed  = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased    = 1 - Math.pow(1 - progress, 3);
    const value    = Math.floor(eased * target);

    el.textContent = value >= 1000 ? (value / 1000).toFixed(1) + 'k' : value + (progress < 1 ? '' : suffix);

    if (progress < 1) requestAnimationFrame(update);
    else el.textContent = target >= 1000 ? (target / 1000).toFixed(1) + 'k+' : target + suffix;
  }
  requestAnimationFrame(update);
}

/* ══════════════════════════════════════════════════════════════
   11. PROJECT FILTER
══════════════════════════════════════════════════════════════ */
function initProjectFilter() {
  const filterBtns = $$('.filter-btn');
  const cards      = $$('.project-card');

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filter = btn.dataset.filter;

      cards.forEach(card => {
        const tags     = card.dataset.tags || '';
        const featured = card.dataset.featured;
        let show = false;

        if (filter === 'all') {
          show = true;
        } else if (filter === 'featured') {
          show = featured === 'featured';
        } else {
          show = tags.split(',').some(t => t.trim() === filter);
        }

        card.style.transition = 'all .4s cubic-bezier(.4,0,.2,1)';
        if (show) {
          card.classList.remove('hidden-card');
          card.style.opacity = '0';
          card.style.transform = 'scale(.9)';
          setTimeout(() => {
            card.style.opacity = '1';
            card.style.transform = 'scale(1)';
          }, 50);
        } else {
          card.style.opacity = '0';
          card.style.transform = 'scale(.9)';
          setTimeout(() => card.classList.add('hidden-card'), 350);
        }
      });
    });
  });
}

/* ══════════════════════════════════════════════════════════════
   12. CONTACT FORM
══════════════════════════════════════════════════════════════ */


function getPortfolioToken() {
  const parts = window.location.pathname.split('/').filter(Boolean);
  if (parts[0] === 'portfolio' && parts[1]?.length === 32) {
    return parts[1];
  }
  return '';
}




function initContactForm(token) {
const form       = $('#contactForm');
const submitBtn  = $('#submitBtn');
const btnText    = submitBtn?.querySelector('.btn-text');
const btnLoading = submitBtn?.querySelector('.btn-loading');
const successDiv = $('#formSuccess');
const successMsg = $('#successMessage');

if (!form) return;

form.addEventListener('submit', async (e) => {
e.preventDefault();
clearErrors();


const name    = $('#name').value.trim();
const email   = $('#email').value.trim();
const subject = $('#subject')?.value.trim() || '';
const message = $('#message').value.trim();

let valid = true;
if (!name) {
  showError('nameError', 'Name is required.');
  valid = false;
}
if (!email) {
  showError('emailError', 'Email is required.');
  valid = false;
} else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  showError('emailError', 'Please enter a valid email.');
  valid = false;
}
if (!message) {
  showError('messageError', 'Message is required.');
  valid = false;
}
if (!valid) return;

// 🔄 Loading state
btnText.classList.add('hidden');
btnLoading.classList.remove('hidden');
submitBtn.disabled = true;

try {
  // ✅ IMPORTANT: include token in URL
  const res = await fetch(`/api/contact/${token}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, subject, message }),
  });

  const data = await res.json();

  if (data.success) {
    form.reset();

    // ✅ show success message
    successDiv.classList.remove('hidden');
    successMsg.textContent = data.message || 'Opening Gmail...';

    // 🔥 OPEN GMAIL COMPOSE
    if (data.gmail) {
      window.location.href = data.gmail;
    }

    setTimeout(() => successDiv.classList.add('hidden'), 6000);
  } else {
    showError('messageError', data.message || 'Something went wrong. Try again.');
  }
} catch (err) {
  showError('messageError', 'Network error. Please try again.');
} finally {
  btnText.classList.remove('hidden');
  btnLoading.classList.add('hidden');
  submitBtn.disabled = false;
}


});




function showError(id, msg) {
const el = $(`#${id}`);
if (el) el.textContent = msg;
}

function clearErrors() {
$$('.form-error').forEach(el => (el.textContent = ''));
successDiv.classList.add('hidden');
}
}


/* ══════════════════════════════════════════════════════════════
   13. SMOOTH SCROLL
══════════════════════════════════════════════════════════════ */
function initSmoothScroll() {
  $$('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      const target = $(link.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      const offset = 80;
      const top    = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });
}

/* ══════════════════════════════════════════════════════════════
   14. SCROLL PROGRESS BAR
══════════════════════════════════════════════════════════════ */
function initScrollProgress() {
  // Create progress bar
  const bar = document.createElement('div');
  bar.style.cssText = `
    position: fixed; top: 0; left: 0; height: 3px; z-index: 9999;
    background: linear-gradient(90deg, #7c3aed, #06b6d4);
    width: 0%; transition: width .1s linear;
    pointer-events: none;
  `;
  document.body.appendChild(bar);

  window.addEventListener('scroll', () => {
    const scrolled = window.scrollY;
    const total    = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (scrolled / total * 100) + '%';
  }, { passive: true });
}

/* ══════════════════════════════════════════════════════════════
   15. TILT EFFECT on project cards
══════════════════════════════════════════════════════════════ */
document.addEventListener('mousemove', (e) => {
  $$('.project-card').forEach(card => {
    const rect   = card.getBoundingClientRect();
    const cx     = rect.left + rect.width  / 2;
    const cy     = rect.top  + rect.height / 2;
    const dx     = (e.clientX - cx) / (rect.width  / 2);
    const dy     = (e.clientY - cy) / (rect.height / 2);
    const dist   = Math.sqrt(dx * dx + dy * dy);

    if (dist < 1.5) {
      card.style.transform = `perspective(600px) rotateY(${dx * 5}deg) rotateX(${-dy * 5}deg) translateY(-8px)`;
    } else {
      card.style.transform = '';
    }
  });
});

/* ══════════════════════════════════════════════════════════════
   16. RIPPLE EFFECT on buttons
══════════════════════════════════════════════════════════════ */
document.addEventListener('click', (e) => {
  const btn = e.target.closest('.btn');
  if (!btn) return;

  const ripple = document.createElement('span');
  const rect   = btn.getBoundingClientRect();
  const size   = Math.max(rect.width, rect.height);
  const x      = e.clientX - rect.left - size / 2;
  const y      = e.clientY - rect.top  - size / 2;

  ripple.style.cssText = `
    position: absolute;
    width: ${size}px; height: ${size}px;
    left: ${x}px; top: ${y}px;
    background: rgba(255,255,255,.25);
    border-radius: 50%;
    transform: scale(0);
    animation: rippleAnim .6s linear;
    pointer-events: none;
  `;

  if (!$('#rippleStyle')) {
    const style = document.createElement('style');
    style.id = 'rippleStyle';
    style.textContent = `@keyframes rippleAnim { to { transform: scale(4); opacity: 0; } }`;
    document.head.appendChild(style);
  }

  btn.style.position = 'relative';
  btn.style.overflow = 'hidden';
  btn.appendChild(ripple);
  setTimeout(() => ripple.remove(), 700);
});

/* ══════════════════════════════════════════════════════════════
   17. GLITCH EFFECT on hover for hero name
══════════════════════════════════════════════════════════════ */
const heroName = $('.hero-name');
if (heroName) {
  heroName.addEventListener('mouseenter', () => {
    heroName.style.animation = 'none';
    heroName.offsetHeight; // reflow
    heroName.style.animation = '';
  });
}

/* ══════════════════════════════════════════════════════════════
   18. LAZY LOAD images / sections (performance)
══════════════════════════════════════════════════════════════ */
if ('IntersectionObserver' in window) {
  const lazyImages = $$('img[data-src]');
  const imgObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const img = entry.target;
        img.src = img.dataset.src;
        imgObserver.unobserve(img);
      }
    });
  });
  lazyImages.forEach(img => imgObserver.observe(img));
}

/* ══════════════════════════════════════════════════════════════
   19. KEYBOARD NAVIGATION
══════════════════════════════════════════════════════════════ */
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const navLinks  = $('#navLinks');
    const hamburger = $('#hamburger');
    if (navLinks?.classList.contains('open')) {
      navLinks.classList.remove('open');
      hamburger?.classList.remove('open');
      document.body.style.overflow = '';
    }
  }
});

console.log('%c🚀 Portfolio loaded successfully!', 'color: #7c3aed; font-size: 16px; font-weight: bold;');
console.log('%cBuilt with Python (Flask) + Vanilla JS', 'color: #06b6d4; font-size: 12px;');

