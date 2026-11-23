/**
 * contactForm.js
 * Secure Web3Forms frontend integration for Haus & Co:
 *  - Reads access key strictly from Vite env (import.meta.env.VITE_WEB3FORMS_ACCESS_KEY)
 *    so no keys are ever hardcoded or committed into public source code.
 *  - Supports Web3Forms recommended spam protection:
 *      1. Hidden botcheck honeypot checkbox
 *      2. Optional zero-config Web3Forms hCaptcha (enabled via VITE_WEB3FORMS_HCAPTCHA=true)
 *      3. Minimum human dwell-time guard & submission cooldown
 *  - Accessible front-end validation (inline field errors + focusable error summary)
 *  - Animated loading spinner, animated SVG checkmark success view, and graceful error handling
 */

import gsap from 'gsap';

const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';
const MIN_HUMAN_DWELL_MS = 2200;
const SUBMIT_COOLDOWN_MS = 12000;

export function initContactForm({ reducedMotion = false } = {}) {
  initCopyEmail();

  const form = document.getElementById('contactForm');
  const errorSummary = document.getElementById('formErrorSummary');
  const errorSummaryList = document.getElementById('formErrorSummaryList');
  const errorBanner = document.getElementById('formErrorBanner');
  const submitBtn = document.getElementById('contactSubmitBtn');
  const submitText = document.getElementById('contactSubmitText');
  const successView = document.getElementById('formSuccessView');
  const successBody = document.getElementById('formSuccessBody');
  const resetBtn = document.getElementById('formResetBtn');
  const hcaptchaWrap = document.getElementById('hcaptchaWrap');

  if (!form || !submitBtn) return;

  const accessKey = (import.meta.env.VITE_WEB3FORMS_ACCESS_KEY || '').trim();
  const useHCaptcha = String(import.meta.env.VITE_WEB3FORMS_HCAPTCHA || '').toLowerCase() === 'true';

  // Load Web3Forms zero-config hCaptcha script only when explicitly enabled
  if (useHCaptcha && hcaptchaWrap) {
    hcaptchaWrap.hidden = false;
    if (!document.querySelector('script[src*="web3forms.com/client/script.js"]')) {
      const script = document.createElement('script');
      script.src = 'https://web3forms.com/client/script.js';
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
  }

  const formLoadedAt = Date.now();
  let lastSubmitAt = 0;

  const fields = {
    name: {
      input: document.getElementById('contactName'),
      error: document.getElementById('errorName'),
      wrap: form.querySelector('[data-field="name"]'),
      validate(val) {
        if (!val.trim()) return 'Enter your full name.';
        if (val.trim().length < 2) return 'Please enter at least 2 characters for your name.';
        return '';
      },
    },
    email: {
      input: document.getElementById('contactEmail'),
      error: document.getElementById('errorEmail'),
      wrap: form.querySelector('[data-field="email"]'),
      validate(val) {
        const trimmed = val.trim();
        if (!trimmed) return 'Enter your email address.';
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
        if (!emailRegex.test(trimmed)) return 'Enter a valid email address (for example, name@domain.lk).';
        return '';
      },
    },
    role: {
      input: document.getElementById('contactRole'),
      error: document.getElementById('errorRole'),
      wrap: form.querySelector('[data-field="role"]'),
      validate(val) {
        if (!val) return 'Select which Haus & Co portal matches you.';
        return '';
      },
    },
    message: {
      input: document.getElementById('contactMessage'),
      error: document.getElementById('errorMessage'),
      wrap: form.querySelector('[data-field="message"]'),
      validate(val) {
        const trimmed = val.trim();
        if (!trimmed) return 'Share a short note about your build, district, or inquiry.';
        if (trimmed.length < 10) return 'Please write at least 10 characters so our team can respond helpfully.';
        return '';
      },
    },
  };

  function setFieldError(key, message) {
    const field = fields[key];
    if (!field || !field.input) return;
    const hasError = Boolean(message);
    field.wrap?.classList.toggle('has-error', hasError);
    field.input.setAttribute('aria-invalid', String(hasError));
    if (field.error) field.error.textContent = message;
  }

  // Live clear on input once a field has an error
  Object.entries(fields).forEach(([key, field]) => {
    field.input?.addEventListener('input', () => {
      if (field.wrap?.classList.contains('has-error')) {
        setFieldError(key, field.validate(field.input.value));
      }
    });
  });

  function validateAll() {
    const errors = [];
    Object.entries(fields).forEach(([key, field]) => {
      const msg = field.validate(field.input?.value || '');
      setFieldError(key, msg);
      if (msg) {
        errors.push({ id: field.input.id, message: msg });
      }
    });

    if (useHCaptcha) {
      const token = form.querySelector('textarea[name="h-captcha-response"]')?.value?.trim();
      if (!token) {
        errors.push({ id: 'hcaptchaWrap', message: 'Complete the hCaptcha verification before sending.' });
      }
    }

    if (errors.length) {
      if (errorSummary && errorSummaryList) {
        errorSummaryList.innerHTML = errors
          .map((err) => `<li><a href="#${err.id}">${err.message}</a></li>`)
          .join('');
        errorSummary.hidden = false;
        errorSummary.focus();
      }
      return false;
    }

    if (errorSummary) errorSummary.hidden = true;
    return true;
  }

  function setLoading(loading) {
    submitBtn.disabled = loading;
    submitBtn.classList.toggle('is-loading', loading);
    if (submitText) {
      submitText.textContent = loading ? 'Sending…' : 'Register interest';
    }
  }

  function showErrorBanner(htmlMessage) {
    if (!errorBanner) return;
    errorBanner.innerHTML = htmlMessage;
    errorBanner.hidden = false;
    if (!reducedMotion) {
      gsap.fromTo(errorBanner, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out' });
    }
  }

  function showSuccessState(senderName) {
    form.hidden = true;
    if (errorSummary) errorSummary.hidden = true;
    if (errorBanner) errorBanner.hidden = true;

    if (successBody && senderName) {
      successBody.textContent = `Thank you, ${senderName}. Our Haus & Co team at hausandco.hq@gmail.com has received your inquiry and will reply shortly.`;
    }

    if (successView) {
      successView.hidden = false;
      if (!reducedMotion) {
        gsap.fromTo(
          successView,
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.65, ease: 'expo.out' }
        );

        const checkPath = document.getElementById('successCheckPath');
        if (checkPath && typeof checkPath.getTotalLength === 'function') {
          const len = checkPath.getTotalLength();
          gsap.fromTo(
            checkPath,
            { strokeDasharray: len, strokeDashoffset: len },
            { strokeDashoffset: 0, duration: 0.65, delay: 0.15, ease: 'power3.out' }
          );
        }
      }
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (errorBanner) errorBanner.hidden = true;

    // Anti-spam check 1: Hidden Web3Forms botcheck honeypot
    const botcheck = form.querySelector('input[name="botcheck"]');
    if (botcheck?.checked) {
      // Silently decline automated bot submissions
      showSuccessState('friend');
      return;
    }

    // Anti-spam check 2: Dwell-time & rapid-resubmit cooldown
    const now = Date.now();
    if (now - formLoadedAt < MIN_HUMAN_DWELL_MS) {
      showErrorBanner('Please take a moment to review your details before submitting.');
      return;
    }
    if (lastSubmitAt && now - lastSubmitAt < SUBMIT_COOLDOWN_MS) {
      showErrorBanner('Your request was just sent. Please wait a few seconds before sending another.');
      return;
    }

    if (!validateAll()) return;

    // Ensure access key is injected via environment variable (never hardcoded in repo)
    if (!accessKey) {
      showErrorBanner(
        'Email delivery is ready for your Web3Forms key: add <code>VITE_WEB3FORMS_ACCESS_KEY</code> in <code>.env.local</code> (see README), or write directly to <a href="mailto:hausandco.hq@gmail.com">hausandco.hq@gmail.com</a>.'
      );
      return;
    }

    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());
    payload.access_key = accessKey;
    payload.botcheck = false;

    setLoading(true);

    try {
      const response = await fetch(WEB3FORMS_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok && data.success) {
        lastSubmitAt = Date.now();
        const firstName = (fields.name.input?.value || '').trim().split(/\s+/)[0];
        form.reset();
        if (typeof window.hcaptcha !== 'undefined') {
          window.hcaptcha.reset();
        }
        showSuccessState(firstName);
      } else {
        showErrorBanner(
          `${data.message || 'We could not send your message right now.'} You can try again or email <a href="mailto:hausandco.hq@gmail.com">hausandco.hq@gmail.com</a> directly.`
        );
      }
    } catch {
      showErrorBanner(
        'Network interruption while reaching Web3Forms. Please check your connection or email <a href="mailto:hausandco.hq@gmail.com">hausandco.hq@gmail.com</a>.'
      );
    } finally {
      setLoading(false);
    }
  });

  resetBtn?.addEventListener('click', () => {
    if (successView) successView.hidden = true;
    form.hidden = false;
    fields.name.input?.focus();
  });
}

function initCopyEmail() {
  const btn = document.getElementById('copyEmailBtn');
  if (!btn) return;

  btn.addEventListener('click', async () => {
    const email = btn.dataset.email || 'hausandco.hq@gmail.com';
    try {
      await navigator.clipboard.writeText(email);
      const original = btn.textContent;
      btn.textContent = 'Copied';
      window.setTimeout(() => {
        btn.textContent = original;
      }, 2000);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  });
}
