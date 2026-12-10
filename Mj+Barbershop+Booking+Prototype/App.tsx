import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, Scissors, User, Phone, Car, Footprints, Bell, Check, ChevronLeft, ChevronRight, Plus, RotateCcw, MapPin, Sparkles, Play, CheckCircle2, AlertTriangle, UserX, ArrowRight, Timer } from 'lucide-react';

type Service = { id:string; name:string; duration:number; price:number; dyePrice?:number; desc:string };
type BookingValue = { name:string; whatsapp:string; serviceName:string; serviceId:string; duration:number; price:number; date:string; time:string; travel:string; reminder:string; status:string; onDeck?:boolean; source:string };
type Booking = { id:string; value:BookingValue; created_at?:string };
type DemoBooking = { id:string; value:BookingValue };

const SERVICES: Service[] = [
  { id:'brush', name:'Brush Fade / Taper Fade', duration:40, price:70, dyePrice:150, desc:'Clean fade, finished with a sharp line.' },
  { id:'scissor', name:'Scissor Cut / All-over Clipper', duration:25, price:40, desc:'Neat all-over cut, scissor or clipper.' },
  { id:'kids', name:'Kids Cut (under 12)', duration:25, price:50, desc:'Patient cut for under-12s.' },
  { id:'lineup', name:'Line-up / Shape-up Only', duration:15, price:30, desc:'Edges cleaned, shape sharpened.' },
  { id:'combo', name:'Haircut + Beard Trim', duration:50, price:100, desc:'Full cut plus beard shape and tidy.' },
  { id:'beard', name:'Beard Trim Only', duration:15, price:30, desc:'Beard shaped and cleaned up.' },
];

function fmtDate(d:Date){ return d.toISOString().slice(0,10); }
function addDays(d:Date,n:number){ const x=new Date(d); x.setDate(x.getDate()+n); return x; }
function todayStr(){ return fmtDate(new Date()); }
function minutes(t:string){ const [h,m]=t.split(':').map(Number); return h*60+m; }
function timeFromMin(m:number){ return `${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`; }
function hoursFor(dateStr:string){
  const d=new Date(dateStr+'T12:00:00'); const day=d.getDay();
  if(day===0) return null;
  if(day===6) return {open:9*60, close:17*60, label:'09:00 – 17:00'};
  return {open:10*60, close:17*60, label:'10:00 – 17:00'};
}
function prettyDate(dateStr:string){
  const d=new Date(dateStr+'T12:00:00');
  return d.toLocaleDateString('en-ZA',{weekday:'short', day:'numeric', month:'short'});
}
function prettyLong(dateStr:string){
  const d=new Date(dateStr+'T12:00:00');
  return d.toLocaleDateString('en-ZA',{weekday:'long', day:'numeric', month:'long'});
}

async function api(action:string, args:any){
  const res = await fetch("actions", { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({action, args}) });
  const json = await res.json().catch(()=>({}));
  if(!res.ok || json.error) throw new Error(json.error || `Request failed (${res.status})`);
  return json.data;
}

