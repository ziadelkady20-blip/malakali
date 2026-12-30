const $ = (id) => document.getElementById(id);
const unlockAtFallback = new Date("2027-01-01T00:00:00+02:00").getTime();
let unlockAt = unlockAtFallback;
let content = null;
let offset = 0;
let opened = false;
const serverTime = () => Date.now()+offset;
function formatCountdown(ms){const s=Math.max(0,Math.floor(ms/1000));return{d:Math.floor(s/86400),h:Math.floor(s%86400/3600),m:Math.floor(s%3600/60),s:s%60};}
function tickCountdown(){const t=formatCountdown(unlockAt-serverTime());$("days").textContent=t.d;$("hours").textContent=String(t.h).padStart(2,"0");$("minutes").textContent=String(t.m).padStart(2,"0");$("seconds").textContent=String(t.s).padStart(2,"0");}
function tickElapsed(){if(!content)return;const t=formatCountdown(serverTime()-new Date(content.startDate).getTime());$("elapsed-days").textContent=t.d;$("elapsed-hours").textContent=String(t.h).padStart(2,"0");$("elapsed-minutes").textContent=String(t.m).padStart(2,"0");$("elapsed-seconds").textContent=String(t.s).padStart(2,"0");}
async function checkGate(){const r=await fetch("/api/status",{cache:"no-store"});const d=await r.json();if(!r.ok) throw Error(d.error);
offset=d.serverNow-Date.now();
unlockAt=d.unlockAt;
opened=d.isTimeOpen;
$("countdown").hidden=opened;
if(!opened) $("gate-note").textContent="المفاجأة لسه مقفولة… استني لحظة السنة الجديدة ❤️";
tickCountdown();if(d.isTimeOpen){$("new-year-title").classList.remove("hidden");$("waiting-title").classList.add("hidden");$("celebration").classList.add("open");$("password-panel").classList.remove("hidden");if(d.isPreview){$("gate-note").textContent="دي معاينة خاصة للتجربة؛ النسخة الأصلية ليها موعدها ❤️";}else{$("gate-note").textContent="كل سنة وإنتِ طيبة يا ملك ❤️";}if(d.isAuthenticated)await loadGift();}}
$("unlock-form").addEventListener("submit",async(e)=>{e.preventDefault();try{$("error").textContent="";const r=await fetch("/api/unlock",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:$("password").value})});const d=await r.json();if(!r.ok){$("error").textContent=d.error||"حصلت مشكلة، جرّبي تاني.";return;}await loadGift();$("password").value="";
}catch{$("error").textContent="تعذر فتح الهدية. جرّبي تاني بعد دقيقة.";}});
async function loadGift(){const r=await fetch("/api/content",{cache:"no-store"});if(!r.ok)throw Error();content=await r.json();$("password-panel").classList.add("hidden");$("gift").classList.remove("hidden");$("subtitle").textContent=content.subtitle;$("memories").textContent=content.memories;$("promise").textContent=content.promise;$("short-message").textContent=content.shortMessage;$("song-title").textContent=content.songTitle;$("song-artist").textContent=content.songArtist;$("song-link").href=content.songUrl;$("apology").textContent=content.apology;$("wish").textContent=content.wish;$("thanks").textContent=content.thanks;$("new-beginning").textContent=content.newBeginning;
$("reasons").innerHTML="";content.reasons.forEach((reason,i)=>{const b=document.createElement("div");b.className="reason";const n=document.createElement("span");n.textContent=`السبب ${String(i+1).padStart(3,"0")} ♡`;const p=document.createElement("p");p.textContent=reason;b.append(n,p);$("reasons").appendChild(b);});
$("envelopes").innerHTML="";content.envelopes.forEach((env,i)=>{const b=document.createElement("button");b.className="envelope";b.type="button";b.innerHTML=`<span class="envelope-art">✉</span><span class="envelope-number">الظرف ${String(i+1).padStart(2,"0")}</span><strong>${escapeHtml(env.title)}</strong><span class="tap-hint">اضغطي عشان تفتحيه</span>`;b.addEventListener("click",()=>openEnvelope(env));$("envelopes").appendChild(b);});tickElapsed();if(!window.elapsedTimer)window.elapsedTimer=setInterval(tickElapsed,1000);}
function openEnvelope(env){$("modal-title").textContent=env.title;$("modal-body").textContent=env.body;$("envelope-modal").classList.remove("hidden");document.body.classList.add("modal-open");$("modal-close").focus();}
function closeEnvelope(){$("envelope-modal").classList.add("hidden");document.body.classList.remove("modal-open");}
$("modal-close").addEventListener("click",closeEnvelope);$("envelope-modal").addEventListener("click",e=>{if(e.target.id==="envelope-modal")closeEnvelope();});document.addEventListener("keydown",e=>{if(e.key==="Escape")closeEnvelope();});
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function syncGate(){
  try {
    await checkGate();
    if(!opened) setTimeout(syncGate, Math.max(1000, Math.min(3600000, unlockAt-serverTime()+100)));
  } catch {
    $("gate-note").textContent="مش قادرين نوصل للموقع دلوقتي. هنحاول تاني.";
    setTimeout(syncGate,30000);
  }
}
syncGate();
setInterval(()=>{if(!opened)tickCountdown();},1000);
