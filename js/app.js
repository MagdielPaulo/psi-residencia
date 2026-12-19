"use strict";
/* ------------------------------------------------------------ utilities */
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const LS_KEY = "psires.v1";
const DAY = 864e5;
const today = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0"); };
function shuffle(a){ a = a.slice(); for (let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }
function rich(t){ // tiny formatter: paragraphs, **bold**, *italic*
  return esc(t).split(/\n{2,}/).map(p => "<p>" + p.replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/(^|[\s(])\*(.+?)\*(?=[\s).,;:]|$)/g,"$1<i>$2</i>").replace(/\n/g,"<br>") + "</p>").join("");
}

/* ------------------------------------------------------------ inkblot (Rorschach) generator */
function rng(seed){ let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function drawBlot(cv, seed, color, g = 1){
  const ctx = cv.getContext("2d"), W = cv.width, H = cv.height, r = rng(seed * 9301 + 49297);
  ctx.clearRect(0,0,W,H);
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  if (color && color.startsWith("var(")) color = css(color.slice(4, -1));
  ctx.fillStyle = color || css("--blot") || "#2a2347";
  const blobs = 7 + Math.floor(r()*6);
  ctx.save(); ctx.beginPath();
  for (let i=0;i<blobs;i++){
    const x = W*0.5 - r()*W*0.36, y = H*(0.18 + r()*0.64), rad = Math.min(W,H)*(0.05 + r()*0.16) * g;
    ctx.moveTo(x+rad,y); ctx.ellipse(x,y,rad*(0.8+r()*0.6),rad,r()*3,0,Math.PI*2);
    // drips
    if (r() > .6){ const dx = x - rad*0.6*r(), dy = y + rad*(1+r()); ctx.moveTo(dx+rad*.3,dy); ctx.arc(dx,dy,rad*.28,0,Math.PI*2); }
  }
  ctx.fill(); ctx.restore();
  // mirror left half onto right half
  ctx.save(); ctx.translate(W,0); ctx.scale(-1,1); ctx.drawImage(cv,0,0,W/2+1,H,0,0,W/2+1,H); ctx.restore();
}
/* tinta que se espalha no papel: o borrão cresce do centro em ~0,6 s */
function inkBlot(cv, seed, color){
  if (!motionOK()) return drawBlot(cv, seed, color);
  const t0 = performance.now(), D = 640;
  const step = now => { const p = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - p, 3); drawBlot(cv, seed, color, .12 + .88 * e); if (p < 1 && cv.isConnected) requestAnimationFrame(step); };
  drawBlot(cv, seed, color, .12); requestAnimationFrame(step);
}
function paintBlots(root = document){
  root.querySelectorAll("canvas.blotc").forEach(c => {
    const live = c.classList.contains("ink") && (!c.closest("main") || c.closest("main.enter, main.reveal"));
    (live ? inkBlot : drawBlot)(c, +c.dataset.seed || 1, c.dataset.color);
  });
}
/* comemoração para momentos raros (meta do dia, nível novo, conquista, simulado bom): corações e borrões */
function burst(){
  if (!motionOK()) return;
  const cv = document.createElement("canvas"), W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
  cv.className = "burst"; cv.setAttribute("aria-hidden", "true"); cv.width = W * dpr; cv.height = H * dpr;
  document.body.appendChild(cv);
  const ctx = cv.getContext("2d"); ctx.scale(dpr, dpr);
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const cols = ["--accent", "--love", "--warn", "--c2", "--c4"].map(css);
  const tr = $(".toast") ? $(".toast").getBoundingClientRect() : null;
  const x0 = tr ? tr.left + tr.width / 2 : W / 2, y0 = tr ? tr.top + 6 : H - Math.min(170, H * .24);
  const P = Array.from({ length: 46 }, (_, i) => { const a = -Math.PI / 2 + (Math.random() - .5) * 2.1, v = 7 + Math.random() * 8; return { x: x0, y: y0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 3 + Math.random() * 4, c: cols[i % cols.length], heart: i % 4 === 0, rot: Math.random() * 6, vr: (Math.random() - .5) * .25 }; });
  const heart = s => { ctx.beginPath(); ctx.moveTo(0, s * .35); ctx.bezierCurveTo(-s * 1.1, -s * .35, -s * .45, -s * 1.15, 0, -s * .45); ctx.bezierCurveTo(s * .45, -s * 1.15, s * 1.1, -s * .35, 0, s * .35); ctx.fill(); };
  let t0 = performance.now(), last = t0;
  const frame = now => {
    const k = Math.min(3, (now - last) / 16.7), t = (now - t0) / 1000; last = now;
    ctx.clearRect(0, 0, W, H); ctx.globalAlpha = Math.max(0, Math.min(1, (1.5 - t) / .5));
    P.forEach(p => { p.vy += .34 * k; p.vx *= Math.pow(.985, k); p.x += p.vx * k; p.y += p.vy * k; p.rot += p.vr * k;
      ctx.fillStyle = p.c; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.heart) heart(p.r * 1.5); else { ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * .62, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore(); });
    if (t < 1.5) requestAnimationFrame(frame); else cv.remove();
  };
  requestAnimationFrame(frame);
}

/* ------------------------------------------------------------ data */
let DATA = null, Q = {}, EXAMS = {}, BLOCKS = {}, TOPICS = {};
const TOPIC_NAMES = {
  "sus-leg":"Legislação do SUS","sus-pol":"Políticas e redes do SUS","epi":"Epidemiologia e vigilância","etica":"Ética e documentos (CFP)",
  "hosp":"Psicologia hospitalar e da saúde","palia":"Morte, luto e cuidados paliativos","smental":"Saúde mental e RAPS","psicopat":"Psicopatologia e diagnóstico",
  "psican":"Psicanálise","teorias":"Abordagens e técnicas clínicas","desenv":"Desenvolvimento humano","aval":"Avaliação psicológica",
  "social":"Psicologia social, grupos e comunidade","org":"Psicologia organizacional e do trabalho","basic":"Fundamentos e história da Psicologia",
  "infancia":"Infância, adolescência e família","neuro":"Neuropsicologia","multi":"Equipe e interdisciplinaridade","outros":"Outros temas"
};
const CAUSES = [["conteudo","Não sabia o conteúdo"],["comando","Li errado o comando (INCORRETA/EXCETO)"],["confundi","Confundi conceitos/autores"],["pegadinha","Caí numa pegadinha"],["atencao","Falta de atenção"],["chute","Chutei"]];

/* ------------------------------------------------------------ state + persistence */
const PREF_DEF = { theme:"auto", read:"inter", ui:"inter", fs:1, lh:"normal", measure:"normal", contrast:false, motion:"auto", zen:false, oneTap:false, mixN:20, name:"", mode:"estudo", cover:true, torcida:"sempre" };
const blank = () => ({ v:1, upd:0, xp:0, ans:{}, notes:{}, journal:"", days:{}, badges:{}, goal:20, sims:[], lastExam:null, hints:{}, fc:{}, qcards:[], mycards:[], fcdays:{}, prefs:{ ...PREF_DEF } });
let S = blank();
function normalize(obj){ const n = Object.assign(blank(), obj || {}); n.prefs = Object.assign({ ...PREF_DEF }, (obj && obj.prefs) || {}); return n; }
function loadLocal(){ try { const raw = localStorage.getItem(LS_KEY); if (raw) S = normalize(JSON.parse(raw)); } catch(e) {} }
function saveLocal(){ try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch(e) {} }
let DB = null, UID = null, syncTimer = null, syncing = false, syncAgain = false, cloudOK = false;
function setSync(cls, title){ const el = $("#sync"); el.className = "sync " + cls; el.title = title; }
function touch(){ S.upd = Date.now(); saveLocal(); scheduleSync(); }
function scheduleSync(){ if (!DB || !UID) return; clearTimeout(syncTimer); syncTimer = setTimeout(pushCloud, 2500); }
async function pushCloud(){
  if (!DB || !UID) return;
  if (syncing){ syncAgain = true; return; }
  syncing = true; setSync("busy","Salvando na nuvem…");
  try {
    const { notes, journal, ...core } = S;
    await DB.doc("data/users/" + UID + "/progress").set(core);
    await DB.doc("data/users/" + UID + "/notes").set({ notes, journal, upd: S.upd });
    cloudOK = true; setSync("on","Progresso salvo na nuvem (" + new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}) + ")");
  } catch(e){
    setSync("", e && e.code === "invalid_argument" ? "Sem permissão para salvar na nuvem — salvo só neste aparelho" : "Não foi possível salvar na nuvem agora — salvo neste aparelho");
    if (e && e.code === "invalid_argument") DB = null;
  }
  syncing = false;
  if (syncAgain){ syncAgain = false; scheduleSync(); }
}
async function initCloud(){
  try {
    const [db, user] = await Promise.all([window.claude?.use?.("db"), window.claude?.use?.("user")]);
    if (!db || !user) { setSync("","Progresso salvo neste aparelho"); return; }
    const id = await user.id(); if (!id) { setSync("","Progresso salvo neste aparelho"); return; }
    DB = db; UID = id;
    const [p, n] = await Promise.all([db.doc("data/users/"+id+"/progress").get(), db.doc("data/users/"+id+"/notes").get()]);
    if (p.exists){
      const cloud = p.data(); const cn = n.exists ? n.data() : {};
      if ((cloud.upd||0) > (S.upd||0)){
        S = Object.assign(blank(), JSON.parse(JSON.stringify(cloud)), { notes: { ...(cn.notes||{}) }, journal: cn.journal || "" });
        saveLocal(); render(); toast("Progresso sincronizado da nuvem");
      } else if ((S.upd||0) > (cloud.upd||0)) pushCloud();
      setSync("on","Progresso salvo na nuvem");
    } else if (S.upd) pushCloud(); else setSync("on","Conectado — seu progresso será salvo na nuvem");
  } catch(e){ setSync("","Progresso salvo neste aparelho"); }
}

/* ------------------------------------------------------------ scoring, levels, streaks, SRS */
const LEVELS = [[0,"Caloura de Psicologia"],[120,"Estagiária de observação"],[350,"Estagiária clínica"],[700,"Monitora de Psicopatologia"],[1200,"Psicóloga com CRP ativo"],[1900,"Residente R1"],[2800,"Residente R2"],[4000,"Preceptora"],[5600,"Supervisora clínica"],[7600,"Referência técnica"],[10000,"Lenda da residência"]];
function levelOf(xp){ let i = 0; while (i+1 < LEVELS.length && xp >= LEVELS[i+1][0]) i++; const cur = LEVELS[i], nxt = LEVELS[i+1]; return { i, name: cur[1], from: cur[0], to: nxt ? nxt[0] : cur[0], next: nxt ? nxt[1] : null }; }
function streakDays(){ let n = 0, t = Date.now(); if (!S.days[today(t)]) t -= DAY; while (S.days[today(t)]) { n++; t -= DAY; } return n; }
const BOXES = [0, 1, 3, 7, 16, 35]; // days until next review per Leitner box
function rec(id){ return S.ans[id]; }
function lastOk(id){ const r = rec(id); return r && r.h.length ? r.h[r.h.length-1].ok : null; }
function isWrongNow(id){ return lastOk(id) === false; }
function due(id){ const r = rec(id); return r && r.due && r.due <= Date.now(); }
function addXP(n, why){ const before = levelOf(S.xp).i; S.xp += n; const after = levelOf(S.xp); if (after.i > before) setTimeout(() => celebrate("Novo nível: " + after.name, 5), 300); }
function recordAnswer(q, letter, opts = {}){
  const ok = letter === q.answer;
  const r = S.ans[q.id] || (S.ans[q.id] = { h: [], box: 0, due: 0 });
  const wasWrong = r.h.length && !r.h[r.h.length-1].ok;
  r.h.push({ a: letter, ok, t: Date.now(), hint: !!opts.hint, m: opts.mode || "estudo" });
  if (r.h.length > 12) r.h.splice(0, r.h.length - 12);
  if (ok){ r.box = Math.min(5, (r.box||0) + 1); r.due = Date.now() + BOXES[r.box] * DAY; if (wasWrong) r.fixed = (r.fixed||0) + 1; }
  else { r.box = 1; r.due = Date.now() + DAY; }
  const d = today(); S.days[d] = (S.days[d]||0) + 1;
  let gain = ok ? (opts.hint ? 6 : 10) : 2;
  S.run = ok ? (S.run||0) + 1 : 0;
  S.wrun = ok ? 0 : (S.wrun||0) + 1;
  if (opts.mode !== "simulado") {
    if (ok && S.run % 10 === 0) torcer("acerto10", null, 2900);
    else if (ok && S.run === 5) torcer("acerto5", null, 2900);
    else if (!ok && S.wrun === 3) torcer("erros3", null, 2900);
    else if (S.days[d] === 40 || S.days[d] === 80) torcer("pausa", { q: S.days[d] }, 2900);
  }
  if (ok && S.run && S.run % 5 === 0) gain += 5;
  if (ok && wasWrong) gain += 4;
  if (S.days[d] === S.goal) { gain += 30; setTimeout(() => celebrate("Meta do dia batida! +30 XP", 11), 200); if (opts.mode !== "simulado") torcer("meta", null, 3000); }
  addXP(gain);
  checkBadges();
  touch();
  return { ok, gain };
}

/* ------------------------------------------------------------ torcida do Magdiel (js/torcida.js)
   aparece depois do aviso de XP (que dura ~2,6 s) para não ficar um em cima do outro */
const TC_VISTO = new Set();
/* "sempre" | "momentos" | "off" (versões antigas guardavam true/false) */
function tcModo(){ const v = S.prefs.torcida; return v === false ? "off" : v === true || !v ? "sempre" : v; }
function torcer(tipo, extra, espera = 0){
  if (!window.Torcida) return;
  const vai = () => { if (RUN && RUN.mode === "simulado") return; Torcida.evento(tipo, extra); };
  if (espera) setTimeout(vai, espera); else vai();
}
function torcerUmaVez(tipo, espera){ if (TC_VISTO.has(tipo)) return; TC_VISTO.add(tipo); torcer(tipo, null, espera); }

/* ------------------------------------------------------------ badges */
const BADGES = [
  ["first","Primeira sessão","Respondeu a primeira questão.", s => answeredCount() >= 1],
  ["run10","Associação livre","10 acertos seguidos.", s => (s.bestRun||0) >= 10],
  ["day50","Plantão puxado","50 questões em um só dia.", s => Object.values(s.days).some(n => n >= 50)],
  ["streak7","Setting estável","7 dias seguidos estudando.", s => streakDays() >= 7],
  ["exam","Caderno fechado","Respondeu todas as questões de uma prova.", s => DATA && DATA.exams.some(e => examQs(e.id).length && examQs(e.id).every(q => rec(q.id)))],
  ["sus","Lei 8.080 na ponta da língua","80% de acerto em SUS (mín. 40 respondidas).", s => { const a = areaStats("sus"); return a.n >= 40 && a.ok / a.n >= .8; }],
  ["psi","Escuta afinada","80% de acerto em Psicologia (mín. 60 respondidas).", s => { const a = areaStats("psi"); return a.n >= 60 && a.ok / a.n >= .8; }],
  ["fixed20","Elaboração","Acertou 20 questões que já tinha errado.", s => Object.values(s.ans).reduce((t,r) => t + (r.fixed||0), 0) >= 20],
  ["notes10","Prontuário em dia","Fez 10 anotações em questões.", s => Object.values(s.notes).filter(t => t && t.trim()).length >= 10],
  ["sim","Simulado completo","Terminou um simulado cronometrado.", s => s.sims.length >= 1],
  ["blocks","Rede ampliada","Respondeu ao menos 10 questões de cada bloco.", s => DATA && Object.keys(BLOCKS).every(b => blockQs(b).filter(q => rec(q.id)).length >= 10)],
  ["q500","Quinhentas","500 questões respondidas.", s => answeredCount() >= 500],
];
function checkBadges(){
  S.bestRun = Math.max(S.bestRun||0, S.run||0);
  BADGES.forEach(([id, name, , test], i) => { if (!S.badges[id] && test(S)) { S.badges[id] = Date.now(); addXP(25); setTimeout(() => celebrate("Conquista: " + name + " (+25 XP)", 20 + i), 700); } });
}

