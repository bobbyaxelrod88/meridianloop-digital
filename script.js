/* ==========================================================================
   MeridianLoop Digital — site configuration
   --------------------------------------------------------------------------
   Everything contact-related lives here. To go live, change these values only.

   email            Public contact email shown on the site.
   phone            Public business phone. Leave "" to hide the phone everywhere
                    on the site (no empty rows or stray separators). When set to
                    a real number, it appears in the header, contact card, and
                    footer as a clickable tel: link.
   phoneIsPlaceholder  Set to true only while phone holds a placeholder value;
                    placeholders are never shown publicly.
   formEndpoint     Leave "" for preview mode (the form validates and shows a
                    notice pointing visitors to the contact email; nothing is
                    sent). To deliver submissions, paste a form endpoint URL
                    (e.g. Formspree, Basin, Getform, Web3Forms). The form POSTs
                    JSON to it.
   ========================================================================== */
const SITE_CONFIG = {
  email: "Chris@meridianloopdigital.com",
  phone: "",                        // no public phone for now
  phoneIsPlaceholder: false,
  formEndpoint: ""                  // e.g. "https://formspree.io/f/xxxxxxx"
};

(function () {
  "use strict";

  var phone = String(SITE_CONFIG.phone || "").trim();
  var phoneIsPlaceholder = SITE_CONFIG.phoneIsPlaceholder || /x/i.test(phone);
  var showPhone = !!phone && !phoneIsPlaceholder;
  var digits = phone.replace(/[^\d+]/g, "");

  function phoneLink(extra) {
    var a = document.createElement("a");
    a.href = "tel:" + digits;
    a.setAttribute("data-phone-slot", "");
    a.textContent = phone;
    if (extra) a.className = extra;
    return a;
  }
  function separator() {
    var sep = document.createElement("span");
    sep.className = "sep"; sep.setAttribute("aria-hidden", "true"); sep.innerHTML = "&middot;";
    return sep;
  }

  // Public phone markup left in the HTML: hide it when no real number is set.
  document.querySelectorAll("[data-phone]").forEach(function (el) {
    var row = el.closest(".phone-link, .contact-phone") || el;
    if (!showPhone) {
      var prev = row.previousElementSibling;
      if (prev && prev.classList.contains("sep")) prev.remove();
      row.remove();
    } else {
      el.textContent = phone;
      el.removeAttribute("title");
    }
  });

  // Otherwise inject the phone where it belongs, only when a real number is set.
  if (showPhone) {
    var nav = document.querySelector(".nav-actions");
    if (nav && !nav.querySelector("[data-phone], [data-phone-slot]")) {
      nav.insertBefore(phoneLink("phone-link"), nav.firstChild);
    }
    var card = document.querySelector(".contact-card");
    if (card && !card.querySelector("[data-phone], [data-phone-slot]")) {
      var row = document.createElement("p");
      row.className = "contact-phone";
      row.appendChild(document.createTextNode("Or call "));
      var sp = phoneLink(); row.appendChild(sp);
      var emailP = card.querySelector("[data-email]");
      emailP = emailP ? emailP.closest("p") : null;
      if (emailP) emailP.after(row); else card.appendChild(row);
    }
    var fLine = document.querySelector(".footer-line");
    if (fLine && !fLine.querySelector("[data-phone], [data-phone-slot]")) {
      var emailA = fLine.querySelector("[data-email]");
      if (emailA) emailA.after(separator(), phoneLink());
    }
  }

  // Email
  document.querySelectorAll("[data-email]").forEach(function (el) {
    el.textContent = SITE_CONFIG.email;
    if (el.tagName === "A") el.setAttribute("href", "mailto:" + SITE_CONFIG.email);
  });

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
