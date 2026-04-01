/**
 * SafeHer — Women Safety Web Application
 * script.js — Vanilla JS, no frameworks
 */

// ============================================================
// GLOBAL STATE
// ============================================================
let contacts = [];
let activityLog = [];
let safetyStatus = 'safe';
let locationWatchId = null;
let notifCount = 0;
let audioCtx = null;
let sirenInterval = null;
let sirenActive = false;

// ============================================================
// UTILITY
// ============================================================
function getTimestamp() {
  return new Date().toTimeString().slice(0, 8);
}

function getInitials(name) {
  return name.trim().split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?';
}

function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

function saveContacts() {
  localStorage.setItem('safeher_contacts', JSON.stringify(contacts));
}

function loadContacts() {
  try {
    contacts = JSON.parse(localStorage.getItem('safeher_contacts') || '[]');
  } catch (e) {
    contacts = [];
  }
}

// ============================================================
// SOS SIREN — Web Audio API
// Produces a loud, rising-falling emergency siren wail
// ============================================================
function getAudioCtx() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

/**
 * Plays one siren wail cycle (rise + fall = ~1 second)
 */
function playSirenCycle() {
  try {
    const ctx = getAudioCtx();
    const now = ctx.currentTime;
    const duration = 0.9;

    // Master volume
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0, now);
    master.gain.linearRampToValueAtTime(0.8, now + 0.05);
    master.gain.setValueAtTime(0.8, now + duration - 0.05);
    master.gain.linearRampToValueAtTime(0.0, now + duration);
    master.connect(ctx.destination);

    // Primary siren oscillator — sweeps 600Hz → 1200Hz → 600Hz
    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(600, now);
    osc1.frequency.linearRampToValueAtTime(1200, now + duration / 2);
    osc1.frequency.linearRampToValueAtTime(600, now + duration);

    // Secondary oscillator — adds body (slightly detuned)
    const osc2 = ctx.createOscillator();
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(605, now);
    osc2.frequency.linearRampToValueAtTime(1210, now + duration / 2);
    osc2.frequency.linearRampToValueAtTime(605, now + duration);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.25;

    // Slight distortion for harshness
    const wave = ctx.createWaveShaper();
    wave.curve = buildDistortionCurve(60);
    wave.oversample = '2x';

    osc1.connect(wave);
    wave.connect(master);
    osc2.connect(osc2Gain);
    osc2Gain.connect(master);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  } catch (e) {
    console.warn('Audio error:', e);
  }
}

function buildDistortionCurve(amount) {
  const n = 256;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((Math.PI + amount) * x) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

/** Start siren — plays 4 wail cycles */
function startSiren() {
  stopSiren();
  sirenActive = true;
  let count = 0;
  playSirenCycle();
  count++;
  sirenInterval = setInterval(() => {
    if (count >= 4 || !sirenActive) {
      stopSiren();
      return;
    }
    playSirenCycle();
    count++;
  }, 950);
}

function stopSiren() {
  sirenActive = false;
  if (sirenInterval) {
    clearInterval(sirenInterval);
    sirenInterval = null;
  }
}

// ============================================================
// LOADING SCREEN
// ============================================================
function initLoadingScreen() {
  const screen = document.getElementById('loadingScreen');
  const app = document.getElementById('appWrapper');
  setTimeout(() => {
    screen.classList.add('fade-out');
    app.classList.remove('d-none');
    setTimeout(() => { screen.style.display = 'none'; }, 650);
  }, 1600);
}

// ============================================================
// THEME
// ============================================================
function initTheme() {
  applyTheme(localStorage.getItem('safeher_theme') || 'dark');
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  document.getElementById('themeIcon').className =
    theme === 'dark' ? 'bi bi-moon-stars-fill' : 'bi bi-sun-fill';
  localStorage.setItem('safeher_theme', theme);
}

function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme');
  applyTheme(cur === 'dark' ? 'light' : 'dark');
}

