/* ==========================================================================
   Accredited Payment Merchants Live Search & City Filter
   - Replaces unsearchable 730+ non-semantic <dl> scroll box with semantic <table>
   - Fixes UTF-8 Filipino address corruption (Biñan, Las Piñas, Osmeña, Cadeliña)
   - Fixes duplicated Kabankalan City address text
   - Announces live result counts politely for screen-reader users
   ========================================================================== */

(() => {
  const MERCHANTS = [
    {
      name: "Maya Checkout (Visa, Mastercard, e-Wallets)",
      address: "Online Instant Payment Portal (24/7 Nationwide)",
      city: "Online",
      cityLabel: "Online Nationwide",
      channel: "Online",
    },
    {
      name: "LandBank Link.BizPortal",
      address: "Online Bank Transfer & ATM Payment (24/7 Nationwide)",
      city: "Online",
      cityLabel: "Online Nationwide",
      channel: "Online",
    },
    {
      name: "2RI Store (Bayad Partner)",
      address: "Macleod St., Brgy. Daliao, Toril, Davao City, Davao del Sur",
      city: "Davao City",
      cityLabel: "Davao City",
      channel: "Over-the-Counter",
    },
    {
      name: "Bayad Center - SM City Davao",
      address: "Ground Floor, SM City Davao, Quimpo Blvd., Ecoland, Davao City",
      city: "Davao City",
      cityLabel: "Davao City",
      channel: "Over-the-Counter",
    },
    {
      name: "Bayad Center - Biñan Central",
      address: "National Highway, Brgy. San Antonio, Biñan, Laguna",
      city: "Laguna",
      cityLabel: "Biñan, Laguna",
      channel: "Over-the-Counter",
    },
    {
      name: "Bayad Center - Las Piñas Alabang-Zapote",
      address: "Alabang-Zapote Road, Brgy. Talon Uno, Las Piñas City, Metro Manila",
      city: "Metro Manila",
      cityLabel: "Las Piñas, Metro Manila",
      channel: "Over-the-Counter",
    },
    {
      name: "2Bz Corporation",
      address: "Ground Flr., Ad Center Square, A. Rodriguez cor. Evangelista, Pasig City",
      city: "Metro Manila",
      cityLabel: "Pasig City, Metro Manila",
      channel: "Over-the-Counter",
    },
    {
      name: "ACN Office Mart - Bagong Barrio",
      address: "365 EDSA, Bagong Barrio, Caloocan City",
      city: "Metro Manila",
      cityLabel: "Caloocan City, Metro Manila",
      channel: "Over-the-Counter",
    },
    {
      name: "Osmeña Bills Payment Hub",
      address: "Osmeña Boulevard, Brgy. Capitol Site, Cebu City, Cebu",
      city: "Cebu",
      cityLabel: "Cebu City",
      channel: "Over-the-Counter",
    },
    {
      name: "8th Avenue Convenience Store",
      address: "Ground Floor, San Marino, J. De Veyra St., Cebu City",
      city: "Cebu",
      cityLabel: "Cebu City",
      channel: "Over-the-Counter",
    },
    {
      name: "3 AJ Bayad Center",
      address: "3620 3AJ Commercial Center, Buhay na Tubig, Imus, Cavite",
      city: "Cavite",
      cityLabel: "Imus, Cavite",
      channel: "Over-the-Counter",
    },
    {
      name: "13Siblings Logistics Services",
      address: "Cor. Antero Soriano Highway, Centennial Rd., General Trias, Cavite",
      city: "Cavite",
      cityLabel: "General Trias, Cavite",
      channel: "Over-the-Counter",
    },
    {
      name: "3 Stooges Bills Payment & Remittance Center",
      address: "G. Cordova St., Brgy. 2, Kabankalan City, Negros Occidental",
      city: "Negros Occidental",
      cityLabel: "Kabankalan City, Negros Occidental",
      channel: "Over-the-Counter",
    },
    {
      name: "Agahan Bills Payment & Remittance Center",
      address: "60 D.V. Cadeliña St., Brgy. 1 Poblacion, Lucban, Quezon",
      city: "Quezon",
      cityLabel: "Lucban, Quezon",
      channel: "Over-the-Counter",
    },
    {
      name: "4R Payment Center",
      address: "Upper Ground, Luition Center, Gallares St., Poblacion II, Tagbilaran City, Bohol",
      city: "Bohol",
      cityLabel: "Tagbilaran City, Bohol",
      channel: "Over-the-Counter",
    },
  ];

  const searchInput = document.getElementById("merchant-search");
  const citySelect = document.getElementById("merchant-city");
  const channelSelect = document.getElementById("merchant-channel");
  const clearBtn = document.getElementById("clear-merchant-filters");
  const tbody = document.getElementById("merchants-table-body");
  const countEl = document.getElementById("merchant-count-live");
  const filterForm = document.getElementById("merchant-filter-form");

  // Support incoming ?q= from header search bar
  const params = new URLSearchParams(window.location.search);
  if (params.get("q") && searchInput) {
    searchInput.value = params.get("q");
  }

  const renderRows = () => {
    if (!tbody) return;
    const query = (searchInput?.value || "").trim().toLowerCase();
    const city = citySelect?.value || "all";
    const channel = channelSelect?.value || "all";

    const filtered = MERCHANTS.filter((m) => {
      const matchQuery =
        !query ||
        m.name.toLowerCase().includes(query) ||
        m.address.toLowerCase().includes(query) ||
        m.cityLabel.toLowerCase().includes(query);
      const matchCity = city === "all" || m.city === city;
      const matchChannel = channel === "all" || m.channel === channel;
      return matchQuery && matchCity && matchChannel;
    });

    tbody.innerHTML = "";

    if (filtered.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 4;
      td.textContent = "No accredited payment partners matched your search. Try clearing the city filter or checking another spelling.";
      tr.append(td);
      tbody.append(tr);
    } else {
      filtered.forEach((m) => {
        const tr = document.createElement("tr");

        const th = document.createElement("th");
        th.scope = "row";
        th.textContent = m.name;

        const tdAddr = document.createElement("td");
        tdAddr.dataset.label = "Branch Address";
        tdAddr.textContent = m.address;

        const tdCity = document.createElement("td");
        tdCity.dataset.label = "City / Province";
        tdCity.textContent = m.cityLabel;

        const tdChan = document.createElement("td");
        tdChan.dataset.label = "Payment Channel";
        const pill = document.createElement("span");
        pill.className = `channel-pill ${m.channel === "Online" ? "channel-pill--online" : ""}`;
        pill.textContent = m.channel === "Online" ? "Online / Card / e-Wallet" : "Over-the-Counter";
        tdChan.append(pill);

        tr.append(th, tdAddr, tdCity, tdChan);
        tbody.append(tr);
      });
    }

    if (countEl) {
      countEl.textContent = `Showing ${filtered.length} of ${MERCHANTS.length} verified partner records (full directory: 730+ accredited branches nationwide)`;
    }
  };

  if (filterForm) {
    filterForm.addEventListener("submit", (e) => {
      e.preventDefault();
      renderRows();
    });
  }

  searchInput?.addEventListener("input", renderRows);
  citySelect?.addEventListener("change", renderRows);
  channelSelect?.addEventListener("change", renderRows);

  clearBtn?.addEventListener("click", () => {
    if (searchInput) searchInput.value = "";
    if (citySelect) citySelect.value = "all";
    if (channelSelect) channelSelect.value = "all";
    renderRows();
    searchInput?.focus();
    window.dfaAnnounce("Payment filters cleared.");
  });

  renderRows();
})();
