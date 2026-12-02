document.addEventListener('DOMContentLoaded', () => {
  if (window.lucide) lucide.createIcons();

  const grids = Array.from(document.querySelectorAll('.mfa-otp-grid'));
  const form = document.getElementById('mfaVerifyForm');
  const submitBtn = document.getElementById('verifySubmitBtn');

  function syncGrid(grid) {
    const targetId = grid.dataset.otpTarget;
    const hiddenInput = document.getElementById(targetId);
    const boxes = Array.from(grid.querySelectorAll('.mfa-digit'));
    const code = boxes.map((b) => b.value.replace(/\D/g, '')).join('');
    if (hiddenInput) hiddenInput.value = code;
    boxes.forEach((b) => b.classList.toggle('is-filled', b.value !== ''));
    return code;
  }

  function allGridsComplete() {
    return grids.every((g) => syncGrid(g).length === 6);
  }

  function maybeAutoSubmit() {
    if (allGridsComplete() && form) {
      if (submitBtn) submitBtn.disabled = true;
      form.submit();
    }
  }

  grids.forEach((grid) => {
    const boxes = Array.from(grid.querySelectorAll('.mfa-digit'));

    boxes.forEach((box, idx) => {
      // Remove maxlength block so typing over an existing digit works instantly
      box.removeAttribute('maxlength');

      box.addEventListener('focus', () => {
        box.select();
      });

      box.addEventListener('keydown', (e) => {
        // Instant single-digit entry + immediate jump to next box
        if (/^\d$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          box.value = e.key;
          syncGrid(grid);

          if (idx < boxes.length - 1) {
            boxes[idx + 1].focus();
          } else {
            maybeAutoSubmit();
          }
          return;
        }

        // Instant Backspace: clear current box (or previous if empty) and step back 1 box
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
          return;
        }

        if (e.key === 'ArrowLeft' && idx > 0) {
          e.preventDefault();
          boxes[idx - 1].focus();
        } else if (e.key === 'ArrowRight' && idx < boxes.length - 1) {
          e.preventDefault();
          boxes[idx + 1].focus();
        }
      });

      // Fallback for mobile keyboards / OS OTP autofill
      box.addEventListener('input', () => {
        const clean = box.value.replace(/\D/g, '');
        if (!clean) {
          box.value = '';
          syncGrid(grid);
          return;
        }

        if (clean.length > 1) {
          clean.slice(0, 6).split('').forEach((digit, offset) => {
            if (boxes[offset]) boxes[offset].value = digit;
          });
          boxes[Math.min(clean.length, 5)]?.focus();
        } else {
          box.value = clean;
          if (idx < boxes.length - 1) {
            boxes[idx + 1].focus();
          }
        }

        syncGrid(grid);
        maybeAutoSubmit();
      });

      box.addEventListener('paste', (e) => {
        const pasted = (e.clipboardData?.getData('text') || '').replace(/\D/g, '');
        if (!pasted) return;
        e.preventDefault();
        pasted.slice(0, 6).split('').forEach((digit, offset) => {
          if (boxes[offset]) boxes[offset].value = digit;
        });
        boxes[Math.min(pasted.length, 5)]?.focus();
        syncGrid(grid);
        maybeAutoSubmit();
      });
    });

    // Focus the first box immediately on load
    if (boxes[0] && boxes[0].hasAttribute('autofocus')) {
      boxes[0].focus();
    }
  });

  form?.addEventListener('submit', (e) => {
    if (!allGridsComplete()) {
      e.preventDefault();
      const firstEmpty = document.querySelector('.mfa-digit:not(.is-filled)');
      firstEmpty?.focus();
      return;
    }
    if (submitBtn) submitBtn.disabled = true;
  });

  // 30-second resend cooldown
  const resendBtn = document.getElementById('resendOtpBtn');
  const resendLabel = document.getElementById('resendOtpLabel');
  if (resendBtn && resendLabel) {
    let secondsLeft = 30;
    resendBtn.disabled = true;
    resendLabel.textContent = `Resend Code (${secondsLeft}s)`;

    const timer = setInterval(() => {
      secondsLeft -= 1;
      if (secondsLeft <= 0) {
        clearInterval(timer);
        resendBtn.disabled = false;
        resendLabel.textContent = 'Resend Code';
      } else {
        resendLabel.textContent = `Resend Code (${secondsLeft}s)`;
      }
    }, 1000);
  }
});