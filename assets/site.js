// fleetr.ai's static pages (Nov 17, SEO). Everything a reader or a search
// engine needs is already in the HTML; this adds the parts that act:
//   - Book a demo opens the form (Web3Forms, as on the home page's app);
//   - a city page's search goes to the fleetr.ai search for that city, with
//     the home page's Pickup and Return segments and calendar;
//   - a city page lists the companies live there now, with their schema, or
//     says more cars are coming and takes an email for updates.
const SB_URL = "https://hzcatlecvwpqxedrzfog.supabase.co";
const SB_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh6Y2F0bGVjdndwcXhlZHJ6Zm9nIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgwNzQzMTMsImV4cCI6MjA5MzY1MDMxM30.mfqwWQh54hPsRunAVB6RDf_IrvwKmhSYWWJ4sMy0rcw";
const SITE = "https://fleetr.ai";
const WEB3FORMS_URL = "https://api.web3forms.com/submit";

async function rpc(fn, args) {
  const res = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error(`${fn} ${res.status}`);
  return res.json();
}
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ── Book a demo ──
const dialog = document.getElementById("demo");
document.querySelectorAll("[data-demo]").forEach((a) => a.addEventListener("click", (e) => {
  if (!dialog || typeof dialog.showModal !== "function") return; // the link's #demo still lands on the form
  e.preventDefault();
  dialog.showModal();
  const first = dialog.querySelector("input[name=name]");
  if (first) first.focus();
}));
if (dialog) {
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  dialog.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => dialog.close()));
  const form = dialog.querySelector("form");
  const status = dialog.querySelector("[data-status]");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true; btn.textContent = "Sending...";
    status.textContent = "";
    try {
      const res = await fetch(WEB3FORMS_URL, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
      const out = await res.json();
      if (!out.success) throw new Error("not sent");
      form.replaceWith(Object.assign(document.createElement("p"), { className: "lead", textContent: "Thanks. Your request is in, and we'll be in touch shortly." }));
    } catch (err) {
      status.textContent = "Something went wrong. Please email connor@fleetr.ai directly.";
      btn.disabled = false; btn.textContent = "Book a demo";
    }
  });
}

