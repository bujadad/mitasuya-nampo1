const menu=document.querySelector('#langs');
if(menu){
 menu.addEventListener('click',e=>{
  const active=e.target.closest('a[aria-current="page"]');
  if(!active || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)return;
  e.preventDefault();
  menu.open=false;
  menu.querySelector('summary').focus();
 });
 document.addEventListener('click',e=>{if(!menu.contains(e.target)) menu.open=false});
 document.addEventListener('keydown',e=>{if(e.key==='Escape' && menu.open){menu.open=false;menu.querySelector('summary').focus()}});
}
// Preserve the guest's dates on a round trip through either room guide.
if(document.body.hasAttribute('data-room-guide')){
 const stay=/^#~stay=(\d{4}-\d{2}-\d{2},\d{4}-\d{2}-\d{2},(?:[1-6]|family))$/.exec(location.hash);
 document.querySelectorAll('a[data-stay]').forEach(link=>{
  if(link.hasAttribute('data-picker'))link.hash='nampo-booking';
  if(stay)link.hash=link.hash.slice(1)+'~stay='+stay[1];
 });
}else{
const photos=[...document.querySelectorAll('.photos img')];
let at=0;
function show(step){
 photos[at].classList.remove('on');
 at=(at+step+photos.length)%photos.length;
 photos[at].classList.add('on');
 document.querySelector('.count b').textContent=String(at+1).padStart(2,'0');
 document.querySelector('.count i').style.width=(at+1)/3*100+'%';
}
document.querySelectorAll('[data-step]').forEach(b=>b.addEventListener('click',()=>show(Number(b.dataset.step))));
let sx=0,sy=0;
const cover=document.querySelector('.cover');
cover.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
cover.addEventListener('touchend',e=>{let dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.6)show(dx>0?-1:1)},{passive:true});

const addressBtn=document.getElementById('copy');
if(navigator.clipboard && navigator.clipboard.writeText){
  addressBtn.hidden=false;
  addressBtn.addEventListener('click',async()=>{
    const status=addressBtn.nextElementSibling;
    try{await navigator.clipboard.writeText(document.getElementById('street').textContent);
      status.textContent=addressBtn.dataset.ok;
    }catch{status.textContent=addressBtn.dataset.fail}
  });
}