/* ------------------------------------------------------------ selectors */
const examQs = id => DATA.questions.filter(q => q.exam === id);
const blockQs = b => DATA.questions.filter(q => EXAMS[q.exam].block === b);
const answeredCount = () => Object.keys(S.ans).filter(id => Q[id]).length;
function areaStats(area){ let n=0, ok=0; for (const [id,r] of Object.entries(S.ans)) { const q = Q[id]; if (!q || q.area !== area || !r.h.length) continue; n++; if (r.h[r.h.length-1].ok) ok++; } return { n, ok }; }
function statsFor(qs){ let ok=0, bad=0; qs.forEach(q => { const v = lastOk(q.id); if (v === true) ok++; else if (v === false) bad++; }); return { ok, bad, n: qs.length, done: ok + bad }; }
const playable = qs => qs.filter(q => q.answer !== "NULA");
/* itens de certo/errado (CEBRASPE): guardados como A = Certo, B = Errado, mostrados como C e E */
const isCE = q => q.options.length === 2 && q.options[0] === "Certo";
const lab = (q, L) => isCE(q) ? ({A:"C", B:"E"})[L] || L : L;
const ansTxt = (q, L) => isCE(q) ? (L === "A" ? "Certo" : L === "B" ? "Errado" : L) : L;
const simMins = qs => qs.reduce((t, q) => t + (isCE(q) ? 1.8 : 4.8), 0);

/* ------------------------------------------------------------ navigation */
const NAV = [
  ["inicio","Início",'<path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z"/>'],
  ["provas","Provas",'<path d="M5 3h10l4 4v14H5z"/><path d="M15 3v4h4M8 12h8M8 16h6"/>'],
  ["resumos","Resumos",'<circle cx="12" cy="12" r="2.5"/><circle cx="4.5" cy="5.5" r="2"/><circle cx="19.5" cy="5.5" r="2"/><circle cx="4.5" cy="18.5" r="2"/><circle cx="19.5" cy="18.5" r="2"/><path d="M10 10.5L6 7M14 10.5L18 7M10 13.5L6 17M14 13.5L18 17"/>'],
  ["erros","Erros",'<path d="M12 3a9 9 0 100 18 9 9 0 000-18zM9 9l6 6M15 9l-6 6"/>'],
  ["revisao","Revisão",'<path d="M4 12a8 8 0 0114-5.3L20 9M20 4v5h-5M20 12a8 8 0 01-14 5.3L4 15M4 20v-5h5"/>'],
  ["notas","Anotações|Notas",'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>'],
  ["stats","Progresso",'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'],
  ["ajustes","Ajustes",'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>'],
];
const ICONS = {
  book: '<path d="M2 4.5h6a4 4 0 014 4V21a3 3 0 00-3-3H2z"/><path d="M22 4.5h-6a4 4 0 00-4 4V21a3 3 0 013-3h7z"/>',
  timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 10v3.8l2.4 2.2M9.5 2.5h5M12 2.5V6"/>',
  redo: '<path d="M3.5 12a8.5 8.5 0 108.5-8.5A9.2 9.2 0 005.6 6.1L3.5 8.2"/><path d="M3.5 3.5v4.7h4.7"/><path d="M9.5 9.5l5 5M14.5 9.5l-5 5"/>',
  cal: '<rect x="3.5" y="4.5" width="17" height="16" rx="2.5"/><path d="M8 2.5v4M16 2.5v4M3.5 9.5h17M9 15l2 2 4-4"/>',
  map: '<circle cx="12" cy="12" r="2.5"/><circle cx="4.5" cy="5.5" r="2"/><circle cx="19.5" cy="5.5" r="2"/><circle cx="4.5" cy="18.5" r="2"/><circle cx="19.5" cy="18.5" r="2"/><path d="M10 10.5L6 7M14 10.5L18 7M10 13.5L6 17M14 13.5L18 17"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>'
};
const ico = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;
const blockColor = b => `var(--c${Object.keys(BLOCKS).indexOf(b) % 6 + 1})`;
let VIEW = "inicio", RUN = null;
function navHTML(bottom){
  const nErr = DATA ? DATA.questions.filter(q => isWrongNow(q.id)).length : 0;
  const nRev = DATA ? DATA.questions.filter(q => due(q.id)).length : 0;
  return NAV.filter(([id]) => !(bottom && ["ajustes","notas","stats"].includes(id))).map(([id, lab, ico]) => {
    let c = "";
    if (id === "erros" && nErr) c = `<span class="cnt">${nErr}</span>`;
    if (id === "revisao" && nRev) c = `<span class="cnt rev">${nRev}</span>`;
    const [full, short] = lab.split("|"), txt = bottom && short ? short : full;
    const cur = VIEW===id || (id==="provas" && (VIEW==="quiz"&&RUN || VIEW==="bloco"));
    return (id === "ajustes" ? '<div class="sep" aria-hidden="true"></div>' : "") + `<button class="navbtn" data-go="${id}" ${cur?'aria-current="page"':""} ${txt !== full ? `aria-label="${full}"` : ""}>${cur ? `<span class="npill" data-k="nav-${bottom ? "b" : "s"}" aria-hidden="true"></span>` : ""}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ico}</svg>${txt}${c}</button>`;
  }).join("");
}
function go(v, push = true){ if (v === "erros" || v === "revisao") torcerUmaVez(v, 900); if (v === "resumos" && VIEW !== "resumos") FC = null; VIEW = v; if (v !== "quiz") RUN = RUN && RUN.keep ? RUN : null; render(); window.scrollTo({top:0}); const mn = $("#main"); if (mn) mn.focus({ preventScroll: true }); if (push) { try { history.replaceState(null, "", "#" + v); } catch(e){} } }
document.addEventListener("click", e => {
  const g = e.target.closest("[data-go]"); if (g) { go(g.dataset.go); return; }
});
$("#brand").onclick = () => go("inicio");

function openMore(){
  const nErr = 0; const m = document.createElement("div"); m.className = "modal sheet";
  const item = (id, t, d) => `<button class="sheet-i" data-go="${id}"><b>${t}</b><span>${d}</span></button>`;
  m.innerHTML = `<div class="card" role="dialog" aria-modal="true" aria-label="Mais opções"><div class="sheet-h"><b>Mais</b><button class="btn ghost sm" data-x aria-label="Fechar">Fechar</button></div>
    ${item("notas", "Anotações", "Caderno livre e anotações das questões")}${item("stats", "Progresso", "Gráficos, temas fortes e fracos, conquistas")}${item("ajustes", "Ajustes", "Tema, fonte, acessibilidade, cópia e apagar dados")}<button class="sheet-i" data-help><b>Como usar</b><span>Explicação rápida de como o site funciona</span></button></div>`;
  document.body.appendChild(m);
  const close = () => { m.remove(); document.removeEventListener("keydown", onKey, true); };
  const onKey = e => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", onKey, true);
  m.onclick = e => { if (e.target === m || e.target.closest("[data-x]") || e.target.closest("[data-go]")) close(); else if (e.target.closest("[data-help]")) { close(); openGuide(); } };
  m.querySelector(".sheet-i").focus();
}
/* ------------------------------------------------------------ header */
function renderHeader(){
  const L = levelOf(S.xp);
  $("#lvl").innerHTML = `<b>${esc(L.name)}</b> · ${S.xp} XP`;
  $("#xpfill").style.width = (L.to > L.from ? Math.min(100, (S.xp - L.from) / (L.to - L.from) * 100) : 100) + "%";
  $("#streak").textContent = "🔥 " + streakDays();
  $("#side").innerHTML = navHTML(false) + `<button class="btn ghost sm helpbtn" data-help>❓ Como usar</button><p class="kbd-tip">Atalhos na questão: <span class="kbd">A</span>–<span class="kbd">E</span> marcam, <span class="kbd">Enter</span> confirma, <span class="kbd">←</span> <span class="kbd">→</span> navegam.</p>`;
  const moreCur = ["notas","stats","ajustes"].includes(VIEW);
  $("#bottom").innerHTML = navHTML(true) + `<button class="navbtn" id="moreBtn" aria-haspopup="dialog" ${moreCur ? 'aria-current="page"' : ""}>${moreCur ? '<span class="npill" data-k="nav-b" aria-hidden="true"></span>' : ""}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>Mais</button>`;
  $("#moreBtn").onclick = openMore;
  const hs = $("#hdrSet"); if (hs) { if (VIEW === "ajustes") hs.setAttribute("aria-current","page"); else hs.removeAttribute("aria-current"); }
}

/* ------------------------------------------------------------ views */
/* ------------------------------------------------------------ movimento
   Técnicas de Motion / anime.js / GSAP feitas com CSS + Web Animations nativos (sem biblioteca):
   entrada escalonada só quando a tela muda, FLIP para pílulas e barras, tinta que se espalha. */
const RM = matchMedia("(prefers-reduced-motion: reduce)");
const motionOK = () => S.prefs.motion !== "off" && !RM.matches;
let LAST = { key: "", run: null, id: null, i: -1, showing: false, fc: null, flipped: false };
function viewKey(){
  if (VIEW === "bloco") return "bloco|" + CUR_BLOCK;
  if (VIEW === "resumos") return "resumos|" + RES_TAB + "|" + (RES_TAB === "mapas" ? RES_TOPIC : RES_TAB === "cards" ? (FC ? (FC.i < FC.queue.length ? "s:" + FC.deck : "fim") : "decks") : "cai");
  return VIEW;
}
function snapFlip(){ const m = new Map(); if (motionOK()) document.querySelectorAll("[data-k]").forEach(el => m.set(el.dataset.k, el.getBoundingClientRect())); return m; }
function playFlip(snap, viewChanged){
  if (!snap.size) return;
  document.querySelectorAll("[data-k]").forEach(el => {
    const k = el.dataset.k, a = snap.get(k); if (!a || (viewChanged && !k.startsWith("nav"))) return;
    const b = el.getBoundingClientRect(); if (!b.width || !b.height) return;
    const dx = a.left - b.left, dy = a.top - b.top, sx = a.width / b.width, sy = a.height / b.height;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < .01 && Math.abs(sy - 1) < .01) return;
    if (!k.startsWith("nav") && Math.abs(dy) > 2) return; // a página se mexeu: não anima
    el.animate([{ transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})` }, { transform: "none" }], { duration: k.startsWith("nav") ? 380 : 420, easing: "cubic-bezier(.2,0,0,1)" });
  });
}
function countUp(root){
  root.querySelectorAll("[data-count]").forEach(el => {
    const to = +el.dataset.count, suf = el.dataset.suf || "", t0 = performance.now(), D = 800;
    const step = now => { const p = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(to * e) + suf; if (p < 1 && el.isConnected) requestAnimationFrame(step); };
    el.textContent = "0" + suf; requestAnimationFrame(step);
  });
}
function render(){
  if (window.Torcida) Torcida.contexto({ simulado: !!(RUN && RUN.mode === "simulado") });   // simulado sem distração
  if (!DATA) return;
  const snap = snapFlip();
  renderHeader();
  const m = $("#main");
  const views = { inicio: vHome, provas: vProvas, quiz: vQuiz, erros: vErros, revisao: vRevisao, notas: vNotas, stats: vStats, bloco: vBloco, resultado: vResultado, ajustes: vAjustes, resumos: vResumos };
  m.innerHTML = (views[VIEW] || vHome)();
  /* qual animação cabe aqui: tela nova, questão seguinte/anterior, ou revelação da resposta */
  const key = viewKey(); let cls = "";
  if (VIEW === "quiz" && RUN){
    const id = RUN.ids[RUN.i], showing = !!RUN.done[id] && RUN.mode !== "simulado";
    if (LAST.run !== RUN || LAST.key !== key) cls = "enter";
    else if (LAST.id !== id) cls = RUN.i > LAST.i ? "enter-next" : "enter-prev";
    else if (showing && !LAST.showing) cls = "reveal";
    Object.assign(LAST, { run: RUN, id, i: RUN.i, showing });
  } else {
    if (key !== LAST.key) cls = "enter";
    else if (VIEW === "resumos" && FC && FC.queue[FC.i] !== LAST.fc && FC.i < FC.queue.length) cls = "enter-next";
    LAST.run = null;
  }
  const fcId = VIEW === "resumos" && FC ? FC.queue[FC.i] : null, fcFlipChanged = fcId && fcId === LAST.fc && !!FC.flipped !== LAST.flipped;
  LAST.key = key; LAST.fc = fcId; LAST.flipped = !!(FC && FC.flipped);
  m.classList.remove("enter", "enter-next", "enter-prev", "reveal");
  if (cls && motionOK()){
    void m.offsetWidth; // reinicia as animações CSS
    m.classList.add(cls);
    const sel = cls === "reveal" ? ".expl > *" : ".view > *";
    m.querySelectorAll(sel).forEach((el, i) => el.style.setProperty("--i", i));
    if (cls === "enter") countUp(m);
  }
  if (fcFlipChanged && motionOK()){ const fc = $("#fc"); if (fc){ fc.classList.toggle("flip", !FC.flipped); void fc.offsetWidth; fc.classList.toggle("flip", !!FC.flipped); } }
  playFlip(snap, cls === "enter");
  paintBlots(m);
  if (VIEW === "quiz") bindQuiz();
  if (VIEW === "notas") bindNotas();
  if (VIEW === "erros") bindErros();
  if (VIEW === "stats") bindStats();
  if (VIEW === "ajustes") bindAjustes();
  if (VIEW === "resumos") bindResumos();
}

function ring(p, label, value){
  const R = 52, C = 2 * Math.PI * R;
  return `<div class="ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="${R}" fill="none" stroke="var(--line)" stroke-width="10"/><circle cx="60" cy="60" r="${R}" fill="none" stroke="var(--accent)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-Math.min(1,p))}" style="--c:${C}"/></svg><div class="lbl"><div><b ${/^\d+%$/.test(value) ? `data-count="${parseInt(value)}" data-suf="%"` : ""}>${value}</b>${label}</div></div></div>`;
}

