{
const HERO = () => `<svg viewBox="0 0 640 420" role="img" aria-label="${esc(T("art_label"))}" style="width:100%;height:auto">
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
  <text x="72" y="185">${esc(T("art_data"))}</text><text x="300" y="195">${esc(T("art_model"))}</text><text x="540" y="125">${esc(T("art_agent"))}</text><text x="330" y="265">${esc(T("art_tools"))}</text><text x="87" y="265">${esc(T("art_money"))}</text><text x="87" y="283" font-weight="400" font-size="13">${esc(T("art_records"))}</text>
 </g>
 <g fill="#ff5c8a" font-size="14" font-weight="700" text-anchor="middle">
  <text x="175" y="105">${esc(T("art_poison"))}</text><text x="420" y="105">${esc(T("art_theft"))}</text><text x="560" y="205" text-anchor="start">${esc(T("art_inject"))}</text><text x="455" y="250">${esc(T("art_tokens"))}</text><text x="205" y="250">${esc(T("art_datatheft"))}</text>
 </g>
 <g fill="#ff5c8a"><circle cx="175" cy="120" r="6" class="pulse"/><circle cx="420" cy="120" r="6" class="pulse"/><circle cx="540" cy="195" r="6" class="pulse"/><circle cx="455" cy="260" r="6" class="pulse"/><circle cx="205" cy="260" r="6" class="pulse"/></g>
 <text x="24" y="360" fill="#b9cde3" font-size="15">${esc(T("art_l1"))}</text>
 <text x="24" y="384" fill="#b9cde3" font-size="15">${esc(T("art_l2"))}</text>
</svg>`;

// ---------- Language ----------
const LANGS = window.ACADEMY_LANGS || ["en"];          // languages offered in the switch (set in config.js)
const pickLang = () => { let l; try { l = localStorage.getItem("aisa.lang"); } catch(e) {}
 if (!l) l = (navigator.language || "en").slice(0,2).toLowerCase();
 return LANGS.includes(l) ? l : "en"; };
let LANG = pickLang();
const T = (k, v) => { const s = (window.I18N[LANG] && window.I18N[LANG][k]) ?? window.I18N.en[k] ?? k;
 return v ? s.replace(/\{(\w+)\}/g, (_, x) => v[x] ?? "") : s; };
const loadScript = src => new Promise(ok => { const s = document.createElement("script"); s.src = src; s.onload = s.onerror = () => ok(); document.head.appendChild(s); });
async function loadLang(l){
 if (l !== "en") {
  if (!window.I18N[l]) await loadScript(`i18n/${l}.js`);
  if (!(window.COURSE_I18N || {})[l]) await loadScript(`lessons.${l}.js`);
 }
 LANG = window.I18N[l] ? l : "en";
 document.documentElement.lang = T("_locale");
 try { localStorage.setItem("aisa.lang", LANG); } catch(e) {}
}
// Course text in the current language, falling back to English piece by piece.
const course = () => { const tr = (window.COURSE_I18N || {})[LANG] || [];
 return window.COURSE.map((m, i) => { const x = tr[i] || {};
  return { ...m, t: x.t || m.t, sum: x.sum || m.sum, o: x.o || m.o, f: x.f || m.f, p: x.p || m.p, cs: x.cs || m.cs,
   _tf: !!x.f, _tp: !!x.p, _tc: !!x.cs }; }); };
let C = window.COURSE;

const CFG = window.ACADEMY_CONFIG || {};
const TR = {
 f:{slug:"foundations", quizN:5, examN:20, pass:70, min:45},
 p:{slug:"practitioner", quizN:6, examN:40, pass:75, min:90}
};
const tname = t => T(t + "_name");
const app = document.getElementById("app");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const sb = (window.supabase && CFG.url && !CFG.url.startsWith("SUPABASE")) ? window.supabase.createClient(CFG.url, CFG.key) : null;
let session = null, status = {quiz:{}, certs:[]}, timerId = null, recovering = false;
const fmtDate = s => new Date(s).toLocaleDateString(T("_locale"), {year:"numeric",month:"long",day:"numeric"});

const passed = (n, t) => (status.quiz[n + t] || 0) >= 0.8;
const doneCount = t => C.filter(m => passed(m.n, t)).length;
const certOf = t => [...status.certs].reverse().find(c => c.track === t && !c.revoked);
// Server messages are in English; show them in the current language when we know them.
const SERVER_ERR = {"Please sign in first.":"err_signin","Pass all six domain quizzes in this track first.":"err_quizzes_first",
 "You can take this final test 3 times a day. Please come back tomorrow.":"err_daily","Too many attempts in the last hour. Please try again later.":"err_hourly",
 "This attempt was already submitted.":"err_submitted","Enter your full name (2 to 80 characters).":"err_name"};
const errText = e => { const m = e && (e.message || e.error_description); return m ? (SERVER_ERR[m] ? T(SERVER_ERR[m]) : m) : T("err_generic"); };

async function rpc(name, args){
 if (!sb) throw new Error(T("err_offline"));
 const { data, error } = await sb.rpc(name, args || {});
 if (error) throw error;
 return data;
}
async function refresh(){
 if (!session) { status = {quiz:{}, certs:[]}; return; }
 try { status = await rpc("academy_status"); } catch(e) { console.warn(e); }
}
function chrome(){
 document.querySelectorAll("[data-i18n]").forEach(el => el.textContent = T(el.dataset.i18n));
 document.getElementById("acct").textContent = session ? T("nav_account") : T("nav_signin");
 const sel = document.getElementById("lang");
 sel.hidden = LANGS.length < 2;
 sel.setAttribute("aria-label", T("lang_label"));
 sel.innerHTML = LANGS.map(l => `<option value="${l}" ${l===LANG?"selected":""}>${esc((window.I18N[l]||{})._name || l.toUpperCase())}</option>`).join("");
}
function needSignIn(what){
 return `<div class="card"><p>${esc(T("need_signin",{what:T(what)}))}</p><a class="btn" href="#account">${esc(T("need_signin_btn"))}</a></div>`;
}
const untranslated = flag => (LANG !== "en" && !flag) ? `<p class="note">${esc(T("translation_note"))}</p>` : "";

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
  return `<a class="course" href="#module-${m.n}-${TR[t].slug}" data-t="${t}"><div class="thumb" style="background:${GRAD[m.n-1]}"><span>${esc(T("domain_n",{n:m.n}))}</span>${ICON[m.n-1]}</div>
  <div class="body"><div><span class="pill ${t}">${esc(tname(t))}</span>${done?`<span class="pill done">${esc(T("passed_pill"))}</span>`:''}</div><h3>${esc(m.t)}</h3><p>${esc(m.sum)}</p>
  <div class="meta"><span>${esc(T("card_lessons",{n:(t==='f'?m.f:m.p).length}))}</span><span>${esc(T("card_time",{m:t==='f'?30:60}))}</span></div></div></a>`; };
 const cards = [].concat(...C.map(m => ["f","p"].map(t => card(m,t)))).join("");
 const plan = t => { const c = certOf(t), d = doneCount(t);
  return `<div class="card plan"><div class="art" style="background:${t==='f'?GRAD[0]:GRAD[5]}">${ic(t==='f'?'<path d="M24 6 40 12v12c0 9-7 15-16 18C15 39 8 33 8 24V12z"/><path d="M17 24l5 5 9-10"/>':'<path d="M24 6 40 12v12c0 9-7 15-16 18C15 39 8 33 8 24V12z"/><path d="M18 22h12M18 28h12M24 16v18"/>')}</div>
  <div><span class="pill ${t}">${esc(T("plan_tag"))}</span><h3 style="margin-top:8px">${esc(T("plan_cert",{track:tname(t)}))}</h3><p class="mut" style="margin:0 0 8px">${esc(T(t+"_who"))}</p>
  <div class="prog" aria-label="${esc(T("progress_aria",{d}))}">${C.map(m=>`<span class="${passed(m.n,t)?'done':''}"></span>`).join("")}</div>
  <p class="note" style="margin:0 0 12px">${esc(T("plan_meta",{n:TR[t].examN,pass:TR[t].pass}))}${session?esc(T("plan_done",{d})):''}</p>
  <div class="row"><a class="btn" href="#module-${nextMod(t)}-${TR[t].slug}">${esc(T(d?'cont':'start'))}</a><a class="btn ghost" href="${c?`#certificate=${esc(c.id)}`:`#exam-${TR[t].slug}`}">${esc(T(c?'view_cert':'final_test'))}</a></div></div></div>`; };
 return `<section class="band heroband"><div class="in hero"><div><h1>${esc(T("hero_title"))}</h1>
  <p class="mut">${esc(T("hero_text"))}</p>
  <div class="row"><a class="btn" href="#module-1-foundations">${esc(T("hero_start"))}</a><a class="btn ghost" href="#catalog">${esc(T("hero_browse"))}</a></div>
  <div class="kpis"><div><b>2</b>${esc(T("kpi_plans"))}</div><div><b>12</b>${esc(T("kpi_courses"))}</div><div><b>114</b>${esc(T("kpi_q"))}</div><div><b>${esc(T("kpi_free"))}</b>${esc(T("kpi_always"))}</div></div></div>${HERO()}</div></section>
 <section class="band"><div class="in"><h2>${esc(T("plans_h"))}</h2><p class="mut">${esc(T("plans_sub"))}</p><div class="tracks">${plan("f")}${plan("p")}</div></div></section>
 <section class="band" id="catalog" style="padding-top:0"><div class="in"><h2>${esc(T("catalog_h"))}</h2><p class="mut">${esc(T("catalog_sub"))}</p>
  <div class="filters" role="group" aria-label="${esc(T("filter_aria"))}"><button data-f="all" aria-pressed="${filt==='all'}">${esc(T("filter_all"))}</button><button data-f="f" aria-pressed="${filt==='f'}">${esc(tname("f"))}</button><button data-f="p" aria-pressed="${filt==='p'}">${esc(tname("p"))}</button></div>
  <div class="grid" id="grid">${cards}</div></div></section>
 <section class="band" style="background:#fff;border-top:1px solid var(--line)"><div class="in"><h2>${esc(T("how_h"))}</h2>
  <div class="tracks"><div><h3>${esc(T("how1_h"))}</h3><p class="mut">${esc(T("how1"))}</p></div>
  <div><h3>${esc(T("how2_h"))}</h3><p class="mut">${esc(T("how2"))}</p></div>
  <div><h3>${esc(T("how3_h"))}</h3><p class="mut">${esc(T("how3"))}</p></div>
  <div><h3>${esc(T("weights_h"))}</h3>${C.map(m=>`<div class="dom" style="grid-template-columns:2em minmax(0,1fr) minmax(0,30%) 3em;padding:6px 0"><span class="n" style="font-size:18px">${m.n}</span><span style="font-size:14px">${esc(m.t)}</span><span class="bar"><i style="width:${m.w/19*100}%"></i></span><span class="st">${m.w}%</span></div>`).join("")}</div></div></div></section>`;
}
function applyFilter(){ document.querySelectorAll("#grid .course").forEach(c => c.hidden = filt !== "all" && c.dataset.t !== filt);
 document.querySelectorAll(".filters button").forEach(b => b.setAttribute("aria-pressed", b.dataset.f === filt)); }
