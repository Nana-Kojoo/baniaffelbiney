/* Bani-Affel Biney & Partners — site behaviour (progressive enhancement; the site works without it). */
(function () {
  "use strict";

  /* Masthead: transparent over the dark page top, solid once the page scrolls */
  var masthead = document.querySelector(".masthead");
  if (masthead) {
    var ticking = false;
    var onScroll = function () {
      masthead.classList.toggle("is-scrolled", window.scrollY > 24);
      ticking = false;
    };
    onScroll();
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
    }, { passive: true });
  }

  /* Count-up figures (final values are already in the HTML) */
  var counters = document.querySelectorAll("[data-count]");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (counters.length && "IntersectionObserver" in window && !reduce) {
    var run = function (el) {
      var target = parseInt(el.getAttribute("data-count"), 10);
      var start = null, dur = 1400;
      var step = function (ts) {
        if (start === null) start = ts;
        var p = Math.min((ts - start) / dur, 1);
        el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) window.requestAnimationFrame(step);
      };
      window.requestAnimationFrame(step);
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { io.unobserve(e.target); run(e.target); }
      });
    }, { threshold: 0.6 });
    Array.prototype.forEach.call(counters, function (el) { io.observe(el); });
  }

  /* Mobile menu */
  var toggle = document.querySelector(".menu-toggle");
  var menu = document.getElementById("mobile-menu");
  if (toggle && menu) {
    var closeBtn = menu.querySelector(".mobile-menu__close");
    var lastFocus = null;

    var focusables = function () {
      return Array.prototype.slice.call(menu.querySelectorAll("a[href], button:not([disabled])"));
    };
    var open = function () {
      lastFocus = document.activeElement;
      menu.hidden = false;
      menu.classList.add("is-open");
      toggle.setAttribute("aria-expanded", "true");
      document.body.classList.add("menu-open");
      closeBtn.focus();
    };
    var close = function (restore) {
      if (!menu.classList.contains("is-open")) return;
      menu.classList.remove("is-open");
      menu.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
      document.body.classList.remove("menu-open");
      if (restore !== false) (lastFocus || toggle).focus();
    };

    toggle.addEventListener("click", open);
    closeBtn.addEventListener("click", function () { close(); });
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) close(false); });
    document.addEventListener("keydown", function (e) {
      if (!menu.classList.contains("is-open")) return;
      if (e.key === "Escape") { close(); return; }
      if (e.key === "Tab") {
        var f = focusables();
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    if (window.matchMedia) {
      var mq = window.matchMedia("(min-width: 1280px)");
      var onMq = function (e) { if (e.matches) close(false); };
      if (mq.addEventListener) mq.addEventListener("change", onMq); else if (mq.addListener) mq.addListener(onMq);
    }
  }

  /* Keep the copyright year current between builds */
  var year = document.querySelector("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());

  /* Careers: an "Apply" button on a vacancy preselects that position in the form */
  Array.prototype.forEach.call(document.querySelectorAll("[data-position]"), function (btn) {
    btn.addEventListener("click", function () {
      var select = document.getElementById("a-position");
      if (select) select.value = btn.getAttribute("data-position");
    });
  });

  /* Enquiry and application forms */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var FILE_EXT_RE = /\.(pdf|docx?)$/i;

  var buildMailto = function (email, data) {
    var lines = [
      "Name: " + data.get("name"),
      "Email: " + data.get("email"),
      data.get("phone") ? "Telephone: " + data.get("phone") : null,
      data.get("organisation") ? "Organisation: " + data.get("organisation") : null,
      "Area of law: " + data.get("practice_area"),
      "Preferred contact: " + data.get("contact_method"),
      "",
      data.get("message"),
    ].filter(function (l) { return l !== null; });
    return "mailto:" + email +
      "?subject=" + encodeURIComponent("Website enquiry — " + data.get("practice_area")) +
      "&body=" + encodeURIComponent(lines.join("\n"));
  };

  var initForm = function (form) {
    var status = document.getElementById(form.getAttribute("data-status"));
    var noun = form.getAttribute("data-noun") || "enquiry";
    var submit = form.querySelector('button[type="submit"]');
    var submitLabel = submit ? submit.textContent : "";
    var provider = form.getAttribute("data-provider") || "none";
    var endpoint = form.getAttribute("data-endpoint") || "";
    var email = form.getAttribute("data-email") || "";
    var phone = (form.getAttribute("data-phone") || "").replace(/ /g, " ");
    var phoneHref = form.getAttribute("data-phone-href") || "";
    var hasFiles = !!form.querySelector('input[type="file"]');

    form.setAttribute("novalidate", "");

    var showStatus = function (type, html) {
      status.className = "form-status is-" + type;
      status.innerHTML = html;
      status.setAttribute("tabindex", "-1");
      status.focus({ preventScroll: true });
      status.scrollIntoView({ block: "center", behavior: "smooth" });
    };
    var callLine = function (lead) {
      return phone ? " " + lead + ' <a href="' + phoneHref + '">' + phone + "</a>." : "";
    };
    var SUCCESS = noun === "application"
      ? "<strong>Thank you — your application has been sent.</strong> We will review it and contact you if there is a suitable opportunity."
      : "<strong>Thank you — your enquiry has been sent.</strong> A member of our team will respond as soon as possible, usually within one working day.";

    /* Returns "" when valid, otherwise the reason ("required", "type" or "size"). */
    var problem = function (input) {
      if (input.type === "file") {
        var file = input.files && input.files[0];
        if (!file) return input.required ? "required" : "";
        if (!FILE_EXT_RE.test(file.name)) return "type";
        var max = parseFloat(input.getAttribute("data-max-mb") || "0");
        if (max && file.size > max * 1024 * 1024) return "size";
        return "";
      }
      if (!input.required) return "";
      if (input.type === "checkbox") return input.checked ? "" : "required";
      var value = input.value.trim();
      if (input.type === "email") return EMAIL_RE.test(value) ? "" : "required";
      return value ? "" : "required";
    };

    var validateField = function (field) {
      var input = field.querySelector("input, select, textarea");
      if (!input) return true;
      var reason = problem(input);
      var err = field.querySelector(".field-error");
      if (err) {
        if (!err.hasAttribute("data-msg-required")) err.setAttribute("data-msg-required", err.textContent);
        if (reason) err.textContent = err.getAttribute("data-msg-" + reason) || err.getAttribute("data-msg-required");
      }
      field.classList.toggle("has-error", !!reason);
      input.setAttribute("aria-invalid", String(!!reason));
      return !reason;
    };

    Array.prototype.forEach.call(form.querySelectorAll(".field"), function (field) {
      var input = field.querySelector("input, select, textarea");
      if (!input) return;
      var err = field.querySelector(".field-error");
      if (err) {
        err.id = input.id + "-error";
        var described = input.getAttribute("aria-describedby");
        input.setAttribute("aria-describedby", (described ? described + " " : "") + err.id);
      }
      if (input.type === "file") {
        input.addEventListener("change", function () { validateField(field); });
        return;
      }
      input.addEventListener("blur", function () { if (input.value || field.classList.contains("has-error")) validateField(field); });
      input.addEventListener(input.type === "checkbox" || input.tagName === "SELECT" ? "change" : "input", function () {
        if (field.classList.contains("has-error")) validateField(field);
      });
    });

    var setBusy = function (busy) {
      if (!submit) return;
      submit.disabled = busy;
      submit.textContent = busy ? "Sending…" : submitLabel;
    };

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var fields = Array.prototype.slice.call(form.querySelectorAll(".field"));
      var valid = fields.map(validateField).every(Boolean);
      if (!valid) {
        var firstBad = form.querySelector(".has-error input, .has-error select, .has-error textarea");
        showStatus("error", "Please correct the highlighted fields and try again.");
        if (firstBad) firstBad.focus();
        return;
      }

      var data = new FormData(form);

      // Honeypot: bots fill hidden fields. Pretend success and do nothing.
      if (data.get("company_website")) {
        form.reset();
        showStatus("success", "<strong>Thank you.</strong> Your " + noun + " has been sent.");
        return;
      }

      if ((provider === "netlify" || provider === "endpoint") && endpoint && window.fetch) {
        // Netlify Forms takes a URL-encoded POST with the hidden form-name field, or multipart
        // (the browser sets the boundary) when the form includes a file upload.
        var request = provider === "netlify" && !hasFiles
          ? { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(data).toString() }
          : { method: "POST", headers: provider === "endpoint" ? { Accept: "application/json" } : {}, body: data };
        var controller = window.AbortController ? new AbortController() : null;
        var timer = controller ? window.setTimeout(function () { controller.abort(); }, hasFiles ? 60000 : 20000) : null;
        if (controller) request.signal = controller.signal;

        setBusy(true);
        fetch(endpoint, request)
          .then(function (res) {
            if (!res.ok) throw new Error("HTTP " + res.status);
            form.reset();
            showStatus("success", SUCCESS);
          })
          .catch(function () {
            showStatus("error", "Sorry, we could not send your " + noun + " just now. Please try again in a moment." + callLine("Alternatively, call us on"));
          })
          .then(function () {
            if (timer) window.clearTimeout(timer);
            setBusy(false);
          });
        return;
      }

      if (provider === "email" && email && noun === "enquiry") {
        window.location.href = buildMailto(email, data);
        showStatus("success", "Your email application should now open with your enquiry ready to send. If nothing happens, please email <a href=\"mailto:" + email + "\">" + email + "</a>." + callLine("You can also call us on"));
        return;
      }

      showStatus("error", "Online " + noun + "s are temporarily unavailable." + (callLine("Please call us on") || " Please contact the office directly."));
    });
  };

  Array.prototype.forEach.call(document.querySelectorAll("form[data-provider]"), initForm);
})();
