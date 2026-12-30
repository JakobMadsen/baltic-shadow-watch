(() => {
  const DATA = window.SHOWCASE || {};
  const SPOOF_SCENARIOS = {
    length: {
      title: "Fake length (±20%)",
      desc: "A vessel broadcasts a length 20% shorter or longer than its actual hull on satellite imagery — a common sign of a borrowed identity.",
      f1: 85, f5: 97, auc: "0.99",
      note: "Combining optical imagery and radar measures hull length to within ±2.3 m on unseen ships.",
      color: "#22c55e"
    },
    speed: {
      title: "Fake speed (±5 knots)",
      desc: "A vessel reports a speed 5 knots higher or lower than its real movement across the water.",
      f1: 89, f5: 98, auc: "0.99",
      note: "All-weather radar detects vessel speed to within ±0.3 knots from the displacement between ship and wake.",
      color: "#38bdf8"
    },
    random: {
      title: "Borrowed random ship",
      desc: "A ship broadcasts the transponder identity of a completely different vessel from the fleet.",
      f1: 79, f5: 86, auc: "0.95",
      note: "Length, beam, vessel type (80% accurate; 97% when high-confidence), draft, and speed catch mismatches immediately.",
      color: "#ff4fa0"
    },
    sister: {
      title: "Identical sister ship",
      desc: "A ship impersonates another tanker or cargo ship of almost the exact same length, beam, and type.",
      f1: 3, f5: 14, auc: "0.63",
      note: "Size & type checks alone cannot catch twins — here our optical visual-signature check helps on clear days (UNITY’s four clear photos ranked 1, 4, 5 and 7 among 3,419 photos of large tankers).",
      color: "#f59e0b"
    }
  };

  function activateTab(name) {
    const valid = ["dark", "spoofing", "events"];
    const tab = valid.includes(name) ? name : "dark";
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.toggle("active", p.id === `tab-${tab}`));
    document.querySelectorAll(".tab-btn").forEach(b => {
      const on = b.dataset.tab === tab;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", String(on));
    });
    if (location.hash !== `#${tab}`) history.replaceState(null, "", `#${tab}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  document.querySelectorAll(".tab-btn").forEach(b => b.addEventListener("click", () => activateTab(b.dataset.tab)));
  const initHash = location.hash.replace("#", "");
  if (["dark", "spoofing", "events"].includes(initHash)) activateTab(initHash);

  const lb = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightbox-img");
  const lbCap = document.getElementById("lightbox-cap");
  function openLB(src, cap) { lbImg.src = src; lbCap.textContent = cap || ""; lb.classList.add("open"); }
  document.body.addEventListener("click", e => {
    const img = e.target.closest("img[data-zoom]");
    if (img) openLB(img.src, img.dataset.cap || img.alt);
  });
  document.getElementById("lightbox-close").addEventListener("click", () => lb.classList.remove("open"));
  lb.addEventListener("click", e => { if (e.target === lb) lb.classList.remove("open"); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") lb.classList.remove("open"); });

  const uStrip = document.getElementById("unity-strip");
  const uTimeline = document.getElementById("unity-match-timeline");
  function fmtDelta(v) { return (v > 0 ? `+${v}` : `${v}`) + " m"; }
  function deltaCls(v, limOk, limWarn) {
    const a = Math.abs(v);
    return a <= limOk ? "" : (a <= limWarn ? "warn" : "bad");
  }
  function renderUnity(mode) {
    const u = DATA.unity || {};
    const refL = u.ref_L || 245;
    const refB = u.ref_B || 42;
    const list = u[mode] || [];
    uStrip.innerHTML = list.map(c => {
      const dl = (c.dL !== undefined) ? c.dL : Math.round(c.L_est - refL);
      const db = (c.dB !== undefined) ? c.dB : Math.round(c.B_est - refB);
      const isOpt = mode === "s2";
      const cls = c.verdict_cls || "partial";
      const badgeLabel = c.verdict || (isOpt ? "Check" : "Size fit");
      const scorePct = c.tanker_pct;
      const scoreDesc = isOpt
        ? `Rank: <strong>${c.rank.toLocaleString("en")}</strong> of 3,419 tanker photos`
        : `Tanker likelihood: <strong>${c.tanker_pct}%</strong>`;
      const cap = `${c.date} · ${c.name} (${c.mmsi}, ${c.flag}) — Measured ${c.L_est}×${c.B_est} m vs. official UNITY ${refL}×${refB} m (ΔL ${fmtDelta(dl)}, ΔB ${fmtDelta(db)}) · ${badgeLabel}`;
      return `
        <article class="u-card ${c.invalid ? "invalid" : ""}">
          <img src="${c.img}" alt="${c.name} ${c.date}" loading="lazy" data-zoom="1" data-cap="${cap}">
          <div class="u-meta">
            <div class="u-top-row">
              <span class="u-date">${c.date}</span>
              <span class="match-pill ${cls}">${badgeLabel}</span>
            </div>
            <div class="u-name">${c.name}</div>
            <div class="u-flag">${c.flag} · <span class="mono">${c.mmsi}</span></div>
            <div class="u-stats">
              <span>L: <strong>${Math.round(c.L_est)} m</strong> vs ${refL} m <span class="u-delta ${deltaCls(dl, 10, 25)}">(${fmtDelta(dl)})</span></span>
              <span>B: <strong>${Math.round(c.B_est)} m</strong> vs ${refB} m <span class="u-delta ${deltaCls(db, 4, 8)}">(${fmtDelta(db)})</span></span>
              <span>Type: <strong>${c.tanker_pct}% Tanker</strong> · Spd: ${c.V_est} vs ${c.V_ais} kn</span>
              <span style="margin-top:2px">${scoreDesc}</span>
              ${isOpt ? "" : `<div class="u-score-bar"><div class="u-score-fill ${cls}" style="width:${Math.max(4, Math.min(100, scorePct))}%"></div></div>`}
              ${c.note && c.note !== "Clear view" ? `<span style="color:#fcd34d;margin-top:2px">${c.note}</span>` : ""}
            </div>
          </div>
        </article>`;
    }).join("");
  }
  function renderUnityTimeline() {
    if (!uTimeline || !DATA.unity || !DATA.unity.s2) return;
    uTimeline.innerHTML = DATA.unity.s2.map(c => {
      const cls = c.verdict_cls || "partial";
      const val = cls === "miss" ? "Disturbed" : `#${c.rank}`;
      const shortDate = c.date.slice(0, 7);
      return `<div class="tp ${cls}">
        <div>${shortDate} · ${c.name.split(" ")[0]}</div>
        <strong>${val}</strong>
        <div style="font-size:9.8px;color:#b9ccd9">L ${Math.round(c.L_est)} vs 245 m</div>
      </div>`;
    }).join("");
  }
  renderUnity("s2");
  renderUnityTimeline();
  document.querySelectorAll(".strip-toggle .pill-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".strip-toggle .pill-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      renderUnity(btn.dataset.unity);
    });
  });

  const spoofOut = document.getElementById("spoof-output");
  function renderSpoof(key) {
    const s = SPOOF_SCENARIOS[key];
    spoofOut.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap">
        <h3 style="margin:0">${s.title}</h3>
        <span class="tag cyan">AUC ${s.auc}</span>
      </div>
      <p style="margin:6px 0 12px;color:#c7d6e2;font-size:14px">${s.desc}</p>
      <div class="meter-row">
        <div class="meter-head"><span>Caught at <strong>1% false alarms</strong></span><strong class="mono">${s.f1}%</strong></div>
        <div class="meter-track"><div class="meter-fill" style="width:${s.f1}%;background:${s.color}"></div></div>
      </div>
      <div class="meter-row">
        <div class="meter-head"><span>Caught at <strong>5% false alarms</strong></span><strong class="mono">${s.f5}%</strong></div>
        <div class="meter-track"><div class="meter-fill" style="width:${s.f5}%;background:${s.color};opacity:0.78"></div></div>
      </div>
      <p class="caption" style="margin-top:10px">${s.note}</p>
    `;
  }
  renderSpoof("length");
  document.querySelectorAll(".spoof-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".spoof-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      renderSpoof(btn.dataset.spoof);
    });
  });

  const ns = DATA.nordstream || { sites: [], contacts: [] };
  const svg = document.getElementById("ns-map");
  const nsSel = document.getElementById("ns-selected");
  const nsGrid = document.getElementById("ns-grid");

  const W = 640, H = 400;
  const lonMin = 14.35, lonMax = 16.20, latMin = 54.55, latMax = 56.18;
  const px = lon => ((lon - lonMin) / (lonMax - lonMin)) * W;
  const py = lat => H - ((lat - latMin) / (latMax - latMin)) * H;

  const bornholm = [
    [14.70,55.10],[14.69,55.18],[14.74,55.28],[14.81,55.29],[14.92,55.22],
    [15.05,55.14],[15.16,55.07],[15.14,54.99],[15.03,54.98],[14.88,55.01],[14.77,55.06]
  ];
  const polyPts = bornholm.map(([lo,la]) => `${px(lo).toFixed(1)},${py(la).toFixed(1)}`).join(" ");

  function drawNSMap(activeId) {
    let html = `
      <defs>
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#132538" stroke-width="1"/>
        </pattern>
      </defs>
      <rect width="${W}" height="${H}" fill="#06101b"/>
      <rect width="${W}" height="${H}" fill="url(#grid)"/>
      <circle cx="${px(15.698)}" cy="${py(55.535)}" r="54" fill="rgba(239,68,68,0.06)" stroke="rgba(239,68,68,0.28)" stroke-dasharray="4 4"/>
      <circle cx="${px(15.410)}" cy="${py(54.876)}" r="54" fill="rgba(239,68,68,0.06)" stroke="rgba(239,68,68,0.28)" stroke-dasharray="4 4"/>
      <polygon points="${polyPts}" fill="#223548" stroke="#53728f" stroke-width="1.5"/>
      <text x="${px(14.92)}" y="${py(55.13)}" fill="#9db1be" font-size="11" font-family="Space Grotesk, sans-serif" font-weight="600" text-anchor="middle">BORNHOLM</text>
      <text x="${px(15.70)+10}" y="${py(55.55)+4}" fill="#fca5a5" font-size="10" font-family="JetBrains Mono, monospace">NS1-A/B &amp; NS2-B</text>
      <text x="${px(15.41)+10}" y="${py(54.876)+4}" fill="#fca5a5" font-size="10" font-family="JetBrains Mono, monospace">NS2-A</text>
    `;
    ns.sites.forEach(s => {
      html += `<g transform="translate(${px(s.lon).toFixed(1)},${py(s.lat).toFixed(1)})">
        <path d="M-6,-6 L6,6 M6,-6 L-6,6" stroke="#ef4444" stroke-width="2.4"/>
      </g>`;
    });
    ns.contacts.forEach(c => {
      const cx = px(c.lon), cy = py(c.lat);
      const isAct = c.id === activeId;
      const r = isAct ? 10 : Math.max(5.5, Math.min(9.5, c.L / 26 + 3));
      html += `<g class="ns-dot" data-ns="${c.id}">
        ${isAct ? `<circle cx="${cx}" cy="${cy}" r="${r+6}" fill="rgba(245,158,11,0.22)" stroke="#f59e0b" stroke-width="1.5"/>` : ""}
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="${c.dist_km <= 30 ? "#ff4fa0" : "#f59e0b"}" stroke="#06101b" stroke-width="1.6"/>
      </g>`;
    });
    html += `
      <g transform="translate(14,16)" font-family="Inter, sans-serif" font-size="11" fill="#cfe2ea">
        <path d="M0,4 L8,12 M8,4 L0,12" stroke="#ef4444" stroke-width="2"/>
        <text x="15" y="12">26 Sep 2022 blast site</text>
        <circle cx="4" cy="28" r="5" fill="#ff4fa0"/>
        <text x="15" y="32">Dark contact &lt;30 km</text>
        <circle cx="4" cy="46" r="5" fill="#f59e0b"/>
        <text x="15" y="50">Dark contact 30–80 km</text>
      </g>`;
    svg.innerHTML = html;
    svg.querySelectorAll(".ns-dot").forEach(g => g.addEventListener("click", () => selectNS(g.dataset.ns)));
  }

  function selectNS(id) {
    const c = ns.contacts.find(x => x.id === id) || ns.contacts[0];
    if (!c) return;
    drawNSMap(c.id);
    document.querySelectorAll(".ns-card").forEach(el => el.classList.toggle("active", el.dataset.ns === c.id));
    nsSel.innerHTML = `
      <img src="${c.img}" alt="Radar contact ${c.time}" data-zoom="1" data-cap="${c.time} (${c.rel}) · ${c.dist_km} km from ${c.site} · Est. ${c.L} m (${c.L5}–${c.L95} m) · ${c.cov_pct}% AIS coverage${c.note ? " · " + c.note : ""}">
      <div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:4px">
          <span class="tag ${c.dist_km <= 30 ? "mag" : "amber"}">${c.dist_km} km from ${c.site}</span>
          <span class="tag cyan">${c.rel}</span>
        </div>
        <h3 style="margin:2px 0;font-size:15.5px">${c.time}</h3>
        <div class="mono" style="font-size:11.8px;color:#cfe2ea">
          ${c.lat}°N, ${c.lon}°E · Est. length ~${c.L} m (${c.L5}–${c.L95} m)<br>
          AIS coverage: ${c.cov_pct}% (${c.n_ais_nearby} vessel pings nearby) · ${c.note || "No match"}
        </div>
      </div>`;
  }

  nsGrid.innerHTML = ns.contacts.map(c => `
    <article class="ns-card" data-ns="${c.id}">
      <img src="${c.img}" alt="Radar ${c.time}" loading="lazy">
      <div class="ns-card-body">
        <strong>${c.dist_km} km · ${c.site}</strong>
        <div>${c.time.slice(5, 16)}</div>
        <div style="color:var(--muted)">~${c.L} m · ${c.rel}</div>
        ${c.note ? `<div style="color:#fcd34d">${c.note}</div>` : ""}
      </div>
    </article>`).join("");
  nsGrid.querySelectorAll(".ns-card").forEach(el => el.addEventListener("click", () => {
    selectNS(el.dataset.ns);
    nsSel.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }));
  if (ns.contacts.length) selectNS(ns.contacts[0].id);
})();
