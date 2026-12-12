// ================= 1. DATA - complete, do not hard-code below this =================
const haircuts = [
  { id: "brush-fade", name: "Brush Fade / Taper Fade", minutes: 40, price: 70, image: "images/brush-fade.jpg" },
  { id: "scissor-cut", name: "Scissor Cut / All-over Clipper", minutes: 25, price: 40, image: "images/scissor-cut.jpg" },
  { id: "kids-cut", name: "Kids Cut (under 12)", minutes: 25, price: 50, image: "images/kids-cut.jpg" },
  { id: "line-up", name: "Line-up / Shape-up Only", minutes: 15, price: 30, image: "images/lineup.jpg" },
  { id: "haircut-beard", name: "Haircut + Beard Trim", minutes: 50, price: 100, image: "images/haircut-beard.jpg" },
  { id: "beard-only", name: "Beard Trim Only", minutes: 15, price: 30, image: "images/beard-only.jpg" },
];

// Bookings persist in browser — in real app this comes from backend
let bookings = JSON.parse(localStorage.getItem("mj_bookings") || "[]");
function saveBookings() {
  localStorage.setItem("mj_bookings", JSON.stringify(bookings));
}

// ================= 2. HELPERS - duration is ALWAYS looked up, never typed =================
function getHaircut(id) {
  return haircuts.find(h => h.id === id);
}
function getDuration(haircutId) {
  return getHaircut(haircutId).minutes;
}
function toMinutes(t) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}
function fromMinutes(min) {
  return String(Math.floor(min / 60)).padStart(2, "0") + ":" + String(min % 60).padStart(2, "0");
}
function addMinutes(t, mins) {
  return fromMinutes(toMinutes(t) + mins);
}
function dateKey(d) {
  return d.toISOString().slice(0, 10); // "2026-12-15" — used for matching bookings
}
function formatDate(key) {
  return new Date(key + "T12:00:00").toLocaleDateString("en-ZA", { weekday: "short", day: "numeric", month: "short" });
}

// True if new booking [slot, slot + duration] overlaps any existing booking
function isSlotBlocked(date, slotTime, selectedHaircutId) {
  const slotStart = toMinutes(slotTime);
  const slotEnd = slotStart + getDuration(selectedHaircutId);
  return bookings
    .filter(b => b.date === date && b.status !== "done")
    .some(b => {
      const bStart = toMinutes(b.start);
      const bEnd = bStart + getDuration(b.haircutId);
      return slotStart < bEnd && slotEnd > bStart;
    });
}

// ================= 3. STATE =================
let selectedHaircut = null;
let selectedDate = null; // ISO key, e.g. "2026-12-15"
let selectedTime = null;
let pendingStartId = null;

// ================= 4. RENDER - Step 1: Haircuts with pictures =================
const haircutList = document.getElementById("haircut-list");

haircuts.forEach(cut => {
  const card = document.createElement("div");
  card.className = "haircut-card";
  card.innerHTML = `
    <img src="${cut.image}" alt="${cut.name}" onerror="this.style.display='none'">
    <h3>${cut.name}</h3>
    <p>Duration: ${cut.minutes} minutes</p>
    <p class="price">Price: R${cut.price}</p>
  `;
  card.addEventListener("click", () => {
    selectedHaircut = cut;
    selectedTime = null; // new cut = new duration = times must re-check
    document.querySelectorAll(".haircut-card").forEach(c => c.classList.remove("selected"));
    card.classList.add("selected");
    updateSummary();
  });
  haircutList.appendChild(card);
});

// ================= 5. RENDER - Step 2: Dates, Sundays closed =================
const dateList = document.getElementById("date-list");
const todayDate = new Date();

for (let i = 0; i < 7; i++) {
  const date = new Date();
  date.setDate(todayDate.getDate() + i);
  const key = dateKey(date);
  const isSunday = date.getDay() === 0;
  const dateStr = formatDate(key);

  const card = document.createElement("div");
  card.className = "date-card" + (isSunday ? " disabled" : "");
  card.innerHTML = `<h3>${dateStr}${isSunday ? " • Closed" : ""}</h3>`;

  if (!isSunday) {
    card.addEventListener("click", () => {
      selectedDate = key;
      selectedTime = null;
      document.querySelectorAll(".date-card").forEach(c => c.classList.remove("selected"));
      card.classList.add("selected");
      updateSummary();
    });
  }
  // Sunday: no click listener — can't pick it
  dateList.appendChild(card);
}

// ================= 6. RENDER - Step 3: Times, generated + blocked by duration =================
const timeList = document.getElementById("time-list");

