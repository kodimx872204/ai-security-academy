{
const HERO = `<svg viewBox="0 0 640 420" role="img" aria-label="An AI system from data to tools, with the attack at each stage" style="width:100%;height:auto">
 <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#143c68"/><stop offset="1" stop-color="#0f3157"/></linearGradient></defs>
 <rect x="0" y="0" width="640" height="420" rx="16" fill="url(#g)"/>
 <g stroke="#8fd3ff" stroke-width="3" fill="none"><path d="M120 120 H230"/><path d="M370 120 H470"/><path d="M540 160 V230 Q540 260 510 260 H400"/><path d="M260 260 H150"/></g>
 <g fill="#0a2540" stroke="#8fd3ff" stroke-width="2">
  <rect x="24" y="80" width="96" height="80" rx="10"/><rect x="230" y="70" width="140" height="100" rx="14"/><rect x="470" y="80" width="140" height="80" rx="10"/><rect x="260" y="220" width="140" height="80" rx="10"/><rect x="24" y="220" width="126" height="80" rx="10"/>
 </g>
 <g fill="#8fd3ff"><ellipse cx="72" cy="104" rx="26" ry="8"/><rect x="46" y="104" width="52" height="30"/><ellipse cx="72" cy="134" rx="26" ry="8"/></g>
 <g fill="#fff"><circle cx="270" cy="105" r="7"/><circle cx="270" cy="135" r="7"/><circle cx="300" cy="95" r="7"/><circle cx="300" cy="120" r="7"/><circle cx="300" cy="145" r="7"/><circle cx="330" cy="120" r="7"/></g>
 <g stroke="#fff" stroke-width="1.5" opacity=".6"><path d="M270 105 L300 95 M270 105 L300 120 M270 105 L300 145 M270 135 L300 95 M270 135 L300 120 M270 135 L300 145 M300 95 L330 120 M300 120 L330 120 M300 145 L330 120"/></g>
 <g fill="#fff" font-size="15" font-weight="600" text-anchor="middle">
  <text x="72" y="185">Training data</text><text x="300" y="195">Model</text><text x="540" y="125">AI agent</text><text x="330" y="265">Tools and APIs</text><text x="87" y="265">Your money</text><text x="87" y="283" font-weight="400" font-size="13">and records</text>
 </g>
 <g fill="#ff5c8a" font-size="14" font-weight="700" text-anchor="middle">
  <text x="175" y="105">poisoning</text><text x="420" y="105">model theft</text><text x="560" y="205" text-anchor="start">injection</text><text x="455" y="250">stolen tokens</text><text x="205" y="250">data theft</text>
 </g>
 <g fill="#ff5c8a"><circle cx="175" cy="120" r="6" class="pulse"/><circle cx="420" cy="120" r="6" class="pulse"/><circle cx="540" cy="195" r="6" class="pulse"/><circle cx="455" cy="260" r="6" class="pulse"/><circle cx="205" cy="260" r="6" class="pulse"/></g>
 <text x="24" y="360" fill="#b9cde3" font-size="15">Every stage of an AI system is a way in.</text>
 <text x="24" y="384" fill="#b9cde3" font-size="15">This course teaches you to defend each one.</text>
</svg>`;

const C = window.COURSE;
const CFG = window.ACADEMY_CONFIG || {};
const TR = {
 f:{name:"Foundations", slug:"foundations", who:"For anyone: students, office staff, small business owners, parents. No technical background needed.", quizN:5, examN:20, pass:70, min:45},
 p:{name:"Practitioner", slug:"practitioner", who:"For IT and security professionals who build, run, assess or govern AI systems. Mapped to every sub-objective of the outline.", quizN:6, examN:40, pass:75, min:90}
};
const app = document.getElementById("app");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const sb = (window.supabase && CFG.url && !CFG.url.startsWith("SUPABASE")) ? window.supabase.createClient(CFG.url, CFG.key) : null;
let session = null, status = {quiz:{}, certs:[]}, timerId = null, recovering = false;

const passed = (n, t) => (status.quiz[n + t] || 0) >= 0.8;
const doneCount = t => C.filter(m => passed(m.n, t)).length;
const certOf = t => [...status.certs].reverse().find(c => c.track === t && !c.revoked);
const errText = e => (e && (e.message || e.error_description)) || "Something went wrong. Please try again.";

async function rpc(name, args){
 if (!sb) throw new Error("The course server is not connected yet.");
 const { data, error } = await sb.rpc(name, args || {});
 if (error) throw error;
 return data;
}
async function refresh(){
 if (!session) { status = {quiz:{}, certs:[]}; return; }
 try { status = await rpc("academy_status"); } catch(e) { console.warn(e); }
}
function nav(){
 const a = document.getElementById("acct");
 a.textContent = session ? "My account" : "Sign in";
}
function needSignIn(what){
 return `<div class="card"><p>Sign in or create a free account to ${what}. Your progress is saved to your account, on any device.</p><a class="btn" href="#account">Sign in or sign up</a></div>`;
}

const GRAD = ["linear-gradient(135deg,#0b6bcb,#8fd3ff)","linear-gradient(135deg,#0a2540,#2f7fc1)","linear-gradient(135deg,#12866e,#6fd6c0)","linear-gradient(135deg,#3b3f9e,#8fd3ff)","linear-gradient(135deg,#c0154a,#ff9ab6)","linear-gradient(135deg,#0a2540,#ff5c8a)"];
const ic = d => `<svg width="56" height="56" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = [
 ic('<rect x="12" y="12" width="24" height="24" rx="4"/><path d="M18 12V6M24 12V6M30 12V6M18 42v-6M24 42v-6M30 42v-6M12 18H6M12 24H6M12 30H6M42 18h-6M42 24h-6M42 30h-6"/><circle cx="24" cy="24" r="4"/>'),
 ic('<path d="M24 6v34M12 40h24M8 14h32"/><path d="M8 14l-5 12a6 6 0 0 0 10 0zM40 14l-5 12a6 6 0 0 0 10 0z"/>'),
 ic('<ellipse cx="20" cy="10" rx="12" ry="4"/><path d="M8 10v20c0 2.2 5.4 4 12 4M32 10v8"/><path d="M8 20c0 2.2 5.4 4 12 4"/><rect x="28" y="28" width="14" height="12" rx="2"/><path d="M31 28v-4a4 4 0 0 1 8 0v4"/>'),
 ic('<circle cx="16" cy="24" r="8"/><path d="M24 24h18M36 24v7M42 24v5"/>'),
 ic('<path d="M10 36a14 14 0 0 1 28 0z"/><path d="M6 40h36M24 8v6M10 14l4 4M38 14l-4 4"/>'),
 ic('<circle cx="24" cy="24" r="16"/><circle cx="24" cy="24" r="9"/><circle cx="24" cy="24" r="2"/><path d="M24 4v6M24 38v6M4 24h6M38 24h6"/>')
];
let filt = "all";
function home(){
 const card = (m, t) => { const done = passed(m.n,t);
  return `<a class="course" href="#module-${m.n}-${TR[t].slug}" data-t="${t}"><div class="thumb" style="background:${GRAD[m.n-1]}"><span>Domain ${m.n}</span>${ICON[m.n-1]}</div>
  <div class="body"><div><span class="pill ${t}">${TR[t].name}</span>${done?'<span class="pill done">Passed</span>':''}</div><h3>${esc(m.t)}</h3><p>${esc(m.sum)}</p>
  <div class="meta"><span>${(t==='f'?m.f:m.p).length} lessons · quiz</span><span>About ${t==='f'?30:60} min</span></div></div></a>`; };
 const cards = [].concat(...C.map(m => ["f","p"].map(t => card(m,t)))).join("");
 const plan = t => { const c = certOf(t), d = doneCount(t);
  return `<div class="card plan"><div class="art" style="background:${t==='f'?GRAD[0]:GRAD[5]}">${ic(t==='f'?'<path d="M24 6 40 12v12c0 9-7 15-16 18C15 39 8 33 8 24V12z"/><path d="M17 24l5 5 9-10"/>':'<path d="M24 6 40 12v12c0 9-7 15-16 18C15 39 8 33 8 24V12z"/><path d="M18 22h12M18 28h12M24 16v18"/>')}</div>
  <div><span class="pill ${t}">Learning plan</span><h3 style="margin-top:8px">${TR[t].name} certificate</h3><p class="mut" style="margin:0 0 8px">${TR[t].who}</p>
  <div class="prog" aria-label="${d} of 6 domain quizzes passed">${C.map(m=>`<span class="${passed(m.n,t)?'done':''}"></span>`).join("")}</div>
  <p class="note" style="margin:0 0 12px">6 domains · ${TR[t].examN}-question final test · pass mark ${TR[t].pass}%${session?` · ${d} of 6 passed`:''}</p>
  <div class="row"><a class="btn" href="#module-${nextMod(t)}-${TR[t].slug}">${d?'Continue':'Start'}</a><a class="btn ghost" href="${c?`#certificate=${esc(c.id)}`:`#exam-${TR[t].slug}`}">${c?'View certificate':'Final test'}</a></div></div></div>`; };
 return `<section class="band heroband"><div class="in hero"><div><h1>Build the skills to defend against AI-powered attacks</h1>
  <p class="mut">Free, self-paced training in AI security, built around real attacks from 2026. Learn at your level, pass the quizzes, and earn a certificate anyone can verify.</p>
  <div class="row"><a class="btn" href="#module-1-foundations">Start learning free</a><a class="btn ghost" href="#catalog">Browse the catalog</a></div>
  <div class="kpis"><div><b>2</b>learning plans</div><div><b>12</b>courses</div><div><b>114</b>practice questions</div><div><b>Free</b>always</div></div></div>${HERO}</div></section>
 <section class="band"><div class="in"><h2>Learning plans</h2><p class="mut">Follow a plan from start to certificate.</p><div class="tracks">${plan("f")}${plan("p")}</div></div></section>
 <section class="band" id="catalog" style="padding-top:0"><div class="in"><h2>Course catalog</h2><p class="mut">Six domains, each at two levels. Domain weights follow the exam outline.</p>
  <div class="filters" role="group" aria-label="Filter by level"><button data-f="all" aria-pressed="${filt==='all'}">All courses</button><button data-f="f" aria-pressed="${filt==='f'}">Foundations</button><button data-f="p" aria-pressed="${filt==='p'}">Practitioner</button></div>
  <div class="grid" id="grid">${cards}</div></div></section>
 <section class="band" style="background:#fff;border-top:1px solid var(--line)"><div class="in"><h2>How certification works</h2>
  <div class="tracks"><div><h3>1. Learn and practise</h3><p class="mut">Each course has short lessons, a real 2026 case study, and a quiz drawn from a larger bank. Pass each quiz with 80%.</p></div>
  <div><h3>2. Take the final test</h3><p class="mut">Timed, drawn across all six domains by weight, and marked on our server so answers never reach your browser early. Up to 3 attempts a day.</p></div>
  <div><h3>3. Earn your certificate</h3><p class="mut">Your certificate has a unique ID. Employers can check it on the Verify page.</p></div>
  <div><h3>Weight of each domain</h3>${C.map(m=>`<div class="dom" style="grid-template-columns:2em minmax(0,1fr) minmax(0,30%) 3em;padding:6px 0"><span class="n" style="font-size:18px">${m.n}</span><span style="font-size:14px">${esc(m.t)}</span><span class="bar"><i style="width:${m.w/19*100}%"></i></span><span class="st">${m.w}%</span></div>`).join("")}</div></div></div></section>`;
}
function applyFilter(){ document.querySelectorAll("#grid .course").forEach(c => c.hidden = filt !== "all" && c.dataset.t !== filt);
 document.querySelectorAll(".filters button").forEach(b => b.setAttribute("aria-pressed", b.dataset.f === filt)); }
function nextMod(t){ const m = C.find(m => !passed(m.n,t)); return m ? m.n : 1; }

function moduleView(n, t){
 const m = C.find(x => x.n == n); if (!m) return home();
 const tn = TR[t].slug, c = m.cs;
 const les = (t==='f'?m.f:m.p).map(([h,b]) => `<div class="lesson"><h3>${h}</h3>${b}</div>`).join("");
 const prev = C.find(x=>x.n==n-1), next = C.find(x=>x.n==+n+1);
 return `<section class="band modhead"><div class="in"><p class="mut"><a href="#home">Catalog</a> · Domain ${m.n} of 6 · ${m.w}% of the final test</p>
  <div class="plan"><div class="art" style="background:${GRAD[m.n-1]}">${ICON[m.n-1]}</div><div><h1>${esc(m.t)}</h1><p class="mut">${esc(m.sum)}</p>
  <div class="tabs" role="group" aria-label="Track"><button aria-pressed="${t==='f'}" data-go="#module-${n}-foundations">Foundations</button><button aria-pressed="${t==='p'}" data-go="#module-${n}-practitioner">Practitioner</button></div>
  ${t==='p'?`<p class="mut" style="margin-bottom:6px">Outline objectives covered</p><ul class="obj">${m.o.map(o=>`<li>${esc(o)}</li>`).join("")}</ul>`:''}</div></div></div></section>
  <section class="band"><div class="in">
  ${les}
  <div class="case"><h3>Case study: ${esc(c.h)}</h3><p><b>${esc(c.d)}.</b> ${esc(c.x)}</p><p><b>The lesson:</b> ${esc(c.l)}</p><p style="font-size:14px">Sources: ${c.s.map(([a,u])=>`<a href="${u}" rel="noopener">${esc(a)}</a>`).join(", ")}</p></div>
  <h2 id="quiz">Domain quiz</h2><p class="mut">${TR[t].quizN} questions drawn from a larger bank. Pass with 80% to complete this domain.${status.quiz[n+t]!=null?` Your best: ${Math.round(status.quiz[n+t]*100)}%.`:''}</p>
  <div id="qz">${session?`<button id="startq">Start the quiz</button>`:needSignIn("take quizzes")}</div>
  <div class="row" style="margin-top:24px">${prev?`<a class="btn ghost" href="#module-${prev.n}-${tn}">Previous domain</a>`:''}${next?`<a class="btn ghost" href="#module-${next.n}-${tn}">Next domain</a>`:`<a class="btn" href="#exam-${tn}">Go to the final test</a>`}</div>
 </div></section>`;
}

function qHTML(qs){
 return qs.map((q,i)=>`<div class="q" data-i="${i}"><p>${i+1}. ${esc(q.q)}</p>${q.opts.map((o,j)=>`<label><input type="radio" name="a${i}" value="${j}"><span>${esc(o)}</span></label>`).join("")}<p class="why" hidden></p></div>`).join("");
}

async function runTest(root, kind, t, n){
 root.innerHTML = `<p class="mut">Preparing your questions…</p>`;
 let s;
 try { s = await rpc("academy_start", {p_kind:kind, p_track:t, p_domain: kind==="quiz" ? +n : null}); }
 catch(e){ root.innerHTML = `<p class="err">${esc(errText(e))}</p>`; return; }
 const qs = s.questions;
 root.innerHTML = (s.minutes?`<p class="timer" id="tm" aria-live="off"></p>`:'') + qHTML(qs) + `<div class="row"><button id="sub">${kind==="exam"?"Submit test":"Check answers"}</button><span class="note" id="msg"></span></div><div id="res"></div>`;
 if (s.minutes){
  const end = Date.now() + s.minutes*60000, tm = root.querySelector("#tm");
  const tick = () => { const left = Math.max(0, end - Date.now()); tm.textContent = `Time left ${Math.floor(left/60000)}:${String(Math.floor(left/1000)%60).padStart(2,"0")}`; if (!left) clearInterval(timerId); };
  clearInterval(timerId); tick(); timerId = setInterval(tick, 1000);
 }
 const sub = root.querySelector("#sub"), msg = root.querySelector("#msg");
 sub.onclick = async () => {
  const picks = qs.map((q,i) => { const r = root.querySelector(`input[name="a${i}"]:checked`); return r ? +r.value : -1; });
  const left = picks.filter(p=>p<0).length;
  if (left) { msg.textContent = `Answer all ${qs.length} questions first (${left} left).`; return; }
  sub.disabled = true; msg.textContent = "Marking…";
  let r;
  try { r = await rpc("academy_submit", {p_attempt:s.attempt, p_answers:picks}); }
  catch(e){ msg.textContent = errText(e); sub.disabled = false; return; }
  clearInterval(timerId); const tm = root.querySelector("#tm"); if (tm) tm.remove();
  sub.remove(); msg.textContent = "";
  root.querySelectorAll("input").forEach(x=>x.disabled=true);
  await refresh();
  const res = root.querySelector("#res");
  if (kind === "quiz"){
   r.detail.forEach((d,i) => { const box = root.querySelector(`.q[data-i="${i}"]`), labs = box.querySelectorAll("label");
    labs[d.correct].classList.add("good"); if (picks[i]!==d.correct) labs[picks[i]].classList.add("bad");
    const w = box.querySelector(".why"); w.hidden = false; w.textContent = (picks[i]===d.correct?"Correct. ":"Not quite. ") + d.why; });
   res.innerHTML = `<div class="card" style="margin-top:16px"><div class="score">${r.correct} / ${r.total}</div><p>${r.passed?'Passed. This domain is complete.':'Not yet at 80%. Review the lessons and try a fresh set of questions.'}</p><button id="again" class="ghost">Try a new set</button></div>`;
   res.querySelector("#again").onclick = () => runTest(root, kind, t, n);
  } else {
   const bars = C.map(m => { const p = r.byDomain[m.n] || [0,1]; const ok = p[0]/p[1]*100 >= TR[t].pass;
    return `<div class="dom" style="grid-template-columns:2.2em minmax(0,1fr) minmax(0,38%) 4em"><span class="n">${m.n}</span><span>${esc(m.t)}</span><span class="bar"><i style="width:${p[0]/p[1]*100}%;background:${ok?'var(--ok)':'var(--pink)'}"></i></span><span class="st">${p[0]} / ${p[1]}</span></div>`; }).join("");
   res.innerHTML = `<div class="card" style="margin-top:16px"><div class="score">${Math.round(r.score*100)}%</div>
    <p>${r.late?'<b>Submitted after the time limit, so this attempt scores zero.</b> ':''}${r.correct} of ${r.total} correct. Pass mark ${TR[t].pass}%. <b>${r.passed?'You passed.':'Not passed this time.'}</b></p>
    <h3>Score by domain</h3>${bars}<p class="note">Final test answers are not shown, to keep the test fair for everyone.</p>
    ${r.passed?`<h3>Claim your certificate</h3><p class="mut">Type your full name exactly as it should appear. It cannot be changed later.</p><div class="row"><input type="text" id="nm" autocomplete="name" maxlength="80" placeholder="Full name"><button id="claim">Issue certificate</button></div><p class="err" id="cerr"></p>`:`<p>Study the domains marked in pink, then take a fresh test.</p><button id="again" class="ghost">Take a new test</button>`}</div>`;
   if (r.passed) res.querySelector("#claim").onclick = async () => {
    const nm = res.querySelector("#nm").value.trim(); if (nm.length < 2) { res.querySelector("#nm").focus(); return; }
    try { const c = await rpc("academy_issue_certificate", {p_attempt:s.attempt, p_name:nm}); await refresh(); location.hash = "certificate=" + c.id; }
    catch(e){ res.querySelector("#cerr").textContent = errText(e); }
   };
   else res.querySelector("#again").onclick = () => runTest(root, kind, t, n);
  }
  res.scrollIntoView({behavior:"smooth", block:"start"});
 };
}

function examView(t){
 const tn = TR[t].slug, d = doneCount(t);
 const head = `<h1>${TR[t].name} final test</h1>`;
 if (!session) return `<section class="band"><div class="in">${head}${needSignIn("take the final test")}</div></section>`;
 if (d < 6) return `<section class="band"><div class="in">${head}<p class="mut">Pass all six domain quizzes in the ${TR[t].name} track to unlock this test. You have passed ${d} of 6.</p>
  ${C.map(m=>`<a class="dom" href="#module-${m.n}-${tn}"><span class="n">${m.n}</span><span class="t">${esc(m.t)}</span><span></span><span class="st">${passed(m.n,t)?'<span style="color:var(--ok)">passed</span>':'to do'}</span></a>`).join("")}</div></section>`;
 return `<section class="band"><div class="in">${head}
  <p class="mut">${TR[t].examN} questions drawn across the six domains by exam weight. You have ${TR[t].min} minutes, and the pass mark is ${TR[t].pass}%. Answer every question, then submit. You can take this test up to 3 times a day.</p>
  <div id="ex"><button id="startx">Start the test now</button></div></div></section>`;
}

function certCard(c){
 const t = c.track, d = new Date(c.issued_at).toLocaleDateString(undefined,{year:"numeric",month:"long",day:"numeric"});
 const link = location.origin + location.pathname + "#verify=" + encodeURIComponent(c.id);
 return `<div class="cert"><p style="margin:0;font-weight:600">AI security academy</p><h2>Certificate of completion</h2><p>This certifies that</p><div class="nm">${esc(c.full_name)}</div>
  <p>has completed the <b>${TR[t].name} track in AI Security</b>, covering six domains: AI concepts and fundamentals; governance, ethics, risk and compliance; data, privacy and model security; secure architecture and identity; operations and incident response; and threats, testing and lifecycle.</p>
  <div class="meta"><div><b>Date</b>${esc(d)}</div><div><b>Final test score</b>${esc(c.score)}%</div><div><b>Certificate ID</b>${esc(c.id)}</div></div>
  <p style="font-size:13px;color:#4a6585;margin-top:28px">Verify at ${esc(link)}<br>Issued by an independent, free course. Not an ISC2 certification.</p></div>`;
}
function certView(id){
 const c = status.certs.find(x => x.id === id);
 if (!c) return verifyView(id);
 return `<section class="band"><div class="in">${certCard(c)}
  <div class="row" style="justify-content:center"><button id="cp" data-id="${esc(c.id)}">Copy verification link</button><button class="ghost" onclick="window.print()">Print or save as PDF</button><a class="btn ghost" href="#home">Back to the course</a></div><p class="note" id="cpm" style="text-align:center"></p></div></section>`;
}
function verifyView(id){
 return `<section class="band"><div class="in"><h1>Verify a certificate</h1><p class="mut">Enter the certificate ID printed on the certificate, for example AISA-F-1A2B-3C4D-5E6F.</p>
  <form id="vf" class="row"><input type="text" id="vid" value="${esc(id||"")}" placeholder="Certificate ID" aria-label="Certificate ID" maxlength="40"><button>Check</button></form><div id="vr" style="margin-top:20px"></div></div></section>`;
}
async function doVerify(id){
 const out = document.getElementById("vr"); if (!id) return;
 out.innerHTML = `<p class="mut">Checking…</p>`;
 try {
  const c = await rpc("academy_verify", {p_id:id});
  if (!c) { out.innerHTML = `<div class="card"><p class="err">No certificate with this ID exists.</p><p class="note">Check the ID for typos. A certificate that cannot be found here was not issued by this course.</p></div>`; return; }
  const d = new Date(c.issued_at).toLocaleDateString(undefined,{year:"numeric",month:"long",day:"numeric"});
  out.innerHTML = c.revoked ? `<div class="card"><p class="err">This certificate was revoked and is no longer valid.</p></div>`
   : `<div class="card"><p class="okmsg">Valid certificate</p><p><b>${esc(c.full_name)}</b> completed the <b>${esc(TR[c.track]?.name)}</b> track on ${esc(d)} with a final test score of ${esc(c.score)}%.</p><p class="note">Certificate ID ${esc(c.id)}</p></div>`;
 } catch(e){ out.innerHTML = `<p class="err">${esc(errText(e))}</p>`; }
}

function accountView(){
 if (recovering) return `<section class="band"><div class="in auth"><h1>Choose a new password</h1><form id="np"><label for="np1">New password</label><input type="password" id="np1" autocomplete="new-password" minlength="8" required><p><button>Save password</button></p><p id="am" class="err"></p></form></div></section>`;
 if (session) {
  const certs = status.certs.map(c => `<a class="dom" href="#certificate=${esc(c.id)}"><span class="n">${c.track==='f'?'F':'P'}</span><span class="t">${esc(TR[c.track].name)} certificate · ${esc(c.id)}</span><span></span><span class="st">${esc(c.score)}%</span></a>`).join("");
  return `<section class="band"><div class="in"><h1>My account</h1><p class="mut">Signed in as ${esc(session.user.email)}</p>
   <div class="tracks"><div class="card"><h3>Foundations</h3><p>${doneCount('f')} of 6 domain quizzes passed</p></div><div class="card"><h3>Practitioner</h3><p>${doneCount('p')} of 6 domain quizzes passed</p></div></div>
   <h2 style="margin-top:32px">Certificates</h2>${certs || '<p class="mut">None yet.</p>'}
   <p style="margin-top:24px"><button class="ghost" id="out">Sign out</button></p></div></section>`;
 }
 return `<section class="band"><div class="in auth"><h1>Sign in or create an account</h1><p class="mut">Free. Your progress and certificates are saved to your account.</p>
  <form id="af"><label for="em">Email</label><input type="email" id="em" autocomplete="email" required>
  <label for="pw">Password (at least 8 characters)</label><input type="password" id="pw" autocomplete="current-password" minlength="8" required>
  <div class="row" style="margin-top:16px"><button type="submit" data-m="in">Sign in</button><button type="submit" class="ghost" data-m="up">Create account</button></div>
  <p><a href="#" id="forgot">Forgot your password?</a></p><p id="am" role="status"></p></form></div></section>`;
}
function bindAccount(){
 const f = document.getElementById("af"), am = document.getElementById("am");
 const say = (t, ok) => { am.textContent = t; am.className = ok ? "okmsg" : "err"; };
 if (f) {
  let mode = "in"; f.querySelectorAll("button[data-m]").forEach(b => b.onclick = () => mode = b.dataset.m);
  f.onsubmit = async e => { e.preventDefault();
   const email = f.em.value.trim(), password = f.pw.value; say("Please wait…", true);
   const redirect = location.origin + location.pathname;
   const { data, error } = mode === "up"
    ? await sb.auth.signUp({ email, password, options:{ emailRedirectTo: redirect } })
    : await sb.auth.signInWithPassword({ email, password });
   if (error) return say(errText(error));
   if (mode === "up" && !data.session) return say("Check your email and click the link to confirm your account, then sign in.", true);
  };
  document.getElementById("forgot").onclick = async e => { e.preventDefault();
   const email = f.em.value.trim(); if (!email) return say("Type your email above first.");
   const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
   say(error ? errText(error) : "If that email has an account, a reset link is on its way.", !error);
  };
 }
 const np = document.getElementById("np");
 if (np) np.onsubmit = async e => { e.preventDefault();
  const { error } = await sb.auth.updateUser({ password: np.np1.value });
  if (error) return say(errText(error)); recovering = false; location.hash = "home"; route();
 };
 const out = document.getElementById("out"); if (out) out.onclick = async () => { await sb.auth.signOut(); location.hash = "home"; };
}

function route(){
 clearInterval(timerId);
 const h = decodeURIComponent(location.hash.slice(1)) || "home"; let m;
 if (!sb) { app.innerHTML = `<section class="band"><div class="in"><h1>Coming soon</h1><p class="mut">The course server is not connected yet.</p></div></section>`; return; }
 if ((m = h.match(/^module-(\d)-(foundations|practitioner)$/))) {
  const t = m[2][0]; app.innerHTML = moduleView(m[1], t);
  const b = document.getElementById("startq"); if (b) b.onclick = () => runTest(document.getElementById("qz"), "quiz", t, m[1]);
 } else if ((m = h.match(/^exam-(foundations|practitioner)$/))) {
  const t = m[1][0]; app.innerHTML = examView(t);
  const b = document.getElementById("startx"); if (b) b.onclick = () => runTest(document.getElementById("ex"), "exam", t);
 } else if ((m = h.match(/^certificate=(.+)$/))) {
  app.innerHTML = certView(m[1]);
  const b = document.getElementById("cp"); if (b) b.onclick = async () => { const link = location.origin + location.pathname + "#verify=" + encodeURIComponent(b.dataset.id);
   try { await navigator.clipboard.writeText(link); document.getElementById("cpm").textContent = "Copied: " + link; } catch(e){ document.getElementById("cpm").textContent = link; } };
  if (!status.certs.find(x => x.id === m[1])) doVerify(m[1]);
 } else if ((m = h.match(/^verify(?:=(.*))?$/))) {
  app.innerHTML = verifyView(m[1]);
  document.getElementById("vf").onsubmit = e => { e.preventDefault(); const v = document.getElementById("vid").value.trim(); if (v) location.hash = "verify=" + encodeURIComponent(v); };
  if (m[1]) doVerify(m[1]);
 } else if (h === "account") { app.innerHTML = accountView(); bindAccount(); }
 else { app.innerHTML = home(); applyFilter(); if (h === "catalog") document.getElementById("catalog").scrollIntoView(); }
 if (h !== "catalog") window.scrollTo(0,0);
}
app.addEventListener("click", e => { const f = e.target.closest("[data-f]"); if (f) { filt = f.dataset.f; applyFilter(); return; } const g = e.target.closest("[data-go]"); if (g) location.hash = g.dataset.go; });
window.addEventListener("hashchange", route);

if (sb) {
 sb.auth.onAuthStateChange(async (event, s) => {
  session = s;
  if (event === "PASSWORD_RECOVERY") { recovering = true; location.hash = "account"; }
  setTimeout(async () => { await refresh(); nav(); if (event === "SIGNED_IN" && location.hash === "#account" && !recovering) location.hash = "home"; else route(); }, 0);
 });
} else route();
}