function nextMod(t){ const m = C.find(m => !passed(m.n,t)); return m ? m.n : 1; }

function moduleView(n, t){
 const m = C.find(x => x.n == n); if (!m) return home();
 const tn = TR[t].slug, c = m.cs;
 const les = (t==='f'?m.f:m.p).map(([h,b]) => `<div class="lesson"><h3>${h}</h3>${b}</div>`).join("");
 const prev = C.find(x=>x.n==n-1), next = C.find(x=>x.n==+n+1);
 return `<section class="band modhead"><div class="in"><p class="mut"><a href="#catalog">${esc(T("nav_catalog"))}</a> · ${esc(T("mod_crumb",{n:m.n,w:m.w}))}</p>
  <div class="plan"><div class="art" style="background:${GRAD[m.n-1]}">${ICON[m.n-1]}</div><div><h1>${esc(m.t)}</h1><p class="mut">${esc(m.sum)}</p>
  <div class="tabs" role="group" aria-label="${esc(T("track_aria"))}"><button aria-pressed="${t==='f'}" data-go="#module-${n}-foundations">${esc(tname("f"))}</button><button aria-pressed="${t==='p'}" data-go="#module-${n}-practitioner">${esc(tname("p"))}</button></div>
  ${t==='p'?`<p class="mut" style="margin-bottom:6px">${esc(T("objectives"))}</p><ul class="obj">${m.o.map(o=>`<li>${esc(o)}</li>`).join("")}</ul>`:''}</div></div></div></section>
  <section class="band"><div class="in">
  ${untranslated(t==='f'?m._tf:m._tp)}${les}
  <div class="case"><h3>${esc(T("case_h",{h:c.h}))}</h3>${untranslated(m._tc)}<p><b>${esc(c.d)}.</b> ${esc(c.x)}</p><p><b>${esc(T("case_lesson"))}</b> ${esc(c.l)}</p><p style="font-size:14px">${esc(T("sources"))} ${c.s.map(([a,u])=>`<a href="${u}" rel="noopener">${esc(a)}</a>`).join(", ")}</p></div>
  <h2 id="quiz">${esc(T("quiz_h"))}</h2><p class="mut">${esc(T("quiz_sub",{n:TR[t].quizN}))}${status.quiz[n+t]!=null?esc(T("quiz_best",{p:Math.round(status.quiz[n+t]*100)})):''}</p>
  <div id="qz">${session?`<button id="startq">${esc(T("quiz_start"))}</button>`:needSignIn("what_quiz")}</div>
  <div class="row" style="margin-top:24px">${prev?`<a class="btn ghost" href="#module-${prev.n}-${tn}">${esc(T("prev_dom"))}</a>`:''}${next?`<a class="btn ghost" href="#module-${next.n}-${tn}">${esc(T("next_dom"))}</a>`:`<a class="btn" href="#exam-${tn}">${esc(T("go_final"))}</a>`}</div>
 </div></section>`;
}