function renderTimes() {
  timeList.innerHTML = "";
  if (!selectedDate || !selectedHaircut) return;

  const day = new Date(selectedDate + "T12:00:00").getDay();
  const open = day === 6 ? "09:00" : "10:00"; // Sat 09:00, Mon-Fri 10:00
  const close = "17:00";

  const title = document.getElementById("time-title");
  if (title) title.textContent = `Choose a time — ${selectedHaircut.name} (${selectedHaircut.minutes} min)`;
  const sub = document.getElementById("time-sub");
  if (sub) sub.textContent = "Greyed-out times overlap an existing booking.";

  // Generate every 15 min, stop when cut would run past closing
  for (let t = toMinutes(open); t + selectedHaircut.minutes <= toMinutes(close); t += 15) {
    const time = fromMinutes(t);
    const blocked = isSlotBlocked(selectedDate, time, selectedHaircut.id);

    const card = document.createElement("div");
    card.className = "time-card" + (blocked ? " taken" : "");
    card.innerHTML = `<h3>${time}</h3>`;

    if (!blocked) {
      card.addEventListener("click", () => {
        selectedTime = time;
        document.querySelectorAll(".time-card").forEach(c => c.classList.remove("selected"));
        card.classList.add("selected");
        updateSummary();
      });
    }
    timeList.appendChild(card);
  }
}

// ================= 7. SUMMARY =================
function updateSummary() {
  // Supports both id styles: sum-* (new HTML) and summary-* (old HTML)
  const set = (a, b, val) => {
    const el = document.getElementById(a) || document.getElementById(b);
    if (el) el.textContent = val;
  };
  set("sum-haircut", "summary-haircut", selectedHaircut ? selectedHaircut.name : "—");
  set("sum-date", "summary-date", selectedDate ? formatDate(selectedDate) : "—");
  set("sum-time", "summary-time", selectedTime || "—");
  set("sum-total", "summary-price", selectedHaircut ? "R" + selectedHaircut.price : "R0");
  const remEl = document.getElementById("reminder-input");
  if (document.getElementById("sum-reminder")) {
    document.getElementById("sum-reminder").textContent = (remEl ? remEl.value : "15") + " min before";
  }
  if (remEl) remEl.addEventListener("change", updateSummary);
}

// ================= 8. NAVIGATION - Steps 1 → 2 → 3 → 4 =================
const nextButton = document.getElementById("next-btn");
nextButton.addEventListener("click", () => {
  if (selectedHaircut === null) {
    alert("Please choose a haircut");
  } else {
    document.getElementById("step-1").style.display = "none";
    document.getElementById("step-2").style.display = "block";
  }
});

const backButton = document.getElementById("back-btn");
backButton.addEventListener("click", () => {
  document.getElementById("step-2").style.display = "none";
  document.getElementById("step-1").style.display = "block";
});

const nextButton2 = document.getElementById("next-btn-2");
nextButton2.addEventListener("click", () => {
  if (selectedDate === null) {
    alert("Please choose a date");
  } else {
    renderTimes(); // must render AFTER date is picked, so blocking is correct
    document.getElementById("step-2").style.display = "none";
    document.getElementById("step-3").style.display = "block";
  }
});

const backButton2 = document.getElementById("back-btn-2");
backButton2.addEventListener("click", () => {
  document.getElementById("step-3").style.display = "none";
  document.getElementById("step-2").style.display = "block";
});

const nextButton3 = document.getElementById("next-btn-3");
if (nextButton3) {
  nextButton3.addEventListener("click", () => {
    if (selectedTime === null) {
      alert("Please choose a time");
    } else {
      document.getElementById("step-3").style.display = "none";
      document.getElementById("step-4").style.display = "block";
    }
  });
}

const backButton3 = document.getElementById("back-btn-3");
if (backButton3) {
  backButton3.addEventListener("click", () => {
    document.getElementById("step-4").style.display = "none";
    document.getElementById("step-3").style.display = "block";
  });
}

// Confirm — save booking with reminder choice, no hard-coded duration
const confirmBtn = document.getElementById("confirm-btn");
if (confirmBtn) {
  confirmBtn.addEventListener("click", () => {
    const name = document.getElementById("name-input").value.trim();
    const phone = document.getElementById("phone-input").value.trim();
    if (!name || !phone) {
      alert("Please enter your name and phone / WhatsApp.");
      return;
    }
    if (isSlotBlocked(selectedDate, selectedTime, selectedHaircut.id)) {
      alert("Sorry, that slot was just taken. Please pick another time.");
      renderTimes();
      return;
    }
    bookings.push({
      id: "b" + Date.now(),
      date: selectedDate,
      start: selectedTime,
      haircutId: selectedHaircut.id,
      name,
      phone,
      reminderMinutes: Number(document.getElementById("reminder-input").value),
      status: "waiting"
    });
    saveBookings();
    const msg = document.getElementById("confirm-msg");
    if (msg) msg.textContent = `Booked! ${name} — ${selectedHaircut.name} on ${formatDate(selectedDate)} at ${selectedTime}.`;
    alert("Booking confirmed!");
  });
}

