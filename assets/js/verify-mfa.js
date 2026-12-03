<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Two-Step Verification — Barangay Sampaloc I</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/css/verify-mfa.css">
</head>
<body class="mfa-page">
  <div class="mfa-shell">
    <div class="mfa-card">
      <div class="mfa-gold-strip"></div>

      <div class="mfa-brand">
        <img src="assets/img/sampaloc1-logo.png" alt="Barangay Sampaloc I Seal" class="mfa-seal">
        <div class="mfa-brand-copy">
          <span class="mfa-kicker">Barangay Sampaloc I</span>
          <h1>Two-Step Verification</h1>
        </div>
        <div class="mfa-shield-pill" aria-hidden="true">
          <i data-lucide="shield-check"></i>
        </div>
      </div>

      <div class="mfa-user-banner">
        <div class="mfa-user-avatar" id="mfaUserAvatar">--</div>
        <div class="mfa-user-meta">
          <div class="mfa-user-name" id="mfaUserName">Barangay Staff</div>
          <div class="mfa-user-sub" id="mfaSubText">Complete verification to access the Admin Portal.</div>
        </div>
      </div>

      <div id="mfaVerifyAlert" class="mfa-alert is-err" style="display:none;">
        <i data-lucide="alert-circle"></i>
        <span id="mfaVerifyAlertText"></span>
      </div>

      <form id="mfaVerifyForm" autocomplete="off">
        <!-- Email OTP Section -->
        <div class="mfa-group" id="emailOtpGroup" style="display:none;">
          <input type="hidden" id="emailOtpHidden" value="">
          <div class="mfa-group-head">
            <label><i data-lucide="mail"></i> Email Verification Code</label>
            <span class="mfa-hint">Expires in 5 min</span>
          </div>
          <div class="mfa-otp-grid" data-otp-target="emailOtpHidden">
            <input class="mfa-digit" type="text" inputmode="numeric">
            <input class="mfa-digit" type="text" inputmode="numeric">
            <input class="mfa-digit" type="text" inputmode="numeric">
            <input class="mfa-digit" type="text" inputmode="numeric">
            <input class="mfa-digit" type="text" inputmode="numeric">
            <input class="mfa-digit" type="text" inputmode="numeric">
          </div>
        </div>

        <!-- Microsoft / Google Authenticator Section -->
        <div class="mfa-group" id="totpOtpGroup" style="display:none;">
          <input type="hidden" id="totpOtpHidden" value="">
          <div class="mfa-group-head">
            <label><i data-lucide="smartphone"></i> Authenticator App Code</label>
            <span class="mfa-hint">Microsoft / Google Auth</span>
          </div>
          <div class="mfa-otp-grid" data-otp-target="totpOtpHidden">
            <input class="mfa-digit" type="text" inputmode="numeric">
            <input class="mfa-digit" type="text" inputmode="numeric">
            <input class="mfa-digit" type="text" inputmode="numeric">
            <input class="mfa-digit" type="text" inputmode="numeric">
            <input class="mfa-digit" type="text" inputmode="numeric">
            <input class="mfa-digit" type="text" inputmode="numeric">
          </div>
        </div>

        <button type="submit" id="verifySubmitBtn" class="mfa-btn mfa-btn-primary">
          <i data-lucide="lock-open"></i> Verify & Sign In
        </button>
      </form>

      <div class="mfa-resend-form" id="resendWrap" style="display:none;">
        <button type="button" id="resendOtpBtn" class="mfa-btn mfa-btn-secondary">
          <i data-lucide="refresh-cw"></i> <span id="resendOtpLabel">Resend Email Code</span>
        </button>
      </div>

      <div class="mfa-footer">
        <a href="index.html" class="mfa-back-link" id="cancelMfaBtn">
          <i data-lucide="arrow-left"></i> Cancel and return to Sign In
        </a>
      </div>
    </div>
  </div>

  <script src="https://unpkg.com/lucide@latest"></script>
  <script src="https://cdn.jsdelivr.net/npm/otpauth@9/dist/otpauth.umd.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
  <script src="assets/js/supabase-config.js"></script>
  <script src="assets/js/supabase-bridge.js"></script>
  <script>
    document.addEventListener('DOMContentLoaded', () => {
      if (window.lucide) lucide.createIcons();

      let pending = JSON.parse(localStorage.getItem('bsi_pending_mfa_user') || 'null');
      if (!pending) { window.location.replace('index.html'); return; }

      const method = pending.mfa_method || 'totp';
      const needsEmail = method === 'email' || method === 'both';
      const needsTotp = method === 'totp' || method === 'both';

      const fullName = pending.full_name || pending.username || 'Barangay Staff';
      document.getElementById('mfaUserName').textContent = fullName;
      document.getElementById('mfaUserAvatar').textContent = fullName.split(' ').filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'BS';

      const subText = document.getElementById('mfaSubText');
      if (method === 'both') {
        subText.innerHTML = `Enter the 6-digit code sent to <strong>${pending.email || 'your email'}</strong> and your <strong>Microsoft Authenticator</strong> code.`;
      } else if (method === 'email') {
        subText.innerHTML = `We sent a 6-digit code to <strong>${pending.email || 'your email'}</strong>.`;
      } else {
        subText.innerHTML = `Open <strong>Microsoft Authenticator</strong> and enter the live 6-digit code.`;
      }

      if (needsEmail) {
        document.getElementById('emailOtpGroup').style.display = 'block';
        document.getElementById('resendWrap').style.display = 'block';
      }
      if (needsTotp) {
        document.getElementById('totpOtpGroup').style.display = 'block';
      }

      const activeGrids = Array.from(document.querySelectorAll('.mfa-otp-grid')).filter((g) => g.closest('.mfa-group').style.display !== 'none');
      const form = document.getElementById('mfaVerifyForm');
      const submitBtn = document.getElementById('verifySubmitBtn');
      const alertBox = document.getElementById('mfaVerifyAlert');
      const alertText = document.getElementById('mfaVerifyAlertText');

      function showAlert(msg, isOk = false) {
        alertBox.className = 'mfa-alert ' + (isOk ? 'is-ok' : 'is-err');
        alertText.textContent = msg;
        alertBox.style.display = 'flex';
        if (!isOk) submitBtn.disabled = false;
      }

      function syncGrid(grid) {
        const hidden = document.getElementById(grid.dataset.otpTarget);
        const boxes = Array.from(grid.querySelectorAll('.mfa-digit'));
        const code = boxes.map((b) => b.value.replace(/\D/g, '')).join('');
        if (hidden) hidden.value = code;
        boxes.forEach((b) => b.classList.toggle('is-filled', b.value !== ''));
        return code;
      }

      function allComplete() {
        return activeGrids.every((g) => syncGrid(g).length === 6);
      }

      activeGrids.forEach((grid, gridIdx) => {
        const boxes = Array.from(grid.querySelectorAll('.mfa-digit'));
        if (gridIdx === 0 && boxes[0]) boxes[0].focus();

        boxes.forEach((box, idx) => {
          box.addEventListener('focus', () => box.select());
          box.addEventListener('keydown', (e) => {
            if (/^\d$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
              e.preventDefault();
              box.value = e.key;
              alertBox.style.display = 'none';
              syncGrid(grid);
              if (idx < boxes.length - 1) boxes[idx + 1].focus();
              else if (allComplete()) form.requestSubmit();
              else if (activeGrids[gridIdx + 1]) activeGrids[gridIdx + 1].querySelector('.mfa-digit')?.focus();
              return;
            }
            if (e.key === 'Backspace') {
              e.preventDefault();
              if (box.value !== '') {
                box.value = '';
                syncGrid(grid);
                if (idx > 0) boxes[idx - 1].focus();
              } else if (idx > 0) {
                boxes[idx - 1].value = '';
                syncGrid(grid);
                boxes[idx - 1].focus();
              }
            } else if (e.key === 'ArrowLeft' && idx > 0) {
              e.preventDefault();
              boxes[idx - 1].focus();
            } else if (e.key === 'ArrowRight' && idx < boxes.length - 1) {
              e.preventDefault();
              boxes[idx + 1].focus();
            }
          });

          box.addEventListener('paste', (e) => {
            const pasted = (e.clipboardData?.getData('text') || '').replace(/\D/g, '');
            if (!pasted) return;
            e.preventDefault();
            pasted.slice(0, 6).split('').forEach((d, i) => { if (boxes[i]) boxes[i].value = d; });
            syncGrid(grid);
            if (allComplete()) form.requestSubmit();
          });
        });
      });

      // Resend Email OTP with 30s cooldown
      const resendBtn = document.getElementById('resendOtpBtn');
      const resendLabel = document.getElementById('resendOtpLabel');
      function startCooldown() {
        let sec = 30;
        resendBtn.disabled = true;
        resendLabel.textContent = `Resend Email Code (${sec}s)`;
        const timer = setInterval(() => {
          sec -= 1;
          if (sec <= 0) {
            clearInterval(timer);
            resendBtn.disabled = false;
            resendLabel.textContent = 'Resend Email Code';
          } else {
            resendLabel.textContent = `Resend Email Code (${sec}s)`;
          }
        }, 1000);
      }
      if (needsEmail) startCooldown();

      resendBtn?.addEventListener('click', async () => {
        resendBtn.disabled = true;
        resendLabel.textContent = 'Sending...';
        const res = await fetch('api/auth.php?action=resend_email_otp', { method: 'POST' });
        const json = await res.json();
        if (!json.ok) {
          showAlert(json.error || 'Failed to resend code.');
          resendBtn.disabled = false;
          resendLabel.textContent = 'Resend Email Code';
          return;
        }
        pending = JSON.parse(localStorage.getItem('bsi_pending_mfa_user') || 'null');
        showAlert('A new 6-digit code has been sent to your email.', true);
        startCooldown();
      });

      document.getElementById('cancelMfaBtn')?.addEventListener('click', () => {
        localStorage.removeItem('bsi_pending_mfa_user');
      });

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!allComplete()) {
          showAlert('Please enter all required 6-digit codes.');
          return;
        }
        submitBtn.disabled = true;
        pending = JSON.parse(localStorage.getItem('bsi_pending_mfa_user') || 'null');

        if (needsEmail) {
          const emailCode = document.getElementById('emailOtpHidden').value;
          const expired = pending.email_otp_expires_at && Date.now() > new Date(pending.email_otp_expires_at).getTime();
          if (expired) {
            showAlert('Your Email OTP has expired. Click "Resend Email Code" to get a new one.');
            return;
          }
          if (emailCode !== String(pending.email_otp_hash || '')) {
            showAlert('Invalid Email verification code. Please check your inbox and try again.');
            return;
          }
        }

        if (needsTotp && pending.totp_secret && window.OTPAuth) {
          const totpCode = document.getElementById('totpOtpHidden').value;
          const totp = new OTPAuth.TOTP({
            algorithm: 'SHA1',
            digits: 6,
            period: 30,
            secret: OTPAuth.Secret.fromBase32(pending.totp_secret)
          });
          if (totp.validate({ token: totpCode, window: 1 }) === null) {
            showAlert('Invalid or expired Authenticator App code. Check Microsoft Authenticator and try again.');
            return;
          }
        }

        localStorage.setItem('bsi_staff_user', JSON.stringify(pending));
        localStorage.removeItem('bsi_pending_mfa_user');
        window.location.href = 'admin.html';
      });
    });
  </script>
</body>
</html>
