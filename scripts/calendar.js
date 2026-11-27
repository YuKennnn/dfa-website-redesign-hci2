/* ==========================================================================
   Accessible DFA Appointment Scheduling Calendar Engine
   - Full keyboard grid navigation (Tab, Arrow keys, Home, End, Enter, Space)
   - Roving tabindex with aria-disabled="true" on full/closed days so screen
     readers announce full status instead of skipping silently
   - Checkmark (Available) and Padlock (Fully Booked) inline SVG icons
   - Unique time-slot radio IDs (fixes 8x duplicate id="TimeSlotID")
   - Extendable 30-minute reservation timer with native <dialog>
   ========================================================================== */

(() => {
  const SITES = {
    bacolod: {
      name: "DFA Bacolod (Robinsons Bacolod)",
      details: "Address: Level 3, Robinsons Place Bacolod, Lacson St., Mandalagan, Bacolod City | Hotline: (034) 441-2678",
      earliest: "Wednesday, December 9, 2026",
      months: {
        "2026-12": {
          label: "December 2026",
          year: 2026,
          monthIndex: 11,
          openDays: { 9: 2, 10: 12, 11: 8, 14: 15 },
          fullDays: [1, 2, 3, 4, 7, 15, 16, 17, 18, 21, 22, 23, 28, 29],
        },
        "2027-01": {
          label: "January 2027",
          year: 2027,
          monthIndex: 0,
          openDays: { 5: 18, 6: 22, 7: 14, 12: 20, 13: 16, 14: 9 },
          fullDays: [4, 8, 11, 15, 18, 19],
        },
      },
    },
    davao: {
      name: "DFA Davao (SM City Davao)",
      details: "Address: 3rd Floor, SM City Davao, Quimpo Blvd., Ecoland, Davao City | Hotline: (082) 285-1900",
      earliest: "Thursday, December 10, 2026",
      months: {
        "2026-12": {
          label: "December 2026",
          year: 2026,
          monthIndex: 11,
          openDays: { 10: 9, 11: 14, 14: 11, 16: 6, 18: 10 },
          fullDays: [1, 2, 3, 4, 7, 8, 9, 15, 17, 21, 22, 23, 28, 29],
        },
        "2027-01": {
          label: "January 2027",
          year: 2027,
          monthIndex: 0,
          openDays: { 6: 20, 7: 16, 8: 12, 13: 24, 15: 18 },
          fullDays: [4, 5, 11, 12, 14],
        },
      },
    },
    aseana: {
      name: "DFA Manila (Aseana Business Park, Parañaque)",
      details: "Address: Aseana Business Park, Bradco Avenue cor. Macapagal Blvd., Parañaque City | Hotline: +632 8651 9400",
      earliest: "Monday, December 14, 2026",
      months: {
        "2026-12": {
          label: "December 2026",
          year: 2026,
          monthIndex: 11,
          openDays: { 14: 6, 15: 10, 17: 8 },
          fullDays: [1, 2, 3, 4, 7, 8, 9, 10, 11, 16, 18, 21, 22, 23, 28, 29],
        },
        "2027-01": {
          label: "January 2027",
          year: 2027,
          monthIndex: 0,
          openDays: { 5: 12, 7: 19, 12: 15, 14: 22 },
          fullDays: [4, 6, 8, 11, 13, 15],
        },
      },
    },
    cebu: {
      name: "DFA Cebu (Pacific Mall Mandaue)",
      details: "Address: 4th Level, Pacific Mall Metro Mandaue, UN Ave., Mandaue City, Cebu | Hotline: (032) 520-5898",
      earliest: "Thursday, December 10, 2026",
      months: {
        "2026-12": {
          label: "December 2026",
          year: 2026,
          monthIndex: 11,
          openDays: { 10: 7, 11: 11, 15: 14, 17: 9 },
          fullDays: [1, 2, 3, 4, 7, 8, 9, 14, 16, 18, 21, 22, 23, 28, 29],
        },
        "2027-01": {
          label: "January 2027",
          year: 2027,
          monthIndex: 0,
          openDays: { 5: 15, 6: 11, 12: 18, 13: 20 },
          fullDays: [4, 7, 8, 11, 14, 15],
        },
      },
    },
  };

  const TIME_WINDOWS = [
    { id: "slot-0800", label: "08:00 AM to 09:00 AM" },
    { id: "slot-0900", label: "09:00 AM to 10:00 AM" },
    { id: "slot-1000", label: "10:00 AM to 11:00 AM" },
    { id: "slot-1100", label: "11:00 AM to 12:00 PM" },
    { id: "slot-1200", label: "12:00 PM to 01:00 PM" },
    { id: "slot-1300", label: "01:00 PM to 02:00 PM" },
    { id: "slot-1400", label: "02:00 PM to 03:00 PM" },
    { id: "slot-1500", label: "03:00 PM to 04:00 PM" },
  ];

  const CHECK_SVG = `<svg class="cal-day__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`;
  const LOCK_SVG = `<svg class="cal-day__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`;

  const MONTH_KEYS = ["2026-12", "2027-01"];
  const params = new URLSearchParams(window.location.search);
  let currentSiteKey = SITES[params.get("site")] ? params.get("site") : "bacolod";
  let currentMonthIdx = 0;
  let selectedDay = 9;
  let focusedDay = 10; // Highlights thick black-and-yellow keyboard focus demo initially on Dec 10
  let showInitialFocusDemo = true;
  let selectedSlotId = "slot-0900";

  const siteSelect = document.getElementById("booking-site-select");
  const siteDetailsEl = document.getElementById("site-office-details");
  const earliestEl = document.getElementById("earliest-date-label");
  const monthHeading = document.getElementById("cal-month-heading");
  const prevBtn = document.getElementById("cal-prev-month");
  const nextBtn = document.getElementById("cal-next-month");
  const calBody = document.getElementById("cal-grid-body");
  const slotsContainer = document.getElementById("time-slots-container");
  const timeDateContext = document.getElementById("time-date-context");
  const sumSite = document.getElementById("sum-site");
  const sumDate = document.getElementById("sum-date");
  const sumTime = document.getElementById("sum-time");
  const errorBox = document.getElementById("booking-error-box");
  const errorText = document.getElementById("booking-error-text");

  if (siteSelect) siteSelect.value = currentSiteKey;

  const formatFullDate = (year, monthIndex, day) => {
    const d = new Date(year, monthIndex, day);
    return new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    }).format(d);
  };

  const getMonthConfig = () => SITES[currentSiteKey].months[MONTH_KEYS[currentMonthIdx]];

  const getSlotAvailability = (day, totalSlots) => {
    // Deterministic realistic slot distribution matching the chosen date
    if (!totalSlots) return TIME_WINDOWS.map((w) => ({ ...w, open: 0 }));
    return TIME_WINDOWS.map((w, idx) => {
      if (day === 9 && currentSiteKey === "bacolod") {
        return { ...w, open: idx === 1 ? 2 : 0 };
      }
      if (idx === 1) return { ...w, open: Math.max(2, Math.floor(totalSlots / 2)) };
      if (idx === 2) return { ...w, open: Math.max(1, Math.floor(totalSlots / 3)) };
      if (idx === 5 && totalSlots >= 10) return { ...w, open: Math.max(1, Math.floor(totalSlots / 4)) };
      return { ...w, open: 0 };
    });
  };

  const updateSummary = () => {
    const site = SITES[currentSiteKey];
    const m = getMonthConfig();
    if (sumSite) sumSite.textContent = site.name;
    if (siteDetailsEl) siteDetailsEl.textContent = site.details;
    if (earliestEl) earliestEl.textContent = site.earliest;

    if (selectedDay) {
      const fullDate = formatFullDate(m.year, m.monthIndex, selectedDay);
      if (sumDate) sumDate.textContent = fullDate;
      if (timeDateContext) timeDateContext.textContent = `Showing time slots for ${fullDate}`;
    } else {
      if (sumDate) sumDate.textContent = "Not selected yet";
      if (timeDateContext) timeDateContext.textContent = "Select an available date on the calendar first";
    }

    const chosenSlot = TIME_WINDOWS.find((w) => w.id === selectedSlotId);
    if (sumTime) sumTime.textContent = chosenSlot ? chosenSlot.label : "Not selected yet";
  };

  const renderTimeSlots = () => {
    if (!slotsContainer) return;
    const m = getMonthConfig();
    const openCount = selectedDay ? m.openDays[selectedDay] || 0 : 0;
    const slots = getSlotAvailability(selectedDay, openCount);

    // Ensure selectedSlotId is still open; otherwise select first open slot
    const stillValid = slots.some((s) => s.id === selectedSlotId && s.open > 0);
    if (!stillValid) {
      const firstOpen = slots.find((s) => s.open > 0);
      selectedSlotId = firstOpen ? firstOpen.id : null;
    }

    slotsContainer.innerHTML = "";
    slots.forEach((slot) => {
      const isOpen = slot.open > 0;
      const isChecked = slot.id === selectedSlotId;
      const labelEl = document.createElement("label");
      labelEl.className = `radio-slot ${isOpen ? "" : "radio-slot--full"}`;
      labelEl.setAttribute("for", slot.id);

      const left = document.createElement("span");
      left.className = "radio-slot__left";

      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "appointment_time";
      radio.id = slot.id;
      radio.value = slot.id;
      radio.checked = isChecked;
      radio.disabled = !isOpen;
      radio.addEventListener("change", () => {
        selectedSlotId = slot.id;
        if (errorBox) errorBox.hidden = true;
        updateSummary();
        window.dfaAnnounce(`Selected time slot ${slot.label}`);
      });

      const timeTxt = document.createElement("span");
      timeTxt.textContent = slot.label;

      left.append(radio, timeTxt);

      const badge = document.createElement("span");
      badge.className = `slot-badge ${isOpen ? "slot-badge--open" : "slot-badge--full"}`;
      badge.innerHTML = isOpen
        ? `${CHECK_SVG} Available (${slot.open})`
        : `${LOCK_SVG} Fully Booked`;

      labelEl.append(left, badge);
      slotsContainer.append(labelEl);
    });

    updateSummary();
  };

  const renderCalendar = (focusTargetDay = null) => {
    if (!calBody) return;
    const m = getMonthConfig();
    if (monthHeading) monthHeading.textContent = m.label;

    const firstWeekday = new Date(m.year, m.monthIndex, 1).getDay();
    const daysInMonth = new Date(m.year, m.monthIndex, 0).getDate();
    const totalDays = new Date(m.year, m.monthIndex + 1, 0).getDate();

    calBody.innerHTML = "";
    let dayNum = 1;
    let row = document.createElement("tr");

    for (let i = 0; i < firstWeekday; i++) {
      const emptyTd = document.createElement("td");
      emptyTd.setAttribute("aria-hidden", "true");
      row.append(emptyTd);
    }

    while (dayNum <= totalDays) {
      if (row.children.length === 7) {
        calBody.append(row);
        row = document.createElement("tr");
      }

      const d = dayNum;
      const td = document.createElement("td");
      const openSlots = m.openDays[d] || 0;
      const isFull = m.fullDays.includes(d);
      const isOpen = openSlots > 0;
      const isSelected = d === selectedDay;
      const isFocused = d === focusedDay;

      const fullLabel = formatFullDate(m.year, m.monthIndex, d);
      const statusText = isSelected
        ? `Selected, Available, ${openSlots} slots open`
        : isOpen
        ? `Available, ${openSlots} slots open`
        : isFull
        ? "Fully Booked"
        : "Closed or Weekend";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.day = String(d);
      btn.tabIndex = isFocused ? 0 : -1;
      btn.setAttribute("aria-label", `${fullLabel}, ${statusText}`);
      btn.setAttribute("aria-pressed", String(isSelected));

      if (!isOpen) {
        // Keep aria-disabled="true" so keyboard/screen-reader users can inspect full dates
        btn.setAttribute("aria-disabled", "true");
      }

      let stateClass = "cal-day--closed";
      let iconHtml = `<span class="cal-day__icon" aria-hidden="true">-</span>`;
      if (isSelected) {
        stateClass = "cal-day--selected";
        iconHtml = CHECK_SVG;
      } else if (isOpen) {
        stateClass = "cal-day--open";
        iconHtml = CHECK_SVG;
      } else if (isFull) {
        stateClass = "cal-day--full";
        iconHtml = LOCK_SVG;
      }

      btn.className = `cal-day ${stateClass} ${showInitialFocusDemo && isFocused ? "is-kbd-focus-demo" : ""}`;
      btn.innerHTML = `<span class="cal-day__num">${d}</span>${iconHtml}`;

      btn.addEventListener("focus", () => {
        showInitialFocusDemo = false;
        calBody.querySelectorAll(".is-kbd-focus-demo").forEach((el) => el.classList.remove("is-kbd-focus-demo"));
        focusedDay = d;
        calBody.querySelectorAll("button.cal-day").forEach((b) => {
          b.tabIndex = Number(b.dataset.day) === focusedDay ? 0 : -1;
        });
      });

      btn.addEventListener("click", () => {
        focusedDay = d;
        if (!isOpen) {
          window.dfaAnnounce(`${fullLabel} is ${isFull ? "fully booked" : "closed"}. Please choose a date with a checkmark.`);
          return;
        }
        selectedDay = d;
        if (errorBox) errorBox.hidden = true;
        renderCalendar(d);
        renderTimeSlots();
        window.dfaAnnounce(`Selected ${fullLabel}. ${openSlots} time slots available.`);
      });

      btn.addEventListener("keydown", (e) => {
        let nextDay = null;
        if (e.key === "ArrowRight") nextDay = Math.min(totalDays, d + 1);
        else if (e.key === "ArrowLeft") nextDay = Math.max(1, d - 1);
        else if (e.key === "ArrowDown") nextDay = Math.min(totalDays, d + 7);
        else if (e.key === "ArrowUp") nextDay = Math.max(1, d - 7);
        else if (e.key === "Home") nextDay = Math.max(1, d - ((firstWeekday + d - 1) % 7));
        else if (e.key === "End") nextDay = Math.min(totalDays, d + (6 - ((firstWeekday + d - 1) % 7)));

        if (nextDay !== null) {
          e.preventDefault();
          focusedDay = nextDay;
          const targetBtn = calBody.querySelector(`button[data-day="${nextDay}"]`);
          if (targetBtn) {
            calBody.querySelectorAll("button.cal-day").forEach((b) => {
              b.tabIndex = b === targetBtn ? 0 : -1;
            });
            targetBtn.focus();
          }
        }
      });

      td.append(btn);
      row.append(td);
      dayNum++;
    }

    while (row.children.length < 7) {
      const padTd = document.createElement("td");
      padTd.setAttribute("aria-hidden", "true");
      row.append(padTd);
    }
    calBody.append(row);

    if (focusTargetDay !== null) {
      const targetBtn = calBody.querySelector(`button[data-day="${focusTargetDay}"]`);
      if (targetBtn) targetBtn.focus();
    }

    if (prevBtn) prevBtn.disabled = currentMonthIdx === 0;
    if (nextBtn) nextBtn.disabled = currentMonthIdx === MONTH_KEYS.length - 1;
  };

  // Site Switch Handler
  if (siteSelect) {
    siteSelect.addEventListener("change", () => {
      currentSiteKey = siteSelect.value;
      const m = getMonthConfig();
      const firstOpenDay = Number(Object.keys(m.openDays)[0]) || null;
      selectedDay = firstOpenDay;
      focusedDay = firstOpenDay || 1;
      showInitialFocusDemo = false;
      renderCalendar();
      renderTimeSlots();
      window.dfaAnnounce(`Changed office to ${SITES[currentSiteKey].name}. Earliest slot is ${SITES[currentSiteKey].earliest}.`);
    });
  }

  // Month Navigation
  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      if (currentMonthIdx > 0) {
        currentMonthIdx--;
        const m = getMonthConfig();
        selectedDay = Number(Object.keys(m.openDays)[0]) || null;
        focusedDay = selectedDay || 1;
        renderCalendar();
        renderTimeSlots();
        window.dfaAnnounce(`Showing ${m.label}`);
      }
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      if (currentMonthIdx < MONTH_KEYS.length - 1) {
        currentMonthIdx++;
        const m = getMonthConfig();
        selectedDay = Number(Object.keys(m.openDays)[0]) || null;
        focusedDay = selectedDay || 1;
        renderCalendar();
        renderTimeSlots();
        window.dfaAnnounce(`Showing ${m.label}`);
      }
    });
  }

  // Extendable 30-Minute Session Timer (WCAG 2.2.1)
  let remainingSeconds = 29 * 60 + 45;
  const timerEl = document.getElementById("session-timer-display");
  const extendBtn = document.getElementById("extend-timer-btn");
  const timerDialog = document.getElementById("timer-dialog");

  const renderTimer = () => {
    if (!timerEl) return;
    const mins = String(Math.floor(remainingSeconds / 60)).padStart(2, "0");
    const secs = String(remainingSeconds % 60).padStart(2, "0");
    timerEl.textContent = `${mins}:${secs}`;
  };
  renderTimer();
  setInterval(() => {
    if (remainingSeconds > 0) {
      remainingSeconds--;
      renderTimer();
    }
  }, 1000);

  if (extendBtn) {
    extendBtn.addEventListener("click", () => {
      remainingSeconds += 15 * 60;
      renderTimer();
      window.dfaAnnounce("Reservation timer extended by 15 minutes.");
      if (timerDialog) timerDialog.showModal();
    });
  }

  // Reset Selection Button (User Control & Freedom)
  const resetBtn = document.getElementById("reset-selection-btn");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      selectedDay = null;
      selectedSlotId = null;
      showInitialFocusDemo = false;
      renderCalendar();
      renderTimeSlots();
      window.dfaAnnounce("Date and time selection cleared. Choose a new date on the calendar.");
    });
  }

  // Submit Validation (Never disables submit button prematurely; moves focus cleanly on error)
  const bookingForm = document.getElementById("booking-form");
  const confirmDialog = document.getElementById("confirm-dialog");
  const confirmSummary = document.getElementById("confirm-dialog-summary");

  if (bookingForm) {
    bookingForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!selectedDay || !selectedSlotId) {
        if (errorBox && errorText) {
          errorText.textContent = !selectedDay
            ? "Please select an available appointment date (marked with a checkmark) before continuing."
            : "Please choose an available time slot before continuing.";
          errorBox.hidden = false;
        }
        const firstFocus = !selectedDay
          ? calBody.querySelector('button.cal-day[tabindex="0"]')
          : slotsContainer.querySelector('input[type="radio"]:not(:disabled)');
        if (firstFocus) firstFocus.focus();
        return;
      }

      if (errorBox) errorBox.hidden = true;
      const m = getMonthConfig();
      const slotLabel = TIME_WINDOWS.find((w) => w.id === selectedSlotId)?.label || "";
      if (confirmSummary) {
        confirmSummary.textContent = `Confirmed draft slot at ${SITES[currentSiteKey].name} on ${formatFullDate(m.year, m.monthIndex, selectedDay)} (${slotLabel}). You may proceed to Personal Information or review the Payment Guide first.`;
      }
      if (confirmDialog) confirmDialog.showModal();
    });
  }

  renderCalendar();
  renderTimeSlots();
})();
