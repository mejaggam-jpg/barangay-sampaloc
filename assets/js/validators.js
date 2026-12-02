// Barangay Sampaloc I — Unified Real-Time Input Validation & Sanitization Library
(function (window) {
  'use strict';

  const NAME_PART_RE = /^[A-Za-zÀ-ÖØ-öø-ÿÑñ]+(?:[ '-][A-Za-zÀ-ÖØ-öø-ÿÑñ]+)*$/;
  const MI_RE = /^[A-Za-zÀ-ÖØ-öø-ÿÑñ]{1,2}\.?$/;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
  const PH_MOBILE_RE = /^\+63\d{10}$/;
  const RES_ID_RE = /^RS-\d{5}$/i;
  const CERT_CODE_RE = /^(BSI-\d{4}-[A-Z0-9]{3,10}|CR-\d{3,10})$/i;
  const USERNAME_RE = /^[a-zA-Z][a-zA-Z0-9._-]{2,29}$/;

  function normalizeSpaces(val) {
    return String(val ?? '').replace(/\s+/g, ' ').trim();
  }

  function stripDigitsAndBadNameChars(val) {
    // Allow letters (including accented/Ñ), spaces, hyphens, apostrophes only
    return String(val ?? '').replace(/[^A-Za-zÀ-ÖØ-öø-ÿÑñ '-]/g, '');
  }

  function sanitizeMiddleInitial(val) {
    // Allow up to 2 letters and optional trailing period; block digits
    let letters = String(val ?? '').replace(/[^A-Za-zÀ-ÖØ-öø-ÿÑñ]/g, '').slice(0, 2).toUpperCase();
    const hasDot = String(val ?? '').includes('.');
    if (!letters) return '';
    return hasDot ? letters + '.' : letters;
  }

  function formatMiddleInitial(val) {
    const letters = String(val ?? '').replace(/[^A-Za-zÀ-ÖØ-öø-ÿÑñ]/g, '').slice(0, 2).toUpperCase();
    return letters ? letters + '.' : '';
  }

  function composeFullName(first, mi, last) {
    const f = normalizeSpaces(first);
    const m = formatMiddleInitial(mi);
    const l = normalizeSpaces(last);
    return m ? `${f} ${m} ${l}` : `${f} ${l}`;
  }

  function splitLegacyFullName(fullName) {
    const parts = normalizeSpaces(fullName).split(' ').filter(Boolean);
    if (parts.length === 0) return { first_name: '', middle_initial: '', last_name: '' };
    if (parts.length === 1) return { first_name: parts[0], middle_initial: '', last_name: '' };
    if (parts.length === 2) return { first_name: parts[0], middle_initial: '', last_name: parts[1] };
    // Check if second-to-last token looks like a middle initial (1-2 letters with optional dot)
    const maybeMi = parts[parts.length - 2];
    if (MI_RE.test(maybeMi)) {
      return {
        first_name: parts.slice(0, parts.length - 2).join(' '),
        middle_initial: formatMiddleInitial(maybeMi),
        last_name: parts[parts.length - 1]
      };
    }
    return {
      first_name: parts.slice(0, parts.length - 1).join(' '),
      middle_initial: '',
      last_name: parts[parts.length - 1]
    };
  }

  function stripNonDigits(val) {
  return String(val ?? '').replace(/\D+/g, '');
}

function extractPh10Digits(val) {
    let digits = String(val ?? '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.startsWith('63') && digits.length >= 11) {
      digits = digits.slice(2);
    }
    if (digits.startsWith('0')) {
      digits = digits.slice(1);
    }
    return digits.slice(0, 10);
  }

  function formatPhMobile(val) {
    const ten = extractPh10Digits(val);
    return ten ? '+63' + ten : '';
  }

  const rules = {
    firstName(val, required = true) {
      const v = normalizeSpaces(val);
      if (!v) return required ? 'First name is required.' : '';
      if (/\d/.test(v)) return 'First name cannot contain numbers.';
      if (!NAME_PART_RE.test(v)) return 'Use letters only (spaces, hyphens, or apostrophes allowed).';
      if (v.length < 2 || v.length > 60) return 'First name must be 2–60 characters.';
      return '';
    },
    middleInitial(val) {
      const v = String(val ?? '').trim();
      if (!v) return '';
      if (/\d/.test(v)) return 'Middle initial cannot contain numbers.';
      if (!MI_RE.test(v)) return 'Enter 1–2 letters only (e.g. M or M.) or leave blank.';
      return '';
    },
    lastName(val, required = true) {
      const v = normalizeSpaces(val);
      if (!v) return required ? 'Last name is required.' : '';
      if (/\d/.test(v)) return 'Last name cannot contain numbers.';
      if (!NAME_PART_RE.test(v)) return 'Use letters only (spaces, hyphens, or apostrophes allowed).';
      if (v.length < 2 || v.length > 60) return 'Last name must be 2–60 characters.';
      return '';
    },
    email(val, required = true) {
      const v = String(val ?? '').trim();
      if (!v) return required ? 'Email address is required.' : '';
      if (!EMAIL_RE.test(v)) return 'Enter a valid email address (e.g. name@email.com).';
      return '';
    },
    phMobile(val, required = true) {
      const v = String(val ?? '').trim();
      if (!v || v === '+63') {
        return required ? 'Mobile number is required (10 digits starting with 9).' : '';
      }
      if (/[A-Za-z]/.test(v)) return 'Mobile number cannot contain letters.';
      const compact = v.replace(/[\s\-()]/g, '');
      if (!/^(9\d{9}|\+639\d{9})$/.test(compact)) {
        return 'Enter 10 digits starting with 9 after +63 (e.g. 9171234567).';
      }
      return '';
    },
    dob(val, required = true) {
      const v = String(val ?? '').trim();
      if (!v) return required ? 'Date of birth is required.' : '';
      const d = new Date(v + 'T00:00:00');
      if (isNaN(d.getTime())) return 'Enter a valid date.';
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      const minDate = new Date();
      minDate.setFullYear(today.getFullYear() - 125);
      if (d > today) return 'Date of birth cannot be in the future.';
      if (d < minDate) return 'Please enter a realistic birth date.';
      return '';
    },
    householdDigits(val, required = true) {
      const v = String(val ?? '').trim();
      if (!v) return required ? 'Household number is required (5 digits).' : '';
      if (!/^\d{5}$/.test(v)) return 'Household number must be exactly 5 digits (e.g. 00231).';
      return '';
    },
    pin(val, required = true, min = 4, max = 32) {
      const v = String(val ?? '').trim();
      if (!v) return required ? 'PIN / Password is required.' : '';
      if (v.length < min) return `Must be at least ${min} characters.`;
      if (v.length > max) return `Cannot exceed ${max} characters.`;
      return '';
    },
    username(val, required = true) {
      const v = String(val ?? '').trim();
      if (!v) return required ? 'Username is required.' : '';
      if (!USERNAME_RE.test(v)) return 'Start with a letter; 3–30 chars (letters, numbers, ., _, -).';
      return '';
    },
    citizenIdentifier(val) {
      const v = String(val ?? '').trim();
      if (!v) return 'Resident ID or Email Address is required.';
      if (!RES_ID_RE.test(v) && !EMAIL_RE.test(v)) {
        return 'Enter a valid Resident ID (RS-00000) or Email Address.';
      }
      return '';
    },
    certCode(val) {
      const v = String(val ?? '').trim();
      if (!v) return 'Control Number or Request ID is required.';
      if (!CERT_CODE_RE.test(v)) return 'Use format BSI-YYYY-XXXX or CR-XXXX.';
      return '';
    },
    textRange(val, label, { required = true, min = 2, max = 255, noDigits = false } = {}) {
      const v = normalizeSpaces(val);
      if (!v) return required ? `${label} is required.` : '';
      if (/[<>]/.test(v)) return `${label} cannot contain < or > characters.`;
      if (noDigits && /\d/.test(v)) return `${label} cannot contain numbers.`;
      if (v.length < min) return `${label} must be at least ${min} characters.`;
      if (v.length > max) return `${label} cannot exceed ${max} characters.`;
      return '';
    },
    intRange(val, label, min, max) {
      const n = Number(val);
      if (!Number.isInteger(n) || n < min || n > max) {
        return `${label} must be a whole number between ${min} and ${max}.`;
      }
      return '';
    }
  };

  function getOrCreateErrorEl(inputEl) {
    if (!inputEl) return null;
    const field = inputEl.closest('.field') || inputEl.parentElement;
    if (!field) return null;
    let errEl = field.querySelector('.field-error[data-for="' + inputEl.id + '"]') || field.querySelector('.field-error');
    if (!errEl) {
      errEl = document.createElement('span');
      errEl.className = 'field-error';
      if (inputEl.id) errEl.dataset.for = inputEl.id;
      field.appendChild(errEl);
    }
    return errEl;
  }

  function setFieldState(inputEl, errorMsg) {
    if (!inputEl) return !errorMsg;
    const errEl = getOrCreateErrorEl(inputEl);
    const wrapEl = inputEl.closest('.ph-mobile-wrap');
    if (errorMsg) {
      inputEl.classList.add('invalid');
      inputEl.classList.remove('valid');
      wrapEl?.classList.add('invalid');
      wrapEl?.classList.remove('valid');
      inputEl.setAttribute('aria-invalid', 'true');
      if (errEl) {
        errEl.textContent = errorMsg;
        errEl.classList.add('show');
      }
      return false;
    } else {
      inputEl.classList.remove('invalid');
      wrapEl?.classList.remove('invalid');
      if (String(inputEl.value ?? '').trim() !== '') {
        inputEl.classList.add('valid');
        wrapEl?.classList.add('valid');
      } else {
        inputEl.classList.remove('valid');
        wrapEl?.classList.remove('valid');
      }
      inputEl.removeAttribute('aria-invalid');
      if (errEl) {
        errEl.textContent = '';
        errEl.classList.remove('show');
      }
      return true;
    }
  }

  function clearFieldState(inputEl) {
    if (!inputEl) return;
    const wrapEl = inputEl.closest('.ph-mobile-wrap');
    inputEl.classList.remove('invalid', 'valid');
    wrapEl?.classList.remove('invalid', 'valid');
    inputEl.removeAttribute('aria-invalid');
    const errEl = getOrCreateErrorEl(inputEl);
    if (errEl) {
      errEl.textContent = '';
      errEl.classList.remove('show');
    }
  }

  // Attach real-time filter & validation listeners to an input element
  function bindField(inputEl, validateFn, { filterFn = null, formatOnBlurFn = null } = {}) {
    if (!inputEl) return;
    if (filterFn) {
      inputEl.addEventListener('input', () => {
        const start = inputEl.selectionStart;
        const filtered = filterFn(inputEl.value);
        if (filtered !== inputEl.value) {
          inputEl.value = filtered;
          if (typeof start === 'number') {
            const pos = Math.min(start, filtered.length);
            inputEl.setSelectionRange(pos, pos);
          }
        }
        if (inputEl.classList.contains('invalid') || inputEl.dataset.touched === '1') {
          setFieldState(inputEl, validateFn(inputEl.value));
        }
      });
    } else {
      inputEl.addEventListener('input', () => {
        if (inputEl.classList.contains('invalid') || inputEl.dataset.touched === '1') {
          setFieldState(inputEl, validateFn(inputEl.value));
        }
      });
    }

    inputEl.addEventListener('blur', () => {
      inputEl.dataset.touched = '1';
      if (formatOnBlurFn && inputEl.value.trim() !== '') {
        inputEl.value = formatOnBlurFn(inputEl.value);
      }
      setFieldState(inputEl, validateFn(inputEl.value));
    });
  }

  function validateAll(bindings) {
    let firstInvalid = null;
    let allValid = true;
    for (const [el, fn] of bindings) {
      if (!el) continue;
      el.dataset.touched = '1';
      const msg = fn(el.value);
      const ok = setFieldState(el, msg);
      if (!ok) {
        allValid = false;
        if (!firstInvalid) firstInvalid = el;
      }
    }
    if (firstInvalid) {
      firstInvalid.focus();
    }
    return allValid;
  }

  window.FormValidator = {
    rules,
    normalizeSpaces,
    stripDigitsAndBadNameChars,
    sanitizeMiddleInitial,
    formatMiddleInitial,
    composeFullName,
    splitLegacyFullName,
    extractPh10Digits,
    formatPhMobile,
    toFullPhMobile: formatPhMobile,
    stripNonDigits,
    setFieldState,
    clearFieldState,
    bindField,
    validateAll
  };
})(window);