// ================= 9. BARBER VIEW - queue + reminder / delay =================
function getTodayQueue() {
  const today = dateKey(new Date());
  return bookings
    .filter(b => b.date === today && b.status !== "done")
    .sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
}

function sendToCustomer(booking, message) {
  console.log("TO:", booking.phone, message);
  alert(`[SIMULATED MESSAGE TO ${booking.name}]\n\n${message}`);
  const el = document.getElementById("barber-msg");
  if (el) el.textContent = "Last message: " + message;
}

function renderQueue() {
  const list = document.getElementById("queue-list");
  if (!list) return;
  const queue = getTodayQueue();
  list.innerHTML = "";
  if (queue.length === 0) {
    list.innerHTML = "<p class='sub'>No bookings for today yet.</p>";
    return;
  }
  queue.forEach((b, i) => {
    const h = getHaircut(b.haircutId);
    const div = document.createElement("div");
    div.className = "queue-card";
    div.innerHTML = `<h3>${b.start} — ${b.name}</h3><p>${h.name} • ${h.minutes} min • Reminder: ${b.reminderMinutes} min before • ${b.phone}</p><p>Status: ${b.status}</p>`;
    if (i === 0 && b.status === "waiting") {
      const btn = document.createElement("button");
      btn.className = "primary";
      btn.textContent = "Start Haircut";
      btn.onclick = () => openStartModal(b.id);
      div.appendChild(btn);
    }
    if (i === 0 && b.status === "in-chair") {
      const btn = document.createElement("button");
      btn.className = "primary";
      btn.textContent = "Finish & Call Next";
      btn.onclick = () => finishHaircut(b.id);
      div.appendChild(btn);
    }
    list.appendChild(div);
  });
}

function openStartModal(id) {
  pendingStartId = id;
  const current = bookings.find(b => b.id === id);
  const next = getTodayQueue()[1];
  document.getElementById("modal-title").textContent = `Start haircut — ${current.name}`;
  document.getElementById("modal-text").textContent = next
    ? `Next is ${next.name} at ${next.start}. If late, we will message them. Enter 0 if on time.`
    : "No one is next. Just start.";
  document.getElementById("delay-input").value = "0";
  document.getElementById("barber-modal").style.display = "flex";
}

function finishHaircut(id) {
  const done = bookings.find(b => b.id === id);
  done.status = "done";
  saveBookings();
  const next = getTodayQueue()[0];
  if (next) sendToCustomer(next, `Hi ${next.name}, Mjeay has confirmed you can come now for your ${next.start} cut.`);
  renderQueue();
}

const customerBtn = document.getElementById("customer-view-btn");
const barberBtn = document.getElementById("barber-view-btn");
if (customerBtn && barberBtn) {
  customerBtn.onclick = () => {
    document.getElementById("barber-view").style.display = "none";
    document.getElementById("step-1").style.display = "block";
    customerBtn.classList.add("active");
    barberBtn.classList.remove("active");
  };
  barberBtn.onclick = () => {
    ["step-1", "step-2", "step-3", "step-4"].forEach(s => {
      const el = document.getElementById(s);
      if (el) el.style.display = "none";
    });
    document.getElementById("barber-view").style.display = "block";
    customerBtn.classList.remove("active");
    barberBtn.classList.add("active");
    renderQueue();
  };
  document.getElementById("modal-cancel").onclick = () => {
    document.getElementById("barber-modal").style.display = "none";
  };
  document.getElementById("modal-confirm").onclick = () => {
    const current = bookings.find(b => b.id === pendingStartId);
    const next = getTodayQueue()[1];
    const delayMin = Number(document.getElementById("delay-input").value) || 0;
    current.status = "in-chair";
    saveBookings();
    if (next) {
      if (delayMin === 0) {
        sendToCustomer(next, `Hi ${next.name}, Mjeay is ready for you. Your cut is at ${next.start}. Please come now.`);
      } else {
        next.expectedStart = addMinutes(next.start, delayMin);
        saveBookings();
        sendToCustomer(next, `Hi ${next.name}, barber running late by ${delayMin} minutes. We will message you when Mjeay has confirmed you can come.`);
      }
    }
    document.getElementById("barber-modal").style.display = "none";
    renderQueue();
  };
}