function durTxt(mins){ mins = Math.round(mins); const h = Math.floor(mins/60), m = mins % 60; return h ? h + "h" + (m ? String(m).padStart(2,"0") : "") : m + " min"; }
function curMode(){ return S.prefs.mode === "simulado" ? "simulado" : "estudo"; }
const MODE_TXT = {
  estudo: { ic: "📖", t: "Estudar", d: "Você responde e já vê se acertou, a resposta certa e a explicação. Sem tempo." },
  simulado: { ic: "⏱️", t: "Simulado", d: "Prova com cronômetro, igual ao dia. A nota e as respostas certas só aparecem no final." }
};
function modeSwitch(){
  const m = curMode(), M = MODE_TXT[m];
  return `<div class="modebox m-${m}">
    <div class="seg2" role="radiogroup" aria-label="Modo"><span class="seg2-pill" data-k="modepill" aria-hidden="true"></span>
      ${["estudo","simulado"].map(k => `<button role="radio" aria-checked="${k===m}" data-setmode="${k}"><span aria-hidden="true">${MODE_TXT[k].ic}</span> ${MODE_TXT[k].t}</button>`).join("")}
    </div>
    <p class="modedesc">${M.d}</p>
  </div>`;
}
function vHome(){
  const tdy = S.days[today()] || 0;
  const all = DATA.questions, st = statsFor(all);
  const acc = st.done ? Math.round(st.ok / st.done * 100) : 0;
  const nErr = all.filter(q => isWrongNow(q.id)).length, nRev = all.filter(q => due(q.id)).length;
  const last = S.lastExam && EXAMS[S.lastExam];
  let cont = "";
  if (last){
    const qs = examQs(last.id), k = qs.findIndex(q => !rec(q.id));
    if (k >= 0) cont = `<button class="cont" data-exam="${last.id}" data-mode="estudo"><span class="ic" aria-hidden="true">${ico("play")}</span><span><b>Continuar de onde parou</b><span>${esc((last.year ? last.year + " · " : "") + last.short)} · questão ${qs[k].num} de ${qs.length}</span><span class="cont-bar" aria-hidden="true"><i style="width:${k / qs.length * 100}%"></i></span></span><span class="arr">${ico("arrow")}</span></button>`;
  }
  const nm = (S.prefs.name || "").trim();
  const dia = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  const streak = streakDays(), goalOk = tdy >= S.goal;
  return `<section class="view simple">
    ${S.prefs.cover !== false ? `<div class="capa2"><div class="capa-txt"><p class="c1">Força nos estudos,<br class="dbr"> meu amor! <span aria-hidden="true">🧠❤️</span></p><p class="c2">Futura Residente<br class="dbr"> de Psicologia <span aria-hidden="true">✨</span></p></div><img src="img/capa-arte.webp" alt="Desenho do casal estudando juntos" width="${1100}" height="${Math.round(729*1100/1371)}" decoding="async" onerror="this.remove()"></div>` : ""}
    <div class="hello">
      <h1 class="h1">${nm ? "Oi, " + esc(nm) + "!" : "Bons estudos!"}</h1>
      <p class="sub">${esc(dia.charAt(0).toUpperCase() + dia.slice(1))}</p>
    </div>
    <div class="today${goalOk ? " done" : ""}">
      <div class="td-goal"><div class="td-h"><span>${goalOk ? "Meta de hoje batida!" : "Meta de hoje"}</span><b>${tdy} de ${S.goal}</b></div><div class="td-bar" role="progressbar" aria-label="Meta de hoje" aria-valuemin="0" aria-valuemax="${S.goal}" aria-valuenow="${Math.min(tdy, S.goal)}"><i style="width:${Math.min(100, tdy / S.goal * 100)}%"></i></div></div>
      <div class="td-row">
        <div class="td-stat" ${st.done ? `title="${st.ok} acertos em ${st.done} questões respondidas"` : ""}><b ${st.done ? `data-count="${acc}" data-suf="%"` : ""}>${st.done ? acc + "%" : "—"}</b><span>de acerto</span></div>
        <div class="td-stat zen-hide"><b>${streak}</b><span>${streak === 1 ? "dia seguido" : "dias seguidos"}</span></div>
        <button class="td-stat" data-go="revisao"><b>${nRev}</b><span>pra revisar hoje</span></button>
      </div>
    </div>
    ${cont}
    <div class="h2">O que você quer fazer?</div>
    <div class="big2">
      <button class="bigc m-estudo" data-start="estudo"><span class="tile">${ico("book")}</span><b>Estudar</b><span>${MODE_TXT.estudo.d}</span><span class="go">Escolher prova ${ico("arrow")}</span></button>
      <button class="bigc m-simulado" data-start="simulado"><span class="tile" style="--tc:var(--warn)">${ico("timer")}</span><b>Simulado</b><span>${MODE_TXT.simulado.d}</span><span class="go">Escolher prova ${ico("arrow")}</span></button>
    </div>
    <div class="mini3">
      <button data-go="erros"><span class="tile sm" style="--tc:var(--bad)">${ico("redo")}</span> Revisar erros${nErr ? ` <b>${nErr}</b>` : ""}</button>
      <button data-go="revisao"><span class="tile sm">${ico("cal")}</span> Revisão de hoje${nRev ? ` <b class="rev">${nRev}</b>` : ""}</button>
      <button data-go="resumos"><span class="tile sm" style="--tc:var(--c2)">${ico("map")}</span> Resumos e flashcards</button>
    </div>
  </section>`;
}
function blockCard(b){
  const qs = blockQs(b), st = statsFor(qs), B = BLOCKS[b];
  const exs = DATA.exams.filter(e => e.block === b), c = blockColor(b);
  const pct = Math.round(st.done / qs.length * 100);
  return `<button class="block" data-block="${b}" style="--c:${c}">
    <div class="top2"><span class="blk-ic" aria-hidden="true"><canvas class="blotc" width="96" height="74" data-seed="${3 + Object.keys(BLOCKS).indexOf(b) * 7}" data-color="${c}"></canvas></span><div class="blk-t"><div class="nm">${esc(B.name)}</div><div class="rg">${esc(B.region)} · ${exs.length} ${exs.length>1?"provas":"prova"}</div></div><span class="chev" aria-hidden="true">›</span></div>
    <div class="meter"><i class="m-ok" style="width:${st.ok/qs.length*100}%"></i><i class="m-bad" style="width:${st.bad/qs.length*100}%"></i></div>
    <div class="blk-f"><span>${st.done ? `${st.done} de ${qs.length} respondidas` : `${qs.length} questões`}</span>${st.done ? `<b>${pct < 1 ? "<1" : pct}%</b>` : ""}</div>
  </button>`;
}
function vProvas(){
  return `<section class="view simple">
    <div><h1 class="h1">Escolha a prova</h1><p class="sub">Primeiro escolha como quer fazer. Depois escolha o local da prova.</p></div>
    ${modeSwitch()}
    <div class="blocks">${Object.keys(BLOCKS).map(blockCard).join("")}</div>
    ${curMode() === "estudo" ? topicPicker() : ""}
  </section>`;
}
function topicPicker(){
  const counts = {}; DATA.questions.forEach(q => { if (q.answer !== "NULA") counts[q.topic] = (counts[q.topic]||0) + 1; });
  const items = Object.entries(counts).filter(([t]) => t !== "outros").sort((a,b) => b[1]-a[1]);
  return `<details class="card more topics-card"><summary><span class="tile sm" style="--tc:var(--c2)" aria-hidden="true">${ico("map")}</span><span>Estudar por assunto <span class="muted small" style="display:block;font-weight:500">SUS, ética, psicopatologia e mais ${items.length - 3} temas</span></span><span class="chev" aria-hidden="true">›</span></summary>
  <div class="row" style="margin-top:14px">${items.map(([t,n]) => `<button class="btn sm" data-topic="${t}">${esc(TOPIC_NAMES[t]||t)} <span class="muted tab-nums" style="font-weight:500">${n}</span></button>`).join("")}</div></details>`;
}
let CUR_BLOCK = "pe";
/* provas de um local separadas por concurso (ano + banca), quando há várias */
function examGroups(exs){
  const map = new Map();
  exs.forEach(e => { const k = (e.year || "") + "|" + e.banca; if (!map.has(k)) map.set(k, { year: e.year, banca: e.banca, exs: [] }); map.get(k).exs.push(e); });
  const groups = [...map.values()];
  if (exs.length <= 3 || groups.length < 2) return [{ label: false, exs }];
  groups.forEach(g => { const qs = g.exs.flatMap(e => examQs(e.id)); g.nq = qs.length; g.ce = qs.length && isCE(qs[0]); g.label = true; });
  return groups;
}
function vBloco(){
  const b = CUR_BLOCK, B = BLOCKS[b], m = curMode(), c = blockColor(b);
  const exs = DATA.exams.filter(e => e.block === b).sort((x,y) => (y.year||0) - (x.year||0));
  const nq = blockQs(b).length;
  return `<section class="view simple" style="--c:${c}">
    <div class="row"><button class="btn ghost sm" data-go="provas">← Voltar</button></div>
    <div class="blk-head"><span class="blk-ic" aria-hidden="true"><canvas class="blotc ink" width="96" height="74" data-seed="${3 + Object.keys(BLOCKS).indexOf(b) * 7}" data-color="${c}"></canvas></span><div style="min-width:0"><span class="eyebrow" style="color:${c}">${esc(B.region)}</span><h1 class="h1">${esc(B.name)}</h1><p class="sub">${exs.length} ${exs.length > 1 ? "provas" : "prova"} · ${nq} questões</p></div></div>
    ${modeSwitch()}
    ${examGroups(exs).map(g => `${g.label ? `<h2 class="ex-grp"><span class="ex-grp-y">${esc(g.year || "")}</span><span class="ex-grp-t">${esc(g.banca)}</span><span class="ex-grp-n">${g.exs.length} ${g.exs.length > 1 ? "provas" : "prova"} · ${g.nq} ${g.ce ? "itens" : "questões"}</span></h2>` : ""}
    <div class="card list exams">${g.exs.map(e => {
      const qs = examQs(e.id), st = statsFor(qs), n = qs.length, k = qs.findIndex(q => !rec(q.id));
      let act;
      if (m === "simulado") act = "Fazer · " + durTxt(simMins(qs));
      else act = !st.done ? "Começar" : k >= 0 ? "Continuar" : "Refazer";
      return `<button class="exam" data-exam="${e.id}" data-mode="${m}">
        <span class="ex-y" aria-hidden="true">${e.year ? esc(e.year) : "—"}</span>
        <span class="ex-t"><span class="nm"><span class="sr">${esc(e.year || "")} </span>${esc(e.short || e.title)}</span><span class="meta">${esc(e.banca)} · ${n} ${isCE(qs[0]) ? "itens de certo/errado" : "questões"}${st.done ? ` · ${st.done} feitas, ${Math.round(st.ok/st.done*100)}% de acerto` : ""}${e.prelim ? ` <span class="tag warn" title="Gabarito preliminar: pode mudar depois dos recursos">gabarito preliminar</span>` : ""}</span>${st.done && m !== "simulado" ? `<span class="meter" aria-hidden="true"><i class="m-ok" style="width:${st.ok/n*100}%"></i><i class="m-bad" style="width:${st.bad/n*100}%"></i></span>` : ""}</span>
        <span class="ex-go${m !== "simulado" && st.done && k < 0 ? " done" : ""}">${act} ›</span></button>`;
    }).join("")}</div>`).join("")}
    <button class="btn wide" ${m === "simulado" ? `data-sim="${b}"` : `data-mixblock="${b}"`}>🎲 ${m === "simulado" ? "Simulado misturando todas as provas deste local (até 50 questões)" : `Sortear ${S.prefs.mixN} questões de todas as provas deste local`}</button>
  </section>`;
}

function guideSteps(){
  return `<ol class="steps">
    <li><b>Escolha como quer fazer</b><i>Estudar</i>: vê a resposta certa e a explicação logo depois de cada questão. <i>Simulado</i>: cronômetro e nota só no final.</li>
    <li><b>Escolha a prova</b>Toque no local (SES-PE, SES-DF…) e depois na prova.</li>
    <li><b>Revise o que errou</b>Os erros ficam em <i>Revisar erros</i> e voltam na <i>Revisão de hoje</i> nos dias certos.</li>
  </ol>`;
}
function openGuide(){
  const m = document.createElement("div"); m.className = "modal sheet center";
  m.innerHTML = `<div class="card" role="dialog" aria-modal="true" aria-label="Como usar"><div class="sheet-h"><b>Como usar</b><button class="btn ghost sm" data-x>Fechar</button></div>${guideSteps().replace('class="steps"','class="steps" style="grid-template-columns:minmax(0,1fr)"')}
    <div class="small muted" style="padding:2px">Também tem: <b>Resumos</b> (mapas mentais, flashcards e o que mais cai), <b>Anotações</b> e <b>Ajustes</b> (tema escuro, tamanho da letra, apagar progresso). O progresso fica salvo sozinho neste navegador.</div>
    <button class="btn pri" data-go="provas">Escolher uma prova</button></div>`;
  modalize(m);
}
function modalize(m){
  document.body.appendChild(m);
  const prev = document.activeElement;
  const close = () => { m.remove(); document.removeEventListener("keydown", onKey, true); if (prev && prev.focus) prev.focus({ preventScroll: true }); };
  const onKey = e => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
  document.addEventListener("keydown", onKey, true);
  m.onclick = e => { if (e.target === m || e.target.closest("[data-x],[data-go],[data-exam],[data-examerr]")) close(); };
  const f = m.querySelector(".mode-i,[data-x]"); if (f) f.focus();
}
/* ------------------------------------------------------------ quiz runner */
function startRun(ids, opts){
  ids = ids.filter(id => Q[id]);
  if (!ids.length) { toast("Nenhuma questão nesse filtro."); return; }
  RUN = { ids, i: 0, mode: opts.mode || "estudo", title: opts.title || "Treino", sel: {}, done: {}, hint: {}, cut: {}, start: Date.now(), limit: opts.limit || 0, keep: true, exam: opts.exam || null };
  if (opts.resume && RUN.mode === "estudo"){ const k = ids.findIndex(id => !rec(id)); RUN.i = k < 0 ? 0 : k; }
  if (opts.exam) { S.lastExam = opts.exam; touch(); }
  VIEW = "quiz"; render(); window.scrollTo({top:0});
  if (RUN.mode === "simulado") tick();
}
let tickT = null;
function tick(){ clearInterval(tickT); tickT = setInterval(() => { if (VIEW !== "quiz" || !RUN || RUN.mode !== "simulado") { clearInterval(tickT); return; } const el = $("#timer"); if (el) el.textContent = timeLeft(); if (RUN.limit && Date.now() - RUN.start > RUN.limit) finishSim(); }, 1000); }
function fmt(ms){ ms = Math.max(0, ms); const s = Math.floor(ms/1000), h = Math.floor(s/3600), m = Math.floor(s%3600/60), x = s%60; return (h ? h + ":" : "") + String(m).padStart(2,"0") + ":" + String(x).padStart(2,"0"); }
function timeLeft(){ return RUN.limit ? "⏱ " + fmt(RUN.limit - (Date.now() - RUN.start)) : "⏱ " + fmt(Date.now() - RUN.start); }