// ============================================================
// SIDEBAR
// ============================================================
function initSidebar() {
  const toggle = document.getElementById('sidebarToggle');
  const sidebar = document.getElementById('sidebar');
  const mainWrapper = document.querySelector('.main-wrapper');

  toggle.addEventListener('click', () => {
    if (window.innerWidth < 768) {
      sidebar.classList.toggle('mobile-open');
    } else {
      sidebar.classList.toggle('collapsed');
      mainWrapper.classList.toggle('sidebar-collapsed');
    }
  });

  document.querySelectorAll('.sidebar-nav .nav-link').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      const sec = document.getElementById(link.getAttribute('data-section'));
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      document.querySelectorAll('.sidebar-nav .nav-link').forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      if (window.innerWidth < 768) sidebar.classList.remove('mobile-open');
    });
  });

  document.addEventListener('click', e => {
    if (window.innerWidth < 768 && sidebar.classList.contains('mobile-open')) {
      if (!sidebar.contains(e.target) && e.target !== toggle) {
        sidebar.classList.remove('mobile-open');
      }
    }
  });
}

// ============================================================
// ACTIVITY LOG
// ============================================================
function addLogEntry(text, type = 'default') {
  activityLog.unshift({ text, type, time: getTimestamp() });
  if (activityLog.length > 50) activityLog.pop();
  renderLog();
  notifCount++;
  document.getElementById('notifBadge').textContent = notifCount;
}

function renderLog() {
  const container = document.getElementById('activityLog');
  const noMsg = document.getElementById('noLogMsg');

  // Remove old entries (keep noLogMsg in DOM)
  Array.from(container.querySelectorAll('.log-entry')).forEach(el => el.remove());

  if (activityLog.length === 0) {
    noMsg.style.display = '';
    return;
  }
  noMsg.style.display = 'none';

  const iconMap = {
    sos:      '<i class="bi bi-exclamation-octagon-fill text-danger log-icon"></i>',
    location: '<i class="bi bi-geo-alt-fill text-info log-icon"></i>',
    safe:     '<i class="bi bi-shield-check-fill text-success log-icon"></i>',
    risk:     '<i class="bi bi-shield-exclamation text-danger log-icon"></i>',
    contact:  '<i class="bi bi-person-fill text-warning log-icon"></i>',
    default:  '<i class="bi bi-dot log-icon" style="font-size:1.4rem;line-height:1"></i>'
  };

  activityLog.forEach(entry => {
    const div = document.createElement('div');
    div.className = `log-entry log-${entry.type}`;
    div.innerHTML = `
      ${iconMap[entry.type] || iconMap.default}
      <span class="log-text">${escapeHtml(entry.text)}</span>
      <span class="log-time">${entry.time}</span>
    `;
    container.insertBefore(div, noMsg);
  });
}

function initLog() {
  document.getElementById('clearLogBtn').addEventListener('click', () => {
    activityLog = [];
    renderLog();
    notifCount = 0;
    document.getElementById('notifBadge').textContent = '0';
  });
}

// ============================================================
// SAFETY STATUS
// ============================================================
function setSafetyStatus(status) {
  safetyStatus = status;
  const badge = document.getElementById('safetyBadge');
  const markSafeBtn = document.getElementById('markSafeBtn');

  if (status === 'at-risk') {
    badge.className = 'safety-badge at-risk';
    badge.innerHTML = '<i class="bi bi-shield-exclamation"></i> At Risk';
    markSafeBtn.style.display = 'inline-flex';
    addLogEntry('Status changed to At Risk', 'risk');
  } else {
    badge.className = 'safety-badge safe';
    badge.innerHTML = '<i class="bi bi-shield-check-fill"></i> Safe';
    markSafeBtn.style.display = 'none';
    addLogEntry('Status changed to Safe', 'safe');
  }
  document.getElementById('statusTime').textContent = 'Updated: ' + getTimestamp();
}

function initSafetyStatus() {
  const btn = document.getElementById('markSafeBtn');
  btn.style.display = 'none';
  btn.addEventListener('click', () => setSafetyStatus('safe'));
}

