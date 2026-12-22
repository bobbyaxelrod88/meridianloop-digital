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
   formEndpoint     Web3Forms endpoint that delivers audit requests to the
                    inbox above (recipient is set on the Web3Forms side).
                    Leave formEndpoint "" for preview mode (the form validates
                    and shows a notice pointing visitors to the contact email;
                    nothing is sent).
   web3formsAccessKey  Public Web3Forms access key for this form (safe to
                    expose in client-side code).
   ========================================================================== */
const SITE_CONFIG = {
  email: "Chris@meridianloopdigital.com",
  phone: "",                        // no public phone for now
  phoneIsPlaceholder: false,
  formEndpoint: "https://api.web3forms.com/submit",
  web3formsAccessKey: "7e754df8-8a06-450d-ba47-807f832a673f"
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

    // Honeypot: bots fill hidden fields, people don't. Pretend it worked.
    var honey = form.elements.botcheck;
    if (honey && (honey.checked || (honey.type !== "checkbox" && honey.value))) {
      form.reset();
      setStatus("success", "Thanks! Your free audit request is in.");
      return;
    }

    var visitorEmail = form.elements.email.value.trim();
    var visitorName = form.elements.name.value.trim();
    var helpNeeded = Array.prototype.map.call(form.querySelectorAll('input[name="help"]:checked'), function (c) { return c.value; }).join(", ") || "(none selected)";
    var data = {
      access_key: SITE_CONFIG.web3formsAccessKey,
      subject: "New Free 5-Minute Audit Request — MeridianLoop Digital",
      from_name: "MeridianLoop Digital Website",
      replyto: visitorEmail,
      botcheck: "",
      name: visitorName,
      business: form.elements.business.value.trim(),
      email: visitorEmail,
      phone: form.elements.phone.value.trim() || "(not provided)",
      website: form.elements.website.value.trim() || "(not provided)",
      city: form.elements.city.value || "(not selected)",
      service: helpNeeded,
      notes: form.elements.notes.value.trim() || "(none)"
    };

    if (!SITE_CONFIG.formEndpoint) {
      // Local preview: no backend connected yet.
      setStatus("info", "Thanks, " + visitorName + "! This is a local preview, so your request was not sent yet. " +
        "Once the form is connected, audit requests will be delivered to " + SITE_CONFIG.email + ".");
      return;
    }

    var btn = form.querySelector('button[type="submit"]');
    var btnLabel = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Sending...";
    btn.setAttribute("aria-busy", "true");
    setStatus("info", "Sending...");

    var failMsg = "Sorry, we couldn't send your request right now. Please email us at " +
      SITE_CONFIG.email + " and we'll get your free audit started.";

    fetch(SITE_CONFIG.formEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(data)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (result) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return result;
      });
    }).then(function (result) {
      // Web3Forms replies with { success: true|false, message: "..." }.
      if (!result || result.success !== true) throw new Error((result && result.message) || "not accepted");
      form.reset();
      setStatus("success", "Thanks! Your free audit request is in. We'll review your site and reply to " +
        visitorEmail + " shortly.");
    }).catch(function () {
      setStatus("error", failMsg);
    }).finally(function () {
      btn.disabled = false;
      btn.textContent = btnLabel;
      btn.removeAttribute("aria-busy");
    });
  });
})();