function explBlocks(q, X, sel){
  if (!X.e) return `<div class="flag">Sem explicação para esta questão. O gabarito acima é o oficial da banca.</div>`;
  const nula = q.answer === "NULA", inv = INVERT_RE.test(q.stem);
  const [key, rest] = nula ? ["", X.e] : splitKey(X.e);
  const kws = keywords(X.e);
  const wrongPick = sel && !nula && sel !== q.answer ? q.options["ABCDE".indexOf(sel)] || "" : "";
  const abs = wrongPick && !inv ? (wrongPick.match(ABS_RE) || [])[0] : null;
  const hot = hotTerm(q);
  const others = X.w ? Object.entries(X.w).filter(([L]) => L !== q.answer) : [];
  return `${key ? `<div class="keypt"><span class="kp-l">🎯 Ponto-chave</span>${rich(key).replace(/<\/?p>/g, "")}</div>` : ""}
    ${rest ? `<div><div class="sec-l">🔍 Análise</div><div class="body">${rich(rest)}</div></div>` : ""}
    ${others.length ? `<div><div class="sec-l">🧩 Por que não as outras</div><ul class="whys">${others.map(([L, t]) => `<li><b>${L})</b> ${rich(t).replace(/<\/?p>/g, "")}</li>`).join("")}</ul></div>` : ""}
    ${inv ? `<div class="hl warn">⚠ <b>Comando invertido.</b> Aqui se procurava a alternativa <b>${esc((q.stem.match(INVERT_RE) || [""])[0].toUpperCase())}</b>. Releia o enunciado procurando essa palavra antes de marcar.</div>` : ""}
    ${abs ? `<div class="hl">🧷 <b>Repare:</b> a alternativa que você marcou usa “${esc(abs)}”, um termo absoluto. Generalizações assim costumam deixar a afirmação falsa.</div>` : ""}
    ${X.f ? `<div class="flag"><b>Atenção ao gabarito:</b> ${esc(X.f)}</div>` : ""}
    ${kws.length ? `<div><div class="sec-l">🔑 Palavras-chave</div><div class="kws">${kws.map(k => `<span class="kw">${esc(k)}</span>`).join("")}</div></div>` : ""}
    ${X.r ? `<div class="ref"><b>📚 Fundamento:</b> ${esc(X.r)}</div>` : ""}
    ${hot && hot.ids.size > 3 ? `<div class="hot"><span>📈 <b>${esc(hot.label)}</b> aparece em <b>${hot.ids.size}</b> questões do banco.</span><button class="btn sm" data-rterm="${esc(hot.label)}">Treinar esse assunto</button></div>` : ""}`;
}
function examLabel(q){ const e = EXAMS[q.exam]; return `${BLOCKS[e.block].short} ${e.year||""} · ${e.short} · Q${q.num}`; }
function vQuiz(){
  if (!RUN) return vHome();
  const id = RUN.ids[RUN.i], q = Q[id], e = EXAMS[q.exam];
  const isSim = RUN.mode === "simulado", answered = RUN.done[id];
  const sel = RUN.sel[id], X = q.x || {};
  const showing = answered && !isSim;
  const opts = q.options.map((o, k) => {
    const L = "ABCDE"[k]; let cls = "opt";
    if (showing){ if (L === q.answer) cls += " right"; else if (L === sel) cls += " wrong"; }
    else if (L === sel) cls += " sel";
    if (!showing && RUN.cut[id] && RUN.cut[id][L]) cls += " cut";
    const why = "";
    return `<button class="${cls}" data-opt="${L}" ${showing || q.answer === "NULA" && answered ? "disabled" : ""}><span class="L" aria-hidden="true">${lab(q, L)}</span><span><span class="sr">${isCE(q) ? "" : `Alternativa ${L}: `}</span>${esc(o)}${showing && L === q.answer && q.answer !== "NULA" ? '<span class="mark">✓ gabarito</span>' : showing && L === sel && sel !== q.answer ? '<span class="mark">✗ sua resposta</span>' : ""}</span>${why}</button>`;
  }).join("");
  const pal = RUN.ids.length > 1 ? `<details class="card" ${RUN.ids.length <= 60 ? "" : ""}><summary class="small" style="cursor:pointer;font-weight:600">Ir para outra questão (${Object.keys(RUN.done).length}/${RUN.ids.length} respondidas)</summary><div class="palette" style="margin-top:12px">${RUN.ids.map((x, k) => {
      let c = ""; const qq = Q[x];
      if (RUN.done[x]) c = isSim ? "p-ans" : (RUN.sel[x] === qq.answer ? "p-ok" : "p-bad");
      if (qq.answer === "NULA") c += " p-null";
      if (k === RUN.i) c += " p-cur";
      return `<button class="${c}" data-jump="${k}" aria-label="Questão ${k+1}">${isSim || RUN.exam ? qq.num : k+1}</button>`; }).join("")}</div></details>` : "";
  const verdict = showing ? (q.answer === "NULA" ? "" : sel === q.answer
      ? `<div class="verdict ok"><canvas class="blotc ink" width="92" height="72" data-seed="${q.num*7+3}" data-color="var(--ok)"></canvas><span>Acertou! Gabarito: ${ansTxt(q, q.answer)}.</span></div>`
      : `<div class="verdict bad"><canvas class="blotc ink" width="92" height="72" data-seed="${q.num*5+1}" data-color="var(--bad)"></canvas><span>Você marcou ${ansTxt(q, sel)}. Gabarito: ${ansTxt(q, q.answer)}.</span></div>`) : "";
  const r = rec(id);
  const causeSel = r && r.cause || "";
  const explHTML = showing ? `<div class="expl">
      ${verdict}
      ${q.answer === "NULA" ? `<div class="anul"><b>Questão anulada pela banca.</b> Ela não conta pontos, mas vale como estudo.</div>` : ""}
      ${explBlocks(q, X, sel)}
      ${sel && sel !== q.answer && q.answer !== "NULA" ? `<div><div class="small" style="font-weight:600;margin-bottom:6px">Por que você errou? Marque pra acompanhar seus padrões de erro.</div><div class="causes">${CAUSES.map(([k, l]) => `<button data-cause="${k}" aria-pressed="${causeSel===k}">${l}</button>`).join("")}</div></div>` : ""}
    </div>` : "";
  const note = S.notes[id] || "";
  return `<section class="view" style="gap:14px">
    <div class="qhead">
      <button class="btn ghost sm" id="qexit">← Sair</button>
      <span class="modetag m-${isSim ? "simulado" : "estudo"}">${({simulado:"⏱️ Simulado", estudo:"📖 Estudando", erros:"🔁 Revisando erros", revisao:"🗓️ Revisão"})[RUN.mode] || "📖 Estudando"}</span>
      ${isSim ? `<span class="timer" id="timer" title="Tempo restante">${timeLeft()}</span>` : ""}
    </div>
    <div class="qprog"><span class="tab-nums">Questão <b>${RUN.i+1}</b> de ${RUN.ids.length}</span><span class="bar" aria-hidden="true"><i data-k="qprog" style="width:${(RUN.i+1)/RUN.ids.length*100}%"></i></span><span class="pct" aria-hidden="true">${Math.round((RUN.i+1)/RUN.ids.length*100)}%</span>
    </div>
    ${isSim ? `<div class="modeintro m-simulado" role="note"><span class="ic" aria-hidden="true">⏱️</span><span>Toque na alternativa e vá pra próxima. A resposta certa e a nota só aparecem quando você <b>entregar</b>.</span></div>` : !Object.keys(RUN.done).length && RUN.i === 0 ? `<div class="modeintro m-estudo" role="note"><span class="ic" aria-hidden="true">📖</span><span>Escolha uma alternativa e toque em <b>Ver resposta</b>. Logo abaixo aparece se acertou e a explicação.</span></div>` : ""}
    <div class="qcard">
      <div class="qmeta"><span class="chip">${esc(examLabel(q))}</span><span class="chip ${q.area==="sus"?"sus":"acc"}">${q.area==="sus"?"SUS":"Psicologia"}</span>${isCE(q) ? `<span class="chip">Certo ou errado</span>` : ""}</div>
      ${q.context ? `<details class="ctx" ${showing ? "" : "open"}><summary>Texto de apoio</summary>${esc(q.context)}</details>` : ""}
      ${X.img ? `<div class="flag">Esta questão usava uma imagem na prova original, que não pôde ser reproduzida. ${esc(X.img === true ? "" : X.img)}</div>` : ""}
      ${q.img ? `<figure class="fig"><img src="${esc(q.img)}" alt="Figura da questão ${q.num}"></figure>` : ""}
      ${INVERT_RE.test(q.stem) && !showing ? `<div class="cmdtip" role="note">⚠ Comando invertido: a questão pede a alternativa <b>${esc((q.stem.match(INVERT_RE) || [""])[0].toUpperCase())}</b>.</div>` : ""}
      <div class="stem">${markCommand(esc(q.stem))}</div>
      <div class="opts">${opts}</div>
      ${RUN.hint[id] && X.h && !showing ? `<div class="hint"><b>Dica:</b> ${esc(X.h)}</div>` : ""}
      <div class="qactions">
        ${!answered && !isSim && X.h && !RUN.hint[id] ? `<button class="btn sm" id="qhint">💡 Ver dica</button>` : ""}
        ${!answered && !isSim ? `<button class="btn sm ghost" id="qcut" title="Riscar alternativas que você já descartou" aria-label="Riscar alternativas">✂︎ Riscar</button>` : ""}
        <span class="grow"></span>
        ${showing ? `<button class="btn sm ${S.qcards.includes(id)?"pri":""}" id="qcard" aria-pressed="${S.qcards.includes(id)}">${S.qcards.includes(id)?"🃏 Está nos flashcards":"🃏 Virar flashcard"}</button>` : ""}
        <button class="btn sm ghost ${r&&r.fav?"on":""}" id="qfav" aria-pressed="${!!(r&&r.fav)}" title="Favoritar" aria-label="Favoritar">${r&&r.fav?"★":"☆"}</button>
        ${!answered && !isSim ? `<button class="btn pri" id="qconfirm" ${sel ? "" : "disabled"}>Ver resposta</button>` : ""}
      </div>
      ${explHTML}
      <details class="notebox" ${note ? "open" : ""}><summary>📝 Minha anotação${note ? "" : " (opcional)"}</summary><textarea id="qnote" class="note" aria-label="Minha anotação nesta questão" placeholder="Ex.: decorar que a Conferência de Saúde é a cada 4 anos (Lei 8.142, art. 1º)">${esc(note)}</textarea></details>
    </div>
    <div class="navq">
      <button class="btn" id="qprev" ${RUN.i ? "" : "disabled"}>← Anterior</button>
      ${isSim ? `<button class="btn" id="qfinish">Entregar</button>` : ""}
      <button class="btn ${answered || isSim ? "pri" : ""}" id="qnext">${RUN.i + 1 < RUN.ids.length ? (answered || isSim ? "Próxima →" : "Pular →") : (isSim ? "Entregar e ver nota" : "Concluir")}</button>
    </div>
    ${pal}
  </section>`;
}
let cutMode = false;
function bindQuiz(){
  if (!RUN) return;
  const id = RUN.ids[RUN.i], q = Q[id];
  document.querySelectorAll("[data-opt]").forEach(b => b.onclick = () => {
    if (RUN.done[id] && RUN.mode !== "simulado") return;
    const L = b.dataset.opt;
    if (cutMode){ RUN.cut[id] = RUN.cut[id] || {}; RUN.cut[id][L] = !RUN.cut[id][L]; render(); return; }
    RUN.sel[id] = L;
    if (RUN.mode === "simulado"){ RUN.done[id] = true; }
    if (RUN.mode !== "simulado" && S.prefs.oneTap) { doConfirm(); return; }
    render();
    const again = document.querySelector(`[data-opt="${L}"]`); if (again) again.focus({ preventScroll: true });
  });
  const doConfirm = () => {
    const L = RUN.sel[id]; if (!L || RUN.done[id] && RUN.mode !== "simulado") return;
    RUN.done[id] = true;
    if (RUN.mode !== "simulado"){
      if (q.answer !== "NULA"){ const res = recordAnswer(q, L, { hint: RUN.hint[id], mode: RUN.mode }); toastXP(res); }
    }
    cutMode = false; render();
    if (RUN.mode !== "simulado") { const ex = document.querySelector(".expl"); if (ex) ex.scrollIntoView({behavior: S.prefs.motion === "off" ? "auto" : "smooth", block:"nearest"}); } else if (RUN.i + 1 < RUN.ids.length) { RUN.i++; render(); }
  };
  const c = $("#qconfirm"); if (c) c.onclick = doConfirm;
  const fig = document.querySelector(".fig"); if (fig) fig.onclick = () => fig.classList.toggle("zoom");
  const h = $("#qhint"); if (h) h.onclick = () => { RUN.hint[id] = true; render(); };
  const cu = $("#qcut"); if (cu) { cu.setAttribute("aria-pressed", cutMode); if (cutMode) cu.classList.add("pri"); cu.onclick = () => { cutMode = !cutMode; render(); toast(cutMode ? "Toque nas alternativas pra riscar" : "Modo riscar desligado"); }; }
  const qc = $("#qcard"); if (qc) qc.onclick = () => { const k = S.qcards.indexOf(id); if (k < 0) { S.qcards.push(id); toast("Adicionada aos flashcards (Resumos › Flashcards)"); } else { S.qcards.splice(k, 1); toast("Removida dos flashcards"); } touch(); render(); };
  document.querySelectorAll("#main [data-rterm]").forEach(b => b.onclick = () => runTerm(b.dataset.rterm));
  $("#qfav").onclick = () => { const r = S.ans[id] || (S.ans[id] = { h: [], box: 0, due: 0 }); r.fav = !r.fav; touch(); render(); };
  $("#qprev").onclick = () => { RUN.i--; cutMode = false; render(); window.scrollTo({top:0}); };
  $("#qnext").onclick = () => { if (RUN.i + 1 < RUN.ids.length){ RUN.i++; cutMode = false; render(); window.scrollTo({top:0}); } else if (RUN.mode === "simulado") finishSim(); else finishStudy(); };
  const f = $("#qfinish"); if (f) f.onclick = () => confirmBox("Entregar o simulado agora? Questões em branco contam como erro.", "Entregar", finishSim);
  $("#qexit").onclick = () => { if (RUN.mode === "simulado" && Object.keys(RUN.done).length) confirmBox("Sair do simulado? As respostas marcadas não serão corrigidas.", "Sair", () => { RUN = null; go("provas"); }); else { const b = RUN.exam ? EXAMS[RUN.exam].block : null; RUN = null; if (b) { CUR_BLOCK = b; go("bloco"); } else go("inicio"); } };
  document.querySelectorAll("[data-jump]").forEach(b => b.onclick = () => { RUN.i = +b.dataset.jump; cutMode = false; render(); window.scrollTo({top:0}); });
  document.querySelectorAll("[data-cause]").forEach(b => b.onclick = () => { const r = S.ans[id]; if (!r) return; r.cause = r.cause === b.dataset.cause ? "" : b.dataset.cause; const last = r.h[r.h.length-1]; if (last) last.c = r.cause; touch(); render(); });
  const n = $("#qnote"); let nt = null;
  n.oninput = () => { clearTimeout(nt); nt = setTimeout(() => { const v = n.value; if (v.trim()) S.notes[id] = v; else delete S.notes[id]; checkBadges(); touch(); }, 700); };
}
function finishStudy(){
  const ids = RUN.ids, done = ids.filter(id => RUN.done[id] && Q[id].answer !== "NULA");
  const ok = done.filter(id => RUN.sel[id] === Q[id].answer).length;
  RESULT = { title: RUN.title, ids, sel: RUN.sel, ok, n: done.length, time: Date.now() - RUN.start, sim: false };
  RUN = null; VIEW = "resultado"; render(); window.scrollTo({top:0}); if (RESULT.n >= 5 && RESULT.ok / RESULT.n >= .7) setTimeout(burst, 450);
  if (RESULT.n >= 3) torcer(RESULT.n >= 5 && RESULT.ok / RESULT.n >= .7 ? "fimBom" : "fimOk", null, 1300);
}
let RESULT = null;
function finishSim(){
  clearInterval(tickT);
  const ids = RUN.ids, valid = ids.filter(id => Q[id].answer !== "NULA");
  let ok = 0;
  valid.forEach(id => { const L = RUN.sel[id]; if (L) { const res = recordAnswer(Q[id], L, { mode: "simulado" }); if (res.ok) ok++; } });
  const sim = { t: Date.now(), title: RUN.title, ok, n: valid.length, time: Date.now() - RUN.start };
  S.sims.push(sim); if (S.sims.length > 40) S.sims.shift();
  addXP(50); checkBadges(); touch();
  RESULT = { title: RUN.title, ids, sel: RUN.sel, ok, n: valid.length, time: sim.time, sim: true };
  RUN = null; VIEW = "resultado"; render(); window.scrollTo({top:0}); if (RESULT.n >= 5 && RESULT.ok / RESULT.n >= .7) setTimeout(burst, 450);
  torcer(RESULT.n >= 5 && RESULT.ok / RESULT.n >= .7 ? "fimBom" : "simulado", null, 3000);
}
function vResultado(){
  if (!RESULT) return vHome();
  const R = RESULT, p = R.n ? Math.round(R.ok / R.n * 100) : 0;
  const wrong = R.ids.filter(id => Q[id].answer !== "NULA" && R.sel[id] && R.sel[id] !== Q[id].answer);
  const blank = R.ids.filter(id => Q[id].answer !== "NULA" && !R.sel[id]);
  const byTopic = {}; R.ids.forEach(id => { const q = Q[id]; if (q.answer === "NULA") return; const t = byTopic[q.topic] || (byTopic[q.topic] = { ok: 0, n: 0 }); t.n++; if (R.sel[id] === q.answer) t.ok++; });
  return `<section class="view">
    <div class="hero"><div style="display:flex;flex-direction:column;gap:8px"><span class="eyebrow">${R.sim ? "Simulado entregue" : "Sessão concluída"}</span><h1 class="h1">${esc(R.title)}</h1>
    <p class="sub">${R.ok} acertos em ${R.n} questões${R.sim ? " · " + blank.length + " em branco" : ""} · tempo ${fmt(R.time)}${R.sim ? " · +50 XP pelo simulado" : ""}</p>
    <div class="row">${wrong.length ? `<button class="btn pri" id="redoWrong">Refazer as ${wrong.length} que errei</button>` : ""}<button class="btn" data-go="inicio">Voltar ao início</button></div></div>${ring(p/100, "de acerto", p + "%")}</div>
    <div class="card"><div class="h2" style="margin-bottom:12px">Desempenho por tema</div><div class="bars">${Object.entries(byTopic).sort((a,b) => a[1].ok/a[1].n - b[1].ok/b[1].n).map(([t,v]) => barRow(TOPIC_NAMES[t]||t, v.ok, v.n)).join("")}</div></div>
    ${wrong.length ? `<div class="card"><div class="h2" style="margin-bottom:6px">Onde você errou</div><div class="list">${wrong.map(id => liQ(Q[id], `marcou ${ansTxt(Q[id], R.sel[id])} · gabarito ${ansTxt(Q[id], Q[id].answer)}`)).join("")}</div></div>` : ""}
  </section>`;
}
function barRow(label, ok, n){ const p = n ? ok / n : 0; return `<div class="bar"><span class="lab" title="${esc(label)}">${esc(label)}</span><div class="meter"><i class="m-ok" style="width:${p*100}%"></i><i class="m-bad" style="width:${n ? (1-p)*100 : 0}%"></i></div><span class="val">${n ? `${ok}/${n} · ${Math.round(p*100)}%` : "—"}</span></div>`; }
function liQ(q, extra){
  const e = EXAMS[q.exam];
  return `<button class="li" data-open="${q.id}"><span class="s">${esc(q.stem)}</span><span class="m"><span>${esc(examLabel(q))}</span><span class="chip">${esc(TOPIC_NAMES[q.topic]||"")}</span>${extra ? `<span class="chip bad">${esc(extra)}</span>` : ""}</span><span class="r muted">›</span></button>`;
}

