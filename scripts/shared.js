/* ==========================================================================
   Shared Accessible Utilities for DFA Redesigned Prototype
   - Live Philippine Standard Time (RA 10535, compact on small phones)
   - Feature-Detected Popover Polyfill (Android WebView / legacy fallback)
   - Adaptive ResizeObserver Top Navbar (modern-web-guidance: navbar)
   - Accessibility Display Settings Popover (Text Size & High Contrast)
   - Native <dialog> Help, FAQ & Mock Live Chat Drawer
   - Accessible Error Announcement (:user-invalid <-> aria-invalid sync)
   ========================================================================== */

(() => {
  // 0. Feature-detect native Popover API; load polyfill ONLY when missing
  if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
    const s = document.createElement("script");
    s.type = "module";
    s.src = "https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js";
    document.head.append(s);
  }

  // 1. Live Philippine Standard Time Clock (Asia/Manila)
  const clockEl = document.getElementById("pst-clock-time");
  const compactMedia = window.matchMedia("(max-width: 36rem)");
  const updateClock = () => {
    if (!clockEl) return;
    const now = new Date();
    const formatted = new Intl.DateTimeFormat(
      "en-PH",
      compactMedia.matches
        ? {
            timeZone: "Asia/Manila",
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
          }
        : {
            timeZone: "Asia/Manila",
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
          }
    ).format(now);
    clockEl.textContent = `${formatted} PHT`;
  };
  updateClock();
  compactMedia.addEventListener("change", updateClock);
  setInterval(updateClock, 30000);

  // 2. Shared Polite Live Region for Accessible Status Announcements
  const announcer = document.createElement("div");
  announcer.setAttribute("aria-live", "polite");
  announcer.setAttribute("aria-atomic", "true");
  announcer.className = "visually-hidden";
  document.body.append(announcer);

  window.dfaAnnounce = (message) => {
    announcer.textContent = "";
    setTimeout(() => {
      announcer.textContent = message;
    }, 60);
  };

  // 3. Adaptive Top Navbar (modern-web-guidance: navbar ResizeObserver pattern)
  const siteHeader = document.getElementById("site-header");
  const headerInner = siteHeader?.querySelector(".header-inner");
  const siteMenu = document.getElementById("site-menu");
  const menuBtn = document.getElementById("site-menu-btn");
  let lastCollapsedWidth = 0;

  const syncNavbarLayout = (force = false) => {
    if (!siteHeader || !headerInner || !siteMenu) return;
    const isCurrentlyWide = siteHeader.classList.contains("is-wide");
    const currentWidth = siteHeader.clientWidth;

    // While collapsed, only re-measure when width grew (or forced by text-scale change)
    if (!force && !isCurrentlyWide && currentWidth <= lastCollapsedWidth) {
      return;
    }

    const wasPopoverOpen =
      siteMenu.hasAttribute("popover") &&
      (siteMenu.matches(":popover-open") || siteMenu.classList.contains(":popover-open"));

    siteHeader.classList.add("is-measuring");
    siteMenu.removeAttribute("popover");
    siteHeader.classList.add("is-wide");

    const fitsInline = headerInner.scrollWidth <= headerInner.clientWidth + 2;

    if (fitsInline) {
      siteHeader.classList.add("is-wide");
      siteMenu.removeAttribute("popover");
      menuBtn?.setAttribute("aria-expanded", "false");
    } else {
      siteHeader.classList.remove("is-wide");
      siteMenu.setAttribute("popover", "auto");
      lastCollapsedWidth = currentWidth;
      if (wasPopoverOpen && typeof siteMenu.showPopover === "function") {
        try {
          siteMenu.showPopover();
        } catch {}
      }
    }

    requestAnimationFrame(() => {
      siteHeader.classList.remove("is-measuring");
    });
  };

  if (siteHeader && headerInner && siteMenu) {
    syncNavbarLayout(true);
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => syncNavbarLayout(false));
      ro.observe(siteHeader);
      ro.observe(siteMenu);
    } else {
      window.addEventListener("resize", () => syncNavbarLayout(true));
    }

    // Keep aria-expanded synced with native popover toggle events
    siteMenu.addEventListener("toggle", (e) => {
      menuBtn?.setAttribute("aria-expanded", String(e.newState === "open"));
    });

    // Close popover cleanly when clicking an in-page anchor link on mobile
    siteMenu.querySelectorAll("a[href^='#']").forEach((link) => {
      link.addEventListener("click", () => {
        if (siteMenu.hasAttribute("popover") && typeof siteMenu.hidePopover === "function") {
          try { siteMenu.hidePopover(); } catch {}
        }
      });
    });
  }

  // Sync aria-expanded for Accessibility Settings popover
  const a11yPopover = document.getElementById("a11y-popover");
  const a11yTrigger = document.getElementById("a11y-trigger-btn");
  if (a11yPopover && a11yTrigger) {
    a11yPopover.addEventListener("toggle", (e) => {
      a11yTrigger.setAttribute("aria-expanded", String(e.newState === "open"));
    });
  }

  // 4. Accessibility Display Settings: Text Size (on body to preserve :root OS scale)
  const scaleButtons = document.querySelectorAll("[data-text-scale]");
  const applyScale = (scale, announce = false) => {
    document.body.classList.remove("text-scale-sm", "text-scale-lg");
    if (scale === "sm") document.body.classList.add("text-scale-sm");
    if (scale === "lg") document.body.classList.add("text-scale-lg");
    scaleButtons.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.textScale === scale));
    });
    try { localStorage.setItem("dfa_text_scale", scale); } catch {}
    syncNavbarLayout(true);
    if (announce) {
      const labels = { sm: "Smaller text enabled", md: "Default text size enabled", lg: "Larger text enabled" };
      window.dfaAnnounce(labels[scale] || "Text size updated");
    }
  };

  const savedScale = (() => {
    try { return localStorage.getItem("dfa_text_scale") || "md"; } catch { return "md"; }
  })();
  applyScale(savedScale, false);

  scaleButtons.forEach((btn) => {
    btn.addEventListener("click", () => applyScale(btn.dataset.textScale, true));
  });

  // 5. Accessibility Display Settings: High Contrast Mode
  const hcBtn = document.getElementById("toggle-high-contrast");
  const applyContrast = (enabled, announce = false) => {
    document.body.classList.toggle("high-contrast", enabled);
    if (hcBtn) hcBtn.setAttribute("aria-pressed", String(enabled));
    try { localStorage.setItem("dfa_high_contrast", enabled ? "1" : "0"); } catch {}
    if (announce) {
      window.dfaAnnounce(enabled ? "High contrast mode turned on" : "High contrast mode turned off");
    }
  };

  const savedHC = (() => {
    try { return localStorage.getItem("dfa_high_contrast") === "1"; } catch { return false; }
  })();
  applyContrast(savedHC, false);

  if (hcBtn) {
    hcBtn.addEventListener("click", () => {
      applyContrast(!document.body.classList.contains("high-contrast"), true);
    });
  }

  // 6. Native <dialog> Help, FAQ & Mock Live Chat Drawer
  const helpDialog = document.getElementById("help-dialog");
  const helpTriggers = document.querySelectorAll("[data-open-help]");
  let lastHelpTrigger = null;

  helpTriggers.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!helpDialog) return;
      lastHelpTrigger = btn;
      helpDialog.showModal();
    });
  });

  if (helpDialog) {
    helpDialog.addEventListener("close", () => {
      if (lastHelpTrigger) lastHelpTrigger.focus();
    });
  }

  // Mock Live Chat Response Handler
  const chatForm = document.getElementById("help-chat-form");
  const chatInput = document.getElementById("help-chat-input");
  const chatLog = document.getElementById("help-chat-log");

  const getBotReply = (q) => {
    const low = q.toLowerCase();
    if (low.includes("fee") || low.includes("pay") || low.includes("price") || low.includes("cost")) {
      return "Regular passport processing is PHP 950.00 (10 to 12 working days) and Expedite processing is PHP 1,200.00 (5 to 7 working days). Visit the Payment Guide page to search accredited branches near you.";
    }
    if (low.includes("pwd") || low.includes("senior") || low.includes("courtesy") || low.includes("pregnant")) {
      return "Persons with Disabilities (with valid PWD ID), Senior Citizens, pregnant applicants, and children aged 7 and below are eligible for the DFA Courtesy Lane without needing an online slot.";
    }
    if (low.includes("calendar") || low.includes("slot") || low.includes("book") || low.includes("schedule")) {
      return "You can choose a site and pick an open date on the Appointment Calendar page using either a mouse or your keyboard Arrow keys and Enter.";
    }
    return "Thank you for your question. You can check the quick FAQs above, call the DFA Appointment Hotline at +632 8234 3488, or email passportconcerns@dfa.gov.ph for direct assistance.";
  };

  if (chatForm && chatInput && chatLog) {
    chatForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = chatInput.value.trim();
      if (!text) return;

      const userBubble = document.createElement("div");
      userBubble.className = "chat-msg chat-msg--user";
      userBubble.textContent = text;
      chatLog.append(userBubble);

      const reply = getBotReply(text);
      const botBubble = document.createElement("div");
      botBubble.className = "chat-msg chat-msg--bot";
      botBubble.textContent = `DFA Support: ${reply}`;
      chatLog.append(botBubble);

      chatLog.scrollTop = chatLog.scrollHeight;
      chatInput.value = "";
      window.dfaAnnounce(`DFA Support replied: ${reply}`);
    });
  }

  // 7. Accessible Error Announcement Sync (:user-invalid <-> aria-invalid)
  const linkError = (el, shown) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute("aria-describedby") || "")
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
    else el.removeAttribute("aria-describedby");
  };

  const syncAriaInvalid = (el) => {
    if (!el.matches?.("input, select, textarea")) return;
    const supportsUserInvalid = CSS.supports("selector(:user-invalid)");
    const isInvalid = supportsUserInvalid
      ? el.matches(":user-invalid")
      : el.classList.contains("user-invalid-fallback");
    el.setAttribute("aria-invalid", isInvalid ? "true" : "false");
    linkError(el, isInvalid);
  };

  document.querySelectorAll("input, select, textarea").forEach((el) => {
    el.setAttribute("aria-invalid", "false");
  });

  document.addEventListener("blur", (e) => syncAriaInvalid(e.target), true);
  document.addEventListener("change", (e) => syncAriaInvalid(e.target), true);
  document.addEventListener("input", (e) => syncAriaInvalid(e.target), true);
  document.addEventListener("invalid", (e) => {
    e.target.classList.add("user-invalid-fallback");
    syncAriaInvalid(e.target);
  }, true);
})();
