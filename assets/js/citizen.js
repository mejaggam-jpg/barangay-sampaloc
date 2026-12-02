let citState = {
  resident: null,
  household_members: [],
  certificates: [],
  blotters: [],
  announcements: [],
  documents: [],
  selectedCertType: 'Barangay Clearance'
};

function toast(msg) {
  const t = document.createElement('div');
  t.className = 'app-toast';
  t.textContent = msg;
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => {
    t.classList.remove('show');
    setTimeout(() => t.remove(), 250);
  }, 3200);
}

function esc(v) {
  return String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function initials(name) {
  return String(name || 'RS').split(' ').filter(Boolean).map(p => p[0]).slice(0, 2).join('').toUpperCase();
}

function statusBadge(s) {
  if (['Approved', 'Ready for Pickup', 'Released', 'Resolved', 'Active'].includes(s)) return 'success';
  if (['Rejected', 'Endorsed to Police', 'Archived'].includes(s)) return 'danger';
  if (s === 'Ongoing') return 'info';
  return 'warning';
}

function animateCitNumber(id, targetVal) {
  const el = document.getElementById(id);
  if (!el) return;
  const end = Number(targetVal) || 0;
  if (end <= 0) {
    el.textContent = '0';
    return;
  }
  const duration = 550;
  const startTime = performance.now();
  el.textContent = '0';

  function tick(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(end * eased).toLocaleString();
    if (progress < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function replayCitizenOverviewAnim() {
  const ovPage = document.getElementById('cit-page-overview');
  if (!ovPage || !ovPage.classList.contains('active') || !citState.resident) return;

  ovPage.classList.remove('cit-anim-run');
  void ovPage.offsetWidth;
  ovPage.classList.add('cit-anim-run');

  const pendingCount = citState.certificates.filter(c => c.status === 'Pending').length;
  const approvedCount = citState.certificates.filter(c => ['Approved', 'Ready for Pickup', 'Released'].includes(c.status)).length;
  animateCitNumber('citStatPending', pendingCount);
  animateCitNumber('citStatApproved', approvedCount);
  animateCitNumber('citStatFamily', citState.household_members.length);
  animateCitNumber('citStatBlotters', citState.blotters.length);
}

function showCitPage(pageName) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const target = document.getElementById('cit-page-' + pageName);
  if (target) target.classList.add('active');

  document.querySelectorAll('#citSidebar .nav-item[data-cit-page]').forEach(n => {
    n.classList.toggle('active', n.dataset.citPage === pageName);
  });
  document.getElementById('citSidebar').classList.remove('open');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (pageName === 'overview') replayCitizenOverviewAnim();
}

function renderCertPreview() {
  const r = citState.resident;
  if (!r) return;
  const type = citState.selectedCertType;
  const purpose = document.getElementById('citReqPurpose').value.trim() || 'whatever legal purpose it may serve';
  const rawValid = (document.getElementById('citReqValidUntil')?.value || '').trim();
  let validLabel = '—';
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawValid)) {
    const vd = new Date(rawValid + 'T00:00:00');
    if (!isNaN(vd.getTime())) {
      validLabel = vd.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    }
  }
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  document.getElementById('citPreviewTitle').textContent = type;
  const validPrevEl = document.getElementById('citValidPreview');
  if (validPrevEl) validPrevEl.textContent = 'Valid Until: ' + validLabel;
  const bodies = {
    'Barangay Clearance': `This is to certify that <b>${esc(r.full_name)}</b>, of legal age, ${esc(r.civil_status)}, and a bona fide resident of <b>${esc(r.purok)}, Barangay Sampaloc I, City of Dasmariñas, Cavite</b>, is known to this office to be of good moral character and has no derogatory record on file.<br><br>This certification is issued upon the request of the above-named resident for <b>${esc(purpose)}</b>.<br><br>Issued this ${dateStr} at Barangay Sampaloc I, City of Dasmariñas, Cavite.`,
    'Certificate of Residency': `This is to certify that <b>${esc(r.full_name)}</b>, of legal age, ${esc(r.civil_status)}, is a permanent and bona fide resident of <b>${esc(r.purok)}, Barangay Sampaloc I, City of Dasmariñas, Cavite</b>.<br><br>This certification is issued upon the request of the interested party for <b>${esc(purpose)}</b>.<br><br>Issued this ${dateStr} at Barangay Sampaloc I, City of Dasmariñas, Cavite.`,
    'Certificate of Indigency': `This is to certify that <b>${esc(r.full_name)}</b>, of legal age, ${esc(r.civil_status)}, residing at <b>${esc(r.purok)}, Barangay Sampaloc I, City of Dasmariñas, Cavite</b>, belongs to an indigent family in this barangay based on official household records.<br><br>Issued upon request for <b>${esc(purpose)}</b>.<br><br>Issued this ${dateStr} at Barangay Sampaloc I, City of Dasmariñas, Cavite.`,
    'Business Clearance': `This is to certify that <b>${esc(r.full_name)}</b>, resident of <b>${esc(r.purok)}, Barangay Sampaloc I, City of Dasmariñas, Cavite</b>, is hereby granted Barangay Business Clearance subject to compliance with existing ordinances.<br><br>Purpose: <b>${esc(purpose)}</b>.<br><br>Issued this ${dateStr} at Barangay Sampaloc I, City of Dasmariñas, Cavite.`,
    'Certificate of Good Moral Character': `This is to certify that <b>${esc(r.full_name)}</b>, of legal age, ${esc(r.civil_status)}, residing at <b>${esc(r.purok)}, Barangay Sampaloc I, City of Dasmariñas, Cavite</b>, is personally known to be a law-abiding citizen of good moral character.<br><br>Issued upon request for <b>${esc(purpose)}</b>.<br><br>Issued this ${dateStr} at Barangay Sampaloc I, City of Dasmariñas, Cavite.`,
    'Certificate of No Objection': `This is to certify that the Office of the Punong Barangay interposes no objection to the undertaking of <b>${esc(r.full_name)}</b>, resident of <b>${esc(r.purok)}, Barangay Sampaloc I, City of Dasmariñas, Cavite</b>, regarding <b>${esc(purpose)}</b>.<br><br>Issued this ${dateStr} at Barangay Sampaloc I, City of Dasmariñas, Cavite.`
  };
  document.getElementById('citPreviewBody').innerHTML = bodies[type] || '';
}

function renderCitAvatar(elId, avatarPath, fullName) {
  const el = document.getElementById(elId);
  if (!el) return;
  const fb = initials(fullName);
  if (avatarPath) {
    const src = `${avatarPath}?t=${Date.now()}`;
    el.innerHTML = `<img src="${esc(src)}" alt="${esc(fullName || 'Avatar')}" style="width:100%;height:100%;object-fit:cover;display:block;">`;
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

function renderCitizenUI() {
  const r = citState.resident;
  if (!r) return;

  const init = initials(r.full_name);
  renderCitAvatar('topCitAvatar', r.avatar_path, r.full_name);
  renderCitAvatar('eidAvatar', r.avatar_path, r.full_name);
  renderCitAvatar('citProfAvatar', r.avatar_path, r.full_name);
  document.getElementById('topCitName').textContent = r.full_name;
  document.getElementById('topCitCode').textContent = `${r.resident_code} · ${r.purok}`;
  document.getElementById('citWelcomeTitle').textContent = `Welcome back, ${r.full_name}`;

  document.getElementById('eidAvatar').textContent = init;
  document.getElementById('eidName').textContent = r.full_name;
  document.getElementById('eidAddress').textContent = `${r.purok}, Barangay Sampaloc I`;
  document.getElementById('eidOccupation').textContent = r.occupation || 'Registered Resident';
  document.getElementById('eidCode').textContent = r.resident_code;
  document.getElementById('eidHousehold').textContent = r.household_no;
  document.getElementById('eidVoter').textContent = Number(r.is_voter) ? 'Registered Voter' : 'Non-Voter';
  const profHhEl = document.getElementById('profHouseholdNo');
  const profRoleEl = document.getElementById('profHouseholdRole');
  if (profHhEl) profHhEl.textContent = r.household_no || '—';
  if (profRoleEl) profRoleEl.textContent = Number(r.is_household_head) ? 'Household Head' : 'Household Member';
  const profContactSync = document.getElementById('profContact');
  if (profContactSync && window.FormValidator) {
    profContactSync.value = window.FormValidator.extractPh10Digits(r.contact || profContactSync.value);
  }

  const pendingCount = citState.certificates.filter(c => c.status === 'Pending').length;
  const approvedCount = citState.certificates.filter(c => ['Approved', 'Ready for Pickup', 'Released'].includes(c.status)).length;
  document.getElementById('citStatPending').textContent = pendingCount;
  document.getElementById('citStatApproved').textContent = approvedCount;
  document.getElementById('citStatFamily').textContent = citState.household_members.length;
  document.getElementById('citStatBlotters').textContent = citState.blotters.length;

  const navBadge = document.getElementById('navCitCertBadge');
  if (pendingCount > 0) {
    navBadge.style.display = 'inline-block';
    navBadge.textContent = pendingCount;
  } else {
    navBadge.style.display = 'none';
  }

  // Overview recent certs
  const ovBody = document.getElementById('citOverviewCertBody');
  const recentCerts = citState.certificates.slice(0, 4);
  ovBody.innerHTML = recentCerts.length
    ? recentCerts.map(c => `<tr>
        <td><b>${esc(c.request_code)}</b></td>
        <td>${esc(c.cert_type)}</td>
        <td>${esc(c.date_requested)}</td>
        <td>${esc(c.release_date || '—')}</td>
        <td><span class="badge ${statusBadge(c.status)}">${esc(c.status)}</span></td>
      </tr>`).join('')
    : '<tr><td colspan="4" style="text-align:center;color:var(--slate-400);padding:20px;">No certificate requests yet.</td></tr>';

  // Announcements
  const annFeed = document.getElementById('citAnnouncementsFeed');
  annFeed.innerHTML = citState.announcements.length
    ? citState.announcements.slice(0, 4).map(a => `<div class="feed-item">
        <div class="feed-dot"></div>
        <div>
          <b>${esc(a.title)} <span class="badge neutral" style="margin-left:4px;">${esc(a.category)}</span></b>
          <div style="font-size:12.5px;color:var(--slate-600);margin-top:3px;">${esc(a.content)}</div>
          <div class="meta">Posted by ${esc(a.posted_by)}</div>
        </div>
      </div>`).join('')
    : '<p style="color:var(--slate-400);font-size:13px;">No active advisories.</p>';

  // All certificates table
  const allCertBody = document.getElementById('citAllCertsBody');
  allCertBody.innerHTML = citState.certificates.length
    ? citState.certificates.map(c => `<tr>
        <td><b>${esc(c.request_code)}</b></td>
        <td><code>${esc(c.control_no || '—')}</code></td>
        <td>${esc(c.cert_type)}</td>
        <td>${esc(c.purpose)}</td>
        <td>${esc(c.date_requested)}</td>
        <td><span class="badge ${statusBadge(c.status)}">${esc(c.status)}</span></td>
        <td style="font-size:12px;color:var(--slate-600);">${esc(c.admin_remarks || 'Awaiting secretariat review')}</td>
        <td><button type="button" class="btn btn-outline btn-sm" data-print-slip="${esc(c.request_code)}"><i data-lucide="printer"></i> Slip</button></td>
      </tr>`).join('')
    : '<tr><td colspan="8" style="text-align:center;color:var(--slate-400);padding:24px;">You have not submitted any certificate requests yet.</td></tr>';

  // Blotters table
  const bltBody = document.getElementById('citBlotterBody');
  bltBody.innerHTML = citState.blotters.length
    ? citState.blotters.map(b => `<tr>
        <td><b>${esc(b.blotter_code)}</b></td>
        <td>${esc(b.incident_type)}</td>
        <td>${esc(b.date_filed)}</td>
        <td><span class="badge ${statusBadge(b.status)}">${esc(b.status)}</span></td>
        <td style="font-size:12px;color:var(--slate-600);">${esc(b.resolution_notes || 'Logged for Barangay Tanod / Lupon review')}</td>
      </tr>`).join('')
    : '<tr><td colspan="5" style="text-align:center;color:var(--slate-400);padding:24px;">No blotter reports filed under your account.</td></tr>';

  // Household members list
  document.getElementById('hhHeaderCode').textContent = r.household_no;
  document.getElementById('hhMemberCountBadge').textContent = `${citState.household_members.length} Member${citState.household_members.length === 1 ? '' : 's'}`;
  const hhList = document.getElementById('citHouseholdList');
  hhList.innerHTML = citState.household_members.map(m => `<div class="list-row">
    <div>
      <b>${esc(m.full_name)}</b> ${Number(m.is_household_head) ? '<span class="badge gold">Household Head</span>' : ''}
      <div style="font-size:11.5px;color:var(--slate-500);">${esc(m.resident_code)} &middot; ${esc(m.gender)} &middot; ${esc(m.civil_status)} &middot; ${esc(m.occupation || 'Resident')}</div>
    </div>
    <span class="badge ${statusBadge(m.status)}">${esc(m.status)}</span>
  </div>`).join('');

  renderResidentPdfVault();
  renderCertPreview();
  replayCitizenOverviewAnim();
  if (window.lucide) lucide.createIcons();
}

function pdfStatusBadge(s) {
  if (s === 'Verified') return 'success';
  if (s === 'Rejected') return 'danger';
  return 'warning';
}

function formatBytesShort(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function renderResidentPdfVault() {
  const listEl = document.getElementById('citPdfList');
  const countEl = document.getElementById('citPdfCountBadge');
  if (!listEl) return;

  const docs = citState.documents || [];
  if (countEl) {
    countEl.textContent = `${docs.length} PDF${docs.length === 1 ? '' : 's'}`;
  }

  if (!docs.length) {
    listEl.innerHTML = '<p style="font-size:12.5px;color:var(--slate-400);text-align:center;padding:12px 0;">No PDFs uploaded yet. Add a valid ID above for quick verification.</p>';
    return;
  }

  listEl.innerHTML = docs.map(d => {
    const metaParts = [
      esc(d.doc_category),
      esc(d.doc_code),
      formatBytesShort(d.file_size_bytes)
    ];
    if (d.id_number) metaParts.push(`ID No: ${esc(d.id_number)}`);
    if (d.expires_on) metaParts.push(`Exp: ${esc(d.expires_on)}`);

    return `<div class="list-row">
      <div style="min-width:0;">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <b>${esc(d.doc_label)}</b>
          <span class="badge ${pdfStatusBadge(d.verification_status)}">${esc(d.verification_status)}</span>
        </div>
        <div style="font-size:11.5px;color:var(--slate-500);margin-top:2px;">${metaParts.join(' &middot; ')}</div>
        ${d.admin_notes ? `<div style="font-size:11.5px;color:var(--slate-600);margin-top:2px;">Staff Note: ${esc(d.admin_notes)}</div>` : ''}
      </div>
      <div class="act-btns" style="flex-shrink:0;">
        <a href="api/citizen.php?action=view_pdf&id=${Number(d.id)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm" title="Open PDF">
          <i data-lucide="file-text"></i> View
        </a>
        <button type="button" class="btn btn-danger-outline btn-sm" data-del-pdf="${Number(d.id)}" title="Delete PDF">
          <i data-lucide="trash-2"></i>
        </button>
      </div>
    </div>`;
  }).join('');
}

async function loadCitizenDashboard() {
  try {
    const res = await fetch('api/citizen.php?action=dashboard');
    if (res.status === 401) {
      window.location.href = 'index.html';
      return;
    }
    const data = await res.json();
    if (!data.ok) {
      toast(data.error || 'Failed to load portal data.');
      return;
    }
    citState.resident = data.resident;
    citState.household_members = data.household_members || [];
    citState.certificates = data.certificates || [];
    citState.blotters = data.blotters || [];
    citState.announcements = data.announcements || [];
    citState.documents = data.documents || [];
    renderCitizenUI();
  } catch (err) {
    toast('Error connecting to XAMPP server.');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const V = window.FormValidator;
  loadCitizenDashboard();

  document.getElementById('citMobileMenu').addEventListener('click', () => {
    document.getElementById('citSidebar').classList.toggle('open');
  });

  document.querySelectorAll('[data-cit-page]').forEach(el => {
    el.addEventListener('click', () => showCitPage(el.dataset.citPage));
  });

  // Certificate type selection
  document.querySelectorAll('#citCertOptions .radio-opt').forEach(opt => {
    opt.addEventListener('click', () => {
      document.querySelectorAll('#citCertOptions .radio-opt').forEach(o => o.classList.remove('sel'));
      opt.classList.add('sel');
      citState.selectedCertType = opt.dataset.certType;
      renderCertPreview();
    });
  });

  const purposeEl = document.getElementById('citReqPurpose');
  const validUntilEl = document.getElementById('citReqValidUntil');

  const todayIso = new Date().toISOString().split('T')[0];
  const defaultValid = new Date();
  defaultValid.setMonth(defaultValid.getMonth() + 6);
  const defaultValidIso = defaultValid.toISOString().split('T')[0];
  const maxValid = new Date();
  maxValid.setFullYear(maxValid.getFullYear() + 5);
  const maxValidIso = maxValid.toISOString().split('T')[0];

  if (validUntilEl) {
    validUntilEl.min = todayIso;
    validUntilEl.max = maxValidIso;
    if (!validUntilEl.value) validUntilEl.value = defaultValidIso;
  }

  const validateCitValidUntil = (v) => {
    const val = String(v ?? '').trim();
    if (!val) return 'Valid Until date is required.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return 'Please select a valid calendar date.';
    const d = new Date(val + 'T00:00:00');
    if (isNaN(d.getTime())) return 'Invalid calendar date.';
    if (val < todayIso) return 'Valid Until date cannot be in the past.';
    if (val > maxValidIso) return 'Valid Until date cannot exceed 5 years from today.';
    return '';
  };

  V.bindField(purposeEl, (v) => V.rules.textRange(v, 'Purpose', { required: true, min: 5, max: 200 }), {
    formatOnBlurFn: V.normalizeSpaces
  });
  V.bindField(validUntilEl, validateCitValidUntil);

  purposeEl.addEventListener('input', renderCertPreview);
  validUntilEl?.addEventListener('input', renderCertPreview);
  validUntilEl?.addEventListener('change', renderCertPreview);

  // Submit certificate request
  document.getElementById('citSubmitCertBtn').addEventListener('click', async () => {
    const valid = V.validateAll([
      [purposeEl, (v) => V.rules.textRange(v, 'Purpose', { required: true, min: 5, max: 200 })],
      [validUntilEl, validateCitValidUntil]
    ]);
    if (!valid) {
      toast('Please correct the highlighted certificate fields.');
      return;
    }
    const purpose = V.normalizeSpaces(purposeEl.value);
    const valid_until = (validUntilEl?.value || '').trim();
    const copies = document.getElementById('citReqCopies').value;
    try {
      const res = await fetch('api/citizen.php?action=request_certificate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cert_type: citState.selectedCertType,
          purpose,
          valid_until,
          copies
        })
      });
      const data = await res.json();
      if (!data.ok) {
        toast(data.error || 'Could not submit request.');
        return;
      }
      toast(`Request ${data.request_code} (${data.control_no}) submitted to Barangay Admin!`);
      await loadCitizenDashboard();
      showCitPage('my-certs');
    } catch (err) {
      toast('Network error submitting certificate request.');
    }
  });

  // Print Claim Slip
  document.getElementById('citAllCertsBody').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-print-slip]');
    if (!btn) return;
    const reqCode = btn.dataset.printSlip;
    const c = citState.certificates.find(x => x.request_code === reqCode);
    const r = citState.resident;
    if (!c || !r) return;
    const w = window.open('', '_blank', 'width=520,height=640');
    if (!w) {
      toast('Please allow popups to print the claim slip.');
      return;
    }
    w.document.write(`<html><head><title>Claim Slip — ${esc(c.request_code)}</title><style>
      body{font-family:Arial,sans-serif;padding:36px;color:#0f172a;}
      .box{border:2px solid #1e3a8a;border-radius:10px;padding:24px;}
      h2{color:#1e3a8a;margin:0 0 4px;}
      table{width:100%;border-collapse:collapse;margin-top:16px;}
      td{padding:8px 0;border-bottom:1px solid #e2e8f0;font-size:13px;}
      td:first-child{color:#64748b;width:40%;}
    </style></head><body><div class="box">
      <h2>Barangay Sampaloc I — e-Service Claim Slip</h2>
      <p style="font-size:12px;color:#64748b;margin:0;">City of Dasmariñas, Cavite</p>
      <table>
        <tr><td>Request ID</td><td><b>${esc(c.request_code)}</b></td></tr>
        <tr><td>Control Number</td><td><b>${esc(c.control_no || '—')}</b></td></tr>
        <tr><td>Resident Name</td><td>${esc(r.full_name)} (${esc(r.resident_code)})</td></tr>
        <tr><td>Address</td><td>${esc(r.purok)}, Sampaloc I</td></tr>
        <tr><td>Document Requested</td><td><b>${esc(c.cert_type)}</b></td></tr>
        <tr><td>Purpose</td><td>${esc(c.purpose)}</td></tr>
        <tr><td>Current Status</td><td><b>${esc(c.status)}</b></td></tr>
        <tr><td>Secretariat Remarks</td><td>${esc(c.admin_remarks || 'Present 1 valid ID at Barangay Hall Window 1')}</td></tr>
      </table>
      <p style="font-size:11.5px;color:#64748b;margin-top:18px;">Verify authenticity online at Barangay Sampaloc I Civic Portal using Control No. <b>${esc(c.control_no || c.request_code)}</b>.</p>
    </div></body></html>`);
    w.document.close();
    w.focus();
    w.print();
  });

  // Bind Blotter Form Validations
  const bltRespEl = document.getElementById('citBltRespondent');
  const bltLocEl = document.getElementById('citBltLocation');
  const bltNarrEl = document.getElementById('citBltNarrative');

  V.bindField(bltRespEl, (v) => V.rules.textRange(v, 'Respondent', { required: false, min: 2, max: 120 }), {
    filterFn: V.stripDigitsAndBadNameChars,
    formatOnBlurFn: V.normalizeSpaces
  });
  V.bindField(bltLocEl, (v) => V.rules.textRange(v, 'Exact location', { required: true, min: 4, max: 150 }), {
    formatOnBlurFn: V.normalizeSpaces
  });
  V.bindField(bltNarrEl, (v) => V.rules.textRange(v, 'Detailed narrative', { required: true, min: 15, max: 1500 }), {
    formatOnBlurFn: V.normalizeSpaces
  });

  // Submit Blotter Concern
  document.getElementById('citSubmitBlotterBtn').addEventListener('click', async () => {
    const valid = V.validateAll([
      [bltRespEl, (v) => V.rules.textRange(v, 'Respondent', { required: false, min: 2, max: 120 })],
      [bltLocEl, (v) => V.rules.textRange(v, 'Exact location', { required: true, min: 4, max: 150 })],
      [bltNarrEl, (v) => V.rules.textRange(v, 'Detailed narrative', { required: true, min: 15, max: 1500 })]
    ]);
    if (!valid) {
      toast('Please review the highlighted fields before submitting.');
      return;
    }

    const incident_type = document.getElementById('citBltType').value;
    const respondent = V.normalizeSpaces(bltRespEl.value);
    const incident_location = V.normalizeSpaces(bltLocEl.value);
    const narrative = V.normalizeSpaces(bltNarrEl.value);

    try {
      const res = await fetch('api/citizen.php?action=file_blotter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ incident_type, respondent, incident_location, narrative })
      });
      const data = await res.json();
      if (!data.ok) {
        toast(data.error || 'Could not submit report.');
        return;
      }
      bltRespEl.value = '';
      bltNarrEl.value = '';
      V.clearFieldState(bltRespEl);
      V.clearFieldState(bltNarrEl);
      toast(`Incident logged as ${data.blotter_code}. Barangay Officials have been notified.`);
      await loadCitizenDashboard();
    } catch (err) {
      toast('Network error submitting report.');
    }
  });

  // Bind Citizen Profile Validations
  const profContactEl = document.getElementById('profContact');
  const profEmailEl = document.getElementById('profEmail');
  const profOccEl = document.getElementById('profOccupation');
  const profPinEl = document.getElementById('profNewPin');

  if (profContactEl) {
    profContactEl.value = V.extractPh10Digits(profContactEl.value);
    profContactEl.maxLength = 16;
  }
  V.bindField(profContactEl, (v) => V.rules.phMobile(v, true), {
    filterFn: V.extractPh10Digits,
    formatOnBlurFn: V.extractPh10Digits
  });
  V.bindField(profEmailEl, (v) => V.rules.email(v, true), {
    formatOnBlurFn: (v) => String(v ?? '').trim().toLowerCase()
  });
  V.bindField(profOccEl, (v) => V.rules.textRange(v, 'Occupation', { required: false, min: 2, max: 100, noDigits: true }), {
    filterFn: V.stripDigitsAndBadNameChars,
    formatOnBlurFn: V.normalizeSpaces
  });
  V.bindField(profPinEl, (v) => V.rules.pin(v, false, 4, 32));