/* ------------------------------------------------------------ erros */
let ERR_FILTER = { block: "", topic: "", cause: "" };
function vErros(){
  let qs = DATA.questions.filter(q => isWrongNow(q.id));
  const total = qs.length;
  const causeCount = {}; qs.forEach(q => { const c = rec(q.id).cause || "sem"; causeCount[c] = (causeCount[c]||0) + 1; });
  if (ERR_FILTER.block) qs = qs.filter(q => EXAMS[q.exam].block === ERR_FILTER.block);
  if (ERR_FILTER.topic) qs = qs.filter(q => q.topic === ERR_FILTER.topic);
  if (ERR_FILTER.cause) qs = qs.filter(q => (rec(q.id).cause || "sem") === ERR_FILTER.cause);
  if (!total) return `<section class="view"><div><span class="eyebrow">Caderno de erros</span><h1 class="h1">Nenhum erro pendente</h1></div><div class="card empty"><canvas class="blotc" width="240" height="180" data-seed="3"></canvas>Quando você errar uma questão, ela aparece aqui até você acertar de novo.</div></section>`;
  return `<section class="view">
    <div><span class="eyebrow">Caderno de erros</span><h1 class="h1">${total} ${total === 1 ? "questão" : "questões"} pra resolver</h1><p class="sub">Cada uma sai daqui quando você acertar de novo. Marque o motivo do erro depois de responder: assim você descobre se o problema é conteúdo, leitura do comando ou pegadinha.</p></div>
    <div class="card"><div class="h2" style="margin-bottom:12px">Seus motivos de erro</div><div class="bars">${[...CAUSES, ["sem","Sem motivo marcado"]].filter(([k]) => causeCount[k]).map(([k,l]) => `<div class="bar"><span class="lab">${esc(l)}</span><div class="meter"><i class="m-bad" style="width:${causeCount[k]/total*100}%"></i></div><span class="val">${causeCount[k]}</span></div>`).join("")}</div></div>
    <details class="filt" ${innerWidth > 680 || ERR_FILTER.block || ERR_FILTER.topic || ERR_FILTER.cause ? "open" : ""}><summary>Filtros${[ERR_FILTER.block, ERR_FILTER.topic, ERR_FILTER.cause].filter(Boolean).length ? ` (${[ERR_FILTER.block, ERR_FILTER.topic, ERR_FILTER.cause].filter(Boolean).length} ativos)` : ""}</summary><div class="filters">
      <select class="sel" id="ef-block" aria-label="Bloco"><option value="">Todos os blocos</option>${Object.entries(BLOCKS).map(([k,b]) => `<option value="${k}" ${ERR_FILTER.block===k?"selected":""}>${esc(b.name)}</option>`).join("")}</select>
      <select class="sel" id="ef-topic" aria-label="Tema"><option value="">Todos os temas</option>${Object.entries(TOPIC_NAMES).map(([k,l]) => `<option value="${k}" ${ERR_FILTER.topic===k?"selected":""}>${esc(l)}</option>`).join("")}</select>
      <select class="sel" id="ef-cause" aria-label="Motivo"><option value="">Todos os motivos</option>${[...CAUSES,["sem","Sem motivo marcado"]].map(([k,l]) => `<option value="${k}" ${ERR_FILTER.cause===k?"selected":""}>${esc(l)}</option>`).join("")}</select>
    </div></details>
    <button class="btn pri errrun" id="errRun" ${qs.length?"":"disabled"}>Refazer ${qs.length} ${qs.length===1?"questão":"questões"}</button>
    <div class="card list">${qs.map(q => { const r = rec(q.id), last = r.h[r.h.length-1], nErr = r.h.filter(h => !h.ok).length; return liQ(q, `marcou ${ansTxt(q, last.a)} · gab. ${ansTxt(q, q.answer)}${nErr>1?" · errou "+nErr+"x":""}`); }).join("") || `<div class="empty">Nada com esses filtros.</div>`}</div>
  </section>`;
}
function bindErros(){
  ["block","topic","cause"].forEach(k => { const el = $("#ef-" + k); if (el) el.onchange = () => { ERR_FILTER[k] = el.value; render(); }; });
  const b = $("#errRun"); if (b) b.onclick = () => {
    let qs = DATA.questions.filter(q => isWrongNow(q.id));
    if (ERR_FILTER.block) qs = qs.filter(q => EXAMS[q.exam].block === ERR_FILTER.block);
    if (ERR_FILTER.topic) qs = qs.filter(q => q.topic === ERR_FILTER.topic);
    if (ERR_FILTER.cause) qs = qs.filter(q => (rec(q.id).cause || "sem") === ERR_FILTER.cause);
    startRun(shuffle(qs.map(q => q.id)), { mode: "erros", title: "Caderno de erros" });
  };
}

/* ------------------------------------------------------------ revisão */
function vRevisao(){
  const dueQs = DATA.questions.filter(q => due(q.id));
  const soon = DATA.questions.filter(q => { const r = rec(q.id); return r && r.due > Date.now() && r.due < Date.now() + 7*DAY; }).length;
  const favs = DATA.questions.filter(q => rec(q.id) && rec(q.id).fav);
  const boxes = [0,0,0,0,0,0]; Object.entries(S.ans).forEach(([id,r]) => { if (Q[id] && r.h.length) boxes[r.box||0]++; });
  return `<section class="view">
    <div><span class="eyebrow">Revisão espaçada</span><h1 class="h1">${dueQs.length ? dueQs.length + (dueQs.length === 1 ? " questão" : " questões") + " pra revisar hoje" : "Revisão em dia"}</h1><p class="sub">Toda questão respondida entra numa caixa. Acertou, ela sobe e volta mais tarde (1 → 3 → 7 → 16 → 35 dias). Errou, volta pra caixa 1 e reaparece amanhã. É o jeito de fixar a matéria sem reler tudo.</p></div>
    <div class="row"><button class="btn pri" id="revRun" ${dueQs.length?"":"disabled"}>Revisar agora</button>${favs.length ? `<button class="btn" id="favRun">Treinar favoritas (${favs.length})</button>` : ""}</div>
    <div class="card"><div class="h2" style="margin-bottom:12px">Suas caixas</div><div class="bars">${[1,2,3,4,5].map(b => `<div class="bar"><span class="lab">Caixa ${b} · volta em ${BOXES[b]} ${BOXES[b]>1?"dias":"dia"}</span><div class="meter"><i class="m-ok" style="width:${boxes[b]/Math.max(1,answeredCount())*100}%;background:var(--accent)"></i></div><span class="val">${boxes[b]}</span></div>`).join("")}</div><p class="small muted" style="margin:12px 0 0">${soon} questões voltam nos próximos 7 dias.</p></div>
    ${dueQs.length ? `<div class="card list">${dueQs.slice(0,40).map(q => liQ(q)).join("")}</div>` : `<div class="card empty"><canvas class="blotc" width="240" height="180" data-seed="11"></canvas>Responda questões nas provas e elas começam a aparecer aqui no dia certo.</div>`}
  </section>`;
}

/* ------------------------------------------------------------ notas */
function vNotas(){
  const ids = Object.keys(S.notes).filter(id => Q[id] && S.notes[id].trim());
  return `<section class="view">
    <div><span class="eyebrow">Anotações</span><h1 class="h1">Meu caderno</h1><p class="sub">Um espaço livre pra resumos, mnemônicos e dúvidas pra levar pra supervisão. Abaixo ficam também as anotações que você fez dentro das questões.</p></div>
    <div style="display:flex;flex-direction:column;gap:6px"><label for="journal" class="small" style="font-weight:600">Caderno livre</label><textarea id="journal" class="journal" placeholder="Ex.: Lei 8.142 → Conselho (permanente, deliberativo, paritário) × Conferência (a cada 4 anos)…">${esc(S.journal)}</textarea><span class="small muted" id="jstat">Salva sozinho enquanto você escreve.</span></div>
    <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:6px"><div class="h2">Anotações nas questões (${ids.length})</div>${ids.length ? `<button class="btn sm" id="noteRun">Revisar essas questões</button>` : ""}</div>
    ${ids.length ? `<div class="list">${ids.map(id => `<button class="li" data-open="${id}"><span class="s" style="font-family:var(--f-ui);font-size:14.5px">${esc(S.notes[id])}</span><span class="m">${esc(examLabel(Q[id]))}</span><span class="r muted">›</span></button>`).join("")}</div>` : `<p class="muted small">Ainda não tem nenhuma. Dentro de cada questão há um campo "Minha anotação".</p>`}</div>
    <div class="card row" style="justify-content:space-between"><span class="small muted">Cópia de segurança, meta diária, tema, fonte e apagar dados ficam em Ajustes.</span><button class="btn sm" data-go="ajustes">Abrir Ajustes</button></div>
  </section>`;
}
function bindNotas(){
  const j = $("#journal"); let jt = null;
  j.oninput = () => { clearTimeout(jt); $("#jstat").textContent = "Salvando…"; jt = setTimeout(() => { S.journal = j.value; touch(); $("#jstat").textContent = "Salvo."; }, 800); };
  const nr = $("#noteRun"); if (nr) nr.onclick = () => startRun(Object.keys(S.notes).filter(id => Q[id] && S.notes[id].trim()), { mode: "estudo", title: "Questões anotadas" });
}
async function exportData(){
  const txt = JSON.stringify(S);
  const name = "psi-residencia-progresso-" + today() + ".json";
  try {
    const url = URL.createObjectURL(new Blob([txt], { type: "application/json" }));
    const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000); toast("Cópia baixada: " + name);
  } catch(e) { toast("Não foi possível baixar a cópia neste navegador."); }
}

/* ------------------------------------------------------------ stats */
function vStats(){
  const L = levelOf(S.xp);
  const days = []; for (let k = 13; k >= 0; k--) { const t = Date.now() - k*DAY; days.push([new Date(t), S.days[today(t)] || 0]); }
  const mx = Math.max(5, ...days.map(d => d[1]));
  const topic = {}; Object.entries(S.ans).forEach(([id,r]) => { const q = Q[id]; if (!q || !r.h.length) return; const t = topic[q.topic] || (topic[q.topic] = { ok:0, n:0 }); t.n++; if (r.h[r.h.length-1].ok) t.ok++; });
  const sus = areaStats("sus"), psi = areaStats("psi");
  return `<section class="view">
    <div><span class="eyebrow">Progresso</span><h1 class="h1">${esc(L.name)}</h1><p class="sub">${S.xp} XP${L.next ? ` · faltam ${L.to - S.xp} para ${esc(L.next)}` : ""}. Acertar vale 10 XP (6 com dica), errar vale 2 pelo esforço, 5 acertos seguidos dão +5, e acertar uma que você já tinha errado dá +4.</p></div>
    <div class="card"><div class="h2" style="margin-bottom:12px">Últimos 14 dias</div><div class="days">${days.map(([d,n],k) => `<i class="${k === 13 ? "td" : ""}" style="height:${n/mx*100}%;--d:${k}" title="${d.toLocaleDateString("pt-BR")}: ${n}"></i>`).join("")}</div><div class="daysl">${days.map(([d]) => `<span>${d.getDate()}</span>`).join("")}</div></div>
    <div class="grid2">
      <div class="card"><div class="h2" style="margin-bottom:12px">SUS × Psicologia</div><div class="bars">${barRow("Conhecimentos de SUS", sus.ok, sus.n)}${barRow("Conhecimentos de Psicologia", psi.ok, psi.n)}</div></div>
      <div class="card"><div class="h2" style="margin-bottom:12px">Por bloco</div><div class="bars">${Object.keys(BLOCKS).map(b => { const st = statsFor(blockQs(b)); return barRow(BLOCKS[b].short, st.ok, st.done); }).join("")}</div></div>
    </div>
    <div class="card"><div class="h2" style="margin-bottom:12px">Por tema (do pior para o melhor)</div><div class="bars">${Object.entries(topic).sort((a,b) => a[1].ok/a[1].n - b[1].ok/b[1].n).map(([t,v]) => barRow(TOPIC_NAMES[t]||t, v.ok, v.n)).join("") || `<p class="muted small">Responda algumas questões para ver seus temas fortes e fracos.</p>`}</div></div>
    ${S.sims.length ? `<div class="card"><div class="h2" style="margin-bottom:6px">Simulados</div><div class="list">${S.sims.slice().reverse().map(s => `<div class="li" style="cursor:default"><span class="s" style="font-family:var(--f-ui)">${esc(s.title)}</span><span class="m">${new Date(s.t).toLocaleDateString("pt-BR")} · ${fmt(s.time)}</span><span class="r tab-nums"><b>${s.ok}/${s.n}</b></span></div>`).join("")}</div></div>` : ""}
    <div><div class="h2" style="margin-bottom:12px">Conquistas</div><div class="badges">${BADGES.map(([id,n,d],i) => `<div class="badge ${S.badges[id]?"":"off"}"><canvas class="blotc" width="88" height="68" data-seed="${20+i}"></canvas><span class="t">${esc(n)}</span><span class="d">${esc(d)}</span></div>`).join("")}</div></div>
  </section>`;
}
function bindStats(){}

/* ------------------------------------------------------------ preferences (aparência / acessibilidade) */
const FS_STEPS = [[0.9,"P"],[1,"M"],[1.1,"G"],[1.22,"GG"],[1.36,"XG"]];
const LH = { compacto: 1.5, normal: 1.62, amplo: 1.85 };
const MEASURE = { estreita: "60ch", normal: "70ch", ampla: "92ch" };
function applyPrefs(){
  const P = S.prefs, R = document.documentElement;
  R.classList.add("no-tr"); requestAnimationFrame(() => requestAnimationFrame(() => R.classList.remove("no-tr")));
  if (P.theme === "auto") R.removeAttribute("data-theme"); else R.dataset.theme = P.theme;
  R.dataset.read = P.read; R.dataset.ui = P.ui;
  R.style.setProperty("--fs", P.fs);
  R.style.setProperty("--lh", LH[P.lh] || LH.normal);
  R.style.setProperty("--measure", MEASURE[P.measure] || MEASURE.normal);
  if (P.contrast) R.dataset.contrast = "high"; else delete R.dataset.contrast;
  if (P.motion === "off") R.dataset.motion = "off"; else delete R.dataset.motion;
  R.dataset.zen = P.zen ? "1" : "0";
  if (window.Torcida) Torcida.config({ modo: tcModo(), foco: !!P.zen, animar: P.motion !== "off", nome: P.name });
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = getComputedStyle(R).getPropertyValue("--paper").trim() || "#f6f5f9";
  const logo = $("#logo"); if (logo) drawBlot(logo, 42);
}
try { matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { if (S.prefs.theme === "auto") { applyPrefs(); render(); } }); } catch(e) {}

/* ------------------------------------------------------------ apagar dados (com desfazer) */
const UNDO_KEY = "psires.undo";
function getUndo(){ try { return JSON.parse(localStorage.getItem(UNDO_KEY) || "null"); } catch(e) { return null; } }
function destroy(what, fn){
  try { localStorage.setItem(UNDO_KEY, JSON.stringify({ t: Date.now(), what, S })); } catch(e) {}
  fn();
  S.upd = Date.now(); saveLocal(); scheduleSync(); applyPrefs(); render();
  toast(what + " — dá pra desfazer aqui em Ajustes");
}
function doUndo(){
  const u = getUndo(); if (!u) return;
  S = normalize(u.S); S.upd = Date.now(); saveLocal(); scheduleSync();
  try { localStorage.removeItem(UNDO_KEY); } catch(e) {}
  applyPrefs(); render(); toast("Pronto, desfeito: " + u.what.toLowerCase());
}
function scopeIds(scope){
  if (scope === "all") return DATA.questions.map(q => q.id);
  if (scope.startsWith("b:")) return blockQs(scope.slice(2)).map(q => q.id);
  if (scope.startsWith("e:")) return examQs(scope.slice(2)).map(q => q.id);
  return [];
}
function scopeName(scope){
  if (scope === "all") return "todas as provas";
  if (scope.startsWith("b:")) return "o bloco " + BLOCKS[scope.slice(2)].name;
  const e = EXAMS[scope.slice(2)]; return (e.year ? e.year + " · " : "") + e.title;
}
function resetAnswers(scope){
  scopeIds(scope).forEach(id => { const r = S.ans[id]; if (!r) return; if (r.fav) S.ans[id] = { h: [], box: 0, due: 0, fav: true }; else delete S.ans[id]; });
  if (scope === "all" || (S.lastExam && scope === "e:" + S.lastExam) || (S.lastExam && scope === "b:" + EXAMS[S.lastExam]?.block)) S.lastExam = null;
}
const bytes = n => n > 1048576 ? (n/1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n/1024)) + " KB";

