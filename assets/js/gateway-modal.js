document.addEventListener('DOMContentLoaded', () => {
  if (window.lucide) lucide.createIcons();

  const escapeHtml = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  // 1. Animated Count-Up for Hero KPI Metrics
  document.querySelectorAll('.count-up').forEach((el) => {
    const target = parseInt(el.dataset.target || '0', 10);
    if (!target || target <= 0) {
      el.textContent = '0';
      return;
    }
    const duration = 950;
    const start = performance.now();
    function step(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(target * eased).toLocaleString();
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });

  // 2. Directional Swipe Navigation Between About, e-Services, and Advisories
  const tabOrder = ['about', 'services', 'advisories'];
  const navTabs = Array.from(document.querySelectorAll('[data-section-tab]'));
  const panels = {
    about: document.getElementById('panel-about'),
    services: document.getElementById('panel-services'),
    advisories: document.getElementById('panel-advisories'),
  };

  let currentTab = 'about';
  let isSwiping = false;

  function swipeToTab(nextTab) {
    if (!panels[nextTab] || nextTab === currentTab || isSwiping) return;
    const prevIdx = tabOrder.indexOf(currentTab);
    const nextIdx = tabOrder.indexOf(nextTab);
    const goingForward = nextIdx > prevIdx;

    const outgoing = panels[currentTab];
    const incoming = panels[nextTab];
    isSwiping = true;

    navTabs.forEach((btn) => {
      const active = btn.dataset.sectionTab === nextTab;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    const enterClass = goingForward ? 'swipe-enter-right' : 'swipe-enter-left';
    const exitClass  = goingForward ? 'swipe-exit-left'  : 'swipe-exit-right';

    incoming.classList.remove('swipe-enter-left', 'swipe-enter-right', 'swipe-exit-left', 'swipe-exit-right');
    incoming.classList.add('is-active', enterClass);

    void incoming.offsetWidth;

    requestAnimationFrame(() => {
      outgoing.classList.add(exitClass);
      incoming.classList.remove(enterClass);
      incoming.classList.add('swipe-settled');
    });

    setTimeout(() => {
      outgoing.classList.remove('is-active', 'swipe-settled', 'swipe-exit-left', 'swipe-exit-right');
      incoming.classList.remove('swipe-settled');
      currentTab = nextTab;
      isSwiping = false;
    }, 360);
  }

  navTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetTab = btn.dataset.sectionTab;
      swipeToTab(targetTab);
      if (targetTab === 'advisories') {
        loadPublicAdvisories();
      }
    });
  });

  document.querySelectorAll('[data-jump-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetTab = btn.dataset.jumpTab;
      swipeToTab(targetTab);
      if (targetTab === 'advisories') {
        loadPublicAdvisories();
      }
      document.querySelector('.gw-swipe-stage')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  });

  // 3. Auth Modal Open / Close / Tab Switching
  const modal = document.getElementById('authGatewayModal');
  const citizenSection = document.getElementById('citizenAuthSection');
  const staffSection = document.getElementById('staffAuthSection');
  const citizenLoginForm = document.getElementById('citizenLoginForm');
  const citizenRegisterForm = document.getElementById('citizenRegisterForm');
  const tabCitizenLogin = document.getElementById('tabCitizenLogin');
  const tabCitizenRegister = document.getElementById('tabCitizenRegister');

  function clearAuthErrors() {
  ['citLoginErr', 'citRegErr', 'staffLoginErr'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.textContent = '';
  });
}

function focusActiveAuthInput() {
  requestAnimationFrame(() => {
    if (!staffSection?.classList.contains('is-hidden')) {
      document.getElementById('staffUsername')?.focus();
      return;
    }
    if (!citizenRegisterForm?.classList.contains('is-hidden')) {
      document.getElementById('regFirstName')?.focus();
      return;
    }
    document.getElementById('citLoginId')?.focus();
  });
}

function setRoleTab(role) {
  clearAuthErrors();
  document.querySelectorAll('.auth-role-tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.roleTab === role);
  });
  if (role === 'staff') {
    citizenSection?.classList.add('is-hidden');
    staffSection?.classList.remove('is-hidden');
  } else {
    staffSection?.classList.add('is-hidden');
    citizenSection?.classList.remove('is-hidden');
  }
  focusActiveAuthInput();
}