function qHTML(qs){
 return qs.map((q,i)=>`<div class="q" data-i="${i}"><p>${i+1}. ${esc(q.q)}</p>${q.opts.map((o,j)=>`<label><input type="radio" name="a${i}" value="${j}"><span>${esc(o)}</span></label>`).join("")}<p class="why" hidden></p></div>`).join("");
}

async function runTest(root, kind, t, n){
 root.innerHTML = `<p class="mut">${esc(T("preparing"))}</p>`;
 let s;
 try { s = await rpc("academy_start", {p_kind:kind, p_track:t, p_domain: kind==="quiz" ? +n : null, p_lang: LANG}); }
 catch(e){ root.innerHTML = `<p class="err">${esc(errText(e))}</p>`; return; }
 const qs = s.questions;
 root.innerHTML = (s.minutes?`<p class="timer" id="tm" aria-live="off"></p>`:'') + qHTML(qs) + `<div class="row"><button id="sub">${esc(T(kind==="exam"?"submit_test":"check_answers"))}</button><span class="note" id="msg"></span></div><div id="res"></div>`;
 if (s.minutes){
  const end = Date.now() + s.minutes*60000, tm = root.querySelector("#tm");
  const tick = () => { const left = Math.max(0, end - Date.now()); tm.textContent = T("time_left",{t:`${Math.floor(left/60000)}:${String(Math.floor(left/1000)%60).padStart(2,"0")}`}); if (!left) clearInterval(timerId); };
  clearInterval(timerId); tick(); timerId = setInterval(tick, 1000);
 }
 const sub = root.querySelector("#sub"), msg = root.querySelector("#msg");
 sub.onclick = async () => {
  const picks = qs.map((q,i) => { const r = root.querySelector(`input[name="a${i}"]:checked`); return r ? +r.value : -1; });
  const left = picks.filter(p=>p<0).length;
  if (left) { msg.textContent = T("answer_all",{n:qs.length,left}); return; }
  sub.disabled = true; msg.textContent = T("marking");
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
    const w = box.querySelector(".why"); w.hidden = false; w.textContent = T(picks[i]===d.correct?"correct":"not_quite") + d.why; });
   res.innerHTML = `<div class="card" style="margin-top:16px"><div class="score">${r.correct} / ${r.total}</div><p>${esc(T(r.passed?'quiz_passed':'quiz_failed'))}</p><button id="again" class="ghost">${esc(T("try_new"))}</button></div>`;
   res.querySelector("#again").onclick = () => runTest(root, kind, t, n);
  } else {
   const bars = C.map(m => { const p = r.byDomain[m.n] || [0,1]; const ok = p[0]/p[1]*100 >= TR[t].pass;
    return `<div class="dom" style="grid-template-columns:2.2em minmax(0,1fr) minmax(0,38%) 4em"><span class="n">${m.n}</span><span>${esc(m.t)}</span><span class="bar"><i style="width:${p[0]/p[1]*100}%;background:${ok?'var(--ok)':'var(--pink)'}"></i></span><span class="st">${p[0]} / ${p[1]}</span></div>`; }).join("");
   res.innerHTML = `<div class="card" style="margin-top:16px"><div class="score">${Math.round(r.score*100)}%</div>
    <p>${r.late?`<b>${esc(T("late"))}</b> `:''}${esc(T("exam_score",{c:r.correct,n:r.total,pass:TR[t].pass}))} <b>${esc(T(r.passed?'you_passed':'not_passed'))}</b></p>
    <h3>${esc(T("by_domain"))}</h3>${bars}<p class="note">${esc(T("exam_hidden"))}</p>
    ${r.passed?`<h3>${esc(T("claim_h"))}</h3><p class="mut">${esc(T("claim_sub"))}</p><div class="row"><input type="text" id="nm" autocomplete="name" maxlength="80" placeholder="${esc(T("full_name"))}" aria-label="${esc(T("full_name"))}"><button id="claim">${esc(T("issue"))}</button></div><p class="err" id="cerr"></p>`:`<p>${esc(T("study_pink"))}</p><button id="again" class="ghost">${esc(T("new_test"))}</button>`}</div>`;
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
 const head = `<h1>${esc(T("exam_h",{track:tname(t)}))}</h1>`;
 if (!session) return `<section class="band"><div class="in">${head}${needSignIn("what_exam")}</div></section>`;
 if (d < 6) return `<section class="band"><div class="in">${head}<p class="mut">${esc(T("exam_locked",{track:tname(t),d}))}</p>
  ${C.map(m=>`<a class="dom" href="#module-${m.n}-${tn}"><span class="n">${m.n}</span><span class="t">${esc(m.t)}</span><span></span><span class="st">${passed(m.n,t)?`<span style="color:var(--ok)">${esc(T("st_passed"))}</span>`:esc(T("st_todo"))}</span></a>`).join("")}</div></section>`;
 return `<section class="band"><div class="in">${head}
  <p class="mut">${esc(T("exam_info",{n:TR[t].examN,min:TR[t].min,pass:TR[t].pass}))}</p>
  <div id="ex"><button id="startx">${esc(T("exam_start"))}</button></div></div></section>`;
}