// ============================================================
// SOS BUTTON
// ============================================================
function initSOS() {
  const sosBtn = document.getElementById('sosButton');
  const modal  = document.getElementById('sosModal');
  const closeBtn = document.getElementById('sosModalClose');

  sosBtn.addEventListener('click', triggerSOS);

  closeBtn.addEventListener('click', () => {
    modal.classList.add('d-none');
    stopSiren();
  });

  modal.addEventListener('click', e => {
    if (e.target === modal) {
      modal.classList.add('d-none');
      stopSiren();
    }
  });
}

function triggerSOS() {
  const sosBtn = document.getElementById('sosButton');
  const modal  = document.getElementById('sosModal');
  const list   = document.getElementById('sosRecipientsList');

  // Shake
  sosBtn.classList.add('triggered');
  setTimeout(() => sosBtn.classList.remove('triggered'), 500);

  // Siren
  startSiren();

  // Status
  if (safetyStatus !== 'at-risk') {
    safetyStatus = 'at-risk';
    document.getElementById('safetyBadge').className = 'safety-badge at-risk';
    document.getElementById('safetyBadge').innerHTML = '<i class="bi bi-shield-exclamation"></i> At Risk';
    document.getElementById('markSafeBtn').style.display = 'inline-flex';
    addLogEntry('Status changed to At Risk', 'risk');
  }

  addLogEntry('🚨 SOS Alert Triggered', 'sos');
  document.getElementById('statusTime').textContent = 'Updated: ' + getTimestamp();

  // Recipients
  if (contacts.length === 0) {
    list.innerHTML = `
      <div class="empty-state" style="padding:12px">
        <i class="bi bi-person-x" style="font-size:1.8rem;display:block;margin-bottom:6px"></i>
        <p style="font-size:0.82rem">No emergency contacts configured.<br>Add contacts to receive alerts.</p>
      </div>`;
  } else {
    list.innerHTML = contacts.map(c => `
      <div class="recipient-item">
        <div class="recipient-avatar">${escapeHtml(getInitials(c.name))}</div>
        <div style="flex:1">
          <div class="recipient-name">${escapeHtml(c.name)}</div>
          <div class="recipient-phone">${escapeHtml(c.phone)}</div>
        </div>
        <div class="recipient-sent"><i class="bi bi-check2-all"></i> Sent</div>
      </div>`).join('');
  }

  modal.classList.remove('d-none');
}

// ============================================================
// LOCATION TRACKING + MAP
// ============================================================
function initLocation() {
  startLocationTracking();

  document.getElementById('shareLocationBtn').addEventListener('click', () => {
    const lat = document.getElementById('latValue').textContent;
    const lng = document.getElementById('lngValue').textContent;
    if (lat !== '--') {
      addLogEntry(`Location Shared (${lat}, ${lng})`, 'location');
      showToast('📍 Location shared with contacts!');
    } else {
      addLogEntry('Location share attempted — no fix yet', 'location');
      showToast('⚠️ Location not available yet');
    }
  });

  document.getElementById('refreshLocationBtn').addEventListener('click', () => {
    if (locationWatchId !== null) {
      navigator.geolocation.clearWatch(locationWatchId);
      locationWatchId = null;
    }
    document.getElementById('latValue').textContent = '--';
    document.getElementById('lngValue').textContent = '--';
    document.getElementById('accValue').textContent = '--';
    document.getElementById('locationStatus').className = 'status-dot dot-inactive ms-auto';
    document.getElementById('mapMsg').textContent = 'Acquiring location...';
    startLocationTracking();
  });
}