/* ------------------------------------------------------------ view: ajustes */
let SCOPE = "all";
function seg(key, items, cur){ return `<div class="seg" role="group">${items.map(([v, l, aria]) => `<button data-pref="${key}" data-val="${v}" aria-pressed="${String(cur) === String(v)}" ${aria ? `aria-label="${esc(aria)}"` : ""}>${l}</button>`).join("")}</div>`; }
function sw(key, on, label){ return `<button class="switch" role="switch" aria-checked="${!!on}" data-toggle="${key}" aria-label="${esc(label)}"></button>`; }
function setrow(label, help, ctl, id){ return `<div class="setrow"${id ? ` id="${id}"` : ""}><span class="lab">${label}</span>${help ? `<span class="help">${help}</span>` : ""}<div class="ctl">${ctl}</div></div>`; }
function vAjustes(){
  const P = S.prefs, u = getUndo();
  const answered = answeredCount(), nNotes = Object.values(S.notes).filter(t => t && t.trim()).length + (S.journal.trim() ? 1 : 0);
  const nFav = Object.values(S.ans).filter(r => r.fav).length;
  let size = 0; try { size = (localStorage.getItem(LS_KEY) || "").length * 2; } catch(e) {}
  const THEMES = [["auto","Auto","linear-gradient(135deg,#f6f5f9 50%,#15141b 50%)"],["light","Claro","#ffffff"],["sepia","Sépia","#f3ead6"],["dark","Escuro","#1e1c26"]];
  return `<section class="view">
    <div><span class="eyebrow">Ajustes</span><h1 class="h1">Do seu jeito</h1><p class="sub">Tema, tamanho de letra e fonte valem pra todo o app. Tudo fica salvo neste navegador junto com o seu progresso.</p></div>
    ${u ? `<div class="undo" role="status"><span style="flex:1;min-width:200px"><b>Última exclusão:</b> ${esc(u.what)} <span class="muted small">(${new Date(u.t).toLocaleString("pt-BR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})})</span></span><button class="btn sm pri" id="undoBtn">Desfazer</button></div>` : ""}

    <div class="card set">
      <div class="h2">Aparência</div>
      <div class="setrow"><span class="lab">Tema</span><span class="help">Sépia cansa menos a vista em sessões longas. Automático segue o tema do aparelho.</span><div class="ctl"><div class="swatches" role="group" aria-label="Tema">${THEMES.map(([v,l,bg]) => `<button class="swatch" data-pref="theme" data-val="${v}" aria-pressed="${P.theme===v}"><i style="background:${bg}"></i>${l}</button>`).join("")}</div></div></div>
      ${setrow("Alto contraste", "Textos secundários e bordas mais fortes.", sw("contrast", P.contrast, "Alto contraste"))}
      ${setrow("Fonte das questões", "Moderna é a padrão. Alta legibilidade (Atkinson Hyperlegible) foi criada para quem tem baixa visão ou se cansa com letras parecidas. Livro (Literata) imita a leitura de um livro.", seg("read", [["inter","Moderna"],["atkinson","Alta legibilidade"],["literata","Livro"]], P.read))}
      ${setrow("Fonte dos menus", "", seg("ui", [["inter","Moderna"],["atkinson","Alta legibilidade"]], P.ui))}
      ${setrow("Tamanho do texto", `Atual: ${Math.round(P.fs*100)}%`, seg("fs", FS_STEPS.map(([v,l]) => [v, l, "Tamanho " + l]), P.fs))}
      ${setrow("Espaço entre linhas", "", seg("lh", [["compacto","Compacto"],["normal","Normal"],["amplo","Amplo"]], P.lh))}
      ${setrow("Largura do texto", "Linhas mais curtas são mais fáceis de acompanhar.", seg("measure", [["estreita","Estreita"],["normal","Normal"],["ampla","Ampla"]], P.measure))}
      ${setrow("Reduzir animações", "Desliga transições e animações.", sw("motion", P.motion === "off", "Reduzir animações"))}
      <div class="preview" aria-label="Prévia do texto">De acordo com a Lei nº 8.142/1990, a Conferência de Saúde reúne-se a cada quatro anos, com representação dos vários segmentos sociais, para avaliar a situação de saúde e propor diretrizes.</div>
    </div>

    <div class="card set">
      <div class="h2">Estudo</div>
      ${setrow(`<label for="pname">Seu nome</label>`, "Aparece na saudação da tela inicial.", `<input id="pname" class="inp" maxlength="30" placeholder="Opcional" value="${esc(P.name)}" autocomplete="given-name">`)}
      ${setrow(`<label for="goal">Meta diária</label>`, "Quantas questões por dia contam como meta cumprida.", `<select class="sel" id="goal">${[10,15,20,30,40,50,80].map(n => `<option value="${n}" ${S.goal===n?"selected":""}>${n} questões</option>`).join("")}</select>`)}
      ${setrow("Questões por treino rápido", "", seg("mixN", [[10,"10"],[20,"20"],[30,"30"],[50,"50"]], P.mixN))}
      ${setrow("Responder com um toque", "Tocar na alternativa já confirma, sem o botão Confirmar. Não vale para simulados.", sw("oneTap", P.oneTap, "Responder com um toque"))}
      ${setrow("Imagem da tela inicial", "Mostra a mensagem e o desenho de vocês no topo do Início.", sw("cover", S.prefs.cover !== false, "Mostrar imagem na tela inicial"))}
      ${setrow("Torcida do Magdiel", "<b>Sempre por perto</b>: ele fica num cantinho, passeia e de vez em quando some e volta (toque nele pra ele falar). <b>Só nos momentos</b>: aparece só pra comemorar ou apoiar e some. Nunca aparece durante o simulado nem no modo foco.", seg("torcida", [["sempre","Sempre por perto"],["momentos","Só nos momentos"],["off","Desligada"]], tcModo()))}
      ${setrow("Modo foco", "Esconde XP, nível e sequência de dias pra estudar sem distração.", sw("zen", P.zen, "Modo foco"))}
    </div>

    <div class="card set">
      <div class="h2">Cópia de segurança</div>
      <p class="small muted" style="margin:0">Seu progresso (${answered} questões respondidas, ${nNotes} anotações) ocupa cerca de ${bytes(size)} neste navegador. Baixe uma cópia de vez em quando, e use "Importar" para restaurar ou levar para outro computador.</p>
      <div class="row"><button class="btn" id="exp">Baixar cópia (.json)</button><label class="btn" for="imp" tabindex="0" id="impLbl">Importar cópia</label><input type="file" id="imp" accept="application/json,.json" hidden></div>
    </div>

    <div class="card set dz">
      <div class="h2">Apagar dados</div>
      <p class="small muted" style="margin:0">Antes de apagar, o app guarda uma cópia da situação anterior: dá pra desfazer a última exclusão logo acima. Mesmo assim, se for algo grande, baixe uma cópia antes.</p>
      ${setrow(`<label for="scope">Zerar respostas</label>`, "Apaga acertos, erros, caderno de erros e revisão do que você escolher. Anotações e favoritas ficam.", `<div class="row"><select class="sel" id="scope"><option value="all">Todas as provas</option>${Object.entries(BLOCKS).map(([b,B]) => `<optgroup label="${esc(B.name)}"><option value="b:${b}" ${SCOPE==="b:"+b?"selected":""}>Bloco inteiro · ${esc(B.short)}</option>${DATA.exams.filter(e => e.block === b).map(e => `<option value="e:${e.id}" ${SCOPE==="e:"+e.id?"selected":""}>${esc((e.year ? e.year + " · " : "") + e.short)}</option>`).join("")}</optgroup>`).join("")}</select><button class="btn danger" id="rstAns">Zerar</button></div>`)}
      ${setrow("Anotações", `${nNotes} no total (questões + caderno livre).`, `<button class="btn danger" id="rstNotes" ${nNotes ? "" : "disabled"}>Apagar anotações</button>`)}
      ${setrow("Favoritas", `${nFav} marcadas.`, `<button class="btn danger" id="rstFav" ${nFav ? "" : "disabled"}>Limpar favoritas</button>`)}
      ${setrow("Flashcards", `${S.mycards.length} cards seus, ${S.qcards.length} questões salvas, ${Object.keys(S.fc).length} com histórico de revisão.`, `<button class="btn danger" id="rstFc" ${Object.keys(S.fc).length || S.mycards.length || S.qcards.length ? "" : "disabled"}>Zerar flashcards</button>`)}
      ${setrow("XP, nível e conquistas", "Zera XP, conquistas, sequência de dias e histórico de simulados. As respostas ficam.", `<button class="btn danger" id="rstGame">Zerar gamificação</button>`)}
      ${setrow("Ajustes", "Volta tema, fonte e tamanho ao padrão.", `<button class="btn" id="rstPrefs">Restaurar padrão</button>`)}
      ${setrow("Começar do zero", "Apaga TUDO: respostas, erros, revisão, anotações, favoritas, flashcards, XP e simulados. Os ajustes de aparência ficam.", `<button class="btn danger fill" id="rstAll">Apagar tudo</button>`)}
    </div>

    <div class="card set">
      <div class="h2">Sobre</div>
      <p class="small muted" style="margin:0">${DATA.questions.length} questões de ${DATA.exams.length} cadernos, todas com gabarito oficial, dica e explicação com fonte. Fontes: Inter, Atkinson Hyperlegible e Literata (licença livre SIL OFL, na pasta "fontes"). Funciona sem internet.</p>
      <div class="small"><b>Atalhos de teclado na questão:</b> <span class="kbd">A</span>–<span class="kbd">E</span> ou <span class="kbd">1</span>–<span class="kbd">5</span> marcam · <span class="kbd">Enter</span> confirma/avança · <span class="kbd">←</span> <span class="kbd">→</span> anterior/próxima · <span class="kbd">H</span> dica · <span class="kbd">F</span> favoritar · <span class="kbd">X</span> riscar · <span class="kbd">Esc</span> fecha avisos.</div>
    </div>
  </section>`;
}
function bindAjustes(){
  const refocus = sel => { const el = document.querySelector(sel); if (el) el.focus({ preventScroll: true }); };
  document.querySelectorAll("[data-pref]").forEach(b => b.onclick = () => {
    const k = b.dataset.pref, raw = b.dataset.val;
    S.prefs[k] = (k === "fs" || k === "mixN") ? +raw : raw;
    applyPrefs(); touch(); render(); refocus(`[data-pref="${k}"][data-val="${raw}"]`);
    if (k === "torcida" && raw !== "off" && window.Torcida) setTimeout(() => Torcida.agora("oi"), 300);
  });
  document.querySelectorAll("[data-toggle]").forEach(b => b.onclick = () => {
    const k = b.dataset.toggle;
    if (k === "motion") S.prefs.motion = S.prefs.motion === "off" ? "auto" : "off"; else S.prefs[k] = !S.prefs[k];
    applyPrefs(); touch(); render(); refocus(`[data-toggle="${k}"]`);
  });
  const nm = $("#pname"); let nt = null; nm.oninput = () => { clearTimeout(nt); nt = setTimeout(() => { S.prefs.name = nm.value.trim(); touch(); }, 500); };
  $("#goal").onchange = e => { S.goal = +e.target.value; touch(); renderHeader(); toast("Meta diária: " + S.goal + " questões"); };
  $("#exp").onclick = exportData;
  $("#impLbl").onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("#imp").click(); } };
  $("#imp").onchange = ev => { const f = ev.target.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { try { const d = JSON.parse(rd.result); if (!d || typeof d !== "object" || !d.ans) throw 0; confirmBox("Substituir o progresso atual por esta cópia?", "Importar", () => destroy("Importação de cópia (progresso anterior substituído)", () => { S = normalize(d); })); } catch(e){ toast("Esse arquivo não é uma cópia válida do Psi Residência."); } ev.target.value = ""; }; rd.readAsText(f); };
  const ub = $("#undoBtn"); if (ub) ub.onclick = doUndo;
  $("#scope").onchange = e => { SCOPE = e.target.value; };
  $("#rstAns").onclick = () => {
    SCOPE = $("#scope").value; const n = scopeIds(SCOPE).filter(id => S.ans[id] && S.ans[id].h.length).length;
    if (!n) { toast("Nada respondido em " + scopeName(SCOPE) + "."); return; }
    confirmBox(`Zerar ${n} ${n === 1 ? "resposta" : "respostas"} de ${scopeName(SCOPE)}?`, "Zerar", () => destroy(`Respostas de ${scopeName(SCOPE)} zeradas`, () => resetAnswers(SCOPE)), { danger: true, detail: "Saem também do caderno de erros e da revisão. Anotações e favoritas ficam." });
  };
  $("#rstNotes").onclick = () => confirmBox("Apagar todas as anotações (das questões e do caderno livre)?", "Apagar", () => destroy("Anotações apagadas", () => { S.notes = {}; S.journal = ""; }), { danger: true });
  $("#rstFav").onclick = () => confirmBox("Desmarcar todas as favoritas?", "Limpar", () => destroy("Favoritas limpas", () => { Object.entries(S.ans).forEach(([id, r]) => { if (r.fav) { delete r.fav; if (!r.h.length) delete S.ans[id]; } }); }), { danger: true });
  $("#rstFc").onclick = () => confirmBox("Zerar os flashcards? Apaga seus cards, as questões salvas como card e o histórico de revisão dos cards.", "Zerar", () => destroy("Flashcards zerados", () => { S.fc = {}; S.mycards = []; S.qcards = []; S.fcdays = {}; }), { danger: true });
  $("#rstGame").onclick = () => confirmBox("Zerar XP, nível, conquistas, sequência de dias e histórico de simulados?", "Zerar", () => destroy("XP, nível e conquistas zerados", () => { S.xp = 0; S.badges = {}; S.days = {}; S.sims = []; S.run = 0; S.bestRun = 0; }), { danger: true, detail: "Suas respostas, erros e anotações continuam." });
  $("#rstPrefs").onclick = () => { S.prefs = { ...PREF_DEF, name: S.prefs.name }; applyPrefs(); touch(); render(); toast("Ajustes de aparência restaurados"); };
  $("#rstAll").onclick = () => confirmBox("Apagar TODO o progresso e começar do zero?", "Apagar tudo", () => destroy("Todo o progresso apagado", () => { const prefs = S.prefs; S = blank(); S.prefs = prefs; }), { danger: true, typed: "APAGAR", detail: "Respostas, caderno de erros, revisão, anotações, favoritas, XP, conquistas e simulados. Os ajustes de aparência ficam. Você ainda poderá desfazer logo depois, neste mesmo navegador." });
}

/* ------------------------------------------------------------ keyboard shortcuts + on-screen keyboard */
document.addEventListener("keydown", e => {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || $(".modal")) return;
  const tag = (e.target.tagName || "").toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select" || e.target.isContentEditable) return;
  if (VIEW !== "quiz" || !RUN) return;
  const k = e.key.toLowerCase(), click = sel => { const el = $(sel); if (el && !el.disabled) { el.click(); return true; } return false; };
  let map = { "1":"a","2":"b","3":"c","4":"d","5":"e" }, L = map[k] || k;
  const cq = Q[RUN.ids[RUN.i]]; if (cq && isCE(cq) && (k === "c" || k === "e")) L = k === "c" ? "a" : "b";
  if (/^[a-e]$/.test(L) && !(tag === "button" && (k === " "))) { if (click(`[data-opt="${L.toUpperCase()}"]`)) e.preventDefault(); return; }
  if (k === "enter" && ((tag !== "button" && tag !== "summary" && tag !== "a") || e.target.matches("[data-opt]"))) { if (!click("#qconfirm")) click("#qnext"); e.preventDefault(); return; }
  if (k === "arrowright" || k === "n") { if (click("#qnext")) e.preventDefault(); return; }
  if (k === "arrowleft" || k === "p") { if (click("#qprev")) e.preventDefault(); return; }
  if (k === "h") { click("#qhint"); return; }
  if (k === "f") { click("#qfav"); return; }
  if (k === "x") { click("#qcut"); return; }
});
const COARSE = matchMedia("(pointer:coarse)");
document.addEventListener("focusin", e => { if (COARSE.matches && e.target.matches("textarea,input:not([type=file]),select")) document.body.classList.add("kb"); });
document.addEventListener("focusout", () => setTimeout(() => { const a = document.activeElement; if (!a || !a.matches || !a.matches("textarea,input:not([type=file]),select")) document.body.classList.remove("kb"); }, 60));

/* ------------------------------------------------------------ análise destacada (usada na explicação) */
const INVERT_RE = /\b(INCORRETA|INCORRETO|INCORRETAS|EXCETO|NÃO|FALSA|exceto|incorreta|incorreto|à exceção)\b/;
const ABS_RE = /\b(sempre|nunca|apenas|somente|exclusivamente|unicamente|jamais|independentemente|obrigatoriamente|qualquer circunstância|todo e qualquer)\b/i;
function splitKey(e){
  if (!e) return ["", ""];
  const s = e.trim();
  const re = /[.!?](?=\s+(?:[A-ZÀ-Ú"“(*]|$))/g; let m, cut = -1, n = 0;
  const ABBR = /(?:\b(?:art|arts|inc|n|nº|p|pp|ed|al|Res|Dr|Dra|Sr|Sra|ex|cap|vol|fig|Prof|Profa|etc|aprox|séc|LC|EC)|\b[A-Z]|§ ?\d+)$/;
  while ((m = re.exec(s))) { if (ABBR.test(s.slice(0, m.index))) continue; n++; const pos = m.index + 1; if (pos >= 45 || n >= 2) { cut = pos; break; } cut = pos; }
  if (cut < 0 || cut >= s.length - 2) return [s, ""];
  return [s.slice(0, cut).trim(), s.slice(cut).trim()];
}
function keywords(e){
  const out = [], seen = new Set();
  (e || "").replace(/\*\*(.+?)\*\*/g, (_, t) => {
    t = t.replace(/[.:;,]+$/, "").trim(); const k = t.toLowerCase();
    if (t.length < 3 || t.length > 70 || /^[VF\s–-]+$/.test(t) || /^[IVX,\se]+$/.test(t) || /^(certo|errado)$/i.test(t) || /anulad/i.test(t) || seen.has(k)) return;
    seen.add(k); out.push(t);
  });
  return out.slice(0, 6);
}
let TERM_INDEX = null; // [{label, re, ids:Set}]
function termIndex(){
  if (TERM_INDEX) return TERM_INDEX;
  TERM_INDEX = (window.PSI_TERMOS || []).map(([label, src]) => {
    const re = new RegExp(src), ids = new Set();
    DATA.questions.forEach(q => { if (re.test(qText(q))) ids.add(q.id); });
    return { label, re, ids };
  });
  return TERM_INDEX;
}
function qText(q){ return q.stem + " " + q.options.join(" ") + " " + ((q.x && q.x.r) || ""); }
function hotTerm(q){
  const hits = termIndex().filter(t => t.ids.has(q.id)).sort((a, b) => b.ids.size - a.ids.size);
  return hits[0] || null;
}
function markCommand(stemHTML){ return stemHTML.replace(/\b(INCORRETA|INCORRETO|INCORRETAS|EXCETO|NÃO|FALSA)\b/g, '<mark class="cmd">$1</mark>'); }

/* ------------------------------------------------------------ flashcards */
const FC_BOX = [0, 1, 3, 7, 16, 35];
function cardOf(id){
  if (id.startsWith("t:")) { const [, t, i] = id.split(":"); const R = (window.PSI_RESUMOS || {})[t]; const c = R && R.cards[+i]; return c ? { id, f: c[0], b: c[1], src: R.center, topic: t } : null; }
  if (id.startsWith("q:")) { const q = Q[id.slice(2)]; if (!q) return null; return { id, q, src: examLabel(q), topic: q.topic }; }
  if (id.startsWith("m:")) { const c = S.mycards.find(x => x.id === id); return c ? { id, f: c.f, b: c.b, src: "Meu card", mine: true } : null; }
  return null;
}
function fcDue(id){ const r = S.fc[id]; return !r || !r.due || r.due <= Date.now(); }
function fcNew(id){ return !S.fc[id]; }
function deckIds(deck){
  const R = window.PSI_RESUMOS || {};
  if (deck === "erradas") return DATA.questions.filter(q => isWrongNow(q.id)).map(q => "q:" + q.id);
  if (deck === "salvas") return S.qcards.filter(id => Q[id]).map(id => "q:" + id);
  if (deck === "meus") return S.mycards.map(c => c.id);
  if (deck === "hoje") { const all = [...Object.keys(R).flatMap(t => R[t].cards.map((_, i) => `t:${t}:${i}`)), ...deckIds("salvas"), ...deckIds("meus"), ...deckIds("erradas")]; return [...new Set(all)].filter(id => S.fc[id] && fcDue(id)); }
  if (R[deck]) return R[deck].cards.map((_, i) => `t:${deck}:${i}`);
  return [];
}
let FC = null; // { deck, title, queue, i, flipped, yes, no, again:Set }
function startFC(deck, title){
  let ids = deckIds(deck);
  if (deck !== "hoje") { const due = ids.filter(id => !fcNew(id) && fcDue(id)), fresh = ids.filter(fcNew), rest = ids.filter(id => !fcNew(id) && !fcDue(id)); ids = [...shuffle(due), ...shuffle(fresh), ...shuffle(rest)]; }
  else ids = shuffle(ids);
  ids = ids.slice(0, 30);
  if (!ids.length) { toast("Nenhum card nesse baralho por enquanto."); return; }
  FC = { deck, title, queue: ids, i: 0, flipped: false, yes: 0, no: 0, again: new Set() };
  RES_TAB = "cards"; VIEW = "resumos"; render(); window.scrollTo({ top: 0 });
}
function gradeFC(ok){
  const id = FC.queue[FC.i], r = S.fc[id] || (S.fc[id] = { box: 0, due: 0 });
  if (ok) { r.box = Math.min(5, (r.box || 0) + 1); r.due = Date.now() + FC_BOX[r.box] * DAY; FC.yes++; }
  else { r.box = 1; r.due = Date.now() + DAY; FC.no++; if (!FC.again.has(id)) { FC.again.add(id); FC.queue.push(id); } }
  r.n = (r.n || 0) + 1;
  const d = today(); S.fcdays = S.fcdays || {}; S.fcdays[d] = (S.fcdays[d] || 0) + 1;
  if (!S.prefs.zen) addXP(ok ? 2 : 1);
  touch(); FC.i++; FC.flipped = false; render();
  const el = $("#fc"); if (el) el.focus({ preventScroll: true });
}

/* ------------------------------------------------------------ view: resumos */
let RES_TAB = "mapas", RES_TOPIC = null, RANK_SCOPE = "pe";
const WIDE = matchMedia("(min-width:1101px)"), MM_OPEN = new Set();
WIDE.addEventListener("change", () => { if (VIEW === "resumos") render(); });
function vResumos(){
  const R = window.PSI_RESUMOS || {};
  const tabs = [["mapas", "Mapas<span class=\"lg\"> mentais</span>"], ["cards", "Flashcards"], ["cai", "<span class=\"lg\">O que mais cai</span><span class=\"sm\">Mais cai</span>"]];
  const head = `<div><span class="eyebrow">Resumos</span><h1 class="h1">Estudar além das questões</h1><p class="sub">Mapas mentais por tema, flashcards com revisão espaçada e um ranking do que as bancas mais cobram neste banco de provas.</p></div>
    <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${RES_TAB === k}" data-rtab="${k}">${l}</button>`).join("")}</div>`;
  let body = "";
  if (RES_TAB === "mapas") body = vMapas(R);
  else if (RES_TAB === "cards") body = FC && FC.i < FC.queue.length ? vFCSession() : FC ? vFCDone() : vDecks(R);
  else body = vCai();
  return `<section class="view">${head}${body}</section>`;
}
function vMapas(R){
  const topics = Object.keys(R);
  if (!RES_TOPIC || !R[RES_TOPIC]) RES_TOPIC = topics[0];
  const M = R[RES_TOPIC], half = Math.ceil(M.map.length / 2);
  const nTopic = DATA.questions.filter(q => q.topic === RES_TOPIC).length;
  const branch = (br, k) => {
    let ids = []; try { const re = new RegExp(br.q); ids = DATA.questions.filter(q => re.test(qText(q))).map(q => q.id); } catch(e) {}
    const st = statsFor(ids.map(id => Q[id]));
    const open = WIDE.matches || k === 0 || MM_OPEN.has(RES_TOPIC + k);
    return `<details class="mm-b" style="--c:var(--c${k % 6 + 1})" data-mmb="${k}" ${open ? "open" : ""}>
      <summary class="mm-bh"><span class="mm-bt">${esc(br.b)}</span>${ids.length ? `<button class="chip acc mm-run" data-mmrun="${k}" title="Treinar as questões ligadas a este ramo">${ids.length} questões${st.done ? " · " + Math.round(st.ok / st.done * 100) + "%" : ""}</button>` : ""}</summary>
      <ul>${br.i.map(t => `<li>${rich(t).replace(/<\/?p>/g, "")}</li>`).join("")}</ul></details>`;
  };
  const ti = topics.indexOf(RES_TOPIC);
  return `<div class="topicnav"><button class="btn" data-rstep="-1" aria-label="Tema anterior" ${ti ? "" : "disabled"}>‹</button><label class="sr" for="rtopic">Tema do mapa</label><select class="sel" id="rtopic">${topics.map((t, k) => `<option value="${t}" ${t === RES_TOPIC ? "selected" : ""}>${k + 1}. ${esc(TOPIC_NAMES[t] || R[t].center)}</option>`).join("")}</select><button class="btn" data-rstep="1" aria-label="Próximo tema" ${ti < topics.length - 1 ? "" : "disabled"}>›</button></div>
    <div class="card mm-wrap">
      <div class="mm" id="mm">
        <svg class="mm-lines" id="mmlines" aria-hidden="true"></svg>
        <div class="mm-col left">${M.map.slice(0, half).map((b, k) => branch(b, k)).join("")}</div>
        <div class="mm-center" id="mmc"><canvas class="blotc" width="120" height="92" data-seed="${7 + topics.indexOf(RES_TOPIC)}" data-color="var(--accent-ink)"></canvas><b>${esc(M.center)}</b><span>${nTopic} questões no banco</span></div>
        <div class="mm-col right">${M.map.slice(half).map((b, k) => branch(b, k + half)).join("")}</div>
      </div>
    </div>
    <div class="btngrid"><button class="btn pri" data-topic="${RES_TOPIC}">Treinar ${esc(TOPIC_NAMES[RES_TOPIC] || "")}</button><button class="btn" data-fcdeck="${RES_TOPIC}">Flashcards deste tema (${M.cards.length})</button><button class="btn ghost" id="mmPrint">Imprimir / salvar PDF</button></div>`;
}
function drawMap(){
  const mm = $("#mm"), svg = $("#mmlines"), c = $("#mmc"); if (!mm || !svg || !c) return;
  if (getComputedStyle(svg).display === "none") return;
  const box = mm.getBoundingClientRect(), cr = c.getBoundingClientRect();
  svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
  const cx = cr.left - box.left, cy = cr.top - box.top + cr.height / 2, cw = cr.width;
  svg.innerHTML = [...mm.querySelectorAll(".mm-b")].map(b => {
    const r = b.getBoundingClientRect(), left = b.closest(".left") != null;
    const x1 = left ? cx : cx + cw, y1 = cy, x2 = left ? r.right - box.left : r.left - box.left, y2 = r.top - box.top + Math.min(24, r.height / 2);
    const dx = (x2 - x1) * 0.5;
    return `<path d="M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}" stroke="${getComputedStyle(b).getPropertyValue("--c").trim() || "currentColor"}" />`;
  }).join("");
}
window.addEventListener("resize", () => { if (VIEW === "resumos" && RES_TAB === "mapas") drawMap(); });

function vDecks(R){
  const due = deckIds("hoje").length;
  const deck = (k, title, sub, ids, extra = "") => {
    const nd = ids.filter(id => S.fc[id] && fcDue(id)).length, nn = ids.filter(fcNew).length;
    return `<button class="deck" data-fcdeck="${k}" ${ids.length ? "" : "disabled"}><span class="t">${esc(title)}</span><span class="d">${esc(sub)}</span><span class="n">${ids.length} cards${nd ? ` · <b>${nd} pra revisar</b>` : ""}${nn && nn < ids.length ? ` · ${nn} novos` : ""}</span>${extra}</button>`;
  };
  return `${due ? `<div class="undo"><span style="flex:1">Você tem <b>${due}</b> ${due === 1 ? "card vencido" : "cards vencidos"} pra revisar hoje.</span><button class="btn sm pri" data-fcdeck="hoje">Revisar agora</button></div>` : ""}
    <div class="decks">
      ${deck("erradas", "Questões que errei", "Gerado sozinho do caderno de erros: o enunciado na frente, o gabarito e o ponto-chave no verso.", deckIds("erradas"))}
      ${deck("salvas", "Questões que salvei", "Use o botão \"Virar flashcard\" depois de responder uma questão.", deckIds("salvas"))}
      ${deck("meus", "Meus cards", "Cards que você mesma escreveu.", deckIds("meus"))}
      ${Object.keys(R).map(t => deck(t, TOPIC_NAMES[t] || R[t].center, "Resumo do tema em perguntas curtas.", deckIds(t))).join("")}
    </div>
    <div class="card set">
      <div class="h2">Criar um card</div>
      <label class="small" for="ncf" style="font-weight:600">Frente (pergunta)</label><textarea id="ncf" class="note" placeholder="Ex.: Internação involuntária: comunicar a quem e em quanto tempo?"></textarea>
      <label class="small" for="ncb" style="font-weight:600">Verso (resposta)</label><textarea id="ncb" class="note" placeholder="Ex.: Ao Ministério Público, em até 72 horas (Lei 10.216)."></textarea>
      <div class="row"><button class="btn pri" id="ncAdd">Adicionar aos meus cards</button></div>
      ${S.mycards.length ? `<details><summary class="small" style="cursor:pointer;font-weight:600">Gerenciar meus cards (${S.mycards.length})</summary><div class="list" style="margin-top:8px">${S.mycards.map(c => `<div class="li" style="cursor:default"><span class="s" style="font-family:var(--f-ui);font-size:14px">${esc(c.f)}</span><span class="m">${esc(c.b)}</span><span class="r"><button class="btn sm danger" data-delcard="${c.id}" aria-label="Excluir card">Excluir</button></span></div>`).join("")}</div></details>` : ""}
    </div>`;
}
function fcFaces(c){
  if (c.q) {
    const q = c.q, X = q.x || {}, [k] = splitKey(X.e || "");
    const ans = q.answer === "NULA" ? "Questão anulada" : isCE(q) ? ansTxt(q, q.answer) : `${q.answer}) ${q.options["ABCDE".indexOf(q.answer)] || ""}`;
    return [`<div class="fc-src">${esc(c.src)}</div><div class="fc-q">${markCommand(esc(q.stem))}</div>${isCE(q) ? `<div class="fc-opts">Certo ou errado?</div>` : `<ol class="fc-opts" type="A">${q.options.map(o => `<li>${esc(o)}</li>`).join("")}</ol>`}`,
            `<div class="fc-src">Gabarito</div><div class="fc-a"><b>${esc(ans)}</b></div>${k ? `<div class="keypt"><span class="kp-l">Ponto-chave</span>${rich(k).replace(/<\/?p>/g, "")}</div>` : ""}<button class="btn sm" data-open="${q.id}">Abrir a questão completa</button>`];
  }
  return [`<div class="fc-src">${esc(c.src)}</div><div class="fc-q">${rich(c.f).replace(/<\/?p>/g, "")}</div>`, `<div class="fc-src">Resposta</div><div class="fc-a">${rich(c.b).replace(/<\/?p>/g, "")}</div>`];
}
function vFCSession(){
  const id = FC.queue[FC.i], c = cardOf(id);
  if (!c) { FC.i++; return FC.i < FC.queue.length ? vFCSession() : vFCDone(); }
  const [front, back] = fcFaces(c), r = S.fc[id];
  return `<div class="qhead"><button class="btn ghost sm" id="fcExit">← Baralhos</button><span class="pos tab-nums">${FC.i + 1}/${FC.queue.length}</span><span class="chip acc">${esc(FC.title)}</span>${r ? `<span class="chip">caixa ${r.box}</span>` : `<span class="chip ok">novo</span>`}</div>
    <div class="meter" aria-hidden="true"><i class="m-ok" style="width:${FC.i / FC.queue.length * 100}%;background:var(--accent)"></i></div>
    <div class="fc ${FC.flipped ? "flip" : ""}" id="fc" tabindex="0" role="button" aria-label="${FC.flipped ? "Verso do card. Toque para ver a frente" : "Frente do card. Toque para ver a resposta"}">
      <div class="fc-in"><div class="fc-face front" aria-hidden="${FC.flipped}">${front}<span class="fc-tip">Toque ou aperte <span class="kbd">Espaço</span> para virar</span></div><div class="fc-face back" aria-hidden="${!FC.flipped}">${back}</div></div>
    </div>
    <div class="navq fc-acts">${FC.flipped ? `<button class="btn" id="fcNo">✗ Não lembrei <span class="kbd">1</span></button><button class="btn pri" id="fcYes">✓ Lembrei <span class="kbd">2</span></button>` : `<button class="btn pri" id="fcFlip" style="flex:1">Mostrar resposta</button>`}</div>`;
}
function vFCDone(){
  const tot = FC.yes + FC.no;
  return `<div class="card empty"><canvas class="blotc ink" width="240" height="180" data-seed="31"></canvas><div class="h2" style="color:var(--ink)">Baralho concluído</div><p>${FC.yes} lembrados e ${FC.no} pra reforçar${tot ? ` · ${Math.round(FC.yes / tot * 100)}%` : ""}. Os que você não lembrou voltam amanhã; os que lembrou voltam em alguns dias.</p><div class="row" style="justify-content:center"><button class="btn pri" id="fcAgain">Voltar aos baralhos</button></div></div>`;
}
function vCai(){
  const scopeQs = RANK_SCOPE === "all" ? DATA.questions : blockQs(RANK_SCOPE), inScope = new Set(scopeQs.map(q => q.id));
  const rows = termIndex().map(t => { const ids = [...t.ids].filter(id => inScope.has(id)); const st = statsFor(ids.map(id => Q[id])); return { t, ids, st }; }).filter(r => r.ids.length).sort((a, b) => b.ids.length - a.ids.length);
  const max = rows.length ? rows[0].ids.length : 1;
  const topic = {}; scopeQs.forEach(q => { topic[q.topic] = (topic[q.topic] || 0) + 1; });
  const weak = rows.filter(r => r.st.done >= 5 && r.st.ok / r.st.done < 0.6).slice(0, 4);
  return `<div class="row" role="group" aria-label="Escolher o recorte"><span class="small muted">Recorte:</span>${[["pe", "SES-PE"], ...Object.entries(BLOCKS).filter(([k]) => k !== "pe").map(([k, b]) => [k, b.short]), ["all", "Todas"]].map(([k, l]) => `<button class="btn sm ${RANK_SCOPE === k ? "pri" : ""}" data-rscope="${k}" aria-pressed="${RANK_SCOPE === k}">${esc(l)}</button>`).join("")}</div>
    ${weak.length ? `<div class="card" style="border-color:color-mix(in srgb,var(--bad) 40%,var(--line))"><div class="h2" style="margin-bottom:6px">Seus pontos fracos aqui</div><p class="small muted" style="margin:0 0 10px">Assuntos com acerto abaixo de 60% (mínimo de 5 questões feitas).</p><div class="row">${weak.map(r => `<button class="btn sm danger" data-rterm="${esc(r.t.label)}">${esc(r.t.label)} · ${Math.round(r.st.ok / r.st.done * 100)}%</button>`).join("")}</div></div>` : ""}
    <div class="card"><div class="h2" style="margin-bottom:4px">Assuntos mais cobrados</div><p class="small muted" style="margin:0 0 14px">Quantas questões ${RANK_SCOPE === "all" ? "do banco todo" : "deste recorte"} citam cada assunto (enunciado, alternativas ou fundamento). Toque para treinar.</p>
      <div class="rank">${rows.map((r, k) => { const acc = r.st.done ? Math.round(r.st.ok / r.st.done * 100) : null; return `<button class="rk" data-rterm="${esc(r.t.label)}"><span class="rk-n tab-nums">${k + 1}</span><span class="rk-l">${esc(r.t.label)}</span><span class="rk-bar"><i style="width:${r.ids.length / max * 100}%"></i></span><span class="rk-v tab-nums">${r.ids.length}</span><span class="rk-a ${acc == null ? "" : acc >= 70 ? "ok" : acc < 60 ? "bad" : ""}">${acc == null ? "—" : acc + "%"}</span></button>`; }).join("")}</div>
      <p class="small muted" style="margin:10px 0 0">Última coluna: seu acerto nesse assunto.</p></div>
    <div class="card"><div class="h2" style="margin-bottom:12px">Distribuição por tema</div><div class="bars">${Object.entries(topic).sort((a, b) => b[1] - a[1]).map(([t, n]) => `<div class="bar"><span class="lab">${esc(TOPIC_NAMES[t] || t)}</span><div class="meter"><i style="width:${n / scopeQs.length * 100}%;background:var(--accent)"></i></div><span class="val">${n} · ${Math.round(n / scopeQs.length * 100)}%</span></div>`).join("")}</div></div>`;
}
function bindResumos(){
  document.querySelectorAll("[data-rtab]").forEach(b => b.onclick = () => { RES_TAB = b.dataset.rtab; if (RES_TAB !== "cards") FC = null; render(); });
  const rt = $("#rtopic"); if (rt) rt.onchange = () => { RES_TOPIC = rt.value; render(); };
  document.querySelectorAll("[data-rstep]").forEach(b => b.onclick = () => { const ts = Object.keys(window.PSI_RESUMOS); RES_TOPIC = ts[Math.max(0, Math.min(ts.length - 1, ts.indexOf(RES_TOPIC) + +b.dataset.rstep))]; render(); window.scrollTo({ top: 0 }); });
  document.querySelectorAll("details.mm-b").forEach(d => d.ontoggle = () => { const k = RES_TOPIC + d.dataset.mmb; if (d.open) MM_OPEN.add(k); else MM_OPEN.delete(k); });
  document.querySelectorAll(".mm-run").forEach(b => b.addEventListener("click", e => e.preventDefault()));
  document.querySelectorAll("[data-rscope]").forEach(b => b.onclick = () => { RANK_SCOPE = b.dataset.rscope; render(); });
  document.querySelectorAll("[data-mmrun]").forEach(b => b.onclick = () => { const br = window.PSI_RESUMOS[RES_TOPIC].map[+b.dataset.mmrun]; const re = new RegExp(br.q); startRun(shuffle(playable(DATA.questions.filter(q => re.test(qText(q)))).map(q => q.id)), { mode: "estudo", title: br.b }); });
  document.querySelectorAll("[data-rterm]").forEach(b => b.onclick = () => runTerm(b.dataset.rterm));
  document.querySelectorAll("[data-fcdeck]").forEach(b => b.onclick = () => { const k = b.dataset.fcdeck, R = window.PSI_RESUMOS || {}; startFC(k, k === "erradas" ? "Questões que errei" : k === "salvas" ? "Questões salvas" : k === "meus" ? "Meus cards" : k === "hoje" ? "Revisão do dia" : (TOPIC_NAMES[k] || R[k].center)); });
  document.querySelectorAll("[data-delcard]").forEach(b => b.onclick = () => confirmBox("Excluir este card?", "Excluir", () => { S.mycards = S.mycards.filter(c => c.id !== b.dataset.delcard); delete S.fc[b.dataset.delcard]; touch(); render(); }, { danger: true }));
  const add = $("#ncAdd"); if (add) add.onclick = () => { const f = $("#ncf").value.trim(), bk = $("#ncb").value.trim(); if (!f || !bk) { toast("Preencha a frente e o verso."); return; } S.mycards.push({ id: "m:" + Date.now().toString(36), f, b: bk }); touch(); render(); toast("Card criado"); };
  const pr = $("#mmPrint"); if (pr) pr.onclick = () => window.print();
  const fc = $("#fc"); if (fc) { const flip = () => { if (!FC.flipped) { FC.flipped = true; render(); const e = $("#fc"); if (e) e.focus({ preventScroll: true }); } else { FC.flipped = false; render(); } }; fc.onclick = e => { if (e.target.closest("button")) return; flip(); }; fc.onkeydown = e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); flip(); } }; }
  const fl = $("#fcFlip"); if (fl) fl.onclick = () => { FC.flipped = true; render(); };
  const y = $("#fcYes"); if (y) y.onclick = () => gradeFC(true);
  const n = $("#fcNo"); if (n) n.onclick = () => gradeFC(false);
  const ex = $("#fcExit"); if (ex) ex.onclick = () => { FC = null; render(); };
  const ag = $("#fcAgain"); if (ag) ag.onclick = () => { FC = null; render(); };
  if (RES_TAB === "mapas") requestAnimationFrame(drawMap);
}
function runTerm(label){
  const t = termIndex().find(x => x.label === label); if (!t) return;
  const scope = RANK_SCOPE === "all" || VIEW !== "resumos" ? null : new Set(blockQs(RANK_SCOPE).map(q => q.id));
  const ids = shuffle(playable([...t.ids].map(id => Q[id])).filter(q => !scope || scope.has(q.id)).map(q => q.id));
  startRun(ids, { mode: "estudo", title: label });
}
document.addEventListener("keydown", e => {
  if (VIEW !== "resumos" || !FC || FC.i >= FC.queue.length || $(".modal")) return;
  const tag = (e.target.tagName || "").toLowerCase(); if (tag === "input" || tag === "textarea") return;
  if (e.key === " " && e.target.id !== "fc") { e.preventDefault(); FC.flipped = !FC.flipped; render(); return; }
  if (FC.flipped && (e.key === "1" || e.key === "2")) { e.preventDefault(); gradeFC(e.key === "2"); }
});

