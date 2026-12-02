window.adminState = window.adminState || {
  currentUser: null,
  residents: [],
  certificates: [],
  blotters: [],
  announcements: [],
  users: [],
  logs: [],
  resident_documents: [],
  resPage: 1,
  hhPage: 1,
  certPage: 1,
  bltPage: 1,
  selectedCertType: 'Barangay Clearance',
  matchedResident: null,
  editingResidentCode: null,
  viewingResidentCode: null,
selectedCertCodes: new Set(),
  sort: {
    residents: { key: null, dir: 'asc' },
    households: { key: null, dir: 'asc' },
    certificates: { key: null, dir: 'asc' },
    blotters: { key: null, dir: 'asc' },
    users: { key: null, dir: 'asc' },
    logs: { key: null, dir: 'asc' }
  },
  charts: {}
};
var state = window.adminState;

function compareSortValues(a, b, dir = 'asc') {
  const factor = dir === 'desc' ? -1 : 1;
  const va = a ?? '';
  const vb = b ?? '';

  if (typeof va === 'number' && typeof vb === 'number') {
    return (va - vb) * factor;
  }

  const sa = String(va).trim();
  const sb = String(vb).trim();
  const numA = Number(sa.replace(/[^0-9.-]+/g, ''));
  const numB = Number(sb.replace(/[^0-9.-]+/g, ''));
  const bothNumeric =
    sa !== '' &&
    sb !== '' &&
    !Number.isNaN(numA) &&
    !Number.isNaN(numB) &&
    !/^[A-Z]{2,4}-/i.test(sa) &&
    !/^[A-Z]{2,4}-/i.test(sb);

  if (bothNumeric) {
    return (numA - numB) * factor;
  }

  const timeA = Date.parse(sa);
  const timeB = Date.parse(sb);
  const looksLikeDate =
    (/^\d{4}-\d{2}-\d{2}/.test(sa) || /[A-Za-z]{3,9}\s+\d{1,2},\s+\d{4}/.test(sa)) &&
    !Number.isNaN(timeA) &&
    !Number.isNaN(timeB);

  if (looksLikeDate) {
    return (timeA - timeB) * factor;
  }

  return sa.localeCompare(sb, undefined, { numeric: true, sensitivity: 'base' }) * factor;
}

function sortRowsByConfig(rows, sortCfg, getterMap = {}) {
  if (!sortCfg || !sortCfg.key) return rows.slice();
  const getter = getterMap[sortCfg.key] || ((row) => row[sortCfg.key]);
  return rows.slice().sort((a, b) => compareSortValues(getter(a), getter(b), sortCfg.dir));
}

function toggleTableSort(tableKey, colKey, renderFn) {
  const cur = state.sort[tableKey] || { key: null, dir: 'asc' };
  if (cur.key === colKey) {
    cur.dir = cur.dir === 'asc' ? 'desc' : 'asc';
  } else {
    cur.key = colKey;
    cur.dir = 'asc';
  }
  state.sort[tableKey] = cur;
  if (tableKey === 'residents') state.resPage = 1;
  if (tableKey === 'households') state.hhPage = 1;
  if (tableKey === 'certificates') state.certPage = 1;
  if (typeof renderFn === 'function') renderFn();
}

function syncSortHeaderIndicators(tableEl, sortCfg) {
  if (!tableEl) return;
  tableEl.querySelectorAll('thead th[data-sort-key]').forEach(th => {
    const key = th.dataset.sortKey;
    th.classList.remove('sort-asc', 'sort-desc');
    th.style.cursor = 'pointer';
    th.style.userSelect = 'none';
    if (sortCfg && sortCfg.key === key) {
      th.classList.add(sortCfg.dir === 'desc' ? 'sort-desc' : 'sort-asc');
    }
  });
}

function onEl(el, evt, fn) {
  if (el) el.addEventListener(evt, fn);
}

function onId(id, evt, fn) {
  const el = document.getElementById(id);
  if (el) el.addEventListener(evt, fn);
  return el;
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function setHtml(id, val) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = val;
}

window.toast = window.toast || function toast(msg) {
  const t = document.createElement('div');
  t.className = 'app-toast';
  t.textContent = msg;
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => {
    t.classList.remove('show');
    setTimeout(() => t.remove(), 250);
  }, 3200);
};

window.esc = window.esc || function esc(v) {
  return String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
};

window.initials = window.initials || function initials(name) {
  return String(name || 'BS').split(' ').filter(Boolean).map(p => p[0]).slice(0, 2).join('').toUpperCase();
};

window.badgeClass = window.badgeClass || function badgeClass(s) {
  if (['Active', 'Approved', 'Ready for Pickup', 'Released', 'Resolved'].includes(s)) return 'success';
  if (['Rejected', 'Archived', 'Endorsed to Police'].includes(s)) return 'danger';
  if (['Ongoing', 'Draft'].includes(s)) return 'info';
  return 'warning';
};

window.openModal = window.openModal || function openModal(html) {
  const ov = document.createElement('div');
  ov.className = 'app-modal-overlay';
  ov.innerHTML = `<div class="app-modal-card">${html}</div>`;
  document.body.appendChild(ov);
  ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
  return ov;
};

function debounce(fn, delay = 180) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

function findResidentByQuery(query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return null;
  return (
    state.residents.find(r => String(r.resident_code || '').toLowerCase() === q) ||
    state.residents.find(r => String(r.full_name || '').toLowerCase() === q) ||
    state.residents.find(r =>
      String(r.full_name || '').toLowerCase().includes(q) ||
      String(r.resident_code || '').toLowerCase().includes(q)
    ) ||
    null
  );
}

function exportRowsToCsv(filename, headers, rows) {
  const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map(row => row.map(escapeCell).join(','))
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function triggerSmsNotification(recipientName, rawPhone, eventLabel, messageText) {
  const phone = V.formatPhMobile(rawPhone);
  const targetPhone = V.rules.phMobile(phone, true) === '' ? phone : '+639170000000';
  toast(`SMS sent to ${targetPhone}: ${messageText}`);
  return apiPost('log_activity', {
    action: `SMS sent to ${targetPhone}`,
    details: `${recipientName || 'Resident'} (${eventLabel}) — ${messageText}`,
    module: 'SMS Notifications'
  }).catch(() => {});
}

async function bulkUpdateCertificateStatus(status, remarks = 'Approved by Barangay Secretariat.') {
  const codes = Array.from(state.selectedCertCodes || []);
  if (!codes.length) {
    toast('Select at least one certificate first.');
    return;
  }

  let updated = 0;
  for (const request_code of codes) {
    const certObj = (state.certificates || []).find(c => c.request_code === request_code);
    const resObj = certObj ? (state.residents || []).find(r => r.resident_code === certObj.resident_code) : null;
    const res = await apiPost('update_certificate_status', {
      request_code,
      status,
      admin_remarks: remarks
    });
    if (res && res.ok) {
      updated++;
      if (status === 'Approved' || status === 'Ready for Pickup' || status === 'Released') {
        const relDate = (document.getElementById('cgReleaseDate')?.value || '').trim() || oneWeekAheadIso;
        triggerSmsNotification(
          certObj?.resident_name || 'Resident',
          resObj?.contact || '',
          `Certificate ${status}`,
          `Barangay Sampaloc I: Your certificate (${request_code}) is ${status}. Release Date: ${formatCertDateDisplay(relDate)}.`
        );
      }
    }
  }

  state.selectedCertCodes.clear();
  toast(`Updated ${updated} of ${codes.length} certificate(s) to ${status}.`);
  await bootstrapAdmin(true);
}

function bindQuickSearchShortcut() {
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      const input = document.getElementById('globalQuickSearch');
      if (input) {
        e.preventDefault();
        input.focus();
        input.select();
      }
    } else if (e.key === 'Escape') {
      document.getElementById('notifDrawer')?.classList.remove('show');
      document.getElementById('adminSidebar')?.classList.remove('open');
    }
  });
}