export default function App(){
  const [view,setView]=useState<'customer'|'barber'>('customer');
  const [step,setStep]=useState(1);
  const [serviceId,setServiceId]=useState('brush');
  const [withDye,setWithDye]=useState(false);
  const [date,setDate]=useState(todayStr());
  const [slot,setSlot]=useState('');
  const [name,setName]=useState('');
  const [whatsapp,setWhatsapp]=useState('');
  const [travel,setTravel]=useState('Walk');
  const [reminder,setReminder]=useState('30 min before');
  const [records,setRecords]=useState<Booking[]>([]);
  const [loading,setLoading]=useState(true);
  const [apiNote,setApiNote]=useState('');
  const [saving,setSaving]=useState(false);
  const [formError,setFormError]=useState('');
  const [confirmed,setConfirmed]=useState<BookingValue|null>(null);
  const [showWalkin,setShowWalkin]=useState(false);
  const [walkName,setWalkName]=useState('');
  const [walkService,setWalkService]=useState('brush');
  const [walkMsg,setWalkMsg]=useState('');
  const [actionMsg,setActionMsg]=useState('');
  const [busyId,setBusyId]=useState('');

  const service = SERVICES.find(s=>s.id===serviceId)!;
  const price = withDye && service.dyePrice ? service.dyePrice : service.price;

  const demoDate = useMemo(()=>{
    const t=new Date(); if(t.getDay()===0) return fmtDate(addDays(t,1)); return todayStr();
  },[]);
  const demoBookings: DemoBooking[] = useMemo(()=>[
    {id:'demo-1', value:{name:'Thabo', whatsapp:'', serviceName:'Brush Fade / Taper Fade', serviceId:'brush', duration:40, price:70, date:demoDate, time:'10:00', travel:'Walk', reminder:'30 min before', status:'Done', source:'demo'}},
    {id:'demo-2', value:{name:'Sipho', whatsapp:'', serviceName:'Haircut + Beard Trim', serviceId:'combo', duration:50, price:100, date:demoDate, time:'11:30', travel:'Taxi', reminder:'60 min before', status:'Waiting', source:'demo'}},
    {id:'demo-3', value:{name:'Lwazi', whatsapp:'', serviceName:'Kids Cut (under 12)', serviceId:'kids', duration:25, price:50, date:demoDate, time:'14:00', travel:'Drive', reminder:'15 min before', status:'Waiting', source:'demo'}},
  ],[demoDate]);

  const reloadRecords = async ()=>{
    try{
      const data = await api("records.list", {collection:'bookings'});
      setRecords((data?.records||[]).map((r:any)=>({id:r.id, value:r.value, created_at:r.created_at})));
      setApiNote('');
    }catch(e:any){
      setApiNote('Saved bookings could not be loaded. Demo times are still shown.');
    } finally { setLoading(false); }
  };
  useEffect(()=>{ reloadRecords(); },[]);

  const allBookings: Booking[] = useMemo(()=>{
    const real = records.map(r=>({id:r.id, value:r.value}));
    // Demo bookings are display-only examples so blocking is visible without writing seed data.
    const hasRealToday = real.some(b=>b.value.date===demoDate);
    return [...demoBookings, ...real].sort((a,b)=>(a.value.date+a.value.time).localeCompare(b.value.date+b.value.time));
  },[records, demoBookings, demoDate]);

  const next7 = useMemo(()=>Array.from({length:7},(_,i)=>fmtDate(addDays(new Date(),i))),[]);
  const dayHours = hoursFor(date);
  const bookingsForDate = allBookings.filter(b=>b.value.date===date);
  const slots = useMemo(()=>{
    if(!dayHours) return [];
    const out:{time:string; blocked:boolean}[]=[];
    for(let start=dayHours.open; start+service.duration<=dayHours.close; start+=15){
      const end=start+service.duration;
      const blocked = bookingsForDate.some(b=>{
        if(['Done','No-show'].includes(b.value.status)) return false;
        const bs=minutes(b.value.time); const be=bs+b.value.duration;
        return start<be && end>bs;
      });
      out.push({time:timeFromMin(start), blocked});
    }
    return out;
  },[dayHours, service, bookingsForDate]);

  const todayBookings = useMemo(()=> allBookings.filter(b=>b.value.date===todayStr() || b.value.date===demoDate).sort((a,b)=>a.value.time.localeCompare(b.value.time)),[allBookings, demoDate]);
  // For barber view, show demo date as "today" when today is Sunday (shop closed) so queue is demonstrable
  const barberDate = todayStr();
  const queue = useMemo(()=>{
    const d = new Date().getDay()===0 ? demoDate : barberDate;
    return allBookings.filter(b=>b.value.date===d).sort((a,b)=>a.value.time.localeCompare(b.value.time));
  },[allBookings, demoDate, barberDate]);
  const onDeckId = useMemo(()=>{
    const waiting = queue.filter(b=>b.value.status==='Waiting');
    if(!waiting.length) return '';
    // First waiting is On Deck when a cut is in progress, otherwise it is next up.
    return waiting[0].id;
  },[queue]);

  const bookedToday = queue.filter(b=>b.value.status!=='No-show').length;
  const doneToday = queue.filter(b=>b.value.status==='Done').length;
  const noshowToday = queue.filter(b=>b.value.status==='No-show').length;

  async function confirmBooking(){
    setFormError('');
    if(!name.trim()){ setFormError('Add your first name to continue.'); return; }
    if(!whatsapp.trim()){ setFormError('Add your WhatsApp number so Mjeay can confirm.'); return; }
    if(!slot){ setFormError('Choose a time slot first.'); return; }
    // Re-check overlap at confirm time
    const clash = bookingsForDate.some(b=>{
      if(['Done','No-show'].includes(b.value.status)) return false;
      const s=minutes(slot), e=s+service.duration, bs=minutes(b.value.time), be=bs+b.value.duration;
      return s<be && e>bs;
    });
    if(clash){ setFormError('That slot was just taken. Choose another time.'); return; }
    const value: BookingValue = { name:name.trim(), whatsapp:whatsapp.trim(), serviceName:service.name, serviceId:service.id, duration:service.duration, price, date, time:slot, travel, reminder, status:'Waiting', source:'booking' };
    setSaving(true);
    try{
      const created = await api("records.create", {collection:'bookings', value, idempotency_key:`booking-${date}-${slot}-${name.trim().toLowerCase().replace(/[^a-z0-9]+/g,'-')}-${whatsapp.trim()}`});
      await reloadRecords();
      setConfirmed(created?.value || value);
      setStep(5);
    }catch(e:any){
      setFormError(e.message || 'Booking could not be saved. Try again.');
    } finally{ setSaving(false); }
  }

  async function updateStatus(b:Booking, status:string){
    if(b.id.startsWith('demo-')){ setActionMsg('Demo bookings show the layout — status changes apply to new bookings.'); return; }
    setBusyId(b.id); setActionMsg('');
    try{
      await api("records.replace", {collection:'bookings', id:b.id, value:{...b.value, status}});
      await reloadRecords();
      setActionMsg(`${b.value.name} marked ${status}.`);
    }catch(e:any){ setActionMsg(e.message || 'Could not update booking.'); }
    finally{ setBusyId(''); }
  }

  function nextFreeGap(serviceDur:number, onDate:string){
    const hrs = hoursFor(onDate); if(!hrs) return '';
    const day = allBookings.filter(b=>b.value.date===onDate && !['Done','No-show'].includes(b.value.status));
    for(let s=hrs.open; s+serviceDur<=hrs.close; s+=15){
      const e=s+serviceDur;
      const clash=day.some(b=>{ const bs=minutes(b.value.time), be=bs+b.value.duration; return s<be && e>bs; });
      if(!clash) return timeFromMin(s);
    }
    return '';
  }

  async function addWalkin(){
    setWalkMsg('');
    if(!walkName.trim()){ setWalkMsg('Add a name for the walk-in.'); return; }
    const svc = SERVICES.find(s=>s.id===walkService)!;
    const onDate = new Date().getDay()===0 ? demoDate : todayStr();
    const gap = nextFreeGap(svc.duration, onDate);
    if(!gap){ setWalkMsg('No free gap left today for that haircut.'); return; }
    const value: BookingValue = { name:walkName.trim(), whatsapp:'', serviceName:svc.name, serviceId:svc.id, duration:svc.duration, price:svc.price, date:onDate, time:gap, travel:'Walk', reminder:'Leave Now', status:'Waiting', source:'walk-in' };
    setSaving(true);
    try{
      await api("records.create", {collection:'bookings', value, idempotency_key:`walkin-${onDate}-${gap}-${walkName.trim().toLowerCase().replace(/[^a-z0-9]+/g,'-')}`});
      await reloadRecords();
      setWalkMsg(`Walk-in added at ${gap}.`);
      setWalkName(''); setShowWalkin(false);
    }catch(e:any){ setWalkMsg(e.message || 'Walk-in could not be saved.'); }
    finally{ setSaving(false); }
  }

  async function resetDemo(){
    setActionMsg(''); setSaving(true);
    try{
      const data = await api("records.list", {collection:'bookings'});
      for(const r of (data?.records||[])){ await api("records.delete", {collection:'bookings', id:r.id}); }
      await reloadRecords();
      setActionMsg('Saved bookings cleared. Demo times are shown again.');
      setConfirmed(null); setStep(1); setView('customer');
    }catch(e:any){ setActionMsg(e.message || 'Could not reset demo data.'); }
    finally{ setSaving(false); }
  }

  function resetBooking(){
    setConfirmed(null); setStep(1); setSlot(''); setName(''); setWhatsapp(''); setWithDye(false);
  }

  const stepLabel = step===5 ? 'Confirmed' : `Step ${step} of 4`;

  return (
    <div data-safe-area-inset-root style={{boxSizing:'border-box', paddingTop:'var(--safe-area-inset-top)', minHeight:'100dvh', background:'var(--cream)'}} className="overflow-x-clip">
      {/* Header */}
      <header className="bg-[var(--navy)] text-white">
        <div className="max-w-[1080px] mx-auto px-4 sm:px-6 pt-5 pb-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] tracking-[0.22em] font-bold text-[var(--amber)] uppercase">Mj's Barbershop</p>
              <h1 className="font-display text-[clamp(1.7rem,6vw,2.8rem)] leading-[1.02] mt-1">{view==='customer' ? (step===5 ? 'You’re booked in' : 'Book your cut') : 'Today’s queue'}</h1>
              <p className="text-white/70 text-[13px] sm:text-sm mt-1 flex items-center gap-1"><MapPin size={14}/> Scottsville, Pietermaritzburg • 1 barber — Mjeay</p>
            </div>
            <div className="hidden sm:flex items-center gap-2 bg-white/10 rounded-full px-3 py-2 text-xs font-semibold"><Clock size={14} className="text-[var(--amber)]"/> Mon–Fri 10–5 • Sat 9–5</div>
          </div>

          <div className="mt-5 bg-white/10 p-1 rounded-full grid grid-cols-2 max-w-[560px]">
            <button onClick={()=>setView('customer')} className={`rounded-full py-3 px-3 text-sm font-bold transition ${view==='customer' ? 'bg-[var(--amber)] text-[var(--navy)] shadow' : 'text-white'}`} aria-pressed={view==='customer'}>Customer view</button>
            <button onClick={()=>setView('barber')} className={`rounded-full py-3 px-3 text-sm font-bold transition ${view==='barber' ? 'bg-[var(--amber)] text-[var(--navy)] shadow' : 'text-white'}`} aria-pressed={view==='barber'}>Barber view</button>
          </div>
          <div className="sm:hidden mt-3 text-[12px] text-white/70">Mon–Fri 10:00–17:00 • Sat 09:00–17:00 • Sun closed</div>
        </div>
        <div className="h-1 bg-[var(--amber)]"/>
      </header>

      <main className="max-w-[1080px] mx-auto px-4 sm:px-6 pb-10 pt-5">
        {view==='customer' ? (
          <div className="grid lg:grid-cols-[1fr_340px] gap-5 items-start">
            <section>
              {step!==5 && (
                <div className="flex items-center gap-2 mb-4">
                  {[1,2,3,4].map(n=>(
                    <div key={n} className="flex items-center gap-2 flex-1">
                      <button onClick={()=>{ if(n<step) setStep(n); }} className={`w-9 h-9 rounded-full grid place-items-center text-sm font-bold shrink-0 ${n===step ? 'bg-[var(--navy)] text-white' : n<step ? 'bg-[var(--amber)] text-[var(--navy)]' : 'bg-white border border-[var(--line)] text-[var(--muted)]'}`}>{n<step ? <Check size={16}/> : n}</button>
                      {n<4 && <div className={`h-[3px] flex-1 rounded ${n<step ? 'bg-[var(--amber)]' : 'bg-[#e7ddc8]'}`}/>}
                    </div>
                  ))}
                  <span className="text-xs font-bold text-[var(--muted)] ml-1 hidden sm:block">{stepLabel}</span>
                </div>
              )}

              {step===1 && (
                <div>
                  <h2 className="font-display text-[clamp(1.35rem,5vw,2rem)] leading-tight">Choose your haircut</h2>
                  <p className="text-[var(--muted)] text-sm mt-1">Tap a card. Prices are fixed — no surprises at the chair.</p>
                  <div className="grid sm:grid-cols-2 gap-3 mt-4">
                    {SERVICES.map(s=>(
                      <button key={s.id} onClick={()=>{setServiceId(s.id); setWithDye(false); setSlot('');}} className={`text-left bg-white rounded-2xl border-2 p-4 min-h-[128px] flex flex-col justify-between ${serviceId===s.id ? 'border-[var(--amber)] shadow-[0_8px_24px_rgba(15,27,45,.08)]' : 'border-[var(--line)]'}`} aria-pressed={serviceId===s.id}>
                        <div className="flex justify-between gap-2"><span className="font-bold text-[16px] leading-snug [overflow-wrap:anywhere]">{s.name}</span><span className="bg-[var(--amber-soft)] text-[var(--navy)] font-black px-2 py-1 rounded-lg text-sm shrink-0">R{s.price}</span></div>
                        <p className="text-[13px] text-[var(--muted)] mt-2 leading-snug">{s.desc}</p>
                        <div className="flex items-center gap-2 mt-3 text-xs font-bold text-[var(--muted)]"><Timer size={14}/> {s.duration} min {s.dyePrice ? <span className="text-[var(--navy)]">• R{s.dyePrice} with dye</span> : null}<span className="ml-auto">{serviceId===s.id ? <span className="text-[var(--green)] flex items-center gap-1"><Check size={14}/> Selected</span> : ''}</span></div>
                      </button>
                    ))}
                  </div>
                  {service.dyePrice && (
                    <label className="mt-3 flex items-center justify-between bg-white border border-[var(--line)] rounded-2xl p-4 cursor-pointer">
                      <span><span className="font-bold block">Add dye to this fade</span><span className="text-sm text-[var(--muted)]">Total becomes R{service.dyePrice} instead of R{service.price}.</span></span>
                      <input type="checkbox" checked={withDye} onChange={e=>setWithDye(e.target.checked)} className="w-6 h-6 accent-[#f2a71b]"/>
                    </label>
                  )}
                  <button onClick={()=>setStep(2)} className="mt-4 w-full bg-[var(--navy)] text-white py-4 rounded-full font-bold flex items-center justify-center gap-2">Continue to date <ArrowRight size={18}/></button>
                </div>
              )}

              {step===2 && (
                <div>
                  <h2 className="font-display text-[clamp(1.35rem,5vw,2rem)]">Choose a date</h2>
                  <p className="text-[var(--muted)] text-sm mt-1">Next 7 days. Sundays are closed.</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
                    {next7.map(d=>{
                      const hrs=hoursFor(d); const closed=!hrs;
                      const isToday=d===todayStr();
                      return <button key={d} disabled={closed} onClick={()=>{setDate(d); setSlot('');}} className={`text-left p-4 rounded-2xl border-2 ${date===d ? 'border-[var(--amber)] bg-[var(--amber-soft)]' : 'bg-white border-[var(--line)]'} ${closed ? 'opacity-60' : ''}`}>
                        <div className="flex justify-between items-center"><span className="font-bold">{prettyDate(d)}</span>{isToday && <span className="text-[10px] bg-[var(--navy)] text-white px-2 py-1 rounded-full font-bold">TODAY</span>}</div>
                        <div className="text-[13px] mt-2 font-semibold">{closed ? 'Closed on Sundays' : hrs.label}</div>
                        {!closed && <div className="text-xs text-[var(--muted)] mt-1">{bookingsForDate.length>0 && date===d ? `${bookingsForDate.length} booking(s) that day` : 'Open'}</div>}
                      </button>
                    })}
                  </div>
                  <div className="flex gap-3 mt-4">
                    <button onClick={()=>setStep(1)} className="flex-1 py-3.5 rounded-full border-2 border-[var(--navy)] font-bold flex items-center justify-center gap-1"><ChevronLeft size={18}/> Back</button>
                    <button disabled={!dayHours} onClick={()=>setStep(3)} className="flex-[2] bg-[var(--navy)] text-white py-3.5 rounded-full font-bold flex items-center justify-center gap-2">Continue to time <ArrowRight size={18}/></button>
                  </div>
                </div>
              )}

              {step===3 && (
                <div>
                  <h2 className="font-display text-[clamp(1.35rem,5vw,2rem)]">Choose a time — {prettyLong(date)}</h2>
                  <p className="text-[var(--muted)] text-sm mt-1">{service.name} • {service.duration} min • R{price} • Hours {dayHours?.label}. Last start is close minus duration.</p>
                  <div className="mt-4 bg-white rounded-2xl border border-[var(--line)] p-4">
                    <div className="flex gap-4 text-xs font-semibold text-[var(--muted)] mb-3"><span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-[var(--amber)] inline-block"/> Available</span><span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-[#e5e7eb] inline-block"/> Taken</span><span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-[var(--navy)] inline-block"/> Selected</span></div>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {slots.map(s=>(
                        <button key={s.time} disabled={s.blocked} onClick={()=>setSlot(s.time)} className={`py-3 rounded-xl text-sm font-bold ${slot===s.time ? 'bg-[var(--navy)] text-white' : s.blocked ? 'bg-[#eceef1] text-[#9aa3af] line-through' : 'bg-[var(--amber-soft)] text-[var(--navy)]'}`}>{s.time}</button>
                      ))}
                    </div>
                    {slots.length===0 && <p className="text-sm">No slots fit this haircut today.</p>}
                    {bookingsForDate.length>0 && <div className="mt-4 text-[13px] text-[var(--muted)]">Taken around: {bookingsForDate.map(b=>`${b.value.time} — ${b.value.name}`).join(' • ')}</div>}
                  </div>
                  <div className="flex gap-3 mt-4">
                    <button onClick={()=>setStep(2)} className="flex-1 py-3.5 rounded-full border-2 border-[var(--navy)] font-bold flex items-center justify-center gap-1"><ChevronLeft size={18}/> Back</button>
                    <button disabled={!slot} onClick={()=>setStep(4)} className="flex-[2] bg-[var(--navy)] text-white py-3.5 rounded-full font-bold flex items-center justify-center gap-2">Continue to details <ArrowRight size={18}/></button>
                  </div>
                </div>
              )}

              {step===4 && (
                <div>
                  <h2 className="font-display text-[clamp(1.35rem,5vw,2rem)]">Your details</h2>
                  <p className="text-sm text-[var(--muted)] mt-1">Only what Mjeay needs to hold your chair.</p>
                  <div className="bg-white border border-[var(--line)] rounded-2xl p-4 mt-4 space-y-4">
                    <label className="block"><span className="font-bold text-sm flex items-center gap-1"><User size={15}/> First name *</span><input value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Thabo" className="mt-1.5 w-full border-2 border-[var(--line)] rounded-xl px-3 py-3.5"/></label>
                    <label className="block"><span className="font-bold text-sm flex items-center gap-1"><Phone size={15}/> WhatsApp number *</span><input value={whatsapp} onChange={e=>setWhatsapp(e.target.value)} placeholder="e.g. 082 123 4567" inputMode="tel" className="mt-1.5 w-full border-2 border-[var(--line)] rounded-xl px-3 py-3.5"/></label>
                    <div>
                      <span className="font-bold text-sm">How are you getting here?</span>
                      <div className="grid grid-cols-3 gap-2 mt-2">
                        {[['Walk',Footprints],['Taxi',Car],['Drive',Car]].map(([label,Icon]:any)=>(
                          <button key={label} onClick={()=>setTravel(label)} className={`py-3.5 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-1.5 ${travel===label ? 'border-[var(--amber)] bg-[var(--amber-soft)]' : 'border-[var(--line)] bg-white'}`}><Icon size={16}/> {label}</button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="font-bold text-sm flex items-center gap-1"><Bell size={15}/> Reminder</span>
                      <div className="grid grid-cols-2 gap-2 mt-2">
                        {['60 min before','30 min before','15 min before','Leave Now'].map(r=>(
                          <button key={r} onClick={()=>setReminder(r)} className={`py-3 rounded-xl border-2 font-bold text-sm ${reminder===r ? 'border-[var(--amber)] bg-[var(--amber-soft)]' : 'border-[var(--line)] bg-white'}`}>{r}</button>
                        ))}
                      </div>
                      <p className="text-xs text-[var(--muted)] mt-2">Prototype: reminders simulated via WhatsApp template, no paid SMS.</p>
                    </div>
                    {formError && <p role="alert" className="bg-[#fef3f2] border border-[#fecdc2] text-[var(--red)] text-sm font-semibold rounded-xl px-3 py-3">{formError}</p>}
                  </div>
                  <div className="flex gap-3 mt-4">
                    <button onClick={()=>setStep(3)} className="flex-1 py-3.5 rounded-full border-2 border-[var(--navy)] font-bold flex items-center justify-center gap-1"><ChevronLeft size={18}/> Back</button>
                    <button disabled={saving} onClick={confirmBooking} className="flex-[2] bg-[var(--amber)] text-[var(--navy)] py-3.5 rounded-full font-black flex items-center justify-center gap-2">{saving ? 'Saving…' : 'Confirm booking'}</button>
                  </div>
                </div>
              )}

              {step===5 && confirmed && (
                <div className="bg-[var(--navy)] text-white rounded-[24px] p-5 sm:p-7 overflow-hidden relative">
                  <div className="flex items-center gap-2 text-[var(--amber)] font-bold text-sm"><CheckCircle2 size={18}/> Booking confirmed</div>
                  <div className="mt-4"><div className="text-[11px] tracking-[0.2em] uppercase text-white/60">{prettyLong(confirmed.date)} • {confirmed.serviceName}</div><div className="font-display text-[clamp(3rem,12vw,5.2rem)] leading-none mt-1">{confirmed.time}</div></div>
                  <div className="grid grid-cols-2 gap-3 mt-5">
                    <div className="bg-white/10 rounded-2xl p-3"><div className="text-xs text-white/60">Price</div><div className="font-black text-xl">R{confirmed.price}</div></div>
                    <div className="bg-white/10 rounded-2xl p-3"><div className="text-xs text-white/60">Duration</div><div className="font-black text-xl">{confirmed.duration} min</div></div>
                    <div className="bg-white/10 rounded-2xl p-3"><div className="text-xs text-white/60">Name</div><div className="font-bold [overflow-wrap:anywhere]">{confirmed.name}</div></div>
                    <div className="bg-white/10 rounded-2xl p-3"><div className="text-xs text-white/60">Travel</div><div className="font-bold">{confirmed.travel}</div></div>
                  </div>
                  <p className="mt-4 bg-[var(--amber)] text-[var(--navy)] font-bold rounded-xl px-3 py-3 text-sm">Arrive 5 min early • Reminder: {confirmed.reminder}</p>
                  <p className="text-white/70 text-sm mt-3">WhatsApp: {confirmed.whatsapp} — Mjeay will confirm on WhatsApp.</p>
                  <button onClick={resetBooking} className="mt-5 w-full bg-white text-[var(--navy)] py-4 rounded-full font-black">Book another</button>
                  <button onClick={()=>setView('barber')} className="mt-2 w-full py-3 rounded-full border border-white/30 font-bold text-sm">See barber queue</button>
                </div>
              )}
            </section>

            <aside className="space-y-4 lg:sticky lg:top-4">
              <div className="bg-white border border-[var(--line)] rounded-2xl p-4">
                <div className="flex items-center gap-2 font-bold"><Scissors size={16} className="text-[var(--amber)]"/> Your booking</div>
                <div className="mt-3 space-y-2 text-sm"><div className="flex justify-between gap-2"><span className="text-[var(--muted)]">Haircut</span><span className="font-bold text-right [overflow-wrap:anywhere]">{service.name}</span></div><div className="flex justify-between"><span className="text-[var(--muted)]">Date</span><span className="font-bold">{prettyDate(date)}</span></div><div className="flex justify-between"><span className="text-[var(--muted)]">Time</span><span className="font-bold">{slot || '—'}</span></div><div className="flex justify-between"><span className="text-[var(--muted)]">Total</span><span className="font-black text-lg">R{price}</span></div></div>
                {step<5 && <p className="text-xs text-[var(--muted)] mt-3">Hours for {prettyDate(date)}: {dayHours ? dayHours.label : 'Closed on Sundays'}</p>}
              </div>
              <div className="bg-[var(--amber-soft)] border border-[#f0d48a] rounded-2xl p-4">
                <h3 className="font-display text-lg">Why this works</h3>
                <ul className="text-sm mt-2 space-y-1.5 leading-snug">
                  <li>• No payments</li><li>• No passwords / accounts</li><li>• No download</li><li>• 1 barber only — from Phase 0</li>
                </ul>
                <p className="text-xs text-[var(--muted)] mt-2">Prototype: reminders simulated via WhatsApp template, no paid SMS.</p>
              </div>
              <button onClick={resetDemo} disabled={saving} className="w-full py-3 rounded-full border-2 border-[var(--navy)] font-bold text-sm flex items-center justify-center gap-2 bg-white"><RotateCcw size={15}/> Reset demo data</button>
              {actionMsg && <p className="text-sm font-semibold bg-white border border-[var(--line)] rounded-xl px-3 py-2">{actionMsg}</p>}
              {apiNote && <p className="text-xs text-[var(--muted)]">{apiNote}</p>}
            </aside>
          </div>
        ) : (
          <div>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {[{l:'Booked today',v:bookedToday},{l:'Done',v:doneToday},{l:'No-show',v:noshowToday}].map(c=>(
                <div key={c.l} className="bg-white border border-[var(--line)] rounded-2xl p-3 sm:p-4"><div className="font-display text-[clamp(1.6rem,7vw,2.6rem)] leading-none">{c.v}</div><div className="text-xs sm:text-sm font-bold text-[var(--muted)] mt-1">{c.l}</div></div>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 mt-4">
              <p className="text-sm text-[var(--muted)] flex-1"><strong className="text-[var(--ink)]">{prettyLong(new Date().getDay()===0 ? demoDate : todayStr())}</strong> • Queue in time order. {loading ? 'Loading saved bookings…' : ''}</p>
              <button onClick={()=>setShowWalkin(v=>!v)} className="bg-[var(--amber)] text-[var(--navy)] px-4 py-3.5 rounded-full font-black text-sm flex items-center justify-center gap-1.5"><Plus size={17}/> Add walk-in</button>
            </div>
            {showWalkin && (
              <div className="mt-3 bg-white border-2 border-[var(--amber)] rounded-2xl p-4">
                <h3 className="font-bold">Quick walk-in</h3>
                <p className="text-sm text-[var(--muted)]">Inserts into the next free gap today.</p>
                <div className="grid sm:grid-cols-[1fr_1fr_auto] gap-2 mt-3">
                  <input value={walkName} onChange={e=>setWalkName(e.target.value)} placeholder="First name" className="border-2 border-[var(--line)] rounded-xl px-3 py-3"/>
                  <select value={walkService} onChange={e=>setWalkService(e.target.value)} className="border-2 border-[var(--line)] rounded-xl px-3 py-3 bg-white">{SERVICES.map(s=><option key={s.id} value={s.id}>{s.name} — R{s.price}</option>)}</select>
                  <button onClick={addWalkin} disabled={saving} className="bg-[var(--navy)] text-white px-5 py-3 rounded-xl font-bold">Add to queue</button>
                </div>
                {walkMsg && <p className="text-sm font-semibold mt-2">{walkMsg}</p>}
              </div>
            )}
            {actionMsg && <p className="mt-3 bg-white border border-[var(--line)] rounded-xl px-3 py-2 text-sm font-semibold">{actionMsg}</p>}

            <div className="mt-4 space-y-3">
              {queue.length===0 && <p className="bg-white border border-[var(--line)] rounded-2xl p-5 text-sm">No bookings for today yet.</p>}
              {queue.map(b=>{
                const isOnDeck = b.id===onDeckId && b.value.status==='Waiting';
                const statusColor = b.value.status==='Done' ? 'bg-[#e6f4ec] text-[var(--green)]' : b.value.status==='In Chair' ? 'bg-[var(--amber-soft)] text-[#7a4a00]' : b.value.status==='Late' ? 'bg-[#fef3f2] text-[var(--red)]' : b.value.status==='No-show' ? 'bg-[#f2f4f7] text-[var(--muted)]' : 'bg-[#eef2ff] text-[var(--navy)]';
                return (
                <article key={b.id} className="bg-white border border-[var(--line)] rounded-2xl p-4">
                  <div className="flex gap-3">
                    <div className="shrink-0 w-[62px] text-center"><div className="font-display text-[22px] leading-none">{b.value.time}</div><div className="text-[11px] text-[var(--muted)] font-bold mt-1">{b.value.duration} min</div></div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2"><h3 className="font-bold [overflow-wrap:anywhere]">{b.value.name}</h3>{isOnDeck && <span className="text-[10px] font-black bg-[var(--navy)] text-white px-2 py-1 rounded-full">ON DECK</span>}{b.value.source==='walk-in' && <span className="text-[10px] font-black bg-[var(--amber)] text-[var(--navy)] px-2 py-1 rounded-full">WALK-IN</span>}{b.value.source==='demo' && <span className="text-[10px] font-bold bg-[#f2f4f7] px-2 py-1 rounded-full text-[var(--muted)]">DEMO</span>}</div>
                      <p className="text-sm text-[var(--muted)] [overflow-wrap:anywhere]">{b.value.serviceName} • R{b.value.price} • {b.value.travel} • {b.value.reminder}</p>
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        <button disabled={!!busyId} onClick={()=>updateStatus(b,'In Chair')} className="px-3 py-2.5 rounded-full bg-[var(--navy)] text-white text-xs font-bold flex items-center gap-1"><Play size={13}/> Start Cut</button>
                        <button disabled={!!busyId} onClick={()=>updateStatus(b,'Done')} className="px-3 py-2.5 rounded-full bg-[var(--amber)] text-[var(--navy)] text-xs font-black flex items-center gap-1"><CheckCircle2 size={13}/> Finish Cut</button>
                        <button disabled={!!busyId} onClick={()=>updateStatus(b,'Late')} className="px-3 py-2.5 rounded-full border border-[var(--line)] text-xs font-bold flex items-center gap-1"><AlertTriangle size={13}/> Mark Late</button>
                        <button disabled={!!busyId} onClick={()=>updateStatus(b,'No-show')} className="px-3 py-2.5 rounded-full border border-[var(--line)] text-xs font-bold flex items-center gap-1"><UserX size={13}/> Mark No-show</button>
                      </div>
                    </div>
                    <span className={`h-fit shrink-0 px-2.5 py-1.5 rounded-full text-[11px] font-black ${statusColor}`}>{b.value.status}</span>
                  </div>
                </article>
                );
              })}
            </div>
            <div className="mt-5 bg-white border border-[var(--line)] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex-1"><h3 className="font-bold flex items-center gap-1"><Sparkles size={16} className="text-[var(--amber)]"/> Prototype note</h3><p className="text-sm text-[var(--muted)]">Prototype: reminders simulated via WhatsApp template, no paid SMS.</p></div>
              <button onClick={resetDemo} disabled={saving} className="py-3 px-4 rounded-full border-2 border-[var(--navy)] font-bold text-sm flex items-center gap-2"><RotateCcw size={15}/> Reset demo data</button>
            </div>
          </div>
        )}
      </main>
      <footer className="max-w-[1080px] mx-auto px-4 sm:px-6 pb-8 text-center text-xs text-[var(--muted)]">Mj's Barbershop • Scottsville, Pietermaritzburg • Samsung Innovation Internship — Phase 1 prototype</footer>
    </div>
  );
}