(()=>{
 const booking=document.querySelector('#nampo-booking');
 if(!booking)return;
 const arrive=booking.querySelector('#nampo-in'),depart=booking.querySelector('#nampo-out'),party=booking.querySelector('#nampo-party'),note=booking.querySelector('.stay-note');
 if(arrive.type!=='date'||!window.URL||!window.URLSearchParams)return;
 const day=(date,delta=0)=>new Date(date.getTime()+86400000*delta).toISOString().slice(0,10);
 const koreaToday=()=>day(new Date(Date.now()+32400000));
 const tomorrow=iso=>day(new Date(iso+'T00:00:00Z'),1);
 const channels=[booking.dataset.nol,booking.dataset.yeogi,booking.dataset.booking].filter(Boolean);
 const canonicalYeogi='https://www.yeogi.com/domestic-accommodations/93337';
 // Keep canonical Yeogi URLs and property-detail links out of date/guest rewriting.
 const keepCanonical=el=>el.hasAttribute('data-stay-info')||el.getAttribute('data-keep-canonical')==='true'||(el.closest('#booking-sites')&&(el.getAttribute('href')||'').split('?')[0]===canonicalYeogi);
 const targetLinks=[...document.querySelectorAll('a[href]')].filter(el=>!keepCanonical(el)&&channels.includes(el.href));
 const links=targetLinks.map(a=>[a,a.href]);
 const help=note.textContent;
 document.querySelectorAll('[data-quick]').forEach(el=>el.setAttribute('href','#nampo-booking'));
 // Carry dates only across internal pages, never into ordinary in-page anchors.
 const local=[...document.querySelectorAll('#langs a[hreflang]:not([aria-current]), .site-map a[hreflang]:not([aria-current]), a[data-room]')].map(a=>[a,a.getAttribute('href')]);
 const saved=/^#([a-z0-9-]*)~stay=(\d{4}-\d{2}-\d{2}),(\d{4}-\d{2}-\d{2}),([1-6]|family)$/.exec(location.hash);
 const initial=koreaToday();
 const defaults=[initial,tomorrow(initial),party.value].join(',');
 const refresh=()=>{
  arrive.min=koreaToday();
  const validIn=arrive.validity.valid&&arrive.value>=arrive.min;
  depart.min=tomorrow(validIn?arrive.value:arrive.min);
  const ready=validIn&&depart.validity.valid&&depart.value>arrive.value;
  arrive.setAttribute('aria-invalid',String(!validIn));
  depart.setAttribute('aria-invalid',String(validIn&&!ready));
  note.textContent=ready?help:booking.dataset.error;
  note.classList.toggle('warning',!ready);
  const stay=[arrive.value,depart.value,party.value].join(',');
  for(const [a,href] of local){
   const suffix=ready&&stay!==defaults?'#~stay='+stay:'';
   if(a.getAttribute('href')!==href+suffix)a.setAttribute('href',href+suffix);
  }
  for(const [link,base] of links){
   if(!ready){
    link.setAttribute('href','#nampo-booking');
    link.setAttribute('aria-disabled','true');
    link.removeAttribute('target');
    link.removeAttribute('rel');
    link.removeAttribute('aria-describedby');
    continue;
   }
   link.setAttribute('target','_blank');
   link.setAttribute('rel','noopener noreferrer');
   link.setAttribute('aria-describedby','opens-tab');
   link.removeAttribute('aria-disabled');
   const url=new URL(base);
   const adults=party.value!=='family';
   if(base===booking.dataset.booking){
    // Start with the localized hotel URL so the original lang parameter survives.
    url.searchParams.set('checkin',arrive.value);
    url.searchParams.set('checkout',depart.value);
    url.searchParams.set('no_rooms','1');
    if(adults){
     url.searchParams.set('group_adults',party.value);
     url.searchParams.set('group_children','0');
    }
    // With children, the guest specifies counts and ages on Booking.com.
   }else{
    const n=base===booking.dataset.nol;
    if(n)url.searchParams.set('verticalCategory','PRODUCT_CATEGORY_KOREA_ACCOMMODATION');
    url.searchParams.set(n?'checkInDate':'checkIn',arrive.value);
    url.searchParams.set(n?'checkOutDate':'checkOut',depart.value);
    if(adults)url.searchParams.set(n?'adultCount':'personal',party.value);
   }
   link.href=url.href;
  }
  return ready;
 };
 arrive.value=initial;depart.value=tomorrow(initial);
 if(saved){
  const [,anchor,first,last,guests]=saved;
  const target=document.getElementById(anchor);
  history.replaceState(history.state,'',location.pathname+location.search+(target?'#'+anchor:''));
  if(first>=initial && last>first && [first,last].every(d=>{
   const dt=new Date(d+'T00:00:00Z');
   return Number.isFinite(dt.getTime())&&day(dt)===d;
  })){
   arrive.value=first;depart.value=last;party.value=guests;
  }
  if(target)requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'instant'}));
 }
 arrive.addEventListener('change',()=>{
  if(arrive.value&&arrive.value>=koreaToday()&&(!depart.value||depart.value<=arrive.value))depart.value=tomorrow(arrive.value);
  refresh();
 });
 [arrive,depart,party].forEach(el=>el.addEventListener('input',refresh));
 [depart,party].forEach(el=>el.addEventListener('change',refresh));
 for(const [link] of links)link.addEventListener('click',event=>{
  if(!refresh()){
   event.preventDefault();
   const bad=arrive.validity.valid?depart:arrive;
   bad.focus();
   bad.reportValidity();
  }
 });
 window.addEventListener('pageshow',refresh);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 refresh();
 booking.hidden=false;
})();

// Expand the requested route or answer when a section URL is visited.
(()=>{
 function showRoute(){
  const el=document.getElementById(location.hash.slice(1));
  if (!el || !el.matches('#arrival details, #faq details')) return;
  el.open=true;
  el.scrollIntoView({block:'start',behavior:'instant'});
 }
 window.addEventListener('hashchange', showRoute);
 showRoute();
})();

// The same address can be copied from the directions and the map.
(()=>{
 const b=document.getElementById('route-copy');
 if (!b || !addressBtn || !navigator.clipboard || !navigator.clipboard.writeText) return;
 b.hidden=false;
 b.addEventListener('click',async()=>{
  const msg=b.nextElementSibling;
  try{await navigator.clipboard.writeText(document.getElementById('street').textContent);
   msg.textContent=addressBtn.dataset.ok;
  }catch{msg.textContent=addressBtn.dataset.fail}
 });
})();
}