function animateKpiNumber(id, targetVal) {
  const el = document.getElementById(id);
  if (!el) return;
  const end = Number(targetVal) || 0;
  const duration = 550;
  const startTime = performance.now();

  function tick(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(end * eased).toLocaleString();
    if (progress < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function replayDashboardAnimations() {
  const dashPage = document.getElementById('page-dashboard');
  if (!dashPage || !dashPage.classList.contains('active')) return;

  dashPage.classList.remove('dash-anim-run');
  void dashPage.offsetWidth;
  dashPage.classList.add('dash-anim-run');

  renderDashboard();

  const activeRes = state.residents.filter(r => r.status === 'Active');
  const households = new Set(activeRes.map(r => r.household_no)).size;
  const issuedCerts = state.certificates.filter(c => ['Approved', 'Ready for Pickup', 'Released'].includes(c.status)).length;
  const activeBlotters = state.blotters.filter(b => b.status !== 'Resolved').length;

  animateKpiNumber('dashResidents', activeRes.length);
  animateKpiNumber('dashHouseholds', households);
  animateKpiNumber('dashCerts', issuedCerts);
  animateKpiNumber('dashBlotter', activeBlotters);
}

window.showPage = window.showPage || function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const target = document.getElementById('page-' + name);
  if (target) target.classList.add('active');
  document.querySelectorAll('#adminSidebar .nav-item[data-page]').forEach(n => {
    n.classList.toggle('active', n.dataset.page === name);
  });
  document.getElementById('adminSidebar')?.classList.remove('open');
  document.getElementById('notifDrawer')?.classList.remove('show');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (name === 'dashboard') replayDashboardAnimations();
  if (name === 'reports') renderReports();
};

async function apiPost(action, payload = {}) {
  const res = await fetch('api/admin.php?action=' + encodeURIComponent(action), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (res.status === 401) {
    window.location.href = 'index.html';
    return { ok: false };
  }
  return await res.json();
}

async function bootstrapAdmin(silent = false) {
  try {
    const res = await fetch('api/admin.php?action=bootstrap');
    if (res.status === 401) {
      window.location.href = 'index.html';
      return;
    }
    const data = await res.json();
    if (!data.ok) {
      toast(data.error || 'Failed to load database records.');
      return;
    }
    state.currentUser = data.current_user;
    state.residents = data.residents || [];
    state.certificates = data.certificates || [];
    state.blotters = data.blotters || [];
    state.announcements = data.announcements || [];
    state.users = data.users || [];
    state.logs = data.logs || [];
    state.resident_documents = data.resident_documents || [];

    renderAll();
    if (!silent) toast('Synced with MySQL database.');
  } catch (err) {
    toast('Error connecting to XAMPP server.');
  }
}

function renderAvatarBox(elId, avatarPath, fullName) {
  const el = document.getElementById(elId);
  if (!el) return;
  const fb = initials(fullName);
  if (avatarPath) {
    const cacheBusted = `${avatarPath}?t=${Date.now()}`;
    el.innerHTML = `<img src="${esc(cacheBusted)}" alt="${esc(fullName || 'Avatar')}" style="width:100%;height:100%;object-fit:cover;display:block;">`;
    const img = el.querySelector('img');
    if (img) {
      img.addEventListener('error', () => {
        el.textContent = fb;
      }, { once: true });
    }
  } else {
    el.textContent = fb;
  }
}

function renderAll() {
  if (state.currentUser) {
    renderAvatarBox('topStaffAvatar', state.currentUser.avatar_path, state.currentUser.full_name);
    renderAvatarBox('stfProfAvatar', state.currentUser.avatar_path, state.currentUser.full_name);
    setText('topStaffName', state.currentUser.full_name);
    setText('topStaffRole', state.currentUser.position);
  }
  renderDashboard();
  replayDashboardAnimations();
  renderResidents();
  renderHouseholds();
  renderCertificates();
  renderBlotters();
  renderAnnouncements();
  renderUsers();
  renderLogs();
  renderReports();
  renderCertPreview();
  if (window.lucide) lucide.createIcons();
}

// ==================== DASHBOARD & NOTIFICATIONS ====================
function renderDashboard() {
  const activeRes = state.residents.filter(r => r.status === 'Active');
  const households = new Set(activeRes.map(r => r.household_no)).size;
  const voters = activeRes.filter(r => Number(r.is_voter) === 1).length;
  const issuedCerts = state.certificates.filter(c => ['Approved', 'Ready for Pickup', 'Released'].includes(c.status)).length;
  const pendingCerts = state.certificates.filter(c => c.status === 'Pending');
  const activeBlotters = state.blotters.filter(b => b.status !== 'Resolved');

  setText('dashResidents', activeRes.length.toLocaleString());
  setText('dashVoterSub', `${voters.toLocaleString()} registered voters`);
  setText('dashHouseholds', households.toLocaleString());
  setText('dashCerts', issuedCerts.toLocaleString());
  setText('dashPendingCertSub', `${pendingCerts.length} awaiting approval`);
  setText('dashBlotter', activeBlotters.length.toLocaleString());

  const certPill = document.getElementById('sbPendingCertPill');
  if (certPill) {
    certPill.style.display = pendingCerts.length ? 'inline-block' : 'none';
    certPill.textContent = pendingCerts.length;
  }

  const bltPill = document.getElementById('sbActiveBlotterPill');
  const openBlottersCount = state.blotters.filter(b => ['Pending', 'Ongoing'].includes(b.status)).length;
  if (bltPill) {
    bltPill.style.display = openBlottersCount ? 'inline-block' : 'none';
    bltPill.textContent = openBlottersCount;
  }

  const portalPendingCerts = pendingCerts.filter(c => c.request_source === 'Citizen Portal');
  const portalPendingBlotters = state.blotters.filter(b => b.filing_source === 'Citizen Portal' && b.status === 'Pending');
  const totalPortalAlerts = portalPendingCerts.length + portalPendingBlotters.length;

  const banner = document.getElementById('citizenQueueBanner');
  if (banner) {
    if (totalPortalAlerts > 0) {
      banner.style.display = 'flex';
      setText('citizenQueueTitle', `${totalPortalAlerts} Remote Citizen Portal Submission${totalPortalAlerts === 1 ? '' : 's'} Awaiting Review`);
      setText('citizenQueueSub', `${portalPendingCerts.length} certificate request(s) and ${portalPendingBlotters.length} blotter report(s) submitted online by residents.`);
    } else {
      banner.style.display = 'none';
    }
  }

  const notifBadge = document.getElementById('notifBadgeCount');
  if (notifBadge) {
    notifBadge.style.display = totalPortalAlerts > 0 ? 'flex' : 'none';
    notifBadge.textContent = totalPortalAlerts;
  }
  setText('notifDrawerCount', totalPortalAlerts);

  const notifItems = [
    ...portalPendingCerts.map(c => `<div class="notif-item" data-jump-cert="${esc(c.request_code)}">
      <b>📄 ${esc(c.resident_name)} requested ${esc(c.cert_type)}</b>
      <span>${esc(c.request_code)} &middot; Citizen Portal &middot; ${esc(c.date_requested)}</span>
    </div>`),
    ...portalPendingBlotters.map(b => `<div class="notif-item" data-jump-blt="${esc(b.blotter_code)}">
      <b>⚠️ ${esc(b.complainant)} filed ${esc(b.incident_type)}</b>
      <span>${esc(b.blotter_code)} &middot; Citizen Portal &middot; ${esc(b.date_filed)}</span>
    </div>`)
  ];
  setHtml('notifDrawerList', notifItems.length
    ? notifItems.join('')
    : '<div style="padding:20px;text-align:center;color:var(--slate-400);font-size:12.5px;">No unread Citizen Portal submissions.</div>');

  setHtml('dashActivity', state.logs.slice(0, 6).map(l => `<div class="feed-item">
    <div class="feed-dot"></div>
    <div>
      <b>${esc(l.title)}</b>
      <div class="meta">${esc(l.actor_name)} (${esc(l.actor_role)}) &middot; ${esc(l.detail)}</div>
    </div>
  </div>`).join('') || '<p style="color:var(--slate-400);font-size:13px;">No recent activity.</p>');

  setHtml('dashCertBody', pendingCerts.slice(0, 5).map(c => `<tr>
    <td><b>${esc(c.request_code)}</b></td>
    <td>${esc(c.resident_name)}</td>
    <td>${esc(c.cert_type)}</td>
    <td><span class="badge ${c.request_source === 'Citizen Portal' ? 'gold' : 'neutral'}">${esc(c.request_source)}</span></td>
    <td>${esc(c.date_requested)}</td>
    <td>
      <div class="act-btns">
        <button type="button" class="btn btn-emerald btn-sm" data-quick-approve="${esc(c.request_code)}">Approve</button>
        <button type="button" class="btn btn-outline btn-sm" data-open-cert="${esc(c.request_code)}">Preview</button>
      </div>
    </td>
  </tr>`).join('') || '<tr><td colspan="6" style="text-align:center;color:var(--slate-400);padding:20px;">No pending certificate requests!</td></tr>');

  const puroks = ['Purok 1', 'Purok 2', 'Purok 3', 'Purok 4'];
  const resCounts = puroks.map(p => activeRes.filter(r => r.purok === p).length);
  const hhCounts = puroks.map(p => new Set(activeRes.filter(r => r.purok === p).map(r => r.household_no)).size);

  const ctx = document.getElementById('purokChart');
  if (ctx && window.Chart) {
    if (state.charts.purok) state.charts.purok.destroy();
    state.charts.purok = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: puroks,
        datasets: [
          { label: 'Active Citizens', data: resCounts, backgroundColor: '#15803d', borderRadius: 6 },
          { label: 'Households', data: hhCounts, backgroundColor: '#eab308', borderRadius: 6 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animations: {
          x: { duration: 0 },
          width: { duration: 0 },
          y: {
            duration: 650,
            easing: 'easeOutQuart',
            from: (c) => c.chart.scales.y.getPixelForValue(0)
          }
        },
        plugins: { legend: { position: 'bottom' } },
        scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
      }
    });
  }

  const ages = [0, 0, 0, 0, 0];
  const now = new Date();
  activeRes.forEach(r => {
    if (!r.dob) return;
    const age = Math.floor((now - new Date(r.dob + 'T00:00:00')) / 31557600000);
    if (!isNaN(age) && age >= 0) {
      ages[age <= 14 ? 0 : age <= 24 ? 1 : age <= 44 ? 2 : age <= 64 ? 3 : 4]++;
    }
  });
  const dashAgeCtx = document.getElementById('dashAgeChart');
  if (dashAgeCtx && window.Chart) {
    if (state.charts.dashAge) state.charts.dashAge.destroy();
    state.charts.dashAge = new Chart(dashAgeCtx, {
      type: 'bar',
      data: {
        labels: ['0–14 (Youth)', '15–24 (Young Adult)', '25–44 (Adult)', '45–64 (Middle Age)', '65+ (Senior)'],
        datasets: [{ label: 'Citizens', data: ages, backgroundColor: '#1e3a8a', borderRadius: 6 }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animations: {
          x: { duration: 0 },
          width: { duration: 0 },
          y: {
            duration: 650,
            easing: 'easeOutQuart',
            from: (c) => c.chart.scales.y.getPixelForValue(0)
          }
        },
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
      }
    });
  }

  const certTypes = ['Barangay Clearance', 'Certificate of Residency', 'Certificate of Indigency', 'Business Clearance', 'Certificate of Good Moral Character', 'Certificate of No Objection'];
  const certCounts = certTypes.map(t => state.certificates.filter(c => c.cert_type === t).length);
  const dashCertCtx = document.getElementById('dashCertTypeChart');
  if (dashCertCtx && window.Chart) {
    if (state.charts.dashCert) state.charts.dashCert.destroy();
    state.charts.dashCert = new Chart(dashCertCtx, {
      type: 'doughnut',
      data: {
        labels: certTypes,
        datasets: [{ data: certCounts, backgroundColor: ['#1e3a8a', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899'] }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: {
          padding: { right: 6 }
        },
        plugins: {
          legend: {
            position: 'right',
            align: 'center',
            labels: {
              boxWidth: 11,
              padding: 10,
              font: { size: 10.5 }
            }
          }
        }
      }
    });
  }

  const male = activeRes.filter(r => r.gender === 'Male').length;
  const female = activeRes.filter(r => r.gender === 'Female').length;
  const pct = n => activeRes.length ? ((n / activeRes.length) * 100).toFixed(1) : '0.0';
  setHtml('dashRpGender', `Male Citizens: <b>${male}</b> (${pct(male)}%)<br>Female Citizens: <b>${female}</b> (${pct(female)}%)`);

  const resolved = state.blotters.filter(b => b.status === 'Resolved').length;
  const endorsed = state.blotters.filter(b => b.status === 'Endorsed to Police').length;
  setHtml('dashRpBlotter', `Total Cases Logged: <b>${state.blotters.length}</b><br>Resolved: <b>${resolved}</b> &middot; Active: <b>${activeBlotters.length}</b> &middot; PNP Endorsed: <b>${endorsed}</b>`);

  setHtml('dashRpHouseholds', puroks.map(p => {
    const cnt = new Set(activeRes.filter(r => r.purok === p).map(r => r.household_no)).size;
    return `${p}: <b>${cnt}</b> Household${cnt === 1 ? '' : 's'}`;
  }).join('<br>'));
}

// ==================== RESIDENTS ====================
function renderResidents() {
  const q = (document.getElementById('residentSearch')?.value || '').trim().toLowerCase();
  const purok = document.getElementById('purokFilter')?.value || '';
  const status = document.getElementById('statusFilter')?.value || '';

  const filtered = state.residents.filter(r => {
    const matchQ = !q || r.full_name.toLowerCase().includes(q) || r.resident_code.toLowerCase().includes(q) || r.household_no.toLowerCase().includes(q);
    const matchP = !purok || r.purok === purok;
    const matchS = !status || r.status === status;
    return matchQ && matchP && matchS;
  });

  setText('residentsSubtitle', `${state.residents.length} total citizens on record across Puroks 1–4.`);

  const sorted = sortRowsByConfig(filtered, state.sort.residents, {
    resident_code: r => r.resident_code,
    full_name: r => r.full_name,
    household_no: r => r.household_no,
    purok: r => r.purok,
    contact: r => r.contact || '',
    civil_status: r => r.civil_status,
    status: r => r.status
  });
  syncSortHeaderIndicators(document.getElementById('residentsTableBody')?.closest('table'), state.sort.residents);

  const perPage = 8;
  const totalPages = Math.max(1, Math.ceil(sorted.length / perPage));
  if (state.resPage > totalPages) state.resPage = totalPages;
  const start = (state.resPage - 1) * perPage;
  const slice = sorted.slice(start, start + perPage);

  setHtml('residentsTableBody', slice.length
    ? slice.map(r => `<tr>
        <td><b>${esc(r.resident_code)}</b></td>
      <td>
        <div style="display:flex;align-items:center;gap:10px;">
          <div class="avatar" style="overflow:hidden;padding:0;flex-shrink:0;">${
            r.avatar_path
              ? `<img src="${esc(`${r.avatar_path}?t=${Date.now()}`)}" alt="${esc(r.full_name)}" style="width:100%;height:100%;object-fit:cover;display:block;" onerror="this.remove();this.parentElement.textContent='${esc(initials(r.full_name))}';">`
              : esc(initials(r.full_name))
          }</div>
          <span>${esc(r.full_name)} ${Number(r.is_household_head) ? '<span class="badge gold" style="font-size:10px;">Head</span>' : ''}</span>
        </div>
      </td>
        <td><code>${esc(r.household_no)}</code></td>
        <td>${esc(r.purok)}, Sampaloc I</td>
        <td>${esc(r.contact || '—')}</td>
        <td>${esc(r.civil_status)}</td>
        <td><span class="badge ${badgeClass(r.status)}">${esc(r.status)}</span></td>
        <td>
          <div class="act-btns">
            <button type="button" class="icon-btn" data-res-view="${esc(r.resident_code)}" title="View Profile"><i data-lucide="eye"></i></button>
            <button type="button" class="icon-btn" data-res-edit="${esc(r.resident_code)}" title="Edit Record"><i data-lucide="pencil"></i></button>
            <button type="button" class="icon-btn" data-res-print="${esc(r.resident_code)}" title="Print Record"><i data-lucide="printer"></i></button>
          </div>
        </td>
      </tr>`).join('')
    : '<tr><td colspan="8" style="text-align:center;color:var(--slate-400);padding:24px;">No citizens match your filters.</td></tr>');

  setText('residentsRangeLabel', filtered.length
    ? `Showing ${start + 1}–${Math.min(start + perPage, filtered.length)} of ${filtered.length} citizens`
    : 'No results');

  let pgHtml = `<button ${state.resPage === 1 ? 'disabled' : ''} data-res-pg="${state.resPage - 1}">‹</button>`;
  for (let i = 1; i <= totalPages; i++) {
    pgHtml += `<button class="${i === state.resPage ? 'cur' : ''}" data-res-pg="${i}">${i}</button>`;
  }
  pgHtml += `<button ${state.resPage === totalPages ? 'disabled' : ''} data-res-pg="${state.resPage + 1}">›</button>`;
  setHtml('residentsPgBtns', pgHtml);
  if (window.lucide) lucide.createIcons();
}

async function updateResidentStatus(residentCode, nextStatus, remarks = '') {
  const res = await apiPost('toggle_resident_status', {
    resident_code: residentCode,
    status: nextStatus,
    remarks
  });
  if (!res || !res.ok) {
    toast(res?.error || `Could not update status to ${nextStatus}.`);
    return false;
  }
  toast(`Resident ${residentCode} updated to ${nextStatus}.`);
  await bootstrapAdmin(true);
  if (state.viewingResidentCode === residentCode) {
    await openResidentProfile(residentCode);
  }
  return true;
}

async function openResidentProfile(code) {
  const res = await fetch('api/admin.php?action=resident_profile&code=' + encodeURIComponent(code));
  const data = await res.json();
  if (!data.ok) {
    toast(data.error || 'Could not load profile.');
    return;
  }
  const r = data.resident;
  state.viewingResidentCode = r.resident_code;

  setText('rpvResidentIdLabel', `Resident ID: ${r.resident_code}`);
  renderAvatarBox('rpvAvatar', r.avatar_path, r.full_name);
  setText('rpvName', r.full_name);
  setText('rpvSubtitle', `${r.purok}, Sampaloc I · Household ${r.household_no}`);
  const sb = document.getElementById('rpvStatusBadge');
  if (sb) {
    sb.textContent = r.status;
    sb.className = 'badge ' + badgeClass(r.status);
  }
  setText('rpvVoterBadge', Number(r.is_voter) ? 'Registered Voter' : 'Non-Voter');

  setText('rpvFullName', r.full_name);
  setText('rpvDOB', r.dob || '—');
  setText('rpvGender', r.gender);
  setText('rpvCivilStatus', r.civil_status);
  setText('rpvOccupation', r.occupation || '—');
  setText('rpvCitizenship', r.citizenship || 'Filipino');
  setText('rpvContact', r.contact || '—');
  setText('rpvEmail', r.email || '—');
  setText('rpvHousehold', r.household_no);
  setText('rpvAddress', `${r.purok}, Sampaloc I`);
  setText('rpvHouseholdHead', Number(r.is_household_head) ? 'Yes (Head)' : 'Member');
  setText('rpvHouseholdMembers', r.household_members);

  const archBtn = document.getElementById('rpvArchiveBtn');
  if (archBtn) archBtn.textContent = r.status === 'Active' ? 'Mark Moved Out' : 'Reactivate';

  setHtml('rpvFamilyList', data.family.length
    ? data.family.map(f => `<div class="list-row">
        <div><b>${esc(f.full_name)}</b> ${Number(f.is_household_head) ? '<span class="badge gold">Head</span>' : ''}<div style="font-size:11.5px;color:var(--slate-500);">${esc(f.gender)} &middot; ${esc(f.civil_status)}</div></div>
        <code>${esc(f.resident_code)}</code>
      </div>`).join('')
    : '<p style="color:var(--slate-400);font-size:13px;">No other family members registered under this household number yet.</p>');

  setHtml('rpvCertHistoryList', data.cert_history.length
    ? data.cert_history.map(c => `<div class="list-row">
        <div><b>${esc(c.cert_type)}</b><div style="font-size:11.5px;color:var(--slate-500);">${esc(c.request_code)} &middot; ${esc(c.date_requested)} (${esc(c.request_source)})</div></div>
        <span class="badge ${badgeClass(c.status)}">${esc(c.status)}</span>
      </div>`).join('')
    : '<p style="color:var(--slate-400);font-size:13px;">No certificate requests on record for this citizen.</p>');

  renderResidentProfileVault(r.resident_code);
  showPage('resident-profile');
}

function formatAdminPdfSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function adminPdfBadge(status) {
  if (status === 'Verified') return 'success';
  if (status === 'Rejected') return 'danger';
  return 'warning';
}

function renderResidentProfileVault(residentCode) {
  const listEl = document.getElementById('adminResPdfList');
  const badgeEl = document.getElementById('adminResPdfCountBadge');
  if (!listEl) return;

  const docs = (state.resident_documents || []).filter(d => d.resident_code === residentCode);
  if (badgeEl) {
    badgeEl.textContent = `${docs.length} PDF${docs.length === 1 ? '' : 's'}`;
  }

  if (!docs.length) {
    listEl.innerHTML = '<p style="font-size:12.5px;color:var(--slate-400);padding:8px 0;">No PDF documents uploaded by this resident yet.</p>';
    return;
  }

  listEl.innerHTML = docs.map(d => {
    const meta = [
      esc(d.doc_category),
      esc(d.doc_code),
      formatAdminPdfSize(d.file_size_bytes)
    ];
    if (d.id_number) meta.push(`ID No: ${esc(d.id_number)}`);
    if (d.expires_on) meta.push(`Exp: ${esc(d.expires_on)}`);

    return `<div class="list-row">
      <div style="min-width:0;">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <b>${esc(d.doc_label)}</b>
          <span class="badge ${adminPdfBadge(d.verification_status)}">${esc(d.verification_status)}</span>
        </div>
        <div style="font-size:11.5px;color:var(--slate-500);margin-top:2px;">${meta.join(' &middot; ')}</div>
        ${d.admin_notes ? `<div style="font-size:11.5px;color:var(--slate-600);margin-top:2px;">Remarks: ${esc(d.admin_notes)}</div>` : ''}
      </div>
      <div class="act-btns" style="flex-shrink:0;">
        <button type="button" class="btn btn-outline btn-sm" data-open-pdf-modal="${Number(d.id)}">
          <i data-lucide="file-text"></i> Open PDF
        </button>
        <button type="button" class="btn btn-emerald btn-sm" data-verify-pdf="${Number(d.id)}" data-pdf-status="Verified">
          Verify
        </button>
        <button type="button" class="btn btn-danger-outline btn-sm" data-verify-pdf="${Number(d.id)}" data-pdf-status="Rejected">
          Reject
        </button>
      </div>
    </div>`;
  }).join('');

  if (window.lucide) lucide.createIcons();
}

function openResidentForm(resident = null) {
  const V = window.FormValidator;
  state.editingResidentCode = resident ? resident.resident_code : null;
  setText('rePageTitle', resident ? 'Edit Citizen Record' : 'Register New Citizen');
  setText('reResidentIdLabel', resident ? `Resident ID: ${resident.resident_code}` : 'New Resident Record');

  let first = '', mi = '', last = '';
  if (resident) {
    if (resident.first_name || resident.last_name) {
      first = resident.first_name || '';
      mi = resident.middle_initial || '';
      last = resident.last_name || '';
    } else if (resident.full_name && V) {
      const split = V.splitLegacyFullName(resident.full_name);
      first = split.first_name;
      mi = split.middle_initial;
      last = split.last_name;
    }
  }

  const fields = {
    reFirstName: first,
    reMiddleInitial: mi,
    reLastName: last,
    reDOB: resident ? (resident.dob || '') : '',
    reOccupation: resident ? (resident.occupation || '') : '',
    reCitizenship: resident ? (resident.citizenship || 'Filipino') : 'Filipino',
    reContact: resident ? (V?.extractPh10Digits ? V.extractPh10Digits(resident.contact || '') : String(resident.contact || '').replace(/\D/g, '').replace(/^63/, '').replace(/^0/, '').slice(0, 10)) : '',
    reEmail: resident ? (resident.email || '') : '',
    reHouseholdNum: resident ? resident.household_no.replace('HH-', '') : '',
    reHouseholdMembers: resident ? resident.household_members : 1
  };
  Object.entries(fields).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) {
      el.value = val;
      delete el.dataset.touched;
      if (V) V.clearFieldState(el);
    }
  });

  const gEl = document.getElementById('reGender');
  const cEl = document.getElementById('reCivilStatus');
  const vEl = document.getElementById('reVoterStatus');
  const aEl = document.getElementById('reAddress');
  const hEl = document.getElementById('reHouseholdHead');
  if (gEl) gEl.value = resident ? resident.gender : 'Male';
  if (cEl) cEl.value = resident ? resident.civil_status : 'Single';
  if (vEl) vEl.checked = resident ? Number(resident.is_voter) === 1 : true;
  if (aEl) aEl.value = resident ? resident.purok : 'Purok 1';
  if (hEl) hEl.checked = resident ? Number(resident.is_household_head) === 1 : false;
  showPage('resident-edit');
}

function printResidentRecord(r) {
  const w = window.open('', '_blank', 'width=500,height=640');
  if (!w) return;
  w.document.write(`<html><head><title>Citizen Record — ${esc(r.full_name)}</title><style>
    body{font-family:Arial,sans-serif;padding:34px;color:#0f172a;}
    h2{color:#1e3a8a;margin-bottom:4px;}
    table{width:100%;border-collapse:collapse;margin-top:16px;}
    td{padding:8px 0;border-bottom:1px solid #e2e8f0;font-size:13px;}
    td:first-child{color:#64748b;width:42%;}
  </style></head><body>
    <h2>Barangay Sampaloc I — Citizen Record</h2>
    <p style="font-size:12px;color:#64748b;">City of Dasmariñas, Cavite</p>
    <table>
      <tr><td>Resident ID</td><td><b>${esc(r.resident_code)}</b></td></tr>
      <tr><td>Full Name</td><td><b>${esc(r.full_name)}</b></td></tr>
      <tr><td>Household No.</td><td>${esc(r.household_no)}</td></tr>
      <tr><td>Address</td><td>${esc(r.purok)}, Sampaloc I</td></tr>
      <tr><td>Gender / Civil Status</td><td>${esc(r.gender)} / ${esc(r.civil_status)}</td></tr>
      <tr><td>Occupation</td><td>${esc(r.occupation || '—')}</td></tr>
      <tr><td>Contact Number</td><td>${esc(r.contact || '—')}</td></tr>
      <tr><td>Status</td><td>${esc(r.status)}</td></tr>
    </table>
  </body></html>`);
  w.document.close();
  w.focus();
  w.print();
}

// ==================== HOUSEHOLDS ====================
function renderHouseholds() {
  const q = (document.getElementById('hhSearch')?.value || '').trim().toLowerCase();
  const purok = document.getElementById('hhPurokFilter')?.value || '';

  const map = new Map();
  state.residents.forEach(r => {
    if (!map.has(r.household_no)) {
      map.set(r.household_no, {
        household_no: r.household_no,
        purok: r.purok,
        members: []
      });
    }
    map.get(r.household_no).members.push(r);
  });

  let rows = Array.from(map.values()).map(h => {
    const head = h.members.find(m => Number(m.is_household_head) === 1) || h.members[0];
    const voters = h.members.filter(m => Number(m.is_voter) === 1).length;
    return { ...h, headName: head ? head.full_name : 'Unassigned', voters };
  });

  rows = rows.filter(h => {
    const matchQ = !q || h.household_no.toLowerCase().includes(q) || h.headName.toLowerCase().includes(q);
    const matchP = !purok || h.purok === purok;
    return matchQ && matchP;
  });

  const hhSortCfg = (state.sort.households && state.sort.households.key)
    ? state.sort.households
    : { key: 'household_no', dir: 'desc' };
  const sortedRows = sortRowsByConfig(rows, hhSortCfg, {
    household_no: h => h.household_no,
    headName: h => h.headName,
    purok: h => h.purok,
    members: h => h.members.length,
    voters: h => h.voters
  });
  syncSortHeaderIndicators(document.getElementById('householdsTableBody')?.closest('table'), hhSortCfg);

  const perPage = 8;
  const totalPages = Math.max(1, Math.ceil(sortedRows.length / perPage));
  if (state.hhPage > totalPages) state.hhPage = totalPages;
  if (state.hhPage < 1) state.hhPage = 1;
  const start = (state.hhPage - 1) * perPage;
  const slice = sortedRows.slice(start, start + perPage);

  setHtml('householdsTableBody', slice.length
    ? slice.map(h => `<tr>
        <td><b>${esc(h.household_no)}</b></td>
        <td>${esc(h.headName)}</td>
        <td>${esc(h.purok)}, Sampaloc I</td>
        <td><span class="badge info">${h.members.length} Registered</span></td>
        <td>${h.voters} Voter${h.voters === 1 ? '' : 's'}</td>
        <td><button type="button" class="btn btn-outline btn-sm" data-hh-inspect="${esc(h.household_no)}">View Members</button></td>
      </tr>`).join('')
    : '<tr><td colspan="6" style="text-align:center;color:var(--slate-400);padding:24px;">No households found.</td></tr>');

  setText('householdsRangeLabel', rows.length
    ? `Showing ${start + 1}–${Math.min(start + perPage, rows.length)} of ${rows.length} households`
    : 'No results');

  let pgHtml = `<button ${state.hhPage === 1 ? 'disabled' : ''} data-hh-pg="${state.hhPage - 1}">‹</button>`;
  for (let i = 1; i <= totalPages; i++) {
    pgHtml += `<button class="${i === state.hhPage ? 'cur' : ''}" data-hh-pg="${i}">${i}</button>`;
  }
  pgHtml += `<button ${state.hhPage === totalPages ? 'disabled' : ''} data-hh-pg="${state.hhPage + 1}">›</button>`;
  setHtml('householdsPgBtns', pgHtml);
}

// ==================== CERTIFICATES ====================
function updateCertBulkBar() {
  const bar = document.getElementById('certBulkBar');
  const countEl = document.getElementById('certSelectedCount');
  const selectAllEl = document.getElementById('certSelectAll');
  const count = state.selectedCertCodes.size;

  if (bar) bar.style.display = count > 0 ? 'flex' : 'none';
  if (countEl) countEl.textContent = `${count} certificate${count === 1 ? '' : 's'} selected`;

  const rowChecks = Array.from(document.querySelectorAll('.cert-row-chk'));
  if (selectAllEl) {
    selectAllEl.checked = rowChecks.length > 0 && rowChecks.every(cb => cb.checked);
    selectAllEl.indeterminate = rowChecks.some(cb => cb.checked) && !selectAllEl.checked;
  }
}

function renderCertificates() {
  const q = (document.getElementById('crSearch')?.value || '').trim().toLowerCase();
  const src = document.getElementById('crSourceFilter')?.value || '';
  const type = document.getElementById('crTypeFilter')?.value || '';
  const status = document.getElementById('crStatusFilter')?.value || '';

  const filtered = state.certificates.filter(c => {
    const matchQ = !q || c.resident_name.toLowerCase().includes(q) || c.request_code.toLowerCase().includes(q) || (c.control_no || '').toLowerCase().includes(q);
    const matchSrc = !src || c.request_source === src;
    const matchT = !type || c.cert_type === type;
    const matchS = !status || c.status === status;
    return matchQ && matchSrc && matchT && matchS;
  });

  const sorted = sortRowsByConfig(filtered, state.sort.certificates, {
    request_code: c => c.request_code,
    resident_name: c => c.resident_name,
    cert_type: c => c.cert_type,
    request_source: c => c.request_source,
    date_requested: c => c.date_requested,
    release_date: c => c.release_date || '',
    status: c => c.status
  });
  syncSortHeaderIndicators(document.getElementById('certRequestsTableBody')?.closest('table'), state.sort.certificates);

  const perPage = 8;
  const totalPages = Math.max(1, Math.ceil(sorted.length / perPage));
  if (state.certPage > totalPages) state.certPage = totalPages;
  const start = (state.certPage - 1) * perPage;
  const slice = sorted.slice(start, start + perPage);

  setHtml('certRequestsTableBody', slice.length
    ? slice.map(c => {
        const checked = state.selectedCertCodes.has(c.request_code) ? 'checked' : '';
        let btns = `<button type="button" class="icon-btn" data-cert-preview="${esc(c.request_code)}" title="Open in Generator / Print"><i data-lucide="eye"></i></button>`;
        if (['Pending', 'Approved', 'Ready for Pickup'].includes(c.status)) {
          btns += `<button type="button" class="icon-btn approve" data-cert-process="${esc(c.request_code)}" title="Update Status & Remarks"><i data-lucide="check"></i></button>`;
        }
        btns += `<button type="button" class="icon-btn reject" data-cert-del="${esc(c.request_code)}" title="Delete Certificate"><i data-lucide="trash-2"></i></button>`;

        return `<tr>
          <td><input type="checkbox" class="cert-row-chk" value="${esc(c.request_code)}" ${checked}></td>
          <td><b>${esc(c.request_code)}</b><div style="font-size:11px;color:var(--slate-500);">${esc(c.control_no || '')}</div></td>
          <td>${esc(c.resident_name)}</td>
          <td>${esc(c.cert_type)}</td>
          <td><span class="badge ${c.request_source === 'Citizen Portal' ? 'gold' : 'neutral'}">${esc(c.request_source)}</span></td>
          <td>${esc(c.date_requested)}</td>
          <td>${esc(c.release_date || '—')}</td>
          <td><span class="badge ${badgeClass(c.status)}">${esc(c.status)}</span></td>
          <td><div class="act-btns">${btns}</div></td>
        </tr>`;
      }).join('')
    : '<tr><td colspan="8" style="text-align:center;color:var(--slate-400);padding:24px;">No certificate requests match your filters.</td></tr>');

  setText('certRequestsRangeLabel', filtered.length
    ? `Showing ${start + 1}–${Math.min(start + perPage, filtered.length)} of ${filtered.length} requests`
    : 'No results');

  let pgHtml = `<button ${state.certPage === 1 ? 'disabled' : ''} data-cert-pg="${state.certPage - 1}">‹</button>`;
  for (let i = 1; i <= totalPages; i++) {
    pgHtml += `<button class="${i === state.certPage ? 'cur' : ''}" data-cert-pg="${i}">${i}</button>`;
  }
  pgHtml += `<button ${state.certPage === totalPages ? 'disabled' : ''} data-cert-pg="${state.certPage + 1}">›</button>`;
  setHtml('certRequestsPgBtns', pgHtml);
  updateCertBulkBar();
  if (window.lucide) lucide.createIcons();
}

function formatCertDateDisplay(isoDate) {
  if (!isoDate) return '—';
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    const d = new Date(isoDate + 'T00:00:00');
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    }
  }
  return isoDate;
}