function startLocationTracking() {
  const latEl    = document.getElementById('latValue');
  const lngEl    = document.getElementById('lngValue');
  const accEl    = document.getElementById('accValue');
  const errEl    = document.getElementById('locationError');
  const dot      = document.getElementById('locationStatus');
  const mapMsg   = document.getElementById('mapMsg');
  const mapFrame = document.getElementById('mapFrame');
  const mapPlaceholder = document.getElementById('mapPlaceholderOverlay');

  if (!navigator.geolocation) {
    errEl.textContent = 'Geolocation is not supported by this browser.';
    errEl.style.display = 'block';
    mapMsg.textContent = 'Geolocation not supported.';
    return;
  }

  errEl.style.display = 'none';
  mapMsg.textContent = 'Acquiring location...';

  function onSuccess(pos) {
    const lat = pos.coords.latitude.toFixed(6);
    const lng = pos.coords.longitude.toFixed(6);
    const acc = Math.round(pos.coords.accuracy) + 'm';

    latEl.textContent = lat;
    lngEl.textContent = lng;
    accEl.textContent = acc;

    dot.className = 'status-dot dot-active ms-auto';
    dot.title = 'Location active';
    errEl.style.display = 'none';

    // Load OpenStreetMap iframe
    const zoom = 15;
    const src = `https://www.openstreetmap.org/export/embed.html?bbox=${parseFloat(lng)-0.01},${parseFloat(lat)-0.01},${parseFloat(lng)+0.01},${parseFloat(lat)+0.01}&layer=mapnik&marker=${lat},${lng}`;
    if (mapFrame.src !== src) {
      mapFrame.src = src;
      mapFrame.style.display = 'block';
      if (mapPlaceholder) mapPlaceholder.style.display = 'none';
    }
  }

  function onError(err) {
    dot.className = 'status-dot dot-inactive ms-auto';
    const msgs = {
      1: 'Location access denied. Please allow location in browser settings.',
      2: 'Location unavailable. Check your device GPS.',
      3: 'Location request timed out. Click Refresh to try again.'
    };
    errEl.textContent = msgs[err.code] || 'Location error occurred.';
    errEl.style.display = 'block';
    mapMsg.textContent = 'Location unavailable.';
  }

  const opts = { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 };

  // Immediate fix
  navigator.geolocation.getCurrentPosition(onSuccess, onError, opts);

  // Continuous watch
  locationWatchId = navigator.geolocation.watchPosition(onSuccess, onError, opts);
}

// ============================================================
// EMERGENCY CONTACTS
// ============================================================
function initContacts() {
  loadContacts();
  renderContacts();

  document.getElementById('contactForm').addEventListener('submit', e => {
    e.preventDefault();
    handleContactSubmit();
  });

  // Event delegation — handles dynamically rendered buttons
  document.getElementById('contactsList').addEventListener('click', e => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-action');
    const idx    = parseInt(btn.getAttribute('data-idx'), 10);
    if (action === 'call')   simulateCall(idx);
    if (action === 'edit')   editContact(idx);
    if (action === 'delete') deleteContact(idx);
  });
}

function handleContactSubmit() {
  const nameInput  = document.getElementById('contactName');
  const phoneInput = document.getElementById('contactPhone');
  const nameErr    = document.getElementById('nameError');
  const phoneErr   = document.getElementById('phoneError');
  const submitBtn  = document.getElementById('contactSubmitBtn');

  const name  = nameInput.value.trim();
  const phone = phoneInput.value.trim();
  let valid = true;

  // Clear previous errors
  nameErr.textContent  = '';
  phoneErr.textContent = '';
  nameInput.classList.remove('error');
  phoneInput.classList.remove('error');

  if (!name) {
    nameErr.textContent = 'Name is required.';
    nameInput.classList.add('error');
    nameInput.focus();
    valid = false;
  }

  if (!/^\+?\d{7,15}$/.test(phone)) {
    phoneErr.textContent = 'Enter a valid phone number (7–15 digits).';
    phoneInput.classList.add('error');
    if (valid) phoneInput.focus();
    valid = false;
  }

  if (!valid) return;

  const editIdx = parseInt(document.getElementById('editIndex').value, 10);

  if (editIdx >= 0 && editIdx < contacts.length) {
    contacts[editIdx] = { name, phone };
    addLogEntry(`Contact updated: ${name}`, 'contact');
  } else {
    contacts.push({ name, phone });
    addLogEntry(`Contact added: ${name}`, 'contact');
  }

  saveContacts();
  renderContacts();

  // Reset form
  nameInput.value  = '';
  phoneInput.value = '';
  document.getElementById('editIndex').value = '-1';
  submitBtn.innerHTML = '<i class="bi bi-plus-circle-fill"></i> Add Contact';
  nameInput.focus();
}