function certCard(c){
 const t = c.track, link = location.origin + location.pathname + "#verify=" + encodeURIComponent(c.id);
 return `<div class="cert"><p style="margin:0;font-weight:700;font-size:20px;display:inline-flex;align-items:center;gap:10px"><svg width="40" height="40" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4 56 12v18c0 15-10 25-24 30C18 55 8 45 8 30V12z" fill="#0a2540"/><path d="M21 23 43 23 32 41z" fill="none" stroke="#fff" stroke-width="3.5" stroke-linejoin="round"/><circle cx="21" cy="23" r="5" fill="#fff"/><circle cx="43" cy="23" r="5" fill="#fff"/><circle cx="32" cy="41" r="5.5" fill="#ff5c8a"/></svg><span>AI security <span style="font-weight:400;color:#0b6bcb">academy</span></span></p><h2>${esc(T("cert_title"))}</h2><p>${esc(T("cert_certifies"))}</p><div class="nm">${esc(c.full_name)}</div>
  <p>${T("cert_body",{track:esc(tname(t))})}</p>
  <div class="meta"><div><b>${esc(T("cert_date"))}</b>${esc(fmtDate(c.issued_at))}</div><div><b>${esc(T("cert_score"))}</b>${esc(c.score)}%</div><div><b>${esc(T("cert_id"))}</b>${esc(c.id)}</div></div>
  <p style="font-size:13px;color:#4a6585;margin-top:28px">${esc(T("cert_verify_at",{link}))}<br>${esc(T("cert_disclaimer"))}</p></div>`;
}
function certView(id){
 const c = status.certs.find(x => x.id === id);
 if (!c) return verifyView(id);
 return `<section class="band"><div class="in">${certCard(c)}
  <div class="row" style="justify-content:center"><button id="cp" data-id="${esc(c.id)}">${esc(T("copy_link"))}</button><button class="ghost" id="pr">${esc(T("print"))}</button><a class="btn ghost" href="#home">${esc(T("back"))}</a></div><p class="note" id="cpm" style="text-align:center"></p></div></section>`;
}
function verifyView(id){
 return `<section class="band"><div class="in"><h1>${esc(T("verify_h"))}</h1><p class="mut">${esc(T("verify_sub"))}</p>
  <form id="vf" class="row"><input type="text" id="vid" value="${esc(id||"")}" placeholder="${esc(T("verify_ph"))}" aria-label="${esc(T("verify_ph"))}" maxlength="40"><button>${esc(T("check"))}</button></form><div id="vr" style="margin-top:20px"></div></div></section>`;
}
async function doVerify(id){
 const out = document.getElementById("vr"); if (!id) return;
 out.innerHTML = `<p class="mut">${esc(T("checking"))}</p>`;
 try {
  const c = await rpc("academy_verify", {p_id:id});
  if (!c) { out.innerHTML = `<div class="card"><p class="err">${esc(T("v_none"))}</p><p class="note">${esc(T("v_none_note"))}</p></div>`; return; }
  out.innerHTML = c.revoked ? `<div class="card"><p class="err">${esc(T("v_revoked"))}</p></div>`
   : `<div class="card"><p class="okmsg">${esc(T("v_valid"))}</p><p>${T("v_line",{name:esc(c.full_name),track:esc(tname(c.track)),date:esc(fmtDate(c.issued_at)),score:esc(c.score)})}</p><p class="note">${esc(T("cert_id"))} ${esc(c.id)}</p></div>`;
 } catch(e){ out.innerHTML = `<p class="err">${esc(errText(e))}</p>`; }
}