function toIsoDateInput(dateStr) {
  if (!dateStr) return '2026-12-31';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const parsed = new Date(dateStr);
  if (!isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return '2026-12-31';
}

function renderCertPreview() {
  const bodyEl = document.getElementById('cgCertBody');
  if (!bodyEl) return;
  const r = state.matchedResident;
  const name = r ? r.full_name : ((document.getElementById('cgName')?.value || '').trim() || '______________________');
  const civil = r ? r.civil_status : '________';
  const addr = r ? `${r.purok}, Sampaloc I` : '________________________';
  const purpose = (document.getElementById('cgPurpose')?.value || '').trim() || 'whatever legal purpose it may serve';
  const rawRelease = (document.getElementById('cgReleaseDate')?.value || '').trim();
  const releaseDate = formatCertDateDisplay(rawRelease || oneWeekAheadIso);
  const rawValid = (document.getElementById('cgValidUntil')?.value || '').trim();
  const validUntil = formatCertDateDisplay(rawValid);
  const now = releaseDate;

  setText('cgCertTitle', state.selectedCertType);
  setText('cgValidPreview', `Release Date: ${releaseDate} · Valid Until: ${validUntil}`);

  const templates = {
    'Barangay Clearance': `This is to certify that <b>${esc(name)}</b>, of legal age, ${esc(civil)}, and a resident of <b>${esc(addr)}, Barangay Sampaloc I, City of Dasmariñas, Cavite</b>, is known to this office to be of good moral character and has no derogatory record on file as of this date.<br><br>This certification is issued upon the request of the above-named person for <b>${esc(purpose)}</b>.<br><br>Issued this ${now} at Barangay Sampaloc I, City of Dasmariñas, Cavite.`,
    'Certificate of Residency': `This is to certify that <b>${esc(name)}</b>, of legal age, ${esc(civil)}, is a bona fide resident of <b>${esc(addr)}, Barangay Sampaloc I, City of Dasmariñas, Cavite</b>.<br><br>Issued upon request for <b>${esc(purpose)}</b>.<br><br>Issued this ${now} at Barangay Sampaloc I, City of Dasmariñas, Cavite.`,
    'Certificate of Indigency': `This is to certify that <b>${esc(name)}</b>, of legal age, ${esc(civil)}, residing at <b>${esc(addr)}, Barangay Sampaloc I, City of Dasmariñas, Cavite</b>, belongs to an indigent family in this barangay based on official household records.<br><br>Issued upon request for <b>${esc(purpose)}</b>.<br><br>Issued this ${now} at Barangay Sampaloc I, City of Dasmariñas, Cavite.`,
    'Business Clearance': `This is to certify that <b>${esc(name)}</b>, resident of <b>${esc(addr)}, Barangay Sampaloc I, City of Dasmariñas, Cavite</b>, is hereby granted clearance to operate a business within this barangay subject to local ordinances.<br><br>Purpose: <b>${esc(purpose)}</b>.<br><br>Issued this ${now} at Barangay Sampaloc I, City of Dasmariñas, Cavite.`,
    'Certificate of Good Moral Character': `This is to certify that <b>${esc(name)}</b>, of legal age, ${esc(civil)}, residing at <b>${esc(addr)}, Barangay Sampaloc I, City of Dasmariñas, Cavite</b>, is personally known to be a person of good moral character and law-abiding citizen.<br><br>Issued upon request for <b>${esc(purpose)}</b>.<br><br>Issued this ${now} at Barangay Sampaloc I, City of Dasmariñas, Cavite.`,
    'Certificate of No Objection': `This is to certify that this office interposes no objection to the undertaking of <b>${esc(name)}</b>, resident of <b>${esc(addr)}, Barangay Sampaloc I, City of Dasmariñas, Cavite</b>, in relation to <b>${esc(purpose)}</b>.<br><br>Issued this ${now} at Barangay Sampaloc I, City of Dasmariñas, Cavite.`
  };
  bodyEl.innerHTML = templates[state.selectedCertType] || '';
}

function loadResidentIntoGenerator(r, certType = 'Barangay Clearance', purpose = 'Employment requirement', controlNo = 'BSI-2026-NEW', fallbackName = '', validUntil = '2026-12-31') {
  const V = window.FormValidator;
  state.matchedResident = r || null;
  state.selectedCertType = certType;
  const nameEl = document.getElementById('cgName');
  const addrEl = document.getElementById('cgAddress');
  const civEl = document.getElementById('cgCivil');
  const purpEl = document.getElementById('cgPurpose');
  const validEl = document.getElementById('cgValidUntil');
  const copiesEl = document.getElementById('cgCopies');

  if (nameEl) nameEl.value = r ? r.full_name : fallbackName;
  if (addrEl) addrEl.value = r ? `${r.purok}, Sampaloc I` : '';
  if (civEl) civEl.value = r ? r.civil_status : '';
  if (purpEl) purpEl.value = purpose;
  if (validEl) validEl.value = toIsoDateInput(validUntil);
  if (copiesEl && !copiesEl.value) copiesEl.value = '1';

  [nameEl, purpEl, validEl, copiesEl].forEach(el => {
    if (el) {
      delete el.dataset.touched;
      if (V) V.clearFieldState(el);
    }
  });

  setText('cgControlPreview', 'Control No.: ' + controlNo);

  const msg = document.getElementById('cgVerifyMsg');
  if (msg) {
    if (r) {
      msg.className = 'verify-msg ok';
      msg.textContent = `✓ Verified Citizen — ${r.full_name} (${r.resident_code})`;
    } else {
      msg.className = 'verify-msg';
    }
  }

  document.querySelectorAll('#page-cert-generation .radio-opt').forEach(opt => {
    opt.classList.toggle('sel', opt.dataset.cert === certType);
  });
  renderCertPreview();
  showPage('cert-generation');
}

function printCertificateHTML() {
  const preview = document.getElementById('cgPreview');
  if (!preview) return;
  const w = window.open('', '_blank', 'width=760,height=860');
  if (!w) return;
  const baseHref = new URL('.', window.location.href).href;
  w.document.write(`<html><head><base href="${baseHref}"><title>Official Barangay Certificate</title><style>
    body{font-family:Arial,sans-serif;padding:36px;color:#0f172a;}
    .cert-paper-border{border:3px double #1e3a8a;padding:32px;border-radius:6px;}
    .cert-header{text-align:center;border-bottom:2px solid #f59e0b;padding-bottom:14px;margin-bottom:20px;}
    .cert-seals-row{display:flex;align-items:center;justify-content:center;gap:22px;margin-bottom:10px;}
    .cert-seal-img{width:62px;height:62px;max-width:62px;max-height:62px;border-radius:50%;object-fit:cover;background:#ffffff;flex-shrink:0;-webkit-print-color-adjust:exact;print-color-adjust:exact;}.cert-seal-img.ph-coa{width:64px;height:64px;max-width:64px;max-height:64px;border-radius:0;object-fit:contain;background:transparent;}
    .cert-header-text{text-align:center;}
    .cert-header small{display:block;font-size:11px;color:#475569;text-transform:uppercase;letter-spacing:0.06em;line-height:1.45;}
    .cert-header small.cert-rep{font-weight:700;color:#1e293b;}
    .cert-header h2{font-size:19px;font-weight:800;color:#0f2557;margin:4px 0 2px;text-transform:uppercase;}
    .cert-header small.cert-office{font-weight:700;color:#b45309;}
    .cert-doc-title{text-align:center;font-size:19px;font-weight:800;color:#0f2557;text-transform:uppercase;letter-spacing:1px;margin:18px 0 22px;}
    .cert-body{font-size:14px;line-height:1.9;text-align:justify;}
    .cert-footer-grid{display:flex;justify-content:space-between;align-items:flex-end;margin-top:46px;}
    .cert-control{font-size:11px;color:#64748b;}
    .cert-sig{text-align:center;min-width:200px;}
    .cert-sig-line{border-top:1.5px solid #0f172a;padding-top:6px;font-size:13.5px;font-weight:700;}
    .cert-sig span{font-size:11.5px;color:#64748b;}
  </style></head><body>${preview.innerHTML}</body></html>`);
  w.document.close();
  w.focus();
  w.print();
}

// ==================== BLOTTER ====================
function renderBlotters() {
  setText('blotterCountPending', state.blotters.filter(b => b.status === 'Pending').length);
  setText('blotterCountOngoing', state.blotters.filter(b => b.status === 'Ongoing').length);
  setText('blotterCountResolved', state.blotters.filter(b => b.status === 'Resolved').length);
  setText('blotterCountEndorsed', state.blotters.filter(b => b.status === 'Endorsed to Police').length);

  const q = (document.getElementById('blotterSearch')?.value || '').trim().toLowerCase();
  const status = document.getElementById('blotterStatusFilter')?.value || '';

  const filtered = state.blotters.filter(b => {
    const matchQ = !q || b.blotter_code.toLowerCase().includes(q) || b.complainant.toLowerCase().includes(q) || b.respondent.toLowerCase().includes(q) || b.incident_type.toLowerCase().includes(q);
    const matchS = !status || b.status === status;
    return matchQ && matchS;
  });

  const sortedBlotters = sortRowsByConfig(filtered, state.sort.blotters, {
    blotter_code: b => b.blotter_code,
    complainant: b => b.complainant,
    respondent: b => b.respondent,
    incident_type: b => b.incident_type,
    filing_source: b => b.filing_source,
    date_filed: b => b.date_filed,
    status: b => b.status
  });
  syncSortHeaderIndicators(document.getElementById('blotterTableBody')?.closest('table'), state.sort.blotters);

  setHtml('blotterTableBody', sortedBlotters.length
    ? sortedBlotters.map(b => `<tr>
        <td><b>${esc(b.blotter_code)}</b></td>
        <td>${esc(b.complainant)}</td>
        <td>${esc(b.respondent)}</td>
        <td>${esc(b.incident_type)}</td>
        <td><span class="badge ${b.filing_source === 'Citizen Portal' ? 'gold' : 'neutral'}">${esc(b.filing_source)}</span></td>
        <td>${esc(b.date_filed)}</td>
        <td><span class="badge ${badgeClass(b.status)}">${esc(b.status)}</span></td>
        <td>
          <div class="act-btns">
            <button type="button" class="icon-btn" data-blt-view="${esc(b.blotter_code)}" title="Inspect Case"><i data-lucide="eye"></i></button>
            <button type="button" class="icon-btn approve" data-blt-edit="${esc(b.blotter_code)}" title="Update Status & Notes"><i data-lucide="pencil"></i></button>
          </div>
        </td>
      </tr>`).join('')
    : '<tr><td colspan="8" style="text-align:center;color:var(--slate-400);padding:24px;">No blotter records match your filters.</td></tr>');

  setText('blotterRangeLabel', `Showing ${filtered.length} blotter case(s)`);
  if (window.lucide) lucide.createIcons();
}

// ==================== ANNOUNCEMENTS ====================
function renderAnnouncements() {
  const listEl = document.getElementById('adminAnnouncementsList');
  if (!listEl) return;

  listEl.innerHTML = state.announcements.length
    ? state.announcements.map(a => `<div class="list-row" style="align-items:flex-start;">
        <div>
          <b>${esc(a.title)}</b> <span class="badge info">${esc(a.category)}</span> ${Number(a.is_pinned) ? '<span class="badge gold">Pinned</span>' : ''}
          <p style="font-size:12.5px;color:var(--slate-600);margin-top:4px;">${esc(a.content)}</p>
          <span style="font-size:11px;color:var(--slate-400);">Posted by ${esc(a.posted_by)}</span>
        </div>
        <button type="button" class="icon-btn reject" data-ann-del="${a.id}" title="Delete Advisory"><i data-lucide="trash-2"></i></button>
      </div>`).join('')
    : '<p style="color:var(--slate-400);font-size:13px;">No announcements published yet.</p>';
  if (window.lucide) lucide.createIcons();
}

// ==================== REPORTS ====================
function renderReports() {
  const activeRes = state.residents.filter(r => r.status === 'Active');
  const households = new Set(activeRes.map(r => r.household_no)).size;
  const certs = state.certificates.filter(c => !['Draft', 'Rejected'].includes(c.status));
  const activeBlotters = state.blotters.filter(b => b.status !== 'Resolved');

  if (document.getElementById('page-reports')?.classList.contains('active')) {
    animateKpiNumber('rpTotalRes', activeRes.length);
    animateKpiNumber('rpTotalHH', households);
    animateKpiNumber('rpCerts', certs.length);
    animateKpiNumber('rpCases', activeBlotters.length);
  } else {
    setText('rpTotalRes', activeRes.length.toLocaleString());
    setText('rpTotalHH', households.toLocaleString());
    setText('rpCerts', certs.length.toLocaleString());
    setText('rpCases', activeBlotters.length.toLocaleString());
  }

  const male = activeRes.filter(r => r.gender === 'Male').length;
  const female = activeRes.filter(r => r.gender === 'Female').length;
  const pct = n => activeRes.length ? ((n / activeRes.length) * 100).toFixed(1) : '0.0';
  setHtml('rpGender', `Male Citizens: <b>${male}</b> (${pct(male)}%)<br>Female Citizens: <b>${female}</b> (${pct(female)}%)`);

  const resolved = state.blotters.filter(b => b.status === 'Resolved').length;
  const endorsed = state.blotters.filter(b => b.status === 'Endorsed to Police').length;
  setHtml('rpBlotter', `Total Cases Logged: <b>${state.blotters.length}</b><br>Resolved: <b>${resolved}</b> &middot; Active: <b>${activeBlotters.length}</b> &middot; PNP Endorsed: <b>${endorsed}</b>`);

  const puroks = ['Purok 1', 'Purok 2', 'Purok 3', 'Purok 4'];
  setHtml('rpHouseholds', puroks.map(p => {
    const cnt = new Set(activeRes.filter(r => r.purok === p).map(r => r.household_no)).size;
    return `${p}: <b>${cnt}</b> Household${cnt === 1 ? '' : 's'}`;
  }).join('<br>'));

  const ages = [0, 0, 0, 0, 0];
  const now = new Date();
  activeRes.forEach(r => {
    if (!r.dob) return;
    const age = Math.floor((now - new Date(r.dob + 'T00:00:00')) / 31557600000);
    if (!isNaN(age) && age >= 0) {
      ages[age <= 14 ? 0 : age <= 24 ? 1 : age <= 44 ? 2 : age <= 64 ? 3 : 4]++;
    }
  });
  const ageCtx = document.getElementById('ageChart');
  if (ageCtx && window.Chart) {
    if (state.charts.age) state.charts.age.destroy();
    state.charts.age = new Chart(ageCtx, {
      type: 'bar',
      data: {
        labels: ['0–14 (Youth)', '15–24 (Young Adult)', '25–44 (Adult)', '45–64 (Middle Age)', '65+ (Senior)'],
        datasets: [{ label: 'Citizens', data: ages, backgroundColor: '#1e3a8a', borderRadius: 6 }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animations: {
          x: { duration: 0 },
          width: { duration: 0 },
          y: {
            duration: 650,
            easing: 'easeOutQuart',
            from: (c) => c.chart.scales.y.getPixelForValue(0)
          }
        },
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
      }
    });
  }

  const certTypes = ['Barangay Clearance', 'Certificate of Residency', 'Certificate of Indigency', 'Business Clearance', 'Certificate of Good Moral Character', 'Certificate of No Objection'];
  const certCounts = certTypes.map(t => state.certificates.filter(c => c.cert_type === t).length);
  const certCtx = document.getElementById('certTypeChart');
  if (certCtx && window.Chart) {
    if (state.charts.cert) state.charts.cert.destroy();
    state.charts.cert = new Chart(certCtx, {
      type: 'doughnut',
      data: {
        labels: certTypes,
        datasets: [{ data: certCounts, backgroundColor: ['#1e3a8a', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899'] }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { boxWidth: 12, font: { size: 11 } } } } }
    });
  }
}

// ==================== USERS & LOGS ====================
function renderUsers() {
  const q = (document.getElementById('userSearch')?.value || '').trim().toLowerCase();
  const role = document.getElementById('userRoleFilter')?.value || '';
  const filtered = state.users.filter(u => {
    const matchQ = !q || u.full_name.toLowerCase().includes(q) || u.username.toLowerCase().includes(q) || u.user_code.toLowerCase().includes(q);
    const matchR = !role || u.role === role;
    return matchQ && matchR;
  });

  const sortedUsers = sortRowsByConfig(filtered, state.sort.users, {
    user_code: u => u.user_code,
    full_name: u => u.full_name,
    username: u => u.username,
    position: u => u.position,
    role: u => u.role,
    status: u => u.status,
    last_login: u => u.last_login || ''
  });
  syncSortHeaderIndicators(document.getElementById('usersTableBody')?.closest('table'), state.sort.users);

  setHtml('usersTableBody', sortedUsers.map(u => `<tr>
    <td><b>${esc(u.user_code)}</b></td>
    <td>${esc(u.full_name)}</td>
    <td><code>${esc(u.username)}</code></td>
    <td>${esc(u.position)}</td>
    <td><span class="badge ${u.role === 'Administrator' || u.role === 'Punong Barangay' ? 'gold' : 'info'}">${esc(u.role)}</span></td>
    <td><span class="badge ${badgeClass(u.status)}">${esc(u.status)}</span></td>
    <td>${esc(u.last_login)}</td>
    <td>
      ${state.currentUser && state.currentUser.role === 'Administrator' && u.user_code !== state.currentUser.user_code
        ? `<button type="button" class="icon-btn reject" data-user-del="${esc(u.user_code)}" title="Delete Account"><i data-lucide="trash-2"></i></button>`
        : '<span style="font-size:11.5px;color:var(--slate-400);">Protected</span>'}
    </td>
  </tr>`).join(''));
  if (window.lucide) lucide.createIcons();
}

function renderLogs() {
  const sortedLogs = sortRowsByConfig(state.logs, state.sort.logs, {
    created_at: l => l.created_at || '',
    actor_name: l => l.actor_name || '',
    actor_role: l => l.actor_role || '',
    title: l => `${l.title || ''} ${l.detail || ''}`,
    module: l => l.module || ''
  });
  syncSortHeaderIndicators(document.getElementById('logsTableBody')?.closest('table'), state.sort.logs);

  setHtml('logsTableBody', sortedLogs.map(l => `<tr>
    <td style="white-space:nowrap;color:var(--slate-500);">${esc(l.created_at)}</td>
    <td><b>${esc(l.actor_name)}</b></td>
    <td><span class="badge ${l.actor_role === 'Citizen' ? 'gold' : 'neutral'}">${esc(l.actor_role)}</span></td>
    <td>${esc(l.title)}${l.detail ? ' — <span style="color:var(--slate-500);">' + esc(l.detail) + '</span>' : ''}</td>
    <td><span class="badge info">${esc(l.module)}</span></td>
  </tr>`).join(''));
}

// ==================== EVENT LISTENERS ====================
document.addEventListener('DOMContentLoaded', () => {
  const V = window.FormValidator || {
    rules: {
      firstName: () => '',
      middleInitial: () => '',
      lastName: () => '',
      dob: () => '',
      textRange: () => '',
      phMobile: () => '',
      email: () => '',
      householdDigits: () => '',
      intRange: () => '',
      username: () => '',
      pin: () => ''
    },
    bindField: () => {},
    validateAll: () => true,
    setFieldState: () => {},
    clearFieldState: () => {},
    normalizeSpaces: v => String(v ?? '').trim().replace(/\s+/g, ' '),
    formatMiddleInitial: v => String(v ?? '').trim().toUpperCase(),
    extractPh10Digits: v => String(v ?? '').replace(/\D/g, '').replace(/^63/, '').replace(/^0/, '').slice(0, 10),
    formatPhMobile: v => String(v ?? '').trim(),
    stripDigitsAndBadNameChars: v => String(v ?? ''),
    sanitizeMiddleInitial: v => String(v ?? '')
  };

  bootstrapAdmin(true);
  bindQuickSearchShortcut();

    document.addEventListener('click', (e) => {
    const th = e.target.closest('thead th[data-sort-key]');
    if (!th) return;
    const table = th.closest('table');
    const tbodyId = table?.querySelector('tbody')?.id || '';
    const sortKey = th.dataset.sortKey;

    if (tbodyId === 'residentsTableBody') toggleTableSort('residents', sortKey, renderResidents);
    else if (tbodyId === 'householdsTableBody') toggleTableSort('households', sortKey, renderHouseholds);
    else if (tbodyId === 'certRequestsTableBody') toggleTableSort('certificates', sortKey, renderCertificates);
    else if (tbodyId === 'blotterTableBody') toggleTableSort('blotters', sortKey, renderBlotters);
    else if (tbodyId === 'usersTableBody') toggleTableSort('users', sortKey, renderUsers);
    else if (tbodyId === 'logsTableBody') toggleTableSort('logs', sortKey, renderLogs);
  });

  onId('adminMobileMenu', 'click', () => {
    document.getElementById('adminSidebar')?.classList.toggle('open');
  });

  onId('syncRefreshBtn', 'click', () => bootstrapAdmin(false));

  onId('notifBellBtn', 'click', (e) => {
    e.stopPropagation();
    document.getElementById('notifDrawer')?.classList.toggle('show');
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('#notifDrawer') && !e.target.closest('#notifBellBtn')) {
      document.getElementById('notifDrawer')?.classList.remove('show');
    }
  });

  onId('notifDrawerList', 'click', (e) => {
    const certItem = e.target.closest('[data-jump-cert]');
    if (certItem) {
      const el = document.getElementById('crSearch');
      if (el) el.value = certItem.dataset.jumpCert;
      renderCertificates();
      showPage('certificates');
    }
    const bltItem = e.target.closest('[data-jump-blt]');
    if (bltItem) {
      const el = document.getElementById('blotterSearch');
      if (el) el.value = bltItem.dataset.jumpBlt;
      renderBlotters();
      showPage('blotter');
    }
  });

  onId('globalQuickSearch', 'keydown', (e) => {
    if (e.key !== 'Enter') return;
    const val = e.target.value.trim();
    if (!val) return;
    if (/^CR-/i.test(val) || /^BSI-/i.test(val)) {
      const el = document.getElementById('crSearch');
      if (el) el.value = val;
      renderCertificates();
      showPage('certificates');
    } else if (/^BLT-/i.test(val)) {
      const el = document.getElementById('blotterSearch');
      if (el) el.value = val;
      renderBlotters();
      showPage('blotter');
    } else {
      const el = document.getElementById('residentSearch');
      if (el) el.value = val;
      renderResidents();
      showPage('residents');
    }
  });

  document.querySelectorAll('[data-page]').forEach(el => {
    onEl(el, 'click', () => showPage(el.dataset.page));
  });

  document.querySelectorAll('#page-dashboard .kpi-card.clickable').forEach(card => {
    onEl(card, 'click', () => {
      const go = card.dataset.go;
      if (go === 'certificates-approved') {
        const el = document.getElementById('crStatusFilter');
        if (el) el.value = 'Approved';
        renderCertificates();
        showPage('certificates');
      } else {
        showPage(go);
      }
    });
  });

  onId('reviewPortalQueueBtn', 'click', () => {
    const sEl = document.getElementById('crSourceFilter');
    const stEl = document.getElementById('crStatusFilter');
    if (sEl) sEl.value = 'Citizen Portal';
    if (stEl) stEl.value = 'Pending';
    renderCertificates();
    showPage('certificates');
  });

  onId('dashViewPendingBtn', 'click', () => {
    const stEl = document.getElementById('crStatusFilter');
    if (stEl) stEl.value = 'Pending';
    renderCertificates();
    showPage('certificates');
  });

  onId('dashQuickAddRes', 'click', () => openResidentForm(null));

  onId('dashCertBody', 'click', async (e) => {
    const appBtn = e.target.closest('[data-quick-approve]');
    if (appBtn) {
      const code = appBtn.dataset.quickApprove;
      const res = await apiPost('update_certificate_status', {
        request_code: code,
        status: 'Approved',
        admin_remarks: 'Approved by Secretariat. Ready for claiming at Barangay Hall Window 1.'
      });
      if (res.ok) {
        toast(`${code} approved! Citizen Portal updated.`);
        bootstrapAdmin(true);
      }
    }
    const prevBtn = e.target.closest('[data-open-cert]');
    if (prevBtn) {
      const c = state.certificates.find(x => x.request_code === prevBtn.dataset.openCert);
      if (c) {
        const r = state.residents.find(x => x.resident_code === c.resident_code);
        loadResidentIntoGenerator(r, c.cert_type, c.purpose, c.control_no || c.request_code, c.resident_name || '', c.valid_until || '2026-12-31');
      }
    }
  });

  const debouncedResidentFilter = debounce(() => {
    state.resPage = 1;
    renderResidents();
  }, 150);

  onId('residentSearch', 'input', debouncedResidentFilter);
  ['purokFilter', 'statusFilter'].forEach(id => {
    onId(id, 'input', () => { state.resPage = 1; renderResidents(); });
  });

  onId('clearFiltersBtn', 'click', () => {
    const rEl = document.getElementById('residentSearch');
    const pEl = document.getElementById('purokFilter');
    const sEl = document.getElementById('statusFilter');
    if (rEl) rEl.value = '';
    if (pEl) pEl.value = '';
    if (sEl) sEl.value = '';
    state.resPage = 1;
    renderResidents();
  });

  onId('residentsPgBtns', 'click', (e) => {
    const btn = e.target.closest('[data-res-pg]');
    if (btn && !btn.disabled) {
      state.resPage = parseInt(btn.dataset.resPg, 10);
      renderResidents();
    }
  });

  onId('addResidentBtn', 'click', () => openResidentForm(null));

  function openNewHouseholdForm() {
    openResidentForm(null);
    const hhEl = document.getElementById('reHouseholdNum');
    const headEl = document.getElementById('reHouseholdHead');
    if (hhEl) hhEl.value = '';
    if (headEl) headEl.checked = true;
    setText('rePageTitle', 'Register New Household & Head');
    setText('reResidentIdLabel', 'Enter a new 5-digit Household No. — this citizen will be set as Head.');
  }

  onId('newHouseholdBtn', 'click', openNewHouseholdForm);
  onId('hhNewHouseholdBtn', 'click', openNewHouseholdForm);

  onId('residentsTableBody', 'click', (e) => {
    const viewBtn = e.target.closest('[data-res-view]');
    if (viewBtn) openResidentProfile(viewBtn.dataset.resView);
    const editBtn = e.target.closest('[data-res-edit]');
    if (editBtn) {
      const r = state.residents.find(x => x.resident_code === editBtn.dataset.resEdit);
      if (r) openResidentForm(r);
    }
    const printBtn = e.target.closest('[data-res-print]');
    if (printBtn) {
      const r = state.residents.find(x => x.resident_code === printBtn.dataset.resPrint);
      if (r) printResidentRecord(r);
    }
  });

  onId('rpvChangeAvatarBtn', 'click', () => {
    if (!state.viewingResidentCode) return;
    document.getElementById('rpvAvatarInput')?.click();
  });

  onId('rpvAvatarInput', 'change', async (e) => {
    const input = e.target;
    const file = input?.files?.[0];
    if (!file || !state.viewingResidentCode) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      toast('Please choose a JPG, PNG, or WEBP image.');
      input.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast('Profile photo must be 2 MB or smaller.');
      input.value = '';
      return;
    }

    const fd = new FormData();
    fd.append('resident_code', state.viewingResidentCode);
    fd.append('avatar', file);

    try {
      const resp = await fetch('api/admin.php?action=upload_resident_avatar', {
        method: 'POST',
        body: fd
      });
      if (resp.status === 401) {
        window.location.href = 'index.html';
        return;
      }
      const res = await resp.json();
      if (!res.ok) {
        toast(res.error || 'Failed to upload profile photo.');
        input.value = '';
        return;
      }
      toast('Resident profile photo updated!');
      input.value = '';
      await bootstrapAdmin(true);
      await openResidentProfile(state.viewingResidentCode);
    } catch (err) {
      toast('Error uploading profile photo.');
      input.value = '';
    }
  });

  onId('rpvBackBtn', 'click', () => showPage('residents'));
  onId('rpvEditBtn', 'click', () => {
    const r = state.residents.find(x => x.resident_code === state.viewingResidentCode);
    if (r) openResidentForm(r);
  });
  onId('rpvPrintBtn', 'click', () => {
    const r = state.residents.find(x => x.resident_code === state.viewingResidentCode);
    if (r) printResidentRecord(r);
  });
  onId('rpvIssueCertBtn', 'click', () => {
    const r = state.residents.find(x => x.resident_code === state.viewingResidentCode);
    if (r) loadResidentIntoGenerator(r);
  });
  onId('rpvArchiveBtn', 'click', async () => {
    const r = state.residents.find(x => x.resident_code === state.viewingResidentCode);
    if (!r) return;
    const nextStatus = r.status === 'Active' ? 'Moved Out' : 'Active';
    await updateResidentStatus(r.resident_code, nextStatus);
  });

  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-res-status]');
    if (!btn) return;
    const code = btn.dataset.resCode || state.viewingResidentCode || '';
    const status = btn.dataset.resStatus;
    if (!code || !status) return;

    let remarks = '';
    if (status === 'Planning to Move Out') {
      const entered = window.prompt(
        `Optional move-out date or note for ${code} (e.g., "Moving in Jan 2027"):`,
        ''
      );
      if (entered === null) return;
      remarks = entered.trim();
    } else if (status === 'Archived') {
      const confirmed = window.confirm(`Archive resident record ${code}?`);
      if (!confirmed) return;
    }

    await updateResidentStatus(code, status, remarks);
  });

  const reFirstEl = document.getElementById('reFirstName');
  const reMiEl = document.getElementById('reMiddleInitial');
  const reLastEl = document.getElementById('reLastName');
  const reDobEl = document.getElementById('reDOB');
  const reOccEl = document.getElementById('reOccupation');
  const reCitEl = document.getElementById('reCitizenship');
  const reContactEl = document.getElementById('reContact');
  const reEmailEl = document.getElementById('reEmail');
  const reHhEl = document.getElementById('reHouseholdNum');
  const reMembersEl = document.getElementById('reHouseholdMembers');

  if (reDobEl) reDobEl.max = new Date().toISOString().split('T')[0];

  V.bindField(reFirstEl, (v) => V.rules.firstName(v, true), { filterFn: V.stripDigitsAndBadNameChars, formatOnBlurFn: V.normalizeSpaces });
  V.bindField(reMiEl, (v) => V.rules.middleInitial(v), { filterFn: V.sanitizeMiddleInitial, formatOnBlurFn: V.formatMiddleInitial });
  V.bindField(reLastEl, (v) => V.rules.lastName(v, true), { filterFn: V.stripDigitsAndBadNameChars, formatOnBlurFn: V.normalizeSpaces });
  V.bindField(reDobEl, (v) => V.rules.dob(v, false));
  V.bindField(reOccEl, (v) => V.rules.textRange(v, 'Occupation', { required: false, min: 2, max: 100, noDigits: true }), { filterFn: V.stripDigitsAndBadNameChars, formatOnBlurFn: V.normalizeSpaces });
  V.bindField(reCitEl, (v) => V.rules.textRange(v, 'Citizenship', { required: true, min: 2, max: 60, noDigits: true }), { filterFn: V.stripDigitsAndBadNameChars, formatOnBlurFn: V.normalizeSpaces });
  if (reContactEl) {
    reContactEl.value = V.extractPh10Digits(reContactEl.value);
    reContactEl.maxLength = 16;
  }
  V.bindField(reContactEl, (v) => V.rules.phMobile(v, false), { filterFn: V.extractPh10Digits, formatOnBlurFn: V.extractPh10Digits });
  V.bindField(reEmailEl, (v) => V.rules.email(v, false), { formatOnBlurFn: (v) => String(v ?? '').trim().toLowerCase() });
  V.bindField(reHhEl, (v) => V.rules.householdDigits(v, true), { filterFn: (val) => String(val ?? '').replace(/\D/g, '').slice(0, 5) });
  onEl(reHhEl, 'input', () => {
  const digits = String(reHhEl?.value || '').replace(/\D/g, '').slice(0, 5);
  const hintEl = document.getElementById('reHouseholdHint');
  const headEl = document.getElementById('reHouseholdHead');
  if (!hintEl || digits.length < 5) return;
  const hhCode = 'HH-' + digits;
  const existing = state.residents.filter(r => r.household_no === hhCode);
  if (existing.length === 0) {
    hintEl.textContent = `New household (${hhCode}) will be created and this citizen will be set as Head.`;
    if (headEl && !state.editingResidentCode) headEl.checked = true;
  } else {
    const head = existing.find(r => Number(r.is_household_head) === 1);
    hintEl.textContent = `Existing ${hhCode} (${existing.length} member${existing.length === 1 ? '' : 's'}${head ? `, Head: ${head.full_name}` : ''}).`;
  }
});
  V.bindField(reMembersEl, (v) => V.rules.intRange(v, 'Household members count', 1, 25));

  onId('reCancelBtn', 'click', () => showPage('residents'));
  onId('reSaveBtn', 'click', async () => {
    const valid = V.validateAll([
      [reFirstEl, (v) => V.rules.firstName(v, true)],
      [reMiEl, (v) => V.rules.middleInitial(v)],
      [reLastEl, (v) => V.rules.lastName(v, true)],
      [reDobEl, (v) => V.rules.dob(v, false)],
      [reOccEl, (v) => V.rules.textRange(v, 'Occupation', { required: false, min: 2, max: 100, noDigits: true })],
      [reCitEl, (v) => V.rules.textRange(v, 'Citizenship', { required: true, min: 2, max: 60, noDigits: true })],
      [reContactEl, (v) => V.rules.phMobile(v, false)],
      [reEmailEl, (v) => V.rules.email(v, false)],
      [reHhEl, (v) => V.rules.householdDigits(v, true)],
      [reMembersEl, (v) => V.rules.intRange(v, 'Household members count', 1, 25)]
    ]);
    if (!valid) {
      toast('Please correct the highlighted fields before saving.');
      return;
    }
    const payload = {
      resident_code: state.editingResidentCode || '',
      first_name: V.normalizeSpaces(reFirstEl?.value),
      middle_initial: V.formatMiddleInitial(reMiEl?.value),
      last_name: V.normalizeSpaces(reLastEl?.value),
      dob: reDobEl?.value || '',
      gender: document.getElementById('reGender')?.value || 'Male',
      civil_status: document.getElementById('reCivilStatus')?.value || 'Single',
      occupation: V.normalizeSpaces(reOccEl?.value),
      citizenship: V.normalizeSpaces(reCitEl?.value) || 'Filipino',
      is_voter: document.getElementById('reVoterStatus')?.checked ? 1 : 0,
      contact: V.formatPhMobile(reContactEl?.value),
      email: (reEmailEl?.value || '').trim().toLowerCase(),
      household_num: (reHhEl?.value || '').trim(),
      purok: document.getElementById('reAddress')?.value || 'Purok 1',
      is_household_head: document.getElementById('reHouseholdHead')?.checked ? 1 : 0,
      household_members: parseInt(reMembersEl?.value || '1', 10)
    };
    const res = await apiPost('save_resident', payload);
    if (!res.ok) {
      toast(res.error || 'Failed to save resident.');
      return;
    }
    toast('Resident record saved to MySQL database!');
    await bootstrapAdmin(true);
    openResidentProfile(res.resident_code);
  });

  onId('exportDataBtn', 'click', () => {
    exportRowsToCsv(
      'barangay-sampaloc-citizens.csv',
      ['Resident ID', 'Full Name', 'Household No', 'Purok', 'Gender', 'Civil Status', 'Contact', 'Status'],
      state.residents.map(r => [r.resident_code, r.full_name, r.household_no, r.purok, r.gender, r.civil_status, r.contact, r.status])
    );
  });

  const debouncedHouseholdFilter = debounce(() => {
    state.hhPage = 1;
    renderHouseholds();
  }, 150);

  onId('hhSearch', 'input', debouncedHouseholdFilter);
  onId('hhPurokFilter', 'input', () => {
    state.hhPage = 1;
    renderHouseholds();
  });

  onId('householdsPgBtns', 'click', (e) => {
    const btn = e.target.closest('[data-hh-pg]');
    if (btn && !btn.disabled) {
      state.hhPage = parseInt(btn.dataset.hhPg, 10);
      renderHouseholds();
    }
  });

  onId('householdsTableBody', 'click', (e) => {
    const btn = e.target.closest('[data-hh-inspect]');
    if (!btn) return;
    const hh = btn.dataset.hhInspect;
    const members = state.residents.filter(r => r.household_no === hh);
    const listHtml = members.map(m => `<div class="list-row">
      <div><b>${esc(m.full_name)}</b> ${Number(m.is_household_head) ? '<span class="badge gold">Head</span>' : ''}<div style="font-size:11.5px;color:var(--slate-500);">${esc(m.resident_code)} &middot; ${esc(m.gender)} &middot; ${esc(m.civil_status)}</div></div>
      <span class="badge ${badgeClass(m.status)}">${esc(m.status)}</span>
    </div>`).join('');
    const ov = openModal(`<h3>Household ${esc(hh)} (${members.length} Members)</h3>${listHtml}<div class="app-modal-actions"><button type="button" class="btn btn-navy" id="closeHhModal">Close</button></div>`);
    ov.querySelector('#closeHhModal')?.addEventListener('click', () => ov.remove());
  });

  ['crSearch', 'crSourceFilter', 'crTypeFilter', 'crStatusFilter'].forEach(id => {
    onId(id, 'input', () => { state.certPage = 1; renderCertificates(); });
  });

  onId('certRequestsPgBtns', 'click', (e) => {
    const btn = e.target.closest('[data-cert-pg]');
    if (btn && !btn.disabled) {
      state.certPage = parseInt(btn.dataset.certPg, 10);
      renderCertificates();
    }
  });

onId('newCertRequestBtn', 'click', () => loadResidentIntoGenerator(null));

  onId('certSelectAll', 'change', (e) => {
    const checked = e.target.checked;
    document.querySelectorAll('.cert-row-chk').forEach(cb => {
      cb.checked = checked;
      if (checked) state.selectedCertCodes.add(cb.value);
      else state.selectedCertCodes.delete(cb.value);
    });
    updateCertBulkBar();
  });

  onId('certClearSelBtn', 'click', () => {
    state.selectedCertCodes.clear();
    document.querySelectorAll('.cert-row-chk').forEach(cb => { cb.checked = false; });
    updateCertBulkBar();
  });

  onId('certBulkDeleteBtn', 'click', () => {
    const codes = Array.from(state.selectedCertCodes);
    if (!codes.length) return;
    const ov = openModal(`
      <h3>Mass Delete Certificates</h3>
      <p class="msg">Are you sure you want to permanently delete <b>${codes.length}</b> selected certificate request(s)? This action cannot be undone.</p>
      <div class="app-modal-actions">
        <button type="button" class="btn btn-outline" id="bulkDelCancel">Cancel</button>
        <button type="button" class="btn" id="bulkDelConfirm" style="background:#dc2626;color:#fff;border:none;">Delete ${codes.length} Record(s)</button>
      </div>
    `);
    ov.querySelector('#bulkDelCancel')?.addEventListener('click', () => ov.remove());
    ov.querySelector('#bulkDelConfirm')?.addEventListener('click', async () => {
      const res = await apiPost('bulk_delete_certificates', { request_codes: codes });
      if (!res.ok) {
        toast(res.error || 'Failed to delete selected certificates.');
        return;
      }
      ov.remove();
      state.selectedCertCodes.clear();
      toast(`Deleted ${res.deleted_count} certificate(s).`);
      bootstrapAdmin(true);
    });
  });

  onId('certRequestsTableBody', 'change', (e) => {
    const cb = e.target.closest('.cert-row-chk');
    if (!cb) return;
    if (cb.checked) state.selectedCertCodes.add(cb.value);
    else state.selectedCertCodes.delete(cb.value);
    updateCertBulkBar();
  });

  onId('certRequestsTableBody', 'click', async (e) => {
    const prevBtn = e.target.closest('[data-cert-preview]');
    if (prevBtn) {
      const c = state.certificates.find(x => x.request_code === prevBtn.dataset.certPreview);
      if (c) {
        const r = state.residents.find(x => x.resident_code === c.resident_code);
        loadResidentIntoGenerator(r, c.cert_type, c.purpose, c.control_no || c.request_code, c.resident_name || '', c.valid_until || '2026-12-31');
      }
    }

    const procBtn = e.target.closest('[data-cert-process]');
    if (procBtn) {
      const code = procBtn.dataset.certProcess;
      const c = state.certificates.find(x => x.request_code === code);
      if (!c) return;
      const ov = openModal(`
        <h3>Process Certificate ${esc(c.request_code)}</h3>
        <p class="msg">Applicant: <b>${esc(c.resident_name)}</b> (${esc(c.request_source)})
Document: <b>${esc(c.cert_type)}</b>
Purpose: ${esc(c.purpose)}</p>
        <div class="field">
          <label>New Status</label>
          <select id="procCertStatus">
            <option value="Approved" ${c.status === 'Pending' ? 'selected' : ''}>Approved</option>
            <option value="Ready for Pickup">Ready for Pickup</option>
            <option value="Released">Released / Claimed</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
        <div class="field">
          <label>Secretariat Remarks (visible to Citizen in Portal)</label>
          <input id="procCertRemarks" value="${esc(c.admin_remarks || 'Approved. Please bring 1 valid ID to Barangay Hall Window 1.')}">
        </div>
        <div class="app-modal-actions">
          <button type="button" class="btn btn-outline" id="procCancel">Cancel</button>
          <button type="button" class="btn btn-navy" id="procSave">Update Status</button>
        </div>
      `);
      ov.querySelector('#procCancel')?.addEventListener('click', () => ov.remove());
      const procStEl = ov.querySelector('#procCertStatus');
      const procRmEl = ov.querySelector('#procCertRemarks');
      const valProcRm = (val) => V.rules.textRange(val, 'Secretariat remarks', {
        required: procStEl?.value === 'Rejected',
        min: 4,
        max: 255
      });
      V.bindField(procRmEl, valProcRm, { formatOnBlurFn: V.normalizeSpaces });
      onEl(procStEl, 'change', () => V.setFieldState(procRmEl, valProcRm(procRmEl?.value)));

      ov.querySelector('#procSave')?.addEventListener('click', async () => {
        if (!V.validateAll([[procRmEl, valProcRm]])) {
          toast('Please provide a valid remark before updating.');
          return;
        }
        const status = procStEl?.value || 'Approved';
        const admin_remarks = V.normalizeSpaces(procRmEl?.value);
        const res = await apiPost('update_certificate_status', { request_code: code, status, admin_remarks });
        if (!res.ok) { toast(res.error || 'Could not update certificate.'); return; }
        ov.remove();
        toast(`${code} updated to ${status}.`);
        bootstrapAdmin(true);
      });
    }

    const delBtn = e.target.closest('[data-cert-del]');
    if (delBtn) {
      const code = delBtn.dataset.certDel;
      const c = state.certificates.find(x => x.request_code === code);
      const ov = openModal(`
        <h3>Delete Certificate ${esc(code)}</h3>
        <p class="msg">Permanently delete <b>${esc(c?.cert_type || 'Certificate')}</b> for <b>${esc(c?.resident_name || code)}</b>? This cannot be undone.</p>
        <div class="app-modal-actions">
          <button type="button" class="btn btn-outline" id="singleDelCancel">Cancel</button>
          <button type="button" class="btn" id="singleDelConfirm" style="background:#dc2626;color:#fff;border:none;">Delete Permanently</button>
        </div>
      `);
      ov.querySelector('#singleDelCancel')?.addEventListener('click', () => ov.remove());
      ov.querySelector('#singleDelConfirm')?.addEventListener('click', async () => {
        const res = await apiPost('delete_certificate', { request_code: code });
        if (!res.ok) {
          toast(res.error || 'Could not delete certificate.');
          return;
        }
        ov.remove();
        state.selectedCertCodes.delete(code);
        toast(`Certificate ${code} deleted.`);
        bootstrapAdmin(true);
      });
    }
  });

  const cgName = document.getElementById('cgName');
  const cgSug = document.getElementById('cgSuggestions');
  onEl(cgName, 'input', () => {
    const q = (cgName.value || '').trim().toLowerCase();
    state.matchedResident = null;
    const addrEl = document.getElementById('cgAddress');
    const civEl = document.getElementById('cgCivil');
    const msgEl = document.getElementById('cgVerifyMsg');
    if (addrEl) addrEl.value = '';
    if (civEl) civEl.value = '';
    if (msgEl) msgEl.className = 'verify-msg';
    if (!q) {
      cgSug?.classList.remove('show');
      renderCertPreview();
      return;
    }
    const matches = state.residents.filter(r => r.full_name.toLowerCase().includes(q)).slice(0, 6);
    if (cgSug) {
      cgSug.innerHTML = matches.length
        ? matches.map(r => `<div class="ac-item" data-pick-res="${esc(r.resident_code)}"><b>${esc(r.full_name)}</b> <span style="color:var(--slate-500);">(${esc(r.resident_code)} · ${esc(r.purok)})</span></div>`).join('')
        : '<div class="ac-item" style="color:var(--slate-400);">No registered citizen match</div>';
      cgSug.classList.add('show');
    }
    renderCertPreview();
  });

  onEl(cgSug, 'click', (e) => {
    const item = e.target.closest('[data-pick-res]');
    if (!item) return;
    const r = state.residents.find(x => x.resident_code === item.dataset.pickRes);
    if (r) {
      loadResidentIntoGenerator(
        r,
        state.selectedCertType,
        document.getElementById('cgPurpose')?.value || 'Employment requirement',
        'BSI-2026-NEW',
        '',
        document.getElementById('cgValidUntil')?.value || '2026-12-31'
      );
    }
    cgSug.classList.remove('show');
  });

  document.querySelectorAll('#page-cert-generation .radio-opt').forEach(opt => {
    onEl(opt, 'click', () => {
      document.querySelectorAll('#page-cert-generation .radio-opt').forEach(o => o.classList.remove('sel'));
      opt.classList.add('sel');
      state.selectedCertType = opt.dataset.cert;
      renderCertPreview();
    });
  });

  ['cgPurpose', 'cgReleaseDate', 'cgValidUntil'].forEach(id => {
    onId(id, 'input', renderCertPreview);
    onId(id, 'change', renderCertPreview);
  });

  const cgPurposeEl = document.getElementById('cgPurpose');
  const cgValidUntilEl = document.getElementById('cgValidUntil');
  const cgReleaseDateEl = document.getElementById('cgReleaseDate');
  const cgCopiesEl = document.getElementById('cgCopies');

  const todayIso = new Date().toISOString().split('T')[0];
  const oneWeekAheadDate = new Date();
  oneWeekAheadDate.setDate(oneWeekAheadDate.getDate() + 7);
  const oneWeekAheadIso = oneWeekAheadDate.toISOString().split('T')[0];
  const maxValidDate = new Date();
  maxValidDate.setFullYear(maxValidDate.getFullYear() + 5);
  const maxValidIso = maxValidDate.toISOString().split('T')[0];

  if (cgValidUntilEl) {
    cgValidUntilEl.min = todayIso;
    cgValidUntilEl.max = maxValidIso;
    if (!cgValidUntilEl.value || cgValidUntilEl.value < todayIso) {
      cgValidUntilEl.value = todayIso > '2026-12-31' ? todayIso : '2026-12-31';
    }
  }

  const validateCgName = (v) => {
    if (state.matchedResident) return '';
    return V.rules.textRange(v, 'Resident name', { required: true, min: 2, max: 120, noDigits: true });
  };
  const validateCgPurpose = (v) => V.rules.textRange(v, 'Purpose', { required: true, min: 5, max: 200 });
  const validateCgReleaseDate = (v) => {
  const val = String(v ?? '').trim();
  if (!val) return 'Release Date is required.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return 'Please select a valid release date.';
  return '';
};
  const validateCgValidUntil = (v) => {
    const val = String(v ?? '').trim();
    if (!val) return 'Valid Until date is required.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return 'Please select a valid calendar date.';
    const parsed = new Date(val + 'T00:00:00');
    if (isNaN(parsed.getTime())) return 'Invalid calendar date.';
    if (val < todayIso) return 'Valid Until date cannot be in the past.';
    if (val > maxValidIso) return 'Valid Until date cannot exceed 5 years from today.';
    return '';
  };
  const validateCgCopies = (v) => V.rules.intRange(v, 'Copies', 1, 10);

  V.bindField(cgName, validateCgName, {
    filterFn: (val) => String(val ?? '').replace(/[^A-Za-zÀ-ÖØ-öø-ÿÑñ '.-]/g, '')
  });
  V.bindField(cgPurposeEl, validateCgPurpose, { formatOnBlurFn: V.normalizeSpaces });
  V.bindField(cgValidUntilEl, validateCgValidUntil);
  V.bindField(cgReleaseDateEl, validateCgReleaseDate);
  V.bindField(cgCopiesEl, validateCgCopies, {
    filterFn: (val) => String(val ?? '').replace(/\D/g, '').slice(0, 2)
  });

  function validateGeneratorForm() {
    const ok = V.validateAll([
      [cgName, validateCgName],
      [cgPurposeEl, validateCgPurpose],
      [cgValidUntilEl, validateCgValidUntil],
      [cgReleaseDateEl, validateCgReleaseDate],
      [cgCopiesEl, validateCgCopies]
    ]);
    if (!ok) {
      toast('Please correct the highlighted certificate fields.');
    }
    return ok;
  }

  async function submitGeneratorCert(status) {
    if (!validateGeneratorForm()) return;

    const rawName = V.normalizeSpaces(cgName?.value);
    const formattedValidUntil = formatCertDateDisplay((cgValidUntilEl?.value || '').trim());

    const res = await apiPost('create_certificate', {
      resident_code: state.matchedResident ? state.matchedResident.resident_code : '',
      name_override: state.matchedResident ? '' : rawName,
      cert_type: state.selectedCertType,
      purpose: V.normalizeSpaces(cgPurposeEl?.value),
      copies: parseInt(cgCopiesEl?.value || '1', 10),
      valid_until: formattedValidUntil,
      release_date: (document.getElementById('cgReleaseDate')?.value || '').trim() || oneWeekAheadIso,
      status
    });
    if (!res.ok) {
      toast(res.error || 'Could not generate certificate.');
      return;
    }
    toast(`Certificate ${res.request_code} (${res.control_no}) saved as ${status}!`);
    await bootstrapAdmin(true);
    showPage('certificates');
  }

  onId('cgGenerateBtn', 'click', () => submitGeneratorCert('Approved'));
  onId('cgSaveDraftBtn', 'click', () => submitGeneratorCert('Draft'));
  onId('cgPrintBtn', 'click', () => {
    if (!validateGeneratorForm()) return;
    printCertificateHTML();
  });

  ['blotterSearch', 'blotterStatusFilter'].forEach(id => {
    onId(id, 'input', renderBlotters);
  });

  onId('addBlotterBtn', 'click', () => {
    const ov = openModal(`
      <h3>Record Walk-In Blotter Case</h3>
      <div class="name-split-grid">
        <div class="field"><label>Complainant First Name *</label><input id="newBltFirst" maxlength="60" placeholder="Juan"></div>
        <div class="field"><label>M.I. (Opt.)</label><input id="newBltMi" maxlength="3" placeholder="D."></div>
        <div class="field"><label>Last Name *</label><input id="newBltLast" maxlength="60" placeholder="Dela Cruz"></div>
      </div>
      <div class="field"><label>Respondent (Opt.)</label><input id="newBltResp" maxlength="120" placeholder="Name or description"></div>
      <div class="field"><label>Incident Category *</label><input id="newBltType" maxlength="100" placeholder="e.g. Noise Complaint, Property Dispute"></div>
      <div class="field"><label>Location *</label><input id="newBltLoc" maxlength="150" value="Barangay Sampaloc I"></div>
      <div class="field"><label>Incident Narrative *</label><textarea id="newBltNarr" rows="3" maxlength="1500" placeholder="Describe what occurred (min 10 characters)..."></textarea></div>
      <div class="app-modal-actions">
        <button type="button" class="btn btn-outline" id="bltCancel">Cancel</button>
        <button type="button" class="btn btn-gold" id="bltSave">Record Case</button>
      </div>
    `);
    const fEl = ov.querySelector('#newBltFirst');
    const mEl = ov.querySelector('#newBltMi');
    const lEl = ov.querySelector('#newBltLast');
    const rEl = ov.querySelector('#newBltResp');
    const tEl = ov.querySelector('#newBltType');
    const locEl = ov.querySelector('#newBltLoc');
    const nEl = ov.querySelector('#newBltNarr');

    V.bindField(fEl, (v) => V.rules.firstName(v, true), { filterFn: V.stripDigitsAndBadNameChars, formatOnBlurFn: V.normalizeSpaces });
    V.bindField(mEl, (v) => V.rules.middleInitial(v), { filterFn: V.sanitizeMiddleInitial, formatOnBlurFn: V.formatMiddleInitial });
    V.bindField(lEl, (v) => V.rules.lastName(v, true), { filterFn: V.stripDigitsAndBadNameChars, formatOnBlurFn: V.normalizeSpaces });
    V.bindField(rEl, (v) => V.rules.textRange(v, 'Respondent', { required: false, min: 2, max: 120 }), { filterFn: V.stripDigitsAndBadNameChars, formatOnBlurFn: V.normalizeSpaces });
    V.bindField(tEl, (v) => V.rules.textRange(v, 'Incident category', { required: true, min: 3, max: 100 }), { formatOnBlurFn: V.normalizeSpaces });
    V.bindField(locEl, (v) => V.rules.textRange(v, 'Location', { required: true, min: 4, max: 150 }), { formatOnBlurFn: V.normalizeSpaces });
    V.bindField(nEl, (v) => V.rules.textRange(v, 'Incident narrative', { required: true, min: 10, max: 1500 }), { formatOnBlurFn: V.normalizeSpaces });

    ov.querySelector('#bltCancel')?.addEventListener('click', () => ov.remove());
    ov.querySelector('#bltSave')?.addEventListener('click', async () => {
      const valid = V.validateAll([
        [fEl, (v) => V.rules.firstName(v, true)],
        [mEl, (v) => V.rules.middleInitial(v)],
        [lEl, (v) => V.rules.lastName(v, true)],
        [rEl, (v) => V.rules.textRange(v, 'Respondent', { required: false, min: 2, max: 120 })],
        [tEl, (v) => V.rules.textRange(v, 'Incident category', { required: true, min: 3, max: 100 })],
        [locEl, (v) => V.rules.textRange(v, 'Location', { required: true, min: 4, max: 150 })],
        [nEl, (v) => V.rules.textRange(v, 'Incident narrative', { required: true, min: 10, max: 1500 })]
      ]);
      if (!valid) { toast('Please complete the highlighted blotter fields.'); return; }
      const res = await apiPost('save_blotter', {
        complainant_first: V.normalizeSpaces(fEl?.value),
        complainant_mi: V.formatMiddleInitial(mEl?.value),
        complainant_last: V.normalizeSpaces(lEl?.value),
        respondent: V.normalizeSpaces(rEl?.value),
        incident_type: V.normalizeSpaces(tEl?.value),
        incident_location: V.normalizeSpaces(locEl?.value),
        narrative: V.normalizeSpaces(nEl?.value)
      });
      if (!res.ok) { toast(res.error || 'Failed to record blotter.'); return; }
      ov.remove();
      toast(`Blotter case ${res.blotter_code} recorded.`);
      bootstrapAdmin(true);
    });
  });

  onId('blotterTableBody', 'click', (e) => {
    const viewBtn = e.target.closest('[data-blt-view]');
    if (viewBtn) {
      const b = state.blotters.find(x => x.blotter_code === viewBtn.dataset.bltView);
      if (!b) return;

      const isEndorsed = b.status === 'Endorsed to Police';
      const isResolved = b.status === 'Resolved';
      const notesBg = isEndorsed ? '#fef2f2' : (isResolved ? '#f0fdf4' : '#fffbeb');
      const notesBorder = isEndorsed ? '#fecaca' : (isResolved ? '#bbf7d0' : '#fde68a');
      const notesLabelColor = isEndorsed ? '#991b1b' : (isResolved ? '#166534' : '#92400e');

      const ov = openModal(`
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding-bottom:14px;border-bottom:1px solid #e2e8f0;margin-bottom:16px;">
          <div>
            <span style="display:block;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#64748b;margin-bottom:2px;">Katarungang Pambarangay Case File</span>
            <h3 style="margin:0;font-size:19px;">${esc(b.blotter_code)}</h3>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end;">
            <span class="badge ${b.filing_source === 'Citizen Portal' ? 'gold' : 'neutral'}">${esc(b.filing_source)}</span>
            <span class="badge ${badgeClass(b.status)}">${esc(b.status)}</span>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;">
          <div style="padding:10px 12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;">
            <span style="display:block;font-size:11px;font-weight:600;color:#64748b;text-transform:uppercase;">Complainant</span>
            <b style="font-size:13.5px;color:#0f172a;">${esc(b.complainant)}</b>
          </div>
          <div style="padding:10px 12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;">
            <span style="display:block;font-size:11px;font-weight:600;color:#64748b;text-transform:uppercase;">Respondent</span>
            <b style="font-size:13.5px;color:#0f172a;">${esc(b.respondent)}</b>
          </div>
          <div style="padding:10px 12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;">
            <span style="display:block;font-size:11px;font-weight:600;color:#64748b;text-transform:uppercase;">Incident Category</span>
            <span style="font-size:13px;font-weight:600;color:#0f172a;">${esc(b.incident_type)}</span>
          </div>
          <div style="padding:10px 12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;">
            <span style="display:block;font-size:11px;font-weight:600;color:#64748b;text-transform:uppercase;">Date Filed &middot; Location</span>
            <span style="font-size:13px;font-weight:600;color:#0f172a;">${esc(b.date_filed)} &middot; ${esc(b.incident_location || 'Sampaloc I')}</span>
          </div>
        </div>

        <div style="padding:12px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:12px;">
          <span style="display:block;font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:#475569;margin-bottom:5px;">Incident Narrative</span>
          <p style="margin:0;font-size:13.5px;line-height:1.6;color:#1e293b;white-space:pre-line;">${esc(b.narrative || 'No additional narrative recorded.')}</p>
        </div>

        <div style="padding:12px 14px;background:${notesBg};border:1px solid ${notesBorder};border-radius:10px;margin-bottom:18px;">
          <span style="display:block;font-size:11px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:${notesLabelColor};margin-bottom:5px;">Mediation / Action Notes</span>
          <p style="margin:0;font-size:13.5px;line-height:1.6;color:#0f172a;white-space:pre-line;">${esc(b.resolution_notes || 'Pending Lupon assignment.')}</p>
        </div>

        <div class="app-modal-actions" style="justify-content:space-between;">
          <button type="button" class="btn btn-outline btn-sm" id="printBltView"><i data-lucide="printer"></i> Print Extract</button>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-gold btn-sm" id="editFromBltView"><i data-lucide="pencil"></i> Update Status</button>
            <button type="button" class="btn btn-navy btn-sm" id="closeBltView">Close</button>
          </div>
        </div>
      `);
      if (window.lucide) lucide.createIcons();

      ov.querySelector('#closeBltView')?.addEventListener('click', () => ov.remove());
      ov.querySelector('#editFromBltView')?.addEventListener('click', () => {
        ov.remove();
        document.querySelector(`[data-blt-edit="${CSS.escape(b.blotter_code)}"]`)?.click();
      });
      ov.querySelector('#printBltView')?.addEventListener('click', () => {
        const w = window.open('', '_blank', 'width=640,height=760');
        if (!w) return;
        w.document.write(`<html><head><title>Blotter Extract — ${esc(b.blotter_code)}</title><style>
          body{font-family:Arial,sans-serif;padding:36px;color:#0f172a;line-height:1.6;}
          h2{color:#14532d;margin:0 0 4px;}
          .sub{font-size:12px;color:#64748b;margin-bottom:20px;border-bottom:2px solid #eab308;padding-bottom:10px;}
          table{width:100%;border-collapse:collapse;margin-bottom:18px;}
          td{padding:8px 6px;border-bottom:1px solid #e2e8f0;font-size:13px;}
          td:first-child{color:#64748b;width:32%;font-weight:600;}
          .box{padding:12px 14px;border:1px solid #cbd5e1;border-radius:6px;margin-bottom:14px;font-size:13px;}
        </style></head><body>
          <h2>Barangay Sampaloc I — Blotter Case Extract</h2>
          <div class="sub">Office of the Lupong Tagapamayapa &middot; City of Dasmariñas, Cavite</div>
          <table>
            <tr><td>Case Number</td><td><b>${esc(b.blotter_code)}</b></td></tr>
            <tr><td>Status</td><td><b>${esc(b.status)}</b> (${esc(b.filing_source)})</td></tr>
            <tr><td>Date Filed</td><td>${esc(b.date_filed)}</td></tr>
            <tr><td>Complainant</td><td>${esc(b.complainant)}</td></tr>
            <tr><td>Respondent</td><td>${esc(b.respondent)}</td></tr>
            <tr><td>Category</td><td>${esc(b.incident_type)}</td></tr>
            <tr><td>Location</td><td>${esc(b.incident_location || 'Sampaloc I')}</td></tr>
          </table>
          <div class="box"><b>Incident Narrative:</b><br>${esc(b.narrative || 'No additional narrative recorded.')}</div>
          <div class="box"><b>Mediation / Action Notes:</b><br>${esc(b.resolution_notes || 'Pending assignment.')}</div>
        </body></html>`);
        w.document.close();
        w.focus();
        w.print();
      });
    }

    const editBtn = e.target.closest('[data-blt-edit]');
    if (editBtn) {
      const b = state.blotters.find(x => x.blotter_code === editBtn.dataset.bltEdit);
      if (!b) return;
      const ov = openModal(`
        <h3>Update Blotter Case ${esc(b.blotter_code)}</h3>
        <div class="field">
          <label>Case Status *</label>
          <select id="updBltStatus">
            <option ${b.status === 'Pending' ? 'selected' : ''}>Pending</option>
            <option ${b.status === 'Ongoing' ? 'selected' : ''}>Ongoing</option>
            <option ${b.status === 'Resolved' ? 'selected' : ''}>Resolved</option>
            <option ${b.status === 'Endorsed to Police' ? 'selected' : ''}>Endorsed to Police</option>
          </select>
        </div>
        <div class="field">
          <label>Mediation / Resolution Notes (Required for Resolved / Endorsed)</label>
          <textarea id="updBltNotes" rows="3" maxlength="1000">${esc(b.resolution_notes || '')}</textarea>
        </div>
        <div class="app-modal-actions">
          <button type="button" class="btn btn-outline" id="updBltCancel">Cancel</button>
          <button type="button" class="btn btn-navy" id="updBltSave">Save Update</button>
        </div>
      `);
      const stEl = ov.querySelector('#updBltStatus');
      const ntEl = ov.querySelector('#updBltNotes');
      const validateNotes = (val) => {
        const needsNotes = ['Resolved', 'Endorsed to Police'].includes(stEl?.value);
        return V.rules.textRange(val, 'Resolution notes', { required: needsNotes, min: 5, max: 1000 });
      };
      V.bindField(ntEl, validateNotes, { formatOnBlurFn: V.normalizeSpaces });
      onEl(stEl, 'change', () => V.setFieldState(ntEl, validateNotes(ntEl?.value)));

      ov.querySelector('#updBltCancel')?.addEventListener('click', () => ov.remove());
      ov.querySelector('#updBltSave')?.addEventListener('click', async () => {
        if (!V.validateAll([[ntEl, validateNotes]])) {
          toast('Please provide mediation/resolution notes.');
          return;
        }
        const res = await apiPost('update_blotter_status', {
          blotter_code: b.blotter_code,
          status: stEl?.value || 'Pending',
          resolution_notes: V.normalizeSpaces(ntEl?.value)
        });
        if (!res.ok) { toast(res.error || 'Could not update blotter.'); return; }
        ov.remove();
        toast(`${b.blotter_code} updated.`);
        bootstrapAdmin(true);
      });
    }
  });

  // Announcements modal publish
  const annTitleEl = document.getElementById('annTitleInput');
  const annContentEl = document.getElementById('annContentInput');
  V.bindField(annTitleEl, (v) => V.rules.textRange(v, 'Headline', { required: true, min: 5, max: 160 }), { formatOnBlurFn: V.normalizeSpaces });
  V.bindField(annContentEl, (v) => V.rules.textRange(v, 'Announcement details', { required: true, min: 15, max: 2000 }), { formatOnBlurFn: V.normalizeSpaces });

  onId('publishAnnBtn', 'click', async () => {
    const valid = V.validateAll([
      [annTitleEl, (v) => V.rules.textRange(v, 'Headline', { required: true, min: 5, max: 160 })],
      [annContentEl, (v) => V.rules.textRange(v, 'Announcement details', { required: true, min: 15, max: 2000 })]
    ]);
    if (!valid) {
      toast('Please correct the highlighted announcement fields.');
      return;
    }
    const title = V.normalizeSpaces(annTitleEl?.value);
    const category = document.getElementById('annCategoryInput')?.value || 'Advisory';
    const content = V.normalizeSpaces(annContentEl?.value);
    const is_pinned = document.getElementById('annPinnedInput')?.checked ? 1 : 0;

    const res = await apiPost('save_announcement', { title, category, content, is_pinned });
    if (!res.ok) { toast(res.error || 'Failed to publish announcement.'); return; }
    if (annTitleEl) annTitleEl.value = '';
    if (annContentEl) annContentEl.value = '';
    V.clearFieldState(annTitleEl);
    V.clearFieldState(annContentEl);
    const pinEl = document.getElementById('annPinnedInput');
    if (pinEl) pinEl.checked = false;
    toast('Advisory published to Public Hub & Citizen Portal!');
    window.dispatchEvent(new Event('advisory:published'));
    bootstrapAdmin(true);
  });

  onId('adminAnnouncementsList', 'click', async (e) => {
    const del = e.target.closest('[data-ann-del]');
    if (!del) return;
    const res = await apiPost('delete_announcement', { id: del.dataset.annDel });
    if (res.ok) {
      toast('Announcement removed.');
      bootstrapAdmin(true);
    }
  });

  // Reports Export
  onId('reportsExportExcelBtn', 'click', () => {
    exportRowsToCsv(
      'barangay-sampaloc-analytics.csv',
      ['Metric', 'Value'],
      [
        ['Active Citizens', document.getElementById('rpTotalRes')?.textContent || '0'],
        ['Total Households', document.getElementById('rpTotalHH')?.textContent || '0'],
        ['Certificates Processed', document.getElementById('rpCerts')?.textContent || '0'],
        ['Active Blotter Cases', document.getElementById('rpCases')?.textContent || '0']
      ]
    );
  });
  onId('reportsExportPdfBtn', 'click', () => window.print());

  // Users Management
  ['userSearch', 'userRoleFilter'].forEach(id => {
    onId(id, 'input', renderUsers);
  });

  onId('addUserBtn', 'click', () => {
    const ov = openModal(`
      <h3>Create Staff / Official Account</h3>
      <div class="name-split-grid">
        <div class="field"><label>First Name *</label><input id="auFirst" maxlength="60" placeholder="Carlos"></div>
        <div class="field"><label>M.I. (Opt.)</label><input id="auMi" maxlength="3" placeholder="E."></div>
        <div class="field"><label>Last Name *</label><input id="auLast" maxlength="60" placeholder="Mendoza"></div>
      </div>
      <div class="field"><label for="auPos">Position *</label><select id="auPos"><option value="Barangay Captain / Punong Barangay">Barangay Captain / Punong Barangay</option><option value="Barangay Secretary">Barangay Secretary</option><option value="Barangay Treasurer">Barangay Treasurer</option><option value="Barangay Kagawad">Barangay Kagawad</option><option value="SK Chairperson">SK Chairperson</option><option value="Barangay Clerk" selected>Barangay Clerk</option><option value="Administrative Staff">Administrative Staff</option><option value="IT Administrator">IT Administrator</option></select></div>
      <div class="field"><label>Role *</label><select id="auRole"><option>Staff</option><option>Secretary</option><option>Treasurer</option><option>Kagawad</option><option>Punong Barangay</option><option>Administrator</option></select></div>
      <div class="field"><label>Username *</label><input id="auUser" maxlength="30" placeholder="e.g. cmendoza"></div>
      <div class="field"><label>Password (min 6 chars) *</label><input id="auPass" maxlength="64" value="Sampaloc@2026"></div>
      <div class="app-modal-actions">
        <button type="button" class="btn btn-outline" id="auCancel">Cancel</button>
        <button type="button" class="btn btn-gold" id="auSave">Create Account</button>
      </div>
    `);
    const fEl = ov.querySelector('#auFirst');
    const mEl = ov.querySelector('#auMi');
    const lEl = ov.querySelector('#auLast');
    const pEl = ov.querySelector('#auPos');
    const uEl = ov.querySelector('#auUser');
    const pwEl = ov.querySelector('#auPass');

    V.bindField(fEl, (v) => V.rules.firstName(v, true), { filterFn: V.stripDigitsAndBadNameChars, formatOnBlurFn: V.normalizeSpaces });
    V.bindField(mEl, (v) => V.rules.middleInitial(v), { filterFn: V.sanitizeMiddleInitial, formatOnBlurFn: V.formatMiddleInitial });
    V.bindField(lEl, (v) => V.rules.lastName(v, true), { filterFn: V.stripDigitsAndBadNameChars, formatOnBlurFn: V.normalizeSpaces });
    V.bindField(pEl, (v) => V.rules.textRange(v, 'Position', { required: true, min: 2, max: 120 }), { formatOnBlurFn: V.normalizeSpaces });
    const validateAuPos = (v) => {
    const val = String(v ?? '').trim();
    const opts = Array.from(pEl?.options || []).map(o => o.value);
    if (!val) return 'Please select a position.';
    if (opts.length && !opts.includes(val)) return 'Please choose a valid position from the dropdown.';
    return '';
    };
    V.bindField(uEl, (v) => V.rules.username(v, true), { filterFn: (val) => String(val ?? '').replace(/[^a-zA-Z0-9._-]/g, '').toLowerCase().slice(0, 30) });
    V.bindField(pwEl, (v) => V.rules.pin(v, true, 6, 64));

    ov.querySelector('#auCancel')?.addEventListener('click', () => ov.remove());
    ov.querySelector('#auSave')?.addEventListener('click', async () => {
      const valid = V.validateAll([
        [fEl, (v) => V.rules.firstName(v, true)],
        [mEl, (v) => V.rules.middleInitial(v)],
        [lEl, (v) => V.rules.lastName(v, true)],
        [pEl, validateAuPos],
        [uEl, (v) => V.rules.username(v, true)],
        [pwEl, (v) => V.rules.pin(v, true, 6, 64)]
      ]);
      if (!valid) { toast('Please correct the highlighted staff account fields.'); return; }

      const res = await apiPost('create_user', {
        first_name: V.normalizeSpaces(fEl?.value),
        middle_initial: V.formatMiddleInitial(mEl?.value),
        last_name: V.normalizeSpaces(lEl?.value),
        position: V.normalizeSpaces(pEl?.value),
        role: ov.querySelector('#auRole')?.value || 'Staff',
        username: (uEl?.value || '').trim().toLowerCase(),
        password: pwEl?.value || ''
      });
      if (!res.ok) { toast(res.error || 'Could not create user.'); return; }
      ov.remove();
      toast('Staff account created.');
      bootstrapAdmin(true);
    });
  });

  onId('usersTableBody', 'click', async (e) => {
    const del = e.target.closest('[data-user-del]');
    if (!del) return;
    const res = await apiPost('delete_user', { user_code: del.dataset.userDel });
    if (res.ok) {
      toast('Staff account deleted.');
      bootstrapAdmin(true);
    }
  });

  // Settings
  const stFirstEl = document.getElementById('stFirstName');
  const stMiEl = document.getElementById('stMiddleInitial');
  const stLastEl = document.getElementById('stLastName');
  const stPosEl = document.getElementById('stPosition');
  const stContactEl = document.getElementById('stContact');
  const stEmailEl = document.getElementById('stEmail');

  const lettersOnlyFilter = (v) => String(v ?? '').replace(/[^A-Za-zÀ-ÖØ-öø-ÿÑñ\s.'-]/g, '');
  const digitsOnlyFilter = (v) => String(v ?? '').replace(/\D/g, '');
  const formatPlus63Mobile = (v) => {
    let digits = String(v ?? '').replace(/\D/g, '');
    if (digits.startsWith('63')) digits = digits.slice(2);
    else if (digits.startsWith('0')) digits = digits.slice(1);
    return '+63' + digits.slice(0, 10);
  };

  V.bindField(stFirstEl, (v) => V.rules.firstName(v, true), { filterFn: lettersOnlyFilter, formatOnBlurFn: V.normalizeSpaces });
  V.bindField(stMiEl, (v) => V.rules.middleInitial(v), { filterFn: V.sanitizeMiddleInitial, formatOnBlurFn: V.formatMiddleInitial });
  V.bindField(stLastEl, (v) => V.rules.lastName(v, true), { filterFn: lettersOnlyFilter, formatOnBlurFn: V.normalizeSpaces });
  const allowedPositions = Array.from(stPosEl?.options || []).map(o => o.value);
  const validatePosition = (v) => {
  const val = String(v ?? '').trim();
  if (!val) return 'Please select an official position.';
  if (allowedPositions.length && !allowedPositions.includes(val)) return 'Please choose a valid position from the dropdown.';
  return '';
  };
  V.bindField(stPosEl, validatePosition);
  if (stContactEl) {
    stContactEl.value = V.extractPh10Digits(stContactEl.value);
    stContactEl.maxLength = 16;
    V.bindField(stContactEl, (v) => V.rules.phMobile(v, false), { filterFn: V.extractPh10Digits, formatOnBlurFn: V.extractPh10Digits });
  }
  if (cgCopiesEl) {
    cgCopiesEl.addEventListener('input', () => { cgCopiesEl.value = digitsOnlyFilter(cgCopiesEl.value); });
  }
  V.bindField(stEmailEl, (v) => V.rules.email(v, true), { formatOnBlurFn: (v) => String(v ?? '').trim().toLowerCase() });

onId('stfChangeAvatarBtn', 'click', () => {
    document.getElementById('stfAvatarInput')?.click();
  });

  onId('stfAvatarInput', 'change', async (e) => {
    const input = e.target;
    const file = input?.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      toast('Please choose a JPG, PNG, or WEBP image.');
      input.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast('Profile photo must be 2 MB or smaller.');
      input.value = '';
      return;
    }

    const fd = new FormData();
    fd.append('avatar', file);

    try {
      const resp = await fetch('api/admin.php?action=upload_staff_avatar', {
        method: 'POST',
        body: fd
      });
      if (resp.status === 401) {
        window.location.href = 'index.html';
        return;
      }
      const res = await resp.json();
      if (!res.ok) {
        toast(res.error || 'Failed to upload staff photo.');
        input.value = '';
        return;
      }
      input.value = '';
      toast('Staff profile photo updated!');
      await bootstrapAdmin(true);
    } catch (err) {
      toast('Error uploading staff photo.');
      input.value = '';
    }
  });

  onId('saveProfileBtn', 'click', async () => {

    const valid = V.validateAll([
      [stFirstEl, (v) => V.rules.firstName(v, true)],
      [stMiEl, (v) => V.rules.middleInitial(v)],
      [stLastEl, (v) => V.rules.lastName(v, true)],
      [stPosEl, validatePosition],
      [stContactEl, (v) => V.rules.phMobile(v, false)],
      [stEmailEl, (v) => V.rules.email(v, true)]
    ]);
    if (!valid) { toast('Please correct the highlighted profile fields.'); return; }

    const res = await apiPost('update_profile', {
      first_name: V.normalizeSpaces(stFirstEl?.value),
      middle_initial: V.formatMiddleInitial(stMiEl?.value),
      last_name: V.normalizeSpaces(stLastEl?.value),
      position: V.normalizeSpaces(stPosEl?.value),
      contact: V.formatPhMobile(stContactEl?.value),
      email: (stEmailEl?.value || '').trim().toLowerCase()
    });
    if (!res.ok) { toast(res.error || 'Failed to update profile.'); return; }
    toast('Profile saved.');
    bootstrapAdmin(true);
  });

  const stCurPassEl = document.getElementById('stCurrentPass');
  const stNewPassEl = document.getElementById('stNewPass');
  const stConfPassEl = document.getElementById('stConfirmPass');

  V.bindField(stCurPassEl, (v) => V.rules.pin(v, true, 4, 64));
  V.bindField(stNewPassEl, (v) => V.rules.pin(v, true, 6, 64));
  V.bindField(stConfPassEl, (v) => {
    if (!v) return 'Please confirm your new password.';
    if (v !== stNewPassEl?.value) return 'Passwords do not match.';
    return '';
  });

  onId('saveSecurityBtn', 'click', async () => {
    const valid = V.validateAll([
      [stCurPassEl, (v) => V.rules.pin(v, true, 4, 64)],
      [stNewPassEl, (v) => V.rules.pin(v, true, 6, 64)],
      [stConfPassEl, (v) => !v ? 'Please confirm your new password.' : (v !== stNewPassEl?.value ? 'Passwords do not match.' : '')]
    ]);
    if (!valid) { toast('Please correct the highlighted password fields.'); return; }

    const res = await apiPost('change_password', { current_password: stCurPassEl?.value || '', new_password: stNewPassEl?.value || '' });
    if (!res.ok) { toast(res.error || 'Failed to change password.'); return; }
    if (stCurPassEl) stCurPassEl.value = '';
    if (stNewPassEl) stNewPassEl.value = '';
    if (stConfPassEl) stConfPassEl.value = '';
    [stCurPassEl, stNewPassEl, stConfPassEl].forEach(el => V.clearFieldState(el));
    toast('Password updated successfully.');
  });

  onId('adminResPdfList', 'click', async (e) => {
    const openBtn = e.target.closest('[data-open-pdf-modal]');
    if (openBtn) {
      const docId = Number(openBtn.dataset.openPdfModal);
      const doc = (state.resident_documents || []).find(item => Number(item.id) === docId);
      if (!doc || !docId) return;

      const pdfUrl = `api/resident_pdf.php?id=${docId}`;
      let blobUrl = '';

      const ov = openModal(`
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;">
          <div>
            <h3 style="margin:0;font-size:17px;">${esc(doc.doc_label || 'Resident PDF')}</h3>
            <div style="font-size:12px;color:var(--slate-500);margin-top:2px;">
              ${esc(doc.doc_code || '')} &middot; ${esc(doc.doc_category || '')}${doc.id_number ? ` &middot; ID No: ${esc(doc.id_number)}` : ''}
            </div>
          </div>
          <span class="badge ${adminPdfBadge(doc.verification_status)}">${esc(doc.verification_status)}</span>
        </div>

        <div id="pdfModalViewerWrap" style="width:100%;height:70vh;min-height:420px;border:1px solid var(--slate-200);border-radius:10px;background:#f8fafc;display:flex;align-items:center;justify-content:center;overflow:hidden;">
          <span style="font-size:13px;color:var(--slate-500);">Loading PDF preview...</span>
        </div>

        <div class="app-modal-actions" style="justify-content:space-between;margin-top:14px;">
          <a href="${esc(pdfUrl)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">
            <i data-lucide="external-link"></i> Open in New Tab
          </a>
          <button type="button" class="btn btn-navy btn-sm" id="closePdfPreviewModalBtn">Close</button>
        </div>
      `);

      const modalCard = ov.querySelector('.app-modal-card');
      if (modalCard) {
        modalCard.style.maxWidth = '920px';
        modalCard.style.width = '94vw';
      }
      if (window.lucide) lucide.createIcons();

      const cleanupAndClose = () => {
        if (blobUrl) URL.revokeObjectURL(blobUrl);
        ov.remove();
      };
      ov.querySelector('#closePdfPreviewModalBtn')?.addEventListener('click', cleanupAndClose);
      ov.addEventListener('click', (ev) => {
        if (ev.target === ov && blobUrl) URL.revokeObjectURL(blobUrl);
      });

      const viewerWrap = ov.querySelector('#pdfModalViewerWrap');
      try {
        const resp = await fetch(pdfUrl, { cache: 'no-store' });
        const bytes = await resp.arrayBuffer();
        const headerText = new TextDecoder().decode(bytes.slice(0, 8));
        if (resp.status !== 200 || !headerText.startsWith('%PDF-')) {
          const bodySnippet = new TextDecoder().decode(bytes).trim();
          const detail = bodySnippet ? `HTTP ${resp.status} — ${bodySnippet}` : `HTTP ${resp.status}`;
          if (viewerWrap) {
            viewerWrap.innerHTML = `<div style="padding:20px;text-align:center;color:var(--rose-600);font-size:13px;">Could not load PDF stream: ${esc(detail)}</div>`;
          }
          return;
        }

        const pdfBlob = new Blob([bytes], { type: 'application/pdf' });
        blobUrl = URL.createObjectURL(pdfBlob);
        if (viewerWrap) {
          viewerWrap.innerHTML = `
            <object data="${blobUrl}#toolbar=1&navpanes=0" type="application/pdf" style="width:100%;height:100%;border:0;">
              <iframe src="${blobUrl}" style="width:100%;height:100%;border:0;"></iframe>
            </object>
          `;
        }
      } catch (err) {
        if (viewerWrap) {
          viewerWrap.innerHTML = `<div style="padding:20px;text-align:center;color:var(--rose-600);font-size:13px;">Error loading PDF preview.</div>`;
        }
      }
      return;
    }

    const btn = e.target.closest('[data-verify-pdf]');
    if (!btn) return;
    const docId = Number(btn.dataset.verifyPdf);
    const nextStatus = btn.dataset.pdfStatus;

    const res = await apiPost('verify_resident_pdf', {
      id: docId,
      verification_status: nextStatus
    });
    if (!res.ok) {
      toast(res.error || 'Could not update PDF verification status.');
      return;
    }
    toast(`Document marked as ${nextStatus}.`);
    await bootstrapAdmin(true);
    if (state.viewingResidentCode) renderResidentProfileVault(state.viewingResidentCode);
  });
});