// ── A city page's search (Dec 9) ──
// The home page's date and time pickers (Calendar and the Pickup and Return
// segments of SearchPill in app.js), copied so they look and work the same:
// a two-month range with pickup and return times in one pop-up, opened from
// either segment. The search goes to the home page's search for this city.
function el(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "style" && typeof v === "object") Object.assign(e.style, v);
    else if (k.startsWith("on") && typeof v === "function") e.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v === true) e.setAttribute(k, "");
    else e.setAttribute(k, String(v));
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) e.append(c instanceof Node ? c : String(c));
  return e;
}
const fill = (e, ...kids) => { e.replaceChildren(); for (const c of kids.flat(Infinity)) if (c != null && c !== false) e.append(c instanceof Node ? c : String(c)); };
const chevron = (d) => { const t = document.createElement("template"); t.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`; return t.content.firstChild; };
const pad2 = (n) => String(n).padStart(2, "0");
const parseYmd = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const fmtDay = (s, withYear) => { const d = parseYmd(s); return `${DOW[d.getDay()]}, ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}${withYear ? `, ${d.getFullYear()}` : ""}`; };
const fmtTime = (t) => { const [hh, mm] = t.split(":").map(Number); return `${hh % 12 || 12}:${pad2(mm)} ${hh < 12 ? "AM" : "PM"}`; };
const fmtShort = (s) => { const d = parseYmd(s); return `${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}`; };
const TIMES = Array.from({ length: 48 }, (_, i) => `${pad2(Math.floor(i / 2))}:${i % 2 ? "30" : "00"}`);
// Mirrors booking_days: every started 24 hours, with a 29-minute grace, at least one day.
function rentalDays(pu, rt) {
  const ms = (s) => { const [d, t] = s.split("T"); const [y, m, dd] = d.split("-").map(Number); const [hh, mi] = t.split(":").map(Number); return Date.UTC(y, m - 1, dd, hh, mi); };
  return Math.max(1, Math.ceil((ms(rt) - ms(pu) - 29 * 60000) / 86400000));
}
const tripPu = (t) => `${t.puDate}T${t.puTime}`;
const tripRt = (t) => `${t.rtDate}T${t.rtTime}`;

function Calendar({ trip, focus, onChange, onDone }) {
  const today = iso(new Date());
  let view = parseYmd(trip.puDate || today);
  view = new Date(view.getFullYear(), view.getMonth(), 1);
  let picking = focus || "start";
  const root = el("div", { class: "cal-pop", role: "dialog", "aria-label": "Choose dates" });
  root.addEventListener("click", (e) => e.stopPropagation());

  const month = (first) => {
    const y = first.getFullYear(), m = first.getMonth();
    const startDow = new Date(y, m, 1).getDay();
    const count = new Date(y, m + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < startDow; i++) cells.push(el("span"));
    for (let d = 1; d <= count; d++) {
      const s = iso(new Date(y, m, d));
      const past = s < today;
      const isStart = s === trip.puDate, isEnd = s === trip.rtDate;
      const inRange = trip.puDate && trip.rtDate && s > trip.puDate && s < trip.rtDate;
      const cls = ["cal-day", isStart || isEnd ? "sel" : "", isStart ? "start" : "", isEnd ? "end" : "",
                   isStart && trip.rtDate && trip.rtDate !== trip.puDate ? "has-end" : "", inRange ? "in" : ""].join(" ");
      cells.push(el("button", {
        type: "button", class: cls, disabled: past, "aria-label": fmtDay(s, true),
        "aria-pressed": isStart || isEnd ? "true" : "false",
        onclick: () => pick(s),
      }, String(d)));
    }
    return el("div", { class: "cal-month" },
      el("h4", null, `${MONTHS[m]} ${y}`),
      el("div", { class: "cal-grid" }, DOW.map((d) => el("span", { class: "cal-dow" }, d.slice(0, 2))), cells));
  };

  const pick = (s) => {
    if (picking === "start" || !trip.puDate || s < trip.puDate) {
      trip.puDate = s;
      if (trip.rtDate && trip.rtDate < s) trip.rtDate = null;
      picking = "end";
    } else {
      trip.rtDate = s;
      picking = "start";
    }
    onChange && onChange();
    draw();
  };

  const timeSelect = (label, key) => el("label", null, label,
    el("select", { class: "select", onchange: (e) => { trip[key] = e.target.value; onChange && onChange(); draw(); } },
      TIMES.map((t) => el("option", { value: t, selected: trip[key] === t ? "selected" : null }, fmtTime(t)))));

  const draw = () => {
    const second = new Date(view.getFullYear(), view.getMonth() + 1, 1);
    const atStart = view.getFullYear() === new Date().getFullYear() && view.getMonth() === new Date().getMonth();
    const wide = window.matchMedia("(min-width: 744px)").matches;
    const days = trip.puDate && trip.rtDate ? rentalDays(tripPu(trip), tripRt(trip)) : 0;
    fill(root,
      el("div", { class: "cal-head" },
        el("button", { type: "button", class: "cal-nav", "aria-label": "Previous month", disabled: atStart,
          onclick: () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); draw(); } }, chevron("M15 5l-7 7 7 7")),
        el("span", { class: "cal-hint" }, picking === "start" ? "Choose your pickup date" : "Choose your return date"),
        el("button", { type: "button", class: "cal-nav", "aria-label": "Next month",
          onclick: () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); draw(); } }, chevron("M9 5l7 7-7 7"))),
      el("div", { class: "cal-months" }, month(view), wide && month(second)),
      el("div", { class: "cal-times" }, timeSelect("Pickup time", "puTime"), timeSelect("Return time", "rtTime")),
      el("div", { class: "cal-foot" },
        el("span", { class: "cal-hint" }, days ? `${days} day${days === 1 ? "" : "s"}` : "Times are the branch's local time"),
        el("button", { type: "button", class: "btn btn-line", style: { padding: "9px 20px" }, onclick: () => onDone && onDone() }, "Done")));
  };
  draw();
  root.setFocus = (f) => { picking = f; draw(); };
  return root;
}

function citySearch(form, { place, lat, lng }) {
  const root = form.parentElement;
  const errorEl = root.querySelector(".search-error");
  const puSeg = form.querySelector('[data-seg="start"]'), rtSeg = form.querySelector('[data-seg="end"]');
  const puValue = form.querySelector('[data-value="start"]'), rtValue = form.querySelector('[data-value="end"]');
  // The home page's default trip: tomorrow at 10:00 for three days.
  const trip = { puDate: iso(addDays(1)), puTime: "10:00", rtDate: iso(addDays(4)), rtTime: "10:00" };
  let cal = null, openSeg = null;
  const paint = () => {
    puValue.textContent = trip.puDate ? `${fmtShort(trip.puDate)}, ${fmtTime(trip.puTime)}` : "Add date";
    puValue.classList.toggle("empty", !trip.puDate);
    rtValue.textContent = trip.rtDate ? `${fmtShort(trip.rtDate)}, ${fmtTime(trip.rtTime)}` : "Add date";
    rtValue.classList.toggle("empty", !trip.rtDate);
  };
  const close = () => {
    if (cal) { cal.remove(); cal = null; }
    if (openSeg) { openSeg.classList.remove("is-open"); openSeg.setAttribute("aria-expanded", "false"); openSeg = null; }
  };
  const open = (seg, focus) => {
    if (openSeg) openSeg.classList.remove("is-open");
    openSeg = seg; seg.classList.add("is-open"); seg.setAttribute("aria-expanded", "true");
    if (!cal) {
      cal = Calendar({ trip, focus, onChange: () => { paint(); errorEl.textContent = ""; }, onDone: close });
      root.append(cal);
    } else cal.setFocus(focus);
  };
  puSeg.addEventListener("click", (e) => { e.stopPropagation(); openSeg === puSeg ? close() : open(puSeg, "start"); });
  rtSeg.addEventListener("click", (e) => { e.stopPropagation(); openSeg === rtSeg ? close() : open(rtSeg, "end"); });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!trip.puDate || !trip.rtDate) { errorEl.textContent = "Choose your pickup and return dates."; open(trip.puDate ? rtSeg : puSeg, trip.puDate ? "end" : "start"); return; }
    if (tripRt(trip) <= tripPu(trip)) { errorEl.textContent = "Choose a return time after the pickup."; open(rtSeg, "end"); return; }
    close();
    const q = new URLSearchParams({ where: place, lat, lng, pu: tripPu(trip), rt: tripRt(trip) });
    window.location.href = `/#/search?${q.toString()}`;
  });
  document.addEventListener("click", (e) => { if (cal && !root.contains(e.target)) close(); });
  paint();
}