function accountView(){
 if (recovering) return `<section class="band"><div class="in auth"><h1>${esc(T("pw_new_h"))}</h1><form id="np"><label for="np1">${esc(T("pw_new"))}</label><input type="password" id="np1" autocomplete="new-password" minlength="8" required><p><button>${esc(T("pw_save"))}</button></p><p id="am" class="err"></p></form></div></section>`;
 if (session) {
  const certs = status.certs.map(c => `<a class="dom" href="#certificate=${esc(c.id)}"><span class="n">${c.track==='f'?'F':'P'}</span><span class="t">${esc(T("cert_row",{track:tname(c.track),id:c.id}))}</span><span></span><span class="st">${esc(c.score)}%</span></a>`).join("");
  return `<section class="band"><div class="in"><h1>${esc(T("acct_h"))}</h1><p class="mut">${esc(T("signed_as",{email:session.user.email}))}</p>
   <div class="tracks"><div class="card"><h3>${esc(tname("f"))}</h3><p>${esc(T("acct_progress",{d:doneCount('f')}))}</p></div><div class="card"><h3>${esc(tname("p"))}</h3><p>${esc(T("acct_progress",{d:doneCount('p')}))}</p></div></div>
   <h2 style="margin-top:32px">${esc(T("certs_h"))}</h2>${certs || `<p class="mut">${esc(T("none_yet"))}</p>`}
   <p style="margin-top:24px"><button class="ghost" id="out">${esc(T("sign_out"))}</button></p></div></section>`;
 }
 return `<section class="band"><div class="in auth"><h1>${esc(T("auth_h"))}</h1><p class="mut">${esc(T("auth_sub"))}</p>
  <form id="af"><label for="em">${esc(T("email"))}</label><input type="email" id="em" autocomplete="email" required>
  <label for="pw">${esc(T("password"))}</label><input type="password" id="pw" autocomplete="current-password" minlength="8" required>
  <div class="row" style="margin-top:16px"><button type="submit" data-m="in">${esc(T("sign_in"))}</button><button type="submit" class="ghost" data-m="up">${esc(T("create"))}</button></div>
  <p><a href="#" id="forgot">${esc(T("forgot"))}</a></p><p id="am" role="status"></p></form></div></section>`;
}
function bindAccount(){
 const f = document.getElementById("af"), am = document.getElementById("am");
 const say = (t, ok) => { am.textContent = t; am.className = ok ? "okmsg" : "err"; };
 if (f) {
  let mode = "in"; f.querySelectorAll("button[data-m]").forEach(b => b.onclick = () => mode = b.dataset.m);
  f.onsubmit = async e => { e.preventDefault();
   const email = f.em.value.trim(), password = f.pw.value; say(T("wait"), true);
   const redirect = location.origin + location.pathname;
   const { data, error } = mode === "up"
    ? await sb.auth.signUp({ email, password, options:{ emailRedirectTo: redirect } })
    : await sb.auth.signInWithPassword({ email, password });
   if (error) return say(errText(error));
   if (mode === "up" && !data.session) return say(T("check_email"), true);
  };
  document.getElementById("forgot").onclick = async e => { e.preventDefault();
   const email = f.em.value.trim(); if (!email) return say(T("type_email"));
   const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
   say(error ? errText(error) : T("reset_sent"), !error);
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
 C = course(); chrome();
 const h = decodeURIComponent(location.hash.slice(1)) || "home"; let m;
 if (!sb) { app.innerHTML = `<section class="band"><div class="in"><h1>${esc(T("soon_h"))}</h1><p class="mut">${esc(T("err_offline"))}</p></div></section>`; return; }
 if ((m = h.match(/^module-(\d)-(foundations|practitioner)$/))) {
  const t = m[2][0]; app.innerHTML = moduleView(m[1], t);
  const b = document.getElementById("startq"); if (b) b.onclick = () => runTest(document.getElementById("qz"), "quiz", t, m[1]);
 } else if ((m = h.match(/^exam-(foundations|practitioner)$/))) {
  const t = m[1][0]; app.innerHTML = examView(t);
  const b = document.getElementById("startx"); if (b) b.onclick = () => runTest(document.getElementById("ex"), "exam", t);
 } else if ((m = h.match(/^certificate=(.+)$/))) {
  app.innerHTML = certView(m[1]);
  const pr = document.getElementById("pr"); if (pr) pr.onclick = () => window.print();
  const b = document.getElementById("cp"); if (b) b.onclick = async () => { const link = location.origin + location.pathname + "#verify=" + encodeURIComponent(b.dataset.id);
   try { await navigator.clipboard.writeText(link); document.getElementById("cpm").textContent = T("copied",{link}); } catch(e){ document.getElementById("cpm").textContent = link; } };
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
document.getElementById("brand").addEventListener("click", () => { if (location.hash === "#home" || !location.hash) { route(); scrollTo(0, 0); } });
document.getElementById("lang").addEventListener("change", async e => { await loadLang(e.target.value); route(); });

(async () => {
 await loadLang(LANG);
 if (sb) {
  sb.auth.onAuthStateChange(async (event, s) => {
   session = s;
   if (event === "PASSWORD_RECOVERY") { recovering = true; location.hash = "account"; }
   setTimeout(async () => { await refresh(); if (event === "SIGNED_IN" && location.hash === "#account" && !recovering) location.hash = "home"; else route(); }, 0);
  });
 } else route();
})();
}