function setCitizenSubtab(mode) {
  clearAuthErrors();
  const isReg = mode === 'register';
  tabCitizenLogin?.classList.toggle('active', !isReg);
  tabCitizenRegister?.classList.toggle('active', isReg);
  citizenLoginForm?.classList.toggle('is-hidden', isReg);
  citizenRegisterForm?.classList.toggle('is-hidden', !isReg);
  focusActiveAuthInput();
}

function openAuthModal(mode = 'citizen-login') {
  if (!modal) return;
  clearAuthErrors();
  if (mode === 'staff') {
    setRoleTab('staff');
  } else if (mode === 'citizen-register') {
    setRoleTab('citizen');
    setCitizenSubtab('register');
  } else {
    setRoleTab('citizen');
    setCitizenSubtab('login');
  }
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  focusActiveAuthInput();
}

  function closeAuthModal() {
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }

  document.getElementById('openSignInModalBtn')?.addEventListener('click', () => openAuthModal('citizen-login'));
  document.getElementById('heroSignInBtn')?.addEventListener('click', () => openAuthModal('citizen-login'));
  document.getElementById('openSignUpModalBtn')?.addEventListener('click', () => openAuthModal('citizen-register'));
  document.getElementById('heroSignUpBtn')?.addEventListener('click', () => openAuthModal('citizen-register'));
  document.getElementById('closeAuthModalBtn')?.addEventListener('click', closeAuthModal);

  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeAuthModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal?.classList.contains('open')) closeAuthModal();
  });

  document.querySelectorAll('[data-open-auth]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      openAuthModal(el.dataset.openAuth || 'citizen-login');
    });
  });

  document.querySelectorAll('.auth-role-tab').forEach((tab) => {
    tab.addEventListener('click', () => setRoleTab(tab.dataset.roleTab));
  });

  tabCitizenLogin?.addEventListener('click', () => setCitizenSubtab('login'));
  tabCitizenRegister?.addEventListener('click', () => setCitizenSubtab('register'));

  // 4. Citizen Login Submit
  citizenLoginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('citLoginErr');
    const submitBtn = citizenLoginForm.querySelector('button[type="submit"]');
    if (errEl) errEl.textContent = '';
    if (submitBtn) submitBtn.disabled = true;

    try {
      const res = await fetch('api/auth.php?action=citizen_login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: document.getElementById('citLoginId').value.trim(),
          pin: document.getElementById('citLoginPin').value,
        }),
      });
      const data = await res.json();
      if (!data.ok) {
        if (errEl) errEl.textContent = data.error || 'Sign-in failed.';
        if (submitBtn) submitBtn.disabled = false;
        return;
      }
      window.location.href = data.redirect || 'citizen.html';
    } catch {
      if (errEl) errEl.textContent = 'Connection error. Please try again.';
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  // 5. Citizen Registration Submit (Strict Validation + Real-Time Input Filters)
  const extractPh10Digits = (val) => {
    let digits = String(val ?? '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.startsWith('63') && digits.length >= 11) digits = digits.slice(2);
    if (digits.startsWith('0')) digits = digits.slice(1);
    return digits.slice(0, 10);
  };

  const regFirstEl = document.getElementById('regFirstName');
  const regMiEl = document.getElementById('regMi');
  const regLastEl = document.getElementById('regLastName');
  const regDobEl = document.getElementById('regDob');
  const regHouseholdEl = document.getElementById('regHousehold');
  const regContactEl = document.getElementById('regContact');
  const regEmailEl = document.getElementById('regEmail');
  const regOccEl = document.getElementById('regOccupation');
  const regPinEl = document.getElementById('regPin');

  const todayIso = new Date().toISOString().split('T')[0];
  if (regDobEl) regDobEl.max = todayIso;

  // Real-time input filters (blocks numbers/symbols as you type)
  const lettersOnly = (el) => el?.addEventListener('input', () => {
    el.value = el.value.replace(/[^A-Za-zÀ-ÖØ-öø-ÿÑñ '-]/g, '');
  });
  lettersOnly(regFirstEl);
  lettersOnly(regLastEl);
  lettersOnly(regOccEl);

  regMiEl?.addEventListener('input', () => {
    const letters = regMiEl.value.replace(/[^A-Za-zÀ-ÖØ-öø-ÿÑñ]/g, '').slice(0, 2).toUpperCase();
    regMiEl.value = letters ? (regMiEl.value.includes('.') ? `${letters}.` : letters) : '';
  });

  regHouseholdEl?.addEventListener('input', () => {
    regHouseholdEl.value = regHouseholdEl.value.replace(/\D/g, '').slice(0, 5);
  });

  if (regContactEl) {
    regContactEl.maxLength = 16;
    regContactEl.addEventListener('input', () => {
      const cleaned = extractPh10Digits(regContactEl.value);
      if (regContactEl.value !== cleaned) regContactEl.value = cleaned;
    });
  }

  citizenRegisterForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('citRegErr');
    const fail = (msg, el) => {
      if (errEl) errEl.textContent = msg;
      el?.focus();
      return;
    };
    if (errEl) errEl.textContent = '';

    const nameRe = /^[A-Za-zÀ-ÖØ-öø-ÿÑñ]+(?:[ '-][A-Za-zÀ-ÖØ-öø-ÿÑñ]+)*$/;
    const first = (regFirstEl?.value || '').trim().replace(/\s+/g, ' ');
    const mi = (regMiEl?.value || '').trim();
    const last = (regLastEl?.value || '').trim().replace(/\s+/g, ' ');
    const dob = (regDobEl?.value || '').trim();
    const hh = (regHouseholdEl?.value || '').trim();
    const contactDigits = extractPh10Digits(regContactEl?.value || '');
    const email = (regEmailEl?.value || '').trim().toLowerCase();
    const occ = (regOccEl?.value || '').trim().replace(/\s+/g, ' ');
    const pin = (regPinEl?.value || '').trim();

    if (first.length < 2 || !nameRe.test(first)) return fail('First Name must be 2–60 letters only (no numbers or symbols).', regFirstEl);
    if (mi && !/^[A-Za-zÀ-ÖØ-öø-ÿÑñ]{1,2}\.?$/.test(mi)) return fail('Middle Initial must be 1–2 letters only.', regMiEl);
    if (last.length < 2 || !nameRe.test(last)) return fail('Last Name must be 2–60 letters only (no numbers or symbols).', regLastEl);

    if (!dob || dob > todayIso) return fail('Date of Birth cannot be in the future.', regDobEl);
    const dobDate = new Date(dob + 'T00:00:00');
    const minDob = new Date();
    minDob.setFullYear(minDob.getFullYear() - 125);
    if (isNaN(dobDate.getTime()) || dobDate < minDob) return fail('Please enter a valid Date of Birth.', regDobEl);

    if (hh && !/^\d{5}$/.test(hh)) return fail('Household No. must be exactly 5 digits (or leave blank).', regHouseholdEl);
    if (!/^9\d{9}$/.test(contactDigits)) return fail('Enter 10 digits starting with 9 after +63 (e.g. 9171234567).', regContactEl);
    if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(email)) return fail('Please enter a valid email address.', regEmailEl);
    if (occ && (occ.length < 2 || !nameRe.test(occ))) return fail('Occupation must contain letters only (no numbers).', regOccEl);
    if (pin.length < 4 || pin.length > 32) return fail('Portal PIN / Password must be 4–32 characters.', regPinEl);

    const res = await fetch('api/auth.php?action=citizen_register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        first_name: first,
        middle_initial: mi,
        last_name: last,
        dob,
        gender: document.getElementById('regGender').value,
        civil_status: document.getElementById('regCivil').value,
        purok: document.getElementById('regPurok').value,
        household_no: hh,
        is_household_head: document.getElementById('regHouseholdHead')?.checked ? 1 : 0,
        contact: `+63${contactDigits}`,
        email,
        occupation: occ,
        pin,
      }),
    });

    const data = await res.json();
    if (!data.ok) {
      if (errEl) errEl.textContent = data.error || 'Registration failed.';
      return;
    }
    window.location.href = data.redirect || 'citizen.html';
  });
  // 6. Staff Login Submit
  document.getElementById('staffLoginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('staffLoginErr');
    if (errEl) errEl.textContent = '';

    try {
      const res = await fetch('api/auth.php?action=staff_login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: document.getElementById('staffUsername').value.trim(),
          password: document.getElementById('staffPassword').value.trim(),
        }),
      });
      const data = await res.json();
      if (!data.ok) {
        if (errEl) errEl.textContent = data.error || 'Staff sign-in failed.';
        return;
      }
      if (data.mfa_required) {
        window.location.href = data.redirect || 'verify_mfa.html';
        return;
      }
      window.location.href = data.redirect || 'admin.html';
    } catch {
      if (errEl) errEl.textContent = 'Connection error. Please try again.';
    }
  });
  // 7. Public Certificate Verifier
  document.getElementById('publicVerifyForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const box = document.getElementById('verifyResultBox');
    const code = document.getElementById('verifyCodeInput').value.trim();
    if (!box || !code) return;

    box.style.display = 'block';
    box.textContent = 'Checking certificate registry...';

    const res = await fetch(`api/auth.php?action=verify_certificate&code=${encodeURIComponent(code)}`);
    const data = await res.json();
    if (!data.ok) {
      box.className = 'gw-verify-result err';
      box.textContent = data.error || 'Certificate not found.';
      return;
    }
    const c = data.certificate;
    box.className = 'gw-verify-result ok';
    box.innerHTML = `<strong>Verified (${escapeHtml(c.status)})</strong><br>${escapeHtml(c.cert_type)} &middot; ${escapeHtml(c.resident_name)} (${escapeHtml(c.purok)})<br>Control No.: ${escapeHtml(c.control_no || c.request_code)}`;
  });

  // 8. Public Advisories Feed
  let activeCategory = '';

  async function loadPublicAdvisories() {
    const grid = document.getElementById('publicAdvisoriesGrid');
    if (!grid) return;

    grid.innerHTML = '<div class="panel"><p>Loading advisories...</p></div>';
    const url = `api/advisories.php?limit=6${activeCategory ? `&category=${encodeURIComponent(activeCategory)}` : ''}`;

    try {
      const res = await fetch(url);
      const rawText = await res.text();
      let data;
      try {
        data = JSON.parse(rawText);
      } catch {
        grid.innerHTML = `<div class="panel"><p class="gw-form-error">Invalid response from api/advisories.php (HTTP ${res.status}): ${escapeHtml(rawText.slice(0, 200))}</p></div>`;
        return;
      }

      if (!res.ok || !data.ok) {
        grid.innerHTML = `<div class="panel"><p class="gw-form-error">${escapeHtml(data.error || `Failed to load advisories (HTTP ${res.status}).`)}</p></div>`;
        return;
      }

      const list = Array.isArray(data.advisories) ? data.advisories : [];
      if (!list.length) {
        grid.innerHTML = '<div class="panel"><p>No published advisories in this category yet.</p></div>';
        return;
      }

      grid.innerHTML = list.map((item) => `
        <article class="hub-advisory-card gw-hover-card ${Number(item.is_pinned) === 1 ? 'pinned' : ''}">
          <div>
            <div class="hub-advisory-meta">
              <div class="hub-advisory-badges">
                <span class="badge info">${escapeHtml(item.category)}</span>
                ${Number(item.is_pinned) === 1 ? '<span class="badge gold">Pinned</span>' : ''}
              </div>
              <span class="hub-advisory-time">${escapeHtml(item.posted_at || item.created_at || '')}</span>
            </div>
            <h3 class="hub-advisory-title">${escapeHtml(item.title)}</h3>
            <p class="hub-advisory-text">${escapeHtml(item.content)}</p>
          </div>
          <div class="hub-advisory-foot">
            <span>Posted by <strong>${escapeHtml(item.posted_by || 'Barangay Secretariat')}</strong></span>
            <span>#${escapeHtml(item.id)}</span>
          </div>
        </article>
      `).join('');
    } catch (err) {
      grid.innerHTML = `<div class="panel"><p class="gw-form-error">Network error loading advisories: ${escapeHtml(err.message)}</p></div>`;
    }
  }

  document.querySelectorAll('#publicCategoryFilters .hub-filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#publicCategoryFilters .hub-filter-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.dataset.category || '';
      loadPublicAdvisories();
    });
  });

  loadPublicAdvisories();
});