function renderContacts() {
  const list    = document.getElementById('contactsList');
  const noMsg   = document.getElementById('noContactsMsg');
  const countEl = document.getElementById('contactCount');

  countEl.textContent = contacts.length;

  // Remove only contact-item elements, keep noContactsMsg in DOM
  Array.from(list.querySelectorAll('.contact-item')).forEach(el => el.remove());

  if (contacts.length === 0) {
    noMsg.style.display = '';
    return;
  }

  noMsg.style.display = 'none';

  contacts.forEach((c, i) => {
    const div = document.createElement('div');
    div.className = 'contact-item';
    div.innerHTML = `
      <div class="contact-avatar">${escapeHtml(getInitials(c.name))}</div>
      <div class="contact-info">
        <div class="contact-name">${escapeHtml(c.name)}</div>
        <div class="contact-phone">${escapeHtml(c.phone)}</div>
      </div>
      <div class="contact-actions">
        <button class="contact-btn btn-call"   data-action="call"   data-idx="${i}" title="Call ${escapeHtml(c.name)}"><i class="bi bi-telephone-fill"></i></button>
        <button class="contact-btn btn-edit"   data-action="edit"   data-idx="${i}" title="Edit"><i class="bi bi-pencil-fill"></i></button>
        <button class="contact-btn btn-delete" data-action="delete" data-idx="${i}" title="Delete"><i class="bi bi-trash-fill"></i></button>
      </div>`;
    list.insertBefore(div, noMsg);
  });
}

function editContact(idx) {
  if (idx < 0 || idx >= contacts.length) return;
  const c = contacts[idx];
  document.getElementById('contactName').value  = c.name;
  document.getElementById('contactPhone').value = c.phone;
  document.getElementById('editIndex').value    = idx;
  document.getElementById('contactSubmitBtn').innerHTML = '<i class="bi bi-check-circle-fill"></i> Save Changes';
  document.getElementById('contactName').focus();
  document.getElementById('contacts-section').scrollIntoView({ behavior: 'smooth' });
}

function deleteContact(idx) {
  if (idx < 0 || idx >= contacts.length) return;
  const name = contacts[idx].name;
  contacts.splice(idx, 1);
  saveContacts();
  renderContacts();
  addLogEntry(`Contact removed: ${name}`, 'contact');

  // Reset form if we were editing this contact
  const editIdx = parseInt(document.getElementById('editIndex').value, 10);
  if (editIdx === idx || editIdx >= contacts.length) {
    document.getElementById('editIndex').value = '-1';
    document.getElementById('contactName').value  = '';
    document.getElementById('contactPhone').value = '';
    document.getElementById('contactSubmitBtn').innerHTML = '<i class="bi bi-plus-circle-fill"></i> Add Contact';
  }
}

function simulateCall(idx) {
  if (idx < 0 || idx >= contacts.length) return;
  const c = contacts[idx];
  showToast(`📞 Calling ${c.name} (${c.phone})...`);
  addLogEntry(`Call initiated to ${c.name}`, 'contact');
}

// ============================================================
// TOAST
// ============================================================
function showToast(message) {
  const toast = document.getElementById('callToast');
  document.getElementById('callToastMsg').textContent = message;
  toast.classList.remove('d-none');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.add('d-none'), 3200);
}

// ============================================================
// NOTIFICATIONS
// ============================================================
function initNotifications() {
  document.getElementById('notifBtn').addEventListener('click', () => {
    notifCount = 0;
    document.getElementById('notifBadge').textContent = '0';
  });
}

// ============================================================
// APP INIT
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initLoadingScreen();
  initSidebar();
  initSafetyStatus();
  initSOS();
  initLocation();
  initContacts();
  initLog();
  initNotifications();

  document.getElementById('themeToggle').addEventListener('click', toggleTheme);
  document.getElementById('statusTime').textContent = 'Updated: ' + getTimestamp();

  addLogEntry('Dashboard initialized', 'safe');
});