/* ------------------------------------------------------------ global actions */
document.addEventListener("click", e => {
  const sm = e.target.closest("[data-setmode]"); if (sm) { S.prefs.mode = sm.dataset.setmode; touch(); render(); const f = document.querySelector(`[data-setmode="${sm.dataset.setmode}"]`); if (f) f.focus({ preventScroll: true }); return; }
  const sb = e.target.closest("[data-start]"); if (sb) { S.prefs.mode = sb.dataset.start; touch(); go("provas"); return; }
  const h = e.target.closest("[data-help]"); if (h && !h.closest(".modal")) { openGuide(); return; }
  const t = e.target.closest("[data-exam],[data-block],[data-mix],[data-mixblock],[data-sim],[data-topic],[data-open],#redoWrong,#revRun,#favRun");
  if (!t) return;
  if (t.dataset.exam){
    const qs = examQs(t.dataset.exam), mode = t.dataset.mode;
    const e2 = EXAMS[t.dataset.exam];
    if (mode === "simulado") startRun(qs.map(q => q.id), { mode: "simulado", title: "Simulado · " + (e2.year||"") + " " + e2.short, limit: simMins(qs) * 60000, exam: t.dataset.exam });
    else startRun(qs.map(q => q.id), { mode: "estudo", title: (e2.year||"") + " · " + e2.short, exam: t.dataset.exam, resume: true });
  } else if (t.dataset.block){ CUR_BLOCK = t.dataset.block; go("bloco"); }
  else if (t.dataset.mix){ startRun(mix(playable(DATA.questions), S.prefs.mixN), { mode: "estudo", title: "Treino rápido" }); }
  else if (t.dataset.mixblock){ const b = t.dataset.mixblock; startRun(mix(playable(blockQs(b)), S.prefs.mixN), { mode: "estudo", title: "Treino rápido · " + BLOCKS[b].short }); }
  else if (t.dataset.sim){ const b = t.dataset.sim; const qs = playable(blockQs(b)); const sus = shuffle(qs.filter(q => q.area === "sus")).slice(0, 20), psi = shuffle(qs.filter(q => q.area === "psi")).slice(0, 50 - Math.min(20, sus.length)); const ids = [...sus, ...psi].map(q => q.id); startRun(ids, { mode: "simulado", title: "Simulado · " + BLOCKS[b].short, limit: 4 * 3600000 }); }
  else if (t.dataset.topic){ const tp = t.dataset.topic; startRun(mix(playable(DATA.questions.filter(q => q.topic === tp)), S.prefs.mixN), { mode: "estudo", title: TOPIC_NAMES[tp] }); }
  else if (t.dataset.open){ startRun([t.dataset.open], { mode: "estudo", title: "Questão avulsa" }); }
  else if (t.id === "redoWrong"){ const R = RESULT; startRun(R.ids.filter(id => Q[id].answer !== "NULA" && R.sel[id] !== Q[id].answer), { mode: "erros", title: "Refazendo erros" }); }
  else if (t.id === "revRun"){ startRun(shuffle(DATA.questions.filter(q => due(q.id)).map(q => q.id)), { mode: "revisao", title: "Revisão do dia" }); }
  else if (t.id === "favRun"){ startRun(DATA.questions.filter(q => rec(q.id) && rec(q.id).fav).map(q => q.id), { mode: "estudo", title: "Favoritas" }); }
});
function mix(qs, n){ const unseen = shuffle(qs.filter(q => !rec(q.id))), seen = shuffle(qs.filter(q => rec(q.id))); return [...unseen, ...seen].slice(0, n).map(q => q.id); }

