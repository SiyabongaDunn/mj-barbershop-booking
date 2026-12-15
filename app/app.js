// ================= 1. DATA =================
const haircuts = [
  { id: "brush-fade", name: "Brush Fade / Taper Fade", minutes: 40, price: 70, image: "images/brush-fade.jpg" },
  { id: "scissor-cut", name: "Scissor Cut / All-over Clipper", minutes: 25, price: 40, image: "images/scissor-cut.jpg" },
  { id: "kids-cut", name: "Kids Cut (under 12)", minutes: 25, price: 50, image: "images/kids-cut.jpg" },
  { id: "line-up", name: "Line-up / Shape-up Only", minutes: 15, price: 30, image: "images/lineup.jpg" },
  { id: "haircut-beard", name: "Haircut + Beard Trim", minutes: 50, price: 100, image: "images/haircut-beard.jpg" },
  { id: "beard-only", name: "Beard Trim Only", minutes: 15, price: 30, image: "images/beard-only.jpg" },
];
let bookings = JSON.parse(localStorage.getItem("mj_bookings") || "[]");
function saveBookings(){ localStorage.setItem("mj_bookings", JSON.stringify(bookings)); }
// ================= 2. HELPERS =================
function getHaircut(id){ return haircuts.find(h=>h.id===id); }
function getDuration(id){ return getHaircut(id).minutes; }
function toMinutes(t){ const [h,m]=t.split(":").map(Number); return h*60+m; }
function fromMinutes(min){ return String(Math.floor(min/60)).padStart(2,"0")+":"+String(min%60).padStart(2,"0"); }
function addMinutes(t,mins){ return fromMinutes(toMinutes(t)+mins); }
// FIX: local date key, NOT toISOString (UTC shifts SA date back 1 day)
function dateKey(d){ const y=d.getFullYear(), m=String(d.getMonth()+1).padStart(2,"0"), day=String(d.getDate()).padStart(2,"0"); return `${y}-${m}-${day}`; }
function formatDate(key){ return new Date(key+"T12:00:00").toLocaleDateString("en-ZA",{weekday:"short",day:"numeric",month:"short"}); }
function isSlotBlocked(date,slotTime,selectedHaircutId){
  const s=toMinutes(slotTime), e=s+getDuration(selectedHaircutId);
  return bookings.filter(b=>b.date===date && b.status!=="done").some(b=>{ const bs=toMinutes(b.start), be=bs+getDuration(b.haircutId); return s<be && e>bs; });
}
// ================= 3. STATE =================
let selectedHaircut=null, selectedDate=null, selectedTime=null, pendingStartId=null;
let editingId=null; // set when user edits an existing booking
// ================= 4. HAIRCUTS =================
const haircutList=document.getElementById("haircut-list");
haircuts.forEach(cut=>{
  const card=document.createElement("div"); card.className="haircut-card";
  card.innerHTML=`<img src="${cut.image}" alt="${cut.name}" onerror="this.style.display='none'"><h3>${cut.name}</h3><p>Duration: ${cut.minutes} minutes</p><p class="price">Price: R${cut.price}</p>`;
  card.addEventListener("click",()=>{ selectedHaircut=cut; selectedTime=null; document.querySelectorAll(".haircut-card").forEach(c=>c.classList.remove("selected")); card.classList.add("selected"); updateSummary(); });
  haircutList.appendChild(card);
});
// ================= 5. DATES =================
const dateList=document.getElementById("date-list");
const todayDate=new Date();
for(let i=0;i<7;i++){ const date=new Date(); date.setDate(todayDate.getDate()+i); const key=dateKey(date); const isSunday=date.getDay()===0;
  const card=document.createElement("div"); card.className="date-card"+(isSunday?" disabled":""); card.innerHTML=`<h3>${formatDate(key)}${isSunday?" • Closed":""}</h3>`;
  if(!isSunday){ card.addEventListener("click",()=>{ selectedDate=key; selectedTime=null; document.querySelectorAll(".date-card").forEach(c=>c.classList.remove("selected")); card.classList.add("selected"); updateSummary(); }); }
  dateList.appendChild(card);
}
// ================= 6. TIMES =================
const timeList=document.getElementById("time-list");
function renderTimes(){ timeList.innerHTML=""; if(!selectedDate||!selectedHaircut) return;
  const day=new Date(selectedDate+"T12:00:00").getDay(); const open=day===6?"09:00":"10:00"; const close="17:00";
  const title=document.getElementById("time-title"); if(title) title.textContent=`Choose a time — ${selectedHaircut.name} (${selectedHaircut.minutes} min)`;
  const sub=document.getElementById("time-sub"); if(sub) sub.textContent="Greyed-out times overlap an existing booking.";
  for(let t=toMinutes(open); t+selectedHaircut.minutes<=toMinutes(close); t+=15){ const time=fromMinutes(t); const blocked=isSlotBlocked(selectedDate,time,selectedHaircut.id);
    const card=document.createElement("div"); card.className="time-card"+(blocked?" taken":""); card.innerHTML=`<h3>${time}</h3>`;
    if(!blocked){ card.addEventListener("click",()=>{ selectedTime=time; document.querySelectorAll(".time-card").forEach(c=>c.classList.remove("selected")); card.classList.add("selected"); updateSummary(); }); }
    timeList.appendChild(card); }
}
// ================= 7. SUMMARY + STEPPER =================
function setStepper(n){ document.querySelectorAll(".step").forEach(s=>s.classList.toggle("active", Number(s.dataset.step)===n)); }
function showStep(n){ ["step-1","step-2","step-3","step-4","barber-view"].forEach(id=>{ const el=document.getElementById(id); if(el) el.style.display=(id==="step-"+n?"block":"none"); }); setStepper(n); }
function updateSummary(){
  const set=(a,val)=>{ const el=document.getElementById(a); if(el) el.textContent=val; };
  set("sum-haircut", selectedHaircut?selectedHaircut.name:"—"); set("sum-date", selectedDate?formatDate(selectedDate):"—"); set("sum-time", selectedTime||"—"); set("sum-total", selectedHaircut?"R"+selectedHaircut.price:"R0");
  const rem=document.getElementById("reminder-input"); if(document.getElementById("sum-reminder")) document.getElementById("sum-reminder").textContent = (selectedHaircut||selectedDate||selectedTime) ? (rem?rem.value:"15")+" min before" : "—";
}
document.getElementById("reminder-input")?.addEventListener("change",updateSummary);
// ================= 8. NAV =================
document.getElementById("next-btn").addEventListener("click",()=>{ if(!selectedHaircut) return alert("Please choose a haircut"); showStep(2); });
document.getElementById("back-btn").addEventListener("click",()=>showStep(1));
document.getElementById("next-btn-2").addEventListener("click",()=>{ if(!selectedDate) return alert("Please choose a date"); renderTimes(); showStep(3); });
document.getElementById("back-btn-2").addEventListener("click",()=>showStep(2));
document.getElementById("next-btn-3")?.addEventListener("click",()=>{ if(!selectedTime) return alert("Please choose a time"); showStep(4); });
document.getElementById("back-btn-3")?.addEventListener("click",()=>showStep(3));
function canEdit(b){ return b.date !== dateKey(new Date()); } // no edit on the day itself
function showSuccess(b){
  const h=getHaircut(b.haircutId);
  document.getElementById("success-detail").innerHTML=`<div><span>Haircut</span><b>${h.name}</b></div><div><span>Date</span><b>${formatDate(b.date)}</b></div><div><span>Time</span><b>${b.start}</b></div><div><span>Reminder</span><b>${b.reminderMinutes} min before</b></div><div><span>Total</span><b>R${h.price}</b></div>`;
  const editBtn=document.getElementById("success-edit-btn"); const note=document.getElementById("success-edit-note");
  if(canEdit(b)){ editBtn.style.display="inline-block"; note.textContent="You can edit until the day before your booking."; editBtn.onclick=()=>{ document.getElementById("success-modal").style.display="none"; startEdit(b.id); }; }
  else { editBtn.style.display="none"; note.textContent="Today is your booking day, so it can't be edited anymore. Call MJ to change it."; }
  document.getElementById("success-modal").style.display="flex";
}
document.getElementById("success-done-btn")?.addEventListener("click",()=>{
  document.getElementById("success-modal").style.display="none";
  // back to main screen (Step 1) with a clean form, ready for next person
  editingId=null;
  selectedHaircut=null; selectedDate=null; selectedTime=null;
  document.querySelectorAll(".haircut-card").forEach(c=>c.classList.remove("selected"));
  document.querySelectorAll(".date-card").forEach(c=>c.classList.remove("selected"));
  document.querySelectorAll(".time-card").forEach(c=>c.classList.remove("selected"));
  document.getElementById("name-input").value=""; document.getElementById("phone-input").value=""; document.getElementById("reminder-input").value="15";
  document.getElementById("edit-banner").style.display="none"; document.getElementById("confirm-btn").textContent="Confirm booking";
  const msg=document.getElementById("confirm-msg"); if(msg) msg.textContent="";
  showCustomer(); showStep(1);
  // FULL RESET for next booking - nothing pre-selected
  // summary goes back to dashes + Edit button hidden (new booking = new session)
  const eb2=document.getElementById("edit-booking-btn"); if(eb2) eb2.style.display="none";
  updateSummary();
  // force it - don't rely on updateSummary alone
  const force=(id,v)=>{ const el=document.getElementById(id); if(el) el.textContent=v; };
  force("sum-haircut","—"); force("sum-date","—"); force("sum-time","—"); force("sum-reminder","—"); force("sum-total","R0");
});
function startEdit(id){
  const b=bookings.find(x=>x.id===id); if(!b) return;
  if(!canEdit(b)){ alert("You can't edit on the day of your booking. Call MJ to change it."); return; }
  editingId=id; selectedHaircut=getHaircut(b.haircutId); selectedDate=b.date; selectedTime=b.start;
  // prefill UI
  document.querySelectorAll(".haircut-card").forEach((c,i)=>c.classList.toggle("selected", haircuts[i].id===b.haircutId));
  document.getElementById("name-input").value=b.name; document.getElementById("phone-input").value=b.phone; document.getElementById("reminder-input").value=String(b.reminderMinutes);
  document.getElementById("edit-banner").style.display="block"; document.getElementById("confirm-btn").textContent="Save changes";
  showCustomer(); showStep(1); updateSummary();
  // pre-select date card if visible (dates re-render is static, so mark it)
  document.querySelectorAll(".date-card").forEach(c=>{ if(c.textContent.includes(formatDate(b.date))) c.classList.add("selected"); });
}
document.getElementById("edit-booking-btn")?.addEventListener("click",()=>{ if(editingId) startEdit(editingId); });
document.getElementById("confirm-btn")?.addEventListener("click",()=>{
  const name=document.getElementById("name-input").value.trim(); const phone=document.getElementById("phone-input").value.trim();
  if(!name||!phone) return alert("Please enter your name and phone / WhatsApp.");
  // when editing, ignore own booking when checking overlap
  const blocked = bookings.filter(x=>x.id!==editingId).some(x=>{ if(x.date!==selectedDate||x.status==="done") return false; const s=toMinutes(selectedTime), e=s+getDuration(selectedHaircut.id); const bs=toMinutes(x.start), be=bs+getDuration(x.haircutId); return s<be && e>bs; });
  if(blocked){ alert("Sorry, that slot was just taken. Please pick another time."); renderTimes(); return; }
  let saved;
  if(editingId){ saved=bookings.find(x=>x.id===editingId); Object.assign(saved,{date:selectedDate,start:selectedTime,haircutId:selectedHaircut.id,name,phone,reminderMinutes:Number(document.getElementById("reminder-input").value)}); editingId=null; document.getElementById("edit-banner").style.display="none"; document.getElementById("confirm-btn").textContent="Confirm booking"; }
  else { saved={id:"b"+Date.now(), date:selectedDate, start:selectedTime, haircutId:selectedHaircut.id, name, phone, reminderMinutes:Number(document.getElementById("reminder-input").value), status:"waiting"}; bookings.push(saved); }
  saveBookings(); const msg=document.getElementById("confirm-msg"); if(msg) msg.textContent=`Booked! ${name} — ${selectedHaircut.name} on ${formatDate(selectedDate)} at ${selectedTime}.`;
  // show Edit button in summary for this booking
  const eb=document.getElementById("edit-booking-btn"); if(eb){ eb.style.display="block"; eb.dataset.bookingId=saved.id; eb.disabled=!canEdit(saved); eb.textContent = canEdit(saved) ? "✏️ Edit my booking" : "Can't edit on booking day"; eb.onclick=()=>startEdit(saved.id); }
  showSuccess(saved); renderQueue();
});
document.getElementById("reset-btn")?.addEventListener("click",()=>{ if(confirm("Clear all demo bookings?")){ localStorage.removeItem("mj_bookings"); bookings=[]; renderQueue(); updateSummary(); alert("Demo data cleared."); }});
// ================= 9. BARBER VIEW =================
function getBarberQueue(){ return bookings.filter(b=>b.status!=="done").sort((a,b)=> a.date===b.date ? toMinutes(a.start)-toMinutes(b.start) : a.date.localeCompare(b.date)); }
function sendToCustomer(booking,message){ console.log("TO:",booking.phone,message); alert(`[SIMULATED MESSAGE TO ${booking.name}]\n\n${message}`); const el=document.getElementById("barber-msg"); if(el) el.textContent="Last message: "+message; }
function renderQueue(){ const list=document.getElementById("queue-list"); if(!list) return; const label=document.getElementById("barber-date-label"); if(label) label.textContent="Upcoming bookings - today first";
  const queue=getBarberQueue(); list.innerHTML=""; if(queue.length===0){ list.innerHTML="<p class='sub'>No bookings yet.</p>"; return; }
  queue.forEach((b,i)=>{ const h=getHaircut(b.haircutId); const div=document.createElement("div"); div.className="queue-card"; div.innerHTML=`<h3>${formatDate(b.date)} at ${b.start} — ${b.name}</h3><p>${h.name} • ${h.minutes} min • Reminder: ${b.reminderMinutes} min before • ${b.phone}</p><p>Status: ${b.status}</p>`;
    if(i===0 && b.status==="waiting"){ const btn=document.createElement("button"); btn.className="primary"; btn.textContent="Start Haircut"; btn.onclick=()=>openStartModal(b.id); div.appendChild(btn); }
    if(i===0 && b.status==="in-chair"){ const btn=document.createElement("button"); btn.className="primary"; btn.textContent="Finish & Call Next"; btn.onclick=()=>finishHaircut(b.id); div.appendChild(btn); }
    list.appendChild(div); });
}
function openStartModal(id){ pendingStartId=id; const current=bookings.find(b=>b.id===id); const next=getBarberQueue()[1];
  document.getElementById("modal-title").textContent=`Start haircut — ${current.name}`; document.getElementById("modal-text").textContent= next?`Next is ${next.name} at ${next.start}. If late, we will message them. Enter 0 if on time.`:"No one is next. Just start."; document.getElementById("delay-input").value="0"; document.getElementById("barber-modal").style.display="flex"; }