// ── A city page ──
const city = document.querySelector("[data-city]");
if (city) {
  const { city: slug, name, lat, lng, place } = city.dataset;
  const form = document.getElementById("find");
  if (form) citySearch(form, { place, lat, lng });
  const out = document.getElementById("listings");
  const pu = `${iso(addDays(1))} 10:00`, rt = `${iso(addDays(4))} 10:00`;
  rpc("public_search_near", { p_lat: Number(lat), p_lng: Number(lng), p_place: place, p_pickup: pu, p_return: rt, p_categories: null })
    .then((res) => {
      // Only companies in or near this city. When none is close, the search
      // offers the nearest ones anywhere (nearest: true); a city page says
      // "more cars coming" instead (found on staging: Halifax listed Corner
      // Brook, 642 km away).
      const radius = Number(res && res.radiusKm) || 50;
      const list = (res && res.ok && !res.nearest && Array.isArray(res.branches)) ? res.branches.filter((b) => b.distanceKm == null || Number(b.distanceKm) <= radius) : [];
      if (!list.length) return soon();
      out.innerHTML = `<h3>Companies renting in ${esc(name)} on fleetr.ai</h3>` + list.map((b) => `
        <a class="listing" href="/#/branch/${encodeURIComponent(b.locationId)}">
          <strong>${esc(b.company)}</strong>
          <span>${esc(b.name)}${b.address ? `, ${esc(b.address)}` : ""}</span>
          <span>${b.lowestDailyRate != null ? `<span class="from">From $${Math.round(Number(b.lowestDailyRate))} a day</span>` : ""}${b.minimumAge ? ` · Drivers ${esc(b.minimumAge)}+` : ""}${b.airportPickup ? " · Airport pickup" : ""}</span>
        </a>`).join("");
      addListingSchema(list);
    })
    .catch(() => soon());

  function soon() {
    out.innerHTML = `<div class="soon" id="soon">
      <h3>More cars are coming to ${esc(name)}</h3>
      <p>Local rental companies are joining fleetr.ai. Leave your email and we'll tell you when you can book in ${esc(name)}. One email when it's ready, nothing else.</p>
      <form id="waitlist" novalidate>
        <label class="sr-only" for="waitlist-email">Email</label>
        <input class="input" id="waitlist-email" name="email" type="email" inputmode="email" autocomplete="email" placeholder="you@example.ca" required>
        <button class="btn btn-primary" type="submit">Tell me</button>
      </form>
      <p class="note" role="status" aria-live="polite" data-wl-status></p>
    </div>`;
    const wl = document.getElementById("waitlist"), st = out.querySelector("[data-wl-status]");
    wl.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = wl.email.value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { st.textContent = "Check the email address."; wl.email.focus(); return; }
      const btn = wl.querySelector("button"); btn.disabled = true;
      try {
        const r = await rpc("public_join_waitlist", { p_city: slug, p_email: email });
        if (r && r.ok) { wl.remove(); st.textContent = `You're on the list. We'll email you when cars are ready to book in ${name}.`; }
        else { st.textContent = r && r.reason === "rate_limited" ? "Too many sign-ups from here just now. Try again in an hour." : "Check the email address."; btn.disabled = false; }
      } catch (err) { st.textContent = "That didn't go through. Try again in a moment."; btn.disabled = false; }
    });
  }

  // The listed companies as structured data: each branch a LocalBusiness
  // (an AutoRental) with its address and a Product offer from its lowest rate.
  function addListingSchema(list) {
    const items = list.map((b, i) => ({
      "@type": "ListItem", position: i + 1,
      item: {
        "@type": "AutoRental", name: `${b.company}, ${b.name}`,
        url: `${SITE}/#/branch/${b.locationId}`,
        address: b.address ? { "@type": "PostalAddress", streetAddress: b.address, addressLocality: name, addressCountry: "CA" } : undefined,
        geo: b.latitude != null ? { "@type": "GeoCoordinates", latitude: b.latitude, longitude: b.longitude } : undefined,
        makesOffer: b.lowestDailyRate != null ? {
          "@type": "Offer", priceCurrency: "CAD", price: Number(b.lowestDailyRate).toFixed(2),
          priceSpecification: { "@type": "UnitPriceSpecification", price: Number(b.lowestDailyRate).toFixed(2), priceCurrency: "CAD", unitText: "DAY" },
          itemOffered: { "@type": "Product", name: `Car rental in ${name} from ${b.company}`, category: "Car rental" },
        } : undefined,
      },
    }));
    const s = document.createElement("script");
    s.type = "application/ld+json";
    s.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "ItemList", name: `Car rental companies in ${name}`, itemListElement: items });
    document.head.appendChild(s);
  }
}