/* ------------------------------------------------------------ toasts & dialogs */
let toastT = null;
function toast(msg, seed){
  const old = $(".toast"); if (old) old.remove();
  const d = document.createElement("div"); d.className = "toast"; d.setAttribute("role","status");
  d.innerHTML = (seed ? `<canvas class="blotc ink" width="68" height="52" data-seed="${seed}" data-color="var(--paper)"></canvas>` : "") + `<span>${esc(msg)}</span>`;
  document.body.appendChild(d); paintBlots(d);
  clearTimeout(toastT); toastT = setTimeout(() => { d.classList.add("out"); setTimeout(() => d.remove(), 170); }, 2600);
}
function toastXP(res){ if (S.prefs.zen) toast(res.ok ? "Certa!" : "Errou — veja a explicação"); else toast(res.ok ? `Certa! +${res.gain} XP` : `Errou. +${res.gain} XP pelo esforço — veja a explicação`); }
function celebrate(msg, seed){ if (!S.prefs.zen || /Meta do dia/.test(msg)) { toast(msg, seed); burst(); } renderHeader(); }
function confirmBox(msg, okLabel, fn, o = {}){
  const prev = document.activeElement;
  const m = document.createElement("div"); m.className = "modal";
  m.innerHTML = `<div class="card" role="alertdialog" aria-modal="true" aria-labelledby="mdl-t"><div id="mdl-t" style="font-weight:600">${esc(msg)}</div>${o.detail ? `<div class="small muted">${esc(o.detail)}</div>` : ""}${o.typed ? `<label class="small" for="mdl-in">Para confirmar, digite <b>${esc(o.typed)}</b>:</label><input id="mdl-in" class="inp" autocomplete="off" autocapitalize="characters" spellcheck="false">` : ""}<div class="row" style="justify-content:flex-end"><button class="btn" data-x>Cancelar</button><button class="btn ${o.danger ? "danger fill" : "pri"}" data-y ${o.typed ? "disabled" : ""}>${esc(okLabel)}</button></div></div>`;
  document.body.appendChild(m);
  const close = () => { m.remove(); document.removeEventListener("keydown", onKey, true); if (prev && prev.focus) prev.focus({ preventScroll: true }); };
  const onKey = e => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
  document.addEventListener("keydown", onKey, true);
  const y = m.querySelector("[data-y]"), inp = m.querySelector("#mdl-in");
  m.querySelector("[data-x]").onclick = close;
  y.onclick = () => { close(); fn(); };
  if (inp) { inp.oninput = () => { y.disabled = inp.value.trim().toUpperCase() !== o.typed.toUpperCase(); }; inp.focus(); } else (o.danger ? m.querySelector("[data-x]") : y).focus();
  m.onclick = e => { if (e.target === m) close(); };
}

/* ------------------------------------------------------------ boot */
/* altura do cabeçalho, para o menu lateral ocupar o resto da tela */
function medeTopo(){ const t = document.querySelector(".top"); if (t) document.documentElement.style.setProperty("--top-h", t.offsetHeight + "px"); }
window.addEventListener("resize", medeTopo);
async function boot(){
  loadLocal();
  applyPrefs();
  inkBlot($("#logo"), 42);
  try {
    const qd = window.PSI_QUESTOES, xd = window.PSI_EXPLICACOES || {};
    if (!qd) throw new Error("sem dados");
    DATA = qd; BLOCKS = qd.blocks;
    qd.exams.forEach(e => EXAMS[e.id] = e);
    qd.questions.forEach(q => { q.x = xd[q.id] || {}; if (q.x.t) q.topic = q.x.t; if (!q.topic) q.topic = q.area === "sus" ? "sus-leg" : "outros"; if (q.x.fix) Object.assign(q, q.x.fix); Q[q.id] = q; });
  } catch(e){ $("#main").innerHTML = `<div class="card empty">Não foi possível carregar as questões. Recarregue a página.</div>`; return; }
  const h = (location.hash || "").slice(1);
  if (["inicio","provas","erros","revisao","notas","stats","ajustes","resumos"].includes(h)) VIEW = h;
  render();
  medeTopo();
  setSync("on","Progresso salvo neste navegador");
  if (S.tcOi !== today()) { S.tcOi = today(); touch(); torcer("oi", null, 1500); }
}
boot();
