<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Verify Sign-In — Barangay Sampaloc I</title>
  <link rel="stylesheet" href="assets/css/civic-theme.css">
  <link rel="stylesheet" href="assets/css/verify-mfa.css">
</head>
<body class="mfa-page">
  <div class="mfa-card">
    <div class="mfa-head">
      <img src="assets/img/sampaloc1-logo.png" alt="Barangay Sampaloc I" style="width:52px;height:52px;object-fit:contain;">
      <div>
        <h1 style="margin:0;font-size:20px;">Two-Step Verification</h1>
        <p style="margin:4px 0 0;font-size:13px;color:#64748b;" id="mfaSubText">Enter the 6-digit code from your Authenticator App to continue.</p>
      </div>
    </div>
    <div id="mfaVerifyError" class="mfa-banner err" style="display:none;margin-bottom:14px;"></div>
    <form id="mfaVerifyForm">
      <input type="hidden" id="otpCodeHidden" name="otp_code" value="">
      <div class="mfa-otp-grid" data-otp-target="otpCodeHidden">
        <input class="mfa-digit" type="text" inputmode="numeric" autofocus>
        <input class="mfa-digit" type="text" inputmode="numeric">
        <input class="mfa-digit" type="text" inputmode="numeric">
        <input class="mfa-digit" type="text" inputmode="numeric">
        <input class="mfa-digit" type="text" inputmode="numeric">
        <input class="mfa-digit" type="text" inputmode="numeric">
      </div>
      <div style="display:flex;gap:10px;margin-top:16px;">
        <button type="submit" id="verifySubmitBtn" class="btn btn-navy" style="flex:1;">Verify & Sign In</button>
        <a href="index.html" class="btn btn-outline" id="cancelMfaBtn">Cancel</a>
      </div>
    </form>
  </div>
  <script src="https://unpkg.com/lucide@latest"></script>
  <script src="https://cdn.jsdelivr.net/npm/otpauth@9/dist/otpauth.umd.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
  <script src="assets/js/supabase-config.js"></script>
  <script src="assets/js/supabase-bridge.js"></script>
  <script src="assets/js/verify-mfa.js?v=2"></script>
  <script>
    document.getElementById('cancelMfaBtn')?.addEventListener('click', () => {
      localStorage.removeItem('bsi_pending_mfa_user');
    });

    document.getElementById('mfaVerifyForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const pending = JSON.parse(localStorage.getItem('bsi_pending_mfa_user') || 'null');
      if (!pending) { window.location.href = 'index.html'; return; }

      const errBox = document.getElementById('mfaVerifyError');
      const submitBtn = document.getElementById('verifySubmitBtn');
      const code = (document.getElementById('otpCodeHidden')?.value || '').replace(/\D/g, '');

      if (pending.totp_secret && window.OTPAuth) {
        const totp = new OTPAuth.TOTP({
          algorithm: 'SHA1',
          digits: 6,
          period: 30,
          secret: OTPAuth.Secret.fromBase32(pending.totp_secret)
        });
        if (totp.validate({ token: code, window: 1 }) === null) {
          if (errBox) {
            errBox.textContent = 'Invalid or expired 6-digit Authenticator code. Please try again.';
            errBox.style.display = 'flex';
          }
          if (submitBtn) submitBtn.disabled = false;
          return;
        }
      }

      localStorage.setItem('bsi_staff_user', JSON.stringify(pending));
      localStorage.removeItem('bsi_pending_mfa_user');
      window.location.href = 'admin.html';
    });
  </script>
</body>
</html>
