document.addEventListener('DOMContentLoaded', () => {
  if (window.lucide) lucide.createIcons();
  const V = window.FormValidator;

  // Role tabs (Citizen vs Staff)
  document.querySelectorAll('[data-role-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-role-tab]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const role = btn.dataset.roleTab;
      document.getElementById('pane-citizen').style.display = role === 'citizen' ? 'block' : 'none';
      document.getElementById('pane-staff').style.display = role === 'staff' ? 'block' : 'none';
    });
  });

  // Citizen subtabs (Sign In vs Register)
  document.querySelectorAll('[data-citizen-mode]').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('[data-citizen-mode]').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const mode = tab.dataset.citizenMode;
      document.getElementById('citizenLoginForm').style.display = mode === 'login' ? 'block' : 'none';
      document.getElementById('citizenRegisterForm').style.display = mode === 'register' ? 'block' : 'none';
      document.getElementById('citizenAuthError').style.display = 'none';
    });
  });

  // Bind Real-Time Validations — Citizen Sign In
  const citIdEl = document.getElementById('citIdentifier');
  const citPinEl = document.getElementById('citPin');
  V.bindField(citIdEl, (v) => V.rules.citizenIdentifier(v));
  V.bindField(citPinEl, (v) => V.rules.pin(v, true, 4, 64));

  // Bind Real-Time Validations — Citizen Registration
  const regFirstEl = document.getElementById('regFirstName');
  const regMiEl = document.getElementById('regMiddleInitial');
  const regLastEl = document.getElementById('regLastName');
  const regDobEl = document.getElementById('regDob');
  const regHhEl = document.getElementById('regHh');
  const regContactEl = document.getElementById('regContact');
  const regOccEl = document.getElementById('regOccupation');
  const regEmailEl = document.getElementById('regEmail');
  const regPinEl = document.getElementById('regPin');

  if (regDobEl) regDobEl.max = new Date().toISOString().split('T')[0];

  V.bindField(regFirstEl, (v) => V.rules.firstName(v, true), {
    filterFn: V.stripDigitsAndBadNameChars,
    formatOnBlurFn: V.normalizeSpaces
  });
  V.bindField(regMiEl, (v) => V.rules.middleInitial(v), {
    filterFn: V.sanitizeMiddleInitial,
    formatOnBlurFn: V.formatMiddleInitial
  });
  V.bindField(regLastEl, (v) => V.rules.lastName(v, true), {
    filterFn: V.stripDigitsAndBadNameChars,
    formatOnBlurFn: V.normalizeSpaces
  });
  V.bindField(regDobEl, (v) => V.rules.dob(v, true));
  V.bindField(regHhEl, (v) => V.rules.householdDigits(v, false), {
    filterFn: (val) => String(val ?? '').replace(/\D/g, '').slice(0, 5)
  });
  V.bindField(regContactEl, (v) => V.rules.phMobile(v, true), {
    filterFn: (val) => String(val ?? '').replace(/[^\d+\s()-]/g, '').slice(0, 16),
    formatOnBlurFn: V.formatPhMobile
  });
  V.bindField(regOccEl, (v) => V.rules.textRange(v, 'Occupation', { required: false, min: 2, max: 100, noDigits: true }), {
    filterFn: V.stripDigitsAndBadNameChars,
    formatOnBlurFn: V.normalizeSpaces
  });
  V.bindField(regEmailEl, (v) => V.rules.email(v, true), {
    formatOnBlurFn: (v) => String(v ?? '').trim().toLowerCase()
  });
  V.bindField(regPinEl, (v) => V.rules.pin(v, true, 4, 32));

  // Bind Real-Time Validations — Staff Login
  const staffUserEl = document.getElementById('staffUser');
  const staffPassEl = document.getElementById('staffPass');
  V.bindField(staffUserEl, (v) => V.rules.username(v, true));
  V.bindField(staffPassEl, (v) => V.rules.pin(v, true, 4, 64));

  // Citizen Login Submit
  document.getElementById('citizenLoginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('citizenAuthError');
    errBox.style.display = 'none';

    const valid = V.validateAll([
      [citIdEl, (v) => V.rules.citizenIdentifier(v)],
      [citPinEl, (v) => V.rules.pin(v, true, 4, 64)]
    ]);
    if (!valid) return;

    try {
      const res = await fetch('api/auth.php?action=citizen_login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: citIdEl.value.trim(),
          pin: citPinEl.value.trim()
        })
      });
      const data = await res.json();
      if (!data.ok) {
        errBox.textContent = data.error || 'Login failed.';
        errBox.style.display = 'block';
        return;
      }
      window.location.href = data.redirect || 'citizen.html';
    } catch (err) {
      errBox.textContent = 'Connection error. Ensure XAMPP Apache & MySQL are running.';
      errBox.style.display = 'block';
    }
  });

  // Citizen Registration Submit
  document.getElementById('citizenRegisterForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('citizenAuthError');
    errBox.style.display = 'none';

    const valid = V.validateAll([
      [regFirstEl, (v) => V.rules.firstName(v, true)],
      [regMiEl, (v) => V.rules.middleInitial(v)],
      [regLastEl, (v) => V.rules.lastName(v, true)],
      [regDobEl, (v) => V.rules.dob(v, true)],
      [regHhEl, (v) => V.rules.householdDigits(v, false)],
      [regContactEl, (v) => V.rules.phMobile(v, true)],
      [regOccEl, (v) => V.rules.textRange(v, 'Occupation', { required: false, min: 2, max: 100 })],
      [regEmailEl, (v) => V.rules.email(v, true)],
      [regPinEl, (v) => V.rules.pin(v, true, 4, 32)]
    ]);
    if (!valid) return;

    try {
      const res = await fetch('api/auth.php?action=citizen_register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: V.normalizeSpaces(regFirstEl.value),
          middle_initial: V.formatMiddleInitial(regMiEl.value),
          last_name: V.normalizeSpaces(regLastEl.value),
          dob: regDobEl.value,
          gender: document.getElementById('regGender').value,
          civil_status: document.getElementById('regCivil').value,
          purok: document.getElementById('regPurok').value,
          household_no: regHhEl.value.trim(),
          contact: V.formatPhMobile(regContactEl.value),
          occupation: V.normalizeSpaces(regOccEl.value),
          email: regEmailEl.value.trim().toLowerCase(),
          pin: regPinEl.value.trim()
        })
      });
      const data = await res.json();
      if (!data.ok) {
        errBox.textContent = data.error || 'Registration failed.';
        errBox.style.display = 'block';
        return;
      }
      window.location.href = data.redirect || 'citizen.html';
    } catch (err) {
      errBox.textContent = 'Connection error. Ensure XAMPP Apache & MySQL are running.';
      errBox.style.display = 'block';
    }
  });

  // Staff Login Submit
  document.getElementById('staffLoginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('staffAuthError');
    errBox.style.display = 'none';

    const valid = V.validateAll([
      [staffUserEl, (v) => V.rules.username(v, true)],
      [staffPassEl, (v) => V.rules.pin(v, true, 4, 64)],
      [regOccEl, (v) => V.rules.textRange(v, 'Occupation', { required: false, min: 2, max: 100, noDigits: true })]
    ]);
    if (!valid) return;

    try {
      const res = await fetch('api/auth.php?action=staff_login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: staffUserEl.value.trim(),
          password: staffPassEl.value
        })
      });
      const data = await res.json();
      if (!data.ok) {
        errBox.textContent = data.error || 'Login failed.';
        errBox.style.display = 'block';
        return;
      }
      if (data.mfa_required) {
        window.location.href = data.redirect || 'verify_mfa.html';
        return;
      }
      window.location.href = data.redirect || 'admin.html';
    } catch (err) {
      errBox.textContent = 'Connection error. Ensure XAMPP Apache & MySQL are running.';
      errBox.style.display = 'block';
    }
  });

  // Certificate Verifier
  const verifyBtn = document.getElementById('verifyCodeBtn');
  const verifyInput = document.getElementById('verifyCodeInput');
  const verifyBox = document.getElementById('verifyResultBox');

  verifyInput.addEventListener('input', () => {
    verifyInput.value = verifyInput.value.replace(/[^a-zA-Z0-9-]/g, '').toUpperCase().slice(0, 20);
  });

  async function runVerify() {
    const code = verifyInput.value.trim().toUpperCase();
    verifyBox.className = 'gw-verify-result';
    const err = V.rules.certCode(code);
    if (err) {
      verifyBox.classList.add('err');
      verifyBox.textContent = err + ' (e.g. BSI-2026-1042 or CR-1042)';
      return;
    }
    try {
      const res = await fetch('api/auth.php?action=verify_certificate&code=' + encodeURIComponent(code));
      const data = await res.json();
      if (!data.ok) {
        verifyBox.classList.add('err');
        verifyBox.textContent = data.error || 'Certificate not found.';
        return;
      }
      const c = data.certificate;
      verifyBox.classList.add('ok');
      verifyBox.innerHTML = `<strong>✓ Verified Record (${c.control_no || c.request_code})</strong><br>` +
        `Document: <b>${c.cert_type}</b> &middot; Status: <b>${c.status}</b><br>` +
        `Issued To: <b>${c.resident_name}</b> (${c.purok}) &middot; Valid Until: ${c.valid_until || 'Dec 31, 2026'}`;
    } catch (err) {
      verifyBox.classList.add('err');
      verifyBox.textContent = 'Unable to reach verification service.';
    }
  }

  verifyBtn.addEventListener('click', runVerify);
  verifyInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') runVerify(); });
});
