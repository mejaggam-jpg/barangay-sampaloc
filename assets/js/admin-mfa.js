document.addEventListener('DOMContentLoaded', () => {
  function activateAdminView(pageId, highlightPage) {
    document.querySelectorAll('.page').forEach((p) => p.classList.remove('active'));
    const target = document.getElementById(`page-${pageId}`);
    if (target) target.classList.add('active');

    document.querySelectorAll('.sidebar .nav-item').forEach((n) => n.classList.remove('active'));
    const navSelector = `.sidebar .nav-item[data-page="${highlightPage || pageId}"]`;
    const activeNav = document.querySelector(navSelector);
    if (activeNav) activeNav.classList.add('active');

    document.getElementById('adminSidebar')?.classList.remove('open');
  }

  document.getElementById('openMfaSubpageBtn')?.addEventListener('click', () => {
    activateAdminView('mfa-settings', 'settings');
    initTotpSetup();
  });

  document.getElementById('backToSettingsBtn')?.addEventListener('click', () => {
    activateAdminView('settings', 'settings');
  });

  document.getElementById('navCivicHubBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    activateAdminView('civic-hub', 'civic-hub');
  });

  const params = new URLSearchParams(window.location.search);
  const queryPage = params.get('page');
  const hashPage = window.location.hash.replace('#', '');

  if (queryPage === 'mfa-settings') {
    activateAdminView('mfa-settings', 'settings');
  } else if (queryPage === 'civic-hub' || hashPage === 'civic-hub') {
    activateAdminView('civic-hub', 'civic-hub');
  } else if (queryPage === 'settings') {
    activateAdminView('settings', 'settings');
  } else if (hashPage) {
    const navByHash = document.querySelector(`.sidebar .nav-item[data-page="${hashPage}"]`);
    if (navByHash) navByHash.click();
  }

  // ==================== REAL TOTP QR & LINKING ====================
  let pendingSecret = '';

  function showMfaBanner(ok, msg) {
    const banner = document.getElementById('mfaFlashBanner');
    const txt = document.getElementById('mfaFlashText');
    if (banner && txt) {
      banner.style.display = 'flex';
      banner.className = 'mfa-banner ' + (ok ? 'ok' : 'err');
      txt.textContent = msg;
    }
  }

  function updateMfaBadges(staff) {
    const enabled = Number(staff?.mfa_enabled) === 1 && staff?.mfa_method && staff.mfa_method !== 'none';
    const label = enabled ? `Active (${String(staff.mfa_method).toUpperCase()})` : 'Disabled';
    document.querySelectorAll('#page-settings .panel .badge, #page-mfa-settings .page-actions .badge').forEach((b) => {
      if (b.textContent.includes('Disabled') || b.textContent.includes('Active')) {
        b.className = 'badge ' + (enabled ? 'success' : 'neutral');
        b.textContent = label;
      }
    });
    const appLinkedBadge = document.querySelector('#page-mfa-settings .panel-head .badge');
    if (appLinkedBadge) {
      const linked = Boolean(staff?.totp_secret);
      appLinkedBadge.className = 'badge ' + (linked ? 'info' : 'neutral');
      appLinkedBadge.textContent = `App Linked: ${linked ? 'Yes' : 'No'}`;
    }
  }

  function initTotpSetup(forceNew = false) {
    if (!window.OTPAuth) return;
    const staff = JSON.parse(localStorage.getItem('bsi_staff_user') || '{}');
    updateMfaBadges(staff);

    if (forceNew || !pendingSecret) {
      const secretObj = (!forceNew && staff.totp_secret)
        ? OTPAuth.Secret.fromBase32(staff.totp_secret)
        : new OTPAuth.Secret({ size: 20 });
      pendingSecret = secretObj.base32;
    }

    const totp = new OTPAuth.TOTP({
      issuer: 'Barangay Sampaloc I',
      label: staff.username || staff.email || 'admin',
      algorithm: 'SHA1',
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(pendingSecret)
    });

    const qrImg = document.querySelector('#page-mfa-settings .mfa-qr-row img');
    const secretCodeEl = document.querySelector('#page-mfa-settings .mfa-secret-code');
    if (qrImg) {
      qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(totp.toString())}`;
    }
    if (secretCodeEl) {
      secretCodeEl.textContent = pendingSecret;
    }
  }

  // Generate New QR Code button
  document.querySelector('#page-mfa-settings a[href*="new_secret=1"]')?.addEventListener('click', (e) => {
    e.preventDefault();
    initTotpSetup(true);
    showMfaBanner(true, 'Generated a new QR code. Scan it and enter the 6-digit code to link.');
  });

  // Verify & Link Authenticator App form
  const confirmForm = document.querySelector('#page-mfa-settings input[name="mfa_action"][value="confirm_totp"]')?.closest('form');
  confirmForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const codeInput = document.getElementById('totp_confirm_code');
    const code = (codeInput?.value || '').replace(/\D/g, '');
    if (code.length !== 6) {
      showMfaBanner(false, 'Please enter a valid 6-digit code from your authenticator app.');
      return;
    }

    const totp = new OTPAuth.TOTP({
      algorithm: 'SHA1',
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(pendingSecret)
    });

    const delta = totp.validate({ token: code, window: 1 });
    if (delta === null) {
      showMfaBanner(false, 'Invalid 6-digit code. Make sure your phone clock is synced and try again.');
      return;
    }

    const res = await fetch('api/admin.php?action=save_mfa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        totp_secret: pendingSecret,
        mfa_method: 'totp'
      })
    });
    const json = await res.json();
    if (!json.ok) {
      showMfaBanner(false, json.error || 'Could not save Authenticator App.');
      return;
    }

    const methodSelect = document.getElementById('mfaMethodSelect');
    if (methodSelect) methodSelect.value = 'totp';
    if (codeInput) codeInput.value = '';
    updateMfaBadges(JSON.parse(localStorage.getItem('bsi_staff_user') || '{}'));
    showMfaBanner(true, 'Authenticator App verified and linked! Sign-in now requires your 6-digit TOTP code.');
  });

  initTotpSetup(params.get('new_secret') === '1');
});
