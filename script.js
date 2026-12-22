/* ==========================================================================
   MeridianLoop Digital — site configuration
   --------------------------------------------------------------------------
   Everything contact-related lives here. To go live, change these values only.

   phone            PLACEHOLDER. Replace "(XXX) XXX-XXXX" with the real business
                    number once it exists. While it still contains "X", the site
                    shows it as a non-clickable placeholder.
   phoneIsPlaceholder  Set to false after entering the real number (optional;
                    the site also detects placeholder "X"s automatically).
   email            PLACEHOLDER until the hello@ mailbox is live.
   emailIsPlaceholder  Set to false once the mailbox is live.
   formEndpoint     Leave "" for local preview mode (the form validates and shows
                    a preview notice, nothing is sent). To deliver submissions,
                    paste a form endpoint URL (e.g. Formspree, Basin, Getform,
                    Web3Forms). The form POSTs JSON to it.
   ========================================================================== */
const SITE_CONFIG = {
  phone: "(XXX) XXX-XXXX",          // PLACEHOLDER — not a real phone number
  phoneIsPlaceholder: true,
  email: "hello@meridianloopdigital.com", // PLACEHOLDER until mailbox is live
  emailIsPlaceholder: true,
  formEndpoint: ""                  // e.g. "https://formspree.io/f/xxxxxxx"
};

(function () {
  "use strict";

  var phoneIsPlaceholder = SITE_CONFIG.phoneIsPlaceholder || /x/i.test(SITE_CONFIG.phone);
  var digits = SITE_CONFIG.phone.replace(/[^\d+]/g, "");

  // Phone placeholders / links
  document.querySelectorAll("[data-phone]").forEach(function (el) {
    el.textContent = SITE_CONFIG.phone;
    if (phoneIsPlaceholder) {
      el.setAttribute("title", "Phone number coming soon (placeholder)");
      el.classList.add("is-placeholder");
    } else {
      el.removeAttribute("title");
      if (el.tagName !== "A" && digits) {
        var a = document.createElement("a");
        a.href = "tel:" + digits;
        a.textContent = SITE_CONFIG.phone;
        a.className = el.className;
        el.replaceWith(a);
      }
    }
  });

  // Email
  document.querySelectorAll("[data-email]").forEach(function (el) {
    el.textContent = SITE_CONFIG.email;
    if (el.tagName === "A") el.setAttribute("href", "mailto:" + SITE_CONFIG.email);
    if (SITE_CONFIG.emailIsPlaceholder) el.setAttribute("title", "Email address placeholder until the mailbox is live");
  });

  var note = document.querySelector("[data-contact-note]");
  if (note && (phoneIsPlaceholder || SITE_CONFIG.emailIsPlaceholder)) note.hidden = false;

  // Year
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  // Mobile menu
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    var setOpen = function (open) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      nav.classList.toggle("is-open", open);
    };
    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 980) setOpen(false);
    });
  }

  // Audit form
  var form = document.getElementById("audit-form");
  if (!form) return;
  var status = document.getElementById("form-status");

  function showError(input, msg) {
    var err = document.getElementById("err-" + input.name);
    if (msg) {
      input.setAttribute("aria-invalid", "true");
      if (err) { err.textContent = msg; err.hidden = false; input.setAttribute("aria-describedby", err.id); }
    } else {
      input.removeAttribute("aria-invalid");
      if (err) { err.textContent = ""; err.hidden = true; }
    }
  }

  function validate() {
    var ok = true, firstBad = null;
    var name = form.elements.name, business = form.elements.business, email = form.elements.email;
    var checks = [
      [name, name.value.trim() ? "" : "Please enter your name."],
      [business, business.value.trim() ? "" : "Please enter your business name."],
      [email, !email.value.trim() ? "Please enter your email." :
        (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()) ? "" : "Please enter a valid email address.")]
    ];
    checks.forEach(function (c) {
      showError(c[0], c[1]);
      if (c[1]) { ok = false; if (!firstBad) firstBad = c[0]; }
    });
    if (firstBad) firstBad.focus();
    return ok;
  }

  ["name", "business", "email"].forEach(function (n) {
    form.elements[n].addEventListener("input", function () {
      if (this.getAttribute("aria-invalid") === "true") validate();
    });
  });

  function setStatus(kind, text) {
    status.className = "form-status " + kind;
    status.textContent = text;
    status.hidden = false;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!validate()) {
      setStatus("error", "Please fix the highlighted fields and try again.");
      return;
    }

    var data = {
      name: form.elements.name.value.trim(),
      business: form.elements.business.value.trim(),
      website: form.elements.website.value.trim(),
      email: form.elements.email.value.trim(),
      phone: form.elements.phone.value.trim(),
      city: form.elements.city.value,
      help: Array.prototype.map.call(form.querySelectorAll('input[name="help"]:checked'), function (c) { return c.value; }),
      notes: form.elements.notes.value.trim()
    };

    if (!SITE_CONFIG.formEndpoint) {
      // Local preview: no backend connected yet.
      setStatus("info", "Thanks, " + data.name + "! This is a local preview, so your request was not sent yet. " +
        "Once the form is connected, audit requests will be delivered to " + SITE_CONFIG.email + ".");
      return;
    }

    var btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    setStatus("info", "Sending…");
    fetch(SITE_CONFIG.formEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(data)
    }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      form.reset();
      setStatus("success", "Thanks! Your audit request was sent. We'll reply by email soon.");
    }).catch(function () {
      setStatus("error", "Sorry, something went wrong sending your request. Please email " + SITE_CONFIG.email + " instead.");
    }).finally(function () {
      btn.disabled = false;
    });
  });
})();
