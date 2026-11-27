/* ==========================================================================
   Shared Accessible Utilities for DFA Redesigned Prototype
   - Live Philippine Standard Time (RA 10535)
   - Accessibility Toolbar (Text Size A-/Default/A+ & High Contrast)
   - Mobile Navigation Disclosure
   - Native <dialog> Help, FAQ & Mock Live Chat Drawer
   - Accessible Error Announcement (:user-invalid <-> aria-invalid sync)
   ========================================================================== */

(() => {
  // 1. Live Philippine Standard Time Clock (Asia/Manila)
  const clockEl = document.getElementById("pst-clock-time");
  const updateClock = () => {
    if (!clockEl) return;
    const now = new Date();
    const formatted = new Intl.DateTimeFormat("en-PH", {
      timeZone: "Asia/Manila",
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(now);
    clockEl.textContent = `${formatted} PHT`;
  };
  updateClock();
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

  // 3. Accessibility Bar: Text Size (applied on body so :root OS scale stays intact)
  const scaleButtons = document.querySelectorAll("[data-text-scale]");
  const applyScale = (scale, announce = false) => {
    document.body.classList.remove("text-scale-sm", "text-scale-lg");
    if (scale === "sm") document.body.classList.add("text-scale-sm");
    if (scale === "lg") document.body.classList.add("text-scale-lg");
    scaleButtons.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.textScale === scale));
    });
    try { localStorage.setItem("dfa_text_scale", scale); } catch {}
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

  // 4. Accessibility Bar: High Contrast Mode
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

  // 5. Mobile Navigation Toggle
  const menuBtn = document.getElementById("mobile-menu-toggle");
  const navList = document.getElementById("primary-nav-list");
  if (menuBtn && navList) {
    menuBtn.addEventListener("click", () => {
      const expanded = menuBtn.getAttribute("aria-expanded") === "true";
      menuBtn.setAttribute("aria-expanded", String(!expanded));
      navList.classList.toggle("is-open", !expanded);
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

  // Mock Live Chat Response Handler (IME-safe Enter & accessible announcements)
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
  // Follows modern-web-guidance: accessible-error-announcement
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
