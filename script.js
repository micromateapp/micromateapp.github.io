// Waitlist page: fills in the app name, runs the sign-up form and the share button.
// Settings come from config.js.
(function () {
  "use strict";

  const NAME = typeof SITE_NAME === "string" ? SITE_NAME : "";
  const EMAIL = typeof CONTACT_EMAIL === "string" ? CONTACT_EMAIL : "";
  const HOME = typeof SITE_URL === "string" ? SITE_URL : "";
  const ENDPOINT = typeof APPS_SCRIPT_URL === "string" ? APPS_SCRIPT_URL.trim() : "";
  const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/; // keep in step with apps-script/Code.gs
  const TIMEOUT_MS = 15000;
  const loadedAt = Date.now();

  // ---------- Name, contact email, year ----------

  if (NAME) {
    document.querySelectorAll("[data-site-name]").forEach((el) => { el.textContent = NAME; });
  }
  if (EMAIL) {
    document.querySelectorAll("[data-contact-email]").forEach((link) => {
      link.href = "mailto:" + EMAIL;
      link.textContent = EMAIL;
    });
  }
  document.querySelectorAll("[data-year]").forEach((el) => { el.textContent = String(new Date().getFullYear()); });

  // ---------- Sign-up form ----------

  const form = document.getElementById("waitlist-form");
  if (!form) return;

  const els = form.elements;
  const emailInput = els.email;
  const adultInput = els.adult;
  const alertBox = document.getElementById("form-alert");
  const submitBtn = document.getElementById("submit-btn");
  const submitLabel = submitBtn.querySelector(".btn-label");
  const success = document.getElementById("signup-success");
  const params = new URLSearchParams(location.search);
  const demo = params.has("demo-signup"); // ?demo-signup previews the flow without sending anything
  let sending = false;

  // Hidden fields
  els.form_loaded_at.value = new Date(loadedAt).toISOString();
  ["utm_source", "utm_medium", "utm_campaign"].forEach((key) => {
    els[key].value = (params.get(key) || "").slice(0, 100);
  });
  els.referrer.value = document.referrer.slice(0, 300);

  function emailProblem() {
    const value = emailInput.value.trim();
    if (!value) return "Enter your email so we can let you know.";
    if (value.length > 254 || !EMAIL_RE.test(value)) return "That email doesn't look right. Check for typos.";
    return "";
  }

  function adultProblem() {
    return adultInput.checked ? "" : "MicroMate is for adults, so please confirm you're 18 or over.";
  }

  function setError(input, message) {
    document.getElementById(input.id + "-error").textContent = message.replace("MicroMate", NAME || "MicroMate");
    if (message) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  }

  // Check a field when the person leaves it, then re-check as they fix it
  emailInput.addEventListener("blur", () => { if (emailInput.value.trim()) setError(emailInput, emailProblem()); });
  emailInput.addEventListener("input", () => { if (emailInput.hasAttribute("aria-invalid")) setError(emailInput, emailProblem()); });
  adultInput.addEventListener("change", () => { if (adultInput.hasAttribute("aria-invalid")) setError(adultInput, adultProblem()); });

  function showAlert(message, offerEmail) {
    const parts = message ? [message] : [];
    if (message && offerEmail && EMAIL) {
      const link = document.createElement("a");
      link.href = "mailto:" + EMAIL;
      link.textContent = EMAIL;
      parts.push(" You can also email ", link, " to sign up.");
    }
    alertBox.replaceChildren(...parts);
  }

  function setLoading(on) {
    sending = on;
    form.setAttribute("aria-busy", String(on));
    submitBtn.classList.toggle("is-loading", on);
    if (on) submitBtn.setAttribute("aria-disabled", "true");
    else submitBtn.removeAttribute("aria-disabled");
    submitLabel.textContent = on ? "Sending…" : "Get early access";
  }

  function buildPayload() {
    const data = new FormData(form);
    const body = new URLSearchParams();
    body.set("first_name", String(data.get("first_name") || "").trim());
    body.set("email", String(data.get("email") || "").trim());
    body.set("goals", data.getAll("goals").join(", "));
    body.set("device", String(data.get("device") || ""));
    body.set("beta", String(data.get("beta") || ""));
    body.set("adult", adultInput.checked ? "yes" : "");
    ["website", "form_loaded_at", "utm_source", "utm_medium", "utm_campaign", "referrer"].forEach((key) => {
      body.set(key, String(data.get(key) || ""));
    });
    body.set("seconds_on_page", String(Math.round((Date.now() - loadedAt) / 1000)));
    return body;
  }

  async function send(body) {
    // A form-encoded POST counts as a "simple" cross-origin request, so the browser skips the
    // CORS preflight that Apps Script can't answer. Google's JSON reply is still readable.
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(ENDPOINT, { method: "POST", body, signal: controller.signal });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  function fakeSend(body) {
    console.info("Waitlist demo mode: nothing was sent.", Object.fromEntries(body));
    return new Promise((resolve) => setTimeout(() => resolve({ ok: true }), 900));
  }

  function showSuccess() {
    const name = els.first_name.value.trim();
    if (name) document.getElementById("success-greeting").textContent = "Thanks, " + name + ".";
    form.hidden = true;
    success.hidden = false;
    document.getElementById("success-title").focus();
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (sending) return;
    showAlert("");

    const checks = [[emailInput, emailProblem()], [adultInput, adultProblem()]];
    checks.forEach(([input, message]) => setError(input, message));
    const firstBad = checks.find(([, message]) => message);
    if (firstBad) {
      firstBad[0].focus();
      return;
    }

    // People never see the spam-trap field, so anything in it came from a bot: pretend it worked
    if (els.website.value) {
      showSuccess();
      return;
    }

    if (!demo && !/^https?:\/\//.test(ENDPOINT)) {
      console.warn("Waitlist: paste your Apps Script web app URL into APPS_SCRIPT_URL in config.js (see README).");
      showAlert("Sign-ups aren't switched on yet, sorry.", true);
      return;
    }

    setLoading(true);
    try {
      const body = buildPayload();
      const result = demo ? await fakeSend(body) : await send(body);
      if (result && result.ok) {
        showSuccess();
      } else if (result && result.error === "invalid_email") {
        setError(emailInput, "That email doesn't look right. Check for typos.");
        emailInput.focus();
      } else if (result && result.error === "too_fast") {
        showAlert("That was quick! Wait a couple of seconds, then press the button again.");
      } else {
        throw new Error((result && result.error) || "Unexpected reply");
      }
    } catch (err) {
      console.error("Waitlist sign-up failed:", err);
      showAlert("Sorry, we couldn't add you just then. Check your connection and try again.", true);
    } finally {
      setLoading(false);
    }
  });

  // ---------- Share with a friend ----------

  const shareBtn = document.getElementById("share-btn");
  const shareStatus = document.getElementById("share-status");
  const shareFallback = document.getElementById("share-fallback");
  const shareInput = document.getElementById("share-url");

  shareBtn.addEventListener("click", async () => {
    // Share the address the page is open at (github.io before the domain is live), unless it's a local preview
    const here = location.origin + location.pathname;
    const local = !/^https?:$/.test(location.protocol) || /^(localhost|127\.|\[::1\])/.test(location.hostname);
    const base = local && /^https?:\/\//.test(HOME) ? HOME : here;
    const url = base + "?utm_source=share&utm_medium=referral";
    const data = { title: NAME, text: "MicroMate shows which vitamins and minerals you're short on, and real foods to fix it. Thought you'd like it.", url };

    if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
      try {
        await navigator.share(data);
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return; // they closed the share sheet
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      shareStatus.textContent = "Link copied. Send it to a friend.";
    } catch (err) {
      shareInput.value = url;
      shareFallback.hidden = false;
      shareInput.focus();
      shareInput.select();
      shareStatus.textContent = "Copy the link above and send it to a friend.";
    }
  });
})();