function finishHaircut(id){ const done=bookings.find(b=>b.id===id); done.status="done"; saveBookings(); const next=getBarberQueue()[0]; if(next) sendToCustomer(next,`Hi ${next.name}, Mjeay has confirmed you can come now for your ${next.start} cut.`); renderQueue(); }
function showCustomer(){ document.body.classList.remove("barber-mode"); showStep(1); document.getElementById("customer-view-btn").classList.add("active"); document.getElementById("barber-view-btn").classList.remove("active"); }
function showBarber(){ document.body.classList.add("barber-mode"); ["step-1","step-2","step-3","step-4"].forEach(s=>{ const el=document.getElementById(s); if(el) el.style.display="none"; }); document.getElementById("barber-view").style.display="block"; document.getElementById("customer-view-btn").classList.remove("active"); document.getElementById("barber-view-btn").classList.add("active"); renderQueue(); }
document.getElementById("customer-view-btn").onclick=showCustomer;
document.getElementById("barber-view-btn").onclick=showBarber;
document.getElementById("back-to-customer-btn")?.addEventListener("click",showCustomer);
document.getElementById("modal-cancel").onclick=()=>{ document.getElementById("barber-modal").style.display="none"; };
document.getElementById("modal-confirm").onclick=()=>{ const current=bookings.find(b=>b.id===pendingStartId); const next=getBarberQueue()[1]; const delayMin=Number(document.getElementById("delay-input").value)||0; current.status="in-chair"; saveBookings();
  if(next){ if(delayMin===0){ sendToCustomer(next,`Hi ${next.name}, Mjeay is ready for you. Your cut is at ${next.start}. Please come now.`); } else { next.expectedStart=addMinutes(next.start,delayMin); saveBookings(); sendToCustomer(next,`Hi ${next.name}, barber running late by ${delayMin} minutes. We will message you when Mjeay has confirmed you can come.`); } }
  document.getElementById("barber-modal").style.display="none"; renderQueue(); };
updateSummary(); renderQueue();