// Upload Citizen Profile Photo
  document.getElementById('citChangeAvatarBtn')?.addEventListener('click', () => {
    document.getElementById('citAvatarInput')?.click();
  });

  document.getElementById('citAvatarInput')?.addEventListener('change', async (e) => {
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
      const resp = await fetch('api/citizen.php?action=upload_avatar', {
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
      input.value = '';
      toast('Profile photo updated!');
      await loadCitizenDashboard();
    } catch (err) {
      toast('Error uploading profile photo.');
      input.value = '';
    }
  });

  // Update Citizen Profile
  document.getElementById('citSaveProfileBtn').addEventListener('click', async () => {
    const valid = V.validateAll([
      [profContactEl, (v) => V.rules.phMobile(v, true)],
      [profEmailEl, (v) => V.rules.email(v, true)],
      [profOccEl, (v) => V.rules.textRange(v, 'Occupation', { required: false, min: 2, max: 100, noDigits: true })],
      [profPinEl, (v) => V.rules.pin(v, false, 4, 32)]
    ]);
    if (!valid) {
      toast('Please correct the highlighted profile fields.');
      return;
    }

    try {
      const res = await fetch('api/citizen.php?action=update_profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contact: V.formatPhMobile(profContactEl.value),
          email: profEmailEl.value.trim().toLowerCase(),
          civil_status: document.getElementById('profCivil').value,
          occupation: V.normalizeSpaces(profOccEl.value),
          new_pin: profPinEl.value.trim()
        })
      });
      const data = await res.json();
      if (!data.ok) {
        toast(data.error || 'Update failed.');
        return;
      }
      profPinEl.value = '';
      V.clearFieldState(profPinEl);
      toast('Profile synced with Barangay Secretariat database!');
      await loadCitizenDashboard();
    } catch (err) {
      toast('Network error updating profile.');
    }
  });

  // Upload PDF to Resident Vault
  const pdfFormEl = document.getElementById('citUploadPdfForm');
  const pdfLabelEl = document.getElementById('citPdfLabel');
  const pdfFileEl = document.getElementById('citPdfFile');

  if (pdfFormEl) {
    pdfFormEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      const labelVal = V.normalizeSpaces(pdfLabelEl?.value || '');
      if (labelVal.length < 3) {
        toast('Please enter a document title (at least 3 characters).');
        pdfLabelEl?.focus();
        return;
      }

      const file = pdfFileEl?.files?.[0];
      if (!file) {
        toast('Please select a PDF file first.');
        pdfFileEl?.focus();
        return;
      }
      const isPdfName = /\.pdf$/i.test(file.name || '');
      const isPdfType = file.type === 'application/pdf' || file.type === '';
      if (!isPdfName || !isPdfType) {
        toast('Only .pdf files are supported.');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast('PDF file size must not exceed 5 MB.');
        return;
      }

      const fd = new FormData(pdfFormEl);
      fd.set('doc_label', labelVal);

      try {
        const res = await fetch('api/citizen.php?action=upload_pdf', {
          method: 'POST',
          body: fd
        });
        const data = await res.json();
        if (!data.ok) {
          toast(data.error || 'Could not upload PDF.');
          return;
        }
        pdfFormEl.reset();
        toast(`PDF ${data.doc_code} added to your vault!`);
        await loadCitizenDashboard();
      } catch (err) {
        toast('Network error uploading PDF.');
      }
    });
  }

  // Delete PDF from Resident Vault
  const pdfListEl = document.getElementById('citPdfList');
  if (pdfListEl) {
    pdfListEl.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-del-pdf]');
      if (!btn) return;
      const docId = Number(btn.dataset.delPdf);
      if (!docId) return;

      try {
        const res = await fetch('api/citizen.php?action=delete_pdf', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: docId })
        });
        const data = await res.json();
        if (!data.ok) {
          toast(data.error || 'Could not remove PDF.');
          return;
        }
        toast('PDF removed from your vault.');
        await loadCitizenDashboard();
      } catch (err) {
        toast('Network error deleting PDF.');
      }
    });
  }
});