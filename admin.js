
/* ══ CREDENTIALS — CHANGE THESE ══ */
const CREDS_KEY  = "ztt_admin_creds";
const defaultCreds = { username: "tamimzarif", password: "zarif@2024!" };

function getCreds(){
  try { const r=localStorage.getItem(CREDS_KEY); if(r) return JSON.parse(r); } catch(e){}
  return {...defaultCreds};
}
function saveCreds(c){ localStorage.setItem(CREDS_KEY, JSON.stringify(c)); }

/* ══ STORAGE KEYS ══ */
const DATA_KEY     = "ztt_portfolio_data";
const SESSION_KEY  = "ztt_admin_session";
const FEEDBACK_KEY = "ztt_feedback";

/* ══ HELPERS ══ */
function esc(s){ return String(s||"").replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
function deepCopy(o){ return JSON.parse(JSON.stringify(o)); }
function v(id){ return (document.getElementById(id)?.value||"").trim(); }
function now(){ return new Date().toLocaleString("en-GB",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"}); }

/* ══ STATE ══ */
function loadState(){
  try {
    const raw = localStorage.getItem(DATA_KEY);
    if(raw){
      const p = JSON.parse(raw);
      return {
        skills:       Array.isArray(p.skills)       ? p.skills       : deepCopy(_DEFAULT_PORTFOLIO_DATA.skills),
        ctf:          Array.isArray(p.ctf)          ? p.ctf          : deepCopy(_DEFAULT_PORTFOLIO_DATA.ctf),
        achievements: Array.isArray(p.achievements) ? p.achievements : deepCopy(_DEFAULT_PORTFOLIO_DATA.achievements),
        courses:      Array.isArray(p.courses)      ? p.courses      : deepCopy(_DEFAULT_PORTFOLIO_DATA.courses),
        blog:         Array.isArray(p.blog)         ? p.blog         : deepCopy(_DEFAULT_PORTFOLIO_DATA.blog),
      };
    }
  } catch(e){}
  return deepCopy(_DEFAULT_PORTFOLIO_DATA);
}

function loadFeedback(){
  try { const r=localStorage.getItem(FEEDBACK_KEY); if(r) return JSON.parse(r); } catch(e){}
  return [];
}

let state    = loadState();
let feedback = loadFeedback();
let editTarget = null;

function saveState(){
  localStorage.setItem(DATA_KEY, JSON.stringify(state));
  updateDash();
  toast("✅ Saved! Refresh your portfolio to see changes.");
}

function saveFeedback(){
  localStorage.setItem(FEEDBACK_KEY, JSON.stringify(feedback));
}

/* ══ SESSION CHECK ══ */
function isLoggedIn(){ return sessionStorage.getItem(SESSION_KEY)==="1"; }
function doLogin(user){ sessionStorage.setItem(SESSION_KEY,"1"); document.getElementById("sbUser").textContent=user; }
function doLogout(){ sessionStorage.removeItem(SESSION_KEY); location.reload(); }

if(isLoggedIn()){
  document.getElementById("loginWrap").classList.add("hidden");
  document.getElementById("adminWrap").classList.remove("hidden");
  const c=getCreds(); document.getElementById("sbUser").textContent=c.username;
  renderAll(); updateDash();
}

/* ══ PASSWORD TOGGLE ══ */
document.getElementById("eyeBtn").addEventListener("click",()=>{
  const inp=document.getElementById("aPass");
  const ico=document.getElementById("eyeIco");
  if(inp.type==="password"){ inp.type="text"; ico.className="fas fa-eye-slash"; }
  else { inp.type="password"; ico.className="fas fa-eye"; }
});

/* ══ LOGIN ══ */
document.getElementById("loginBtn").addEventListener("click", tryLogin);
document.getElementById("aPass").addEventListener("keydown", e=>{ if(e.key==="Enter") tryLogin(); });
document.getElementById("aUser").addEventListener("keydown", e=>{ if(e.key==="Enter") document.getElementById("aPass").focus(); });

function tryLogin(){
  const user = v("aUser");
  const pass = v("aPass");
  const err  = document.getElementById("loginErr");
  if(!user||!pass){ err.textContent="⚠️ Enter username and password."; return; }
  const creds = getCreds();
  if(user===creds.username && pass===creds.password){
    err.textContent="";
    doLogin(user);
    document.getElementById("loginWrap").classList.add("hidden");
    document.getElementById("adminWrap").classList.remove("hidden");
    renderAll(); updateDash();
  } else {
    err.textContent="❌ Wrong username or password.";
    document.getElementById("aPass").value="";
    document.getElementById("aPass").focus();
  }
}

/* ══ LOGOUT ══ */
document.getElementById("logoutBtn").addEventListener("click",()=>{ if(confirm("Log out?")) doLogout(); });

/* ══ VIEW SITE ══ */
document.getElementById("viewBtn").addEventListener("click",()=>window.open("../index.html","_blank"));

/* ══ TABS ══ */
document.querySelectorAll(".sb-btn[data-tab]").forEach(btn=>{
  btn.addEventListener("click",()=>{
    document.querySelectorAll(".sb-btn[data-tab]").forEach(b=>b.classList.remove("active"));
    document.querySelectorAll(".tab").forEach(t=>t.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById("tab-"+btn.dataset.tab).classList.add("active");
    if(btn.dataset.tab==="feedback") renderFeedback();
  });
});

/* ══ DASHBOARD ══ */
function updateDash(){
  document.getElementById("ds-skills").textContent = state.skills.length;
  document.getElementById("ds-ctf").textContent    = state.ctf.length;
  document.getElementById("ds-ach").textContent    = state.achievements.length;
  document.getElementById("ds-cr").textContent     = state.courses.length;
  document.getElementById("ds-blog").textContent   = state.blog.length;
  const fbCount = feedback.filter(f=>f.isNew).length;
  document.getElementById("ds-fb").textContent     = feedback.length;
  const badge = document.getElementById("fbBadge");
  badge.textContent = fbCount > 0 ? fbCount : "";
}

/* ══ RENDER ALL ══ */
function renderAll(){ renderSkills(); renderCTF(); renderAch(); renderCourses(); renderBlogList(); renderFeedback(); updateDash(); }

/* ── ITEM BUILDER ── */
function mkItem(ico, title, sub, type, i){
  return `<div class="adm-item">
    <div class="adm-ico">${ico}</div>
    <div class="adm-body"><strong>${title}</strong><span>${sub}</span></div>
    <div class="adm-acts">
      <button class="ib e" onclick="openModal('${type}',${i})" title="Edit"><i class="fas fa-pen"></i></button>
      <button class="ib d" onclick="del('${type}',${i})" title="Delete"><i class="fas fa-trash"></i></button>
    </div>
  </div>`;
}
function noItems(msg){ return `<p class="empty-msg">${msg}</p>`; }

function renderSkills(){
  const el=document.getElementById("skillsList"); if(!el) return;
  if(!state.skills.length){ el.innerHTML=noItems("No skills yet. Click + Add Skill."); return; }
  el.innerHTML=state.skills.map((s,i)=>mkItem(`<i class="${esc(s.icon)}"></i>`,esc(s.name),`${s.pct}% — ${esc(s.note)}`,"skills",i)).join("");
}
function renderCTF(){
  const el=document.getElementById("ctfList"); if(!el) return;
  if(!state.ctf.length){ el.innerHTML=noItems("No CTF entries yet."); return; }
  el.innerHTML=state.ctf.map((c,i)=>mkItem(esc(c.icon),esc(c.name),`${esc(c.rank)} — ${esc(c.description)}`,"ctf",i)).join("");
}
function renderAch(){
  const el=document.getElementById("achList"); if(!el) return;
  if(!state.achievements.length){ el.innerHTML=noItems("No achievements yet."); return; }
  el.innerHTML=state.achievements.map((a,i)=>mkItem(esc(a.icon),esc(a.title),`${esc(a.date)} — ${esc(a.description)}`,"achievements",i)).join("");
}
function renderCourses(){
  const el=document.getElementById("coursesList"); if(!el) return;
  if(!state.courses.length){ el.innerHTML=noItems("No courses yet."); return; }
  el.innerHTML=state.courses.map((c,i)=>mkItem('<i class="fas fa-graduation-cap"></i>',esc(c.name),`${esc(c.platform)} · ${esc(c.tag)}`,"courses",i)).join("");
}
function renderBlogList(){
  const el=document.getElementById("blogList"); if(!el) return;
  if(!state.blog.length){ el.innerHTML=noItems("No blog posts yet."); return; }
  el.innerHTML=state.blog.map((p,i)=>mkItem(esc(p.emoji),esc(p.title),`${esc(p.category)} · ${esc(p.date)}`,"blog",i)).join("");
}
function renderFeedback(){
  const el=document.getElementById("feedbackList");
  const empty=document.getElementById("fbEmpty");
  if(!el) return;
  if(!feedback.length){ el.innerHTML=""; if(empty) empty.style.display="block"; return; }
  if(empty) empty.style.display="none";
  el.innerHTML = feedback.slice().reverse().map((f,ri)=>{
    const i = feedback.length-1-ri;
    return `<div class="fb-item ${f.isNew?'fb-new':''}">
      <button class="fb-del" onclick="delFeedback(${i})" title="Delete"><i class="fas fa-trash"></i></button>
      <div class="fb-meta">
        <div><span class="fb-name">${esc(f.name)}</span> &nbsp;<span class="fb-email">${esc(f.email)}</span></div>
        <span class="fb-date">${esc(f.date)}</span>
      </div>
      ${f.topic?`<span class="fb-topic">${esc(f.topic)}</span>`:''}
      <div class="fb-msg">${esc(f.message)}</div>
      ${f.feedback?`<div class="fb-feedback">💬 Feedback: ${esc(f.feedback)}</div>`:''}
    </div>`;
  }).join("");
  // Mark all as read
  feedback.forEach(f=>f.isNew=false);
  saveFeedback();
  document.getElementById("fbBadge").textContent="";
}

/* ══ ADD BUTTONS ══ */
document.getElementById("addSkillBtn").addEventListener("click",  ()=>openModal("skills",null));
document.getElementById("addCtfBtn").addEventListener("click",    ()=>openModal("ctf",null));
document.getElementById("addAchBtn").addEventListener("click",    ()=>openModal("achievements",null));
document.getElementById("addCourseBtn").addEventListener("click", ()=>openModal("courses",null));
document.getElementById("addBlogBtn").addEventListener("click",   ()=>openModal("blog",null));
document.getElementById("clearFbBtn").addEventListener("click",   ()=>{
  if(!feedback.length){ toast("No feedback to clear."); return; }
  if(!confirm("Delete all feedback? Cannot be undone.")) return;
  feedback=[]; saveFeedback(); renderFeedback(); updateDash(); toast("🗑️ Feedback cleared.");
});

/* ══ MODAL ══ */
function openModal(type, index){
  editTarget={type,index};
  const item = index!==null ? state[type][index] : null;
  const title=document.getElementById("modalTitle");
  const body=document.getElementById("modalBody");
  const labels={skills:"Skill",ctf:"CTF Entry",achievements:"Achievement",courses:"Course",blog:"Blog Post"};
  title.textContent=(item?"Edit ":"Add ")+labels[type];

  if(type==="skills"){
    body.innerHTML=`
      <div class="fg"><label>Skill Name *</label><input id="f1" value="${item?esc(item.name):''}" placeholder="e.g. Python"/></div>
      <div class="fg"><label>Font Awesome Icon *</label><input id="f2" value="${item?esc(item.icon):'fas fa-code'}" placeholder="fab fa-python"/>
        <small>Find icons → <a href="https://fontawesome.com/icons" target="_blank">fontawesome.com/icons</a></small></div>
      <div class="fg"><label>Percentage (0–100) *</label><input id="f3" type="number" min="0" max="100" value="${item?item.pct:50}"/></div>
      <div class="fg"><label>Description</label><textarea id="f4" rows="2">${item?esc(item.note):''}</textarea></div>`;

  } else if(type==="ctf"){
    body.innerHTML=`
      <div class="fg"><label>Emoji Icon</label><input id="f1" value="${item?esc(item.icon):'🏴'}" maxlength="4"/></div>
      <div class="fg"><label>Competition Name *</label><input id="f2" value="${item?esc(item.name):''}" placeholder="PicoCTF 2024"/></div>
      <div class="fg"><label>Description</label><textarea id="f3" rows="2">${item?esc(item.description):''}</textarea></div>
      <div class="fg"><label>Tags (comma separated)</label><input id="f4" value="${item?(item.tags||[]).join(', '):''}" placeholder="Web, Crypto, Forensics"/></div>
      <div class="fg"><label>Result / Rank</label><input id="f5" value="${item?esc(item.rank):''}" placeholder="Top 10%, Winner, Active..."/></div>
      <div class="fg"><label>Badge Style</label>
        <select id="f6">
          <option value="rank-gold"   ${item&&item.rankClass==="rank-gold"  ?"selected":""}>🥇 Gold — Winner</option>
          <option value="rank-silver" ${item&&item.rankClass==="rank-silver"?"selected":""}>🥈 Silver — Placed</option>
          <option value="rank-win"    ${item&&item.rankClass==="rank-win"   ?"selected":""}>🟢 Green — Active</option>
        </select></div>`;

  } else if(type==="achievements"){
    body.innerHTML=`
      <div class="fg"><label>Emoji Icon</label><input id="f1" value="${item?esc(item.icon):'🏆'}" maxlength="4"/></div>
      <div class="fg"><label>Title *</label><input id="f2" value="${item?esc(item.title):''}" placeholder="Achievement title"/></div>
      <div class="fg"><label>Description</label><textarea id="f3" rows="2">${item?esc(item.description):''}</textarea></div>
      <div class="fg"><label>Year *</label><input id="f4" value="${item?esc(item.date):new Date().getFullYear()}" placeholder="2024" maxlength="4"/></div>`;

  } else if(type==="courses"){
    body.innerHTML=`
      <div class="fg"><label>Course Name *</label><input id="f1" value="${item?esc(item.name):''}" placeholder="Course title"/></div>
      <div class="fg"><label>Platform *</label><input id="f2" value="${item?esc(item.platform):''}" placeholder="Udemy, Coursera..."/></div>
      <div class="fg"><label>Description</label><textarea id="f3" rows="2">${item?esc(item.description):''}</textarea></div>
      <div class="fg"><label>Tag</label><input id="f4" value="${item?esc(item.tag):''}" placeholder="Cybersecurity, CTF, Linux..."/></div>`;

  } else if(type==="blog"){
    body.innerHTML=`
      <div class="fg"><label>Emoji Icon</label><input id="f1" value="${item?esc(item.emoji):'📝'}" maxlength="4"/></div>
      <div class="fg"><label>Post Title *</label><input id="f2" value="${item?esc(item.title):''}" placeholder="Post title"/></div>
      <div class="fg"><label>Excerpt *</label><textarea id="f3" rows="3">${item?esc(item.excerpt):''}</textarea></div>
      <div class="fg"><label>Category *</label>
        <select id="f4">
          <option value="Bug Bounty" ${item&&item.category==="Bug Bounty"?"selected":""}>Bug Bounty</option>
          <option value="CTF"        ${item&&item.category==="CTF"       ?"selected":""}>CTF</option>
          <option value="OSINT"      ${item&&item.category==="OSINT"     ?"selected":""}>OSINT</option>
          <option value="Forensics"  ${item&&item.category==="Forensics" ?"selected":""}>Forensics</option>
          <option value="Pentesting" ${item&&item.category==="Pentesting"?"selected":""}>Pentesting</option>
          <option value="Web Security"${item&&item.category==="Web Security"?"selected":""}>Web Security</option>
        </select></div>
      <div class="fg"><label>Category Badge Class</label>
        <select id="f5">
          <option value="cat-sec"   ${item&&item.catClass==="cat-sec"  ?"selected":""}>Green — Security/Bug Bounty</option>
          <option value="cat-ctf"   ${item&&item.catClass==="cat-ctf"  ?"selected":""}>Cyan — CTF</option>
          <option value="cat-osint" ${item&&item.catClass==="cat-osint"?"selected":""}>Yellow — OSINT</option>
          <option value="cat-web"   ${item&&item.catClass==="cat-web"  ?"selected":""}>Red — Web Security</option>
        </select></div>
      <div class="fg"><label>Date</label><input id="f6" value="${item?esc(item.date):''}" placeholder="Jan 15, 2025"/></div>
      <div class="fg"><label>Read Time</label><input id="f7" value="${item?esc(item.readTime):'5 min read'}" placeholder="5 min read"/></div>
      <div class="fg"><label>Post File Slug *</label><input id="f8" value="${item?esc(item.slug):''}" placeholder="blog/my-post.html"/>
        <small>Path to your HTML post file (relative from site root)</small></div>`;
  }

  document.getElementById("modal").classList.add("open");
  setTimeout(()=>{ const fi=body.querySelector("input"); if(fi) fi.focus(); },80);
}

/* MODAL CLOSE */
["modalClose","modalCancel"].forEach(id=>document.getElementById(id)?.addEventListener("click",closeModal));
document.getElementById("modal").addEventListener("click",e=>{ if(e.target===document.getElementById("modal")) closeModal(); });
document.addEventListener("keydown",e=>{ if(e.key==="Escape") closeModal(); });
function closeModal(){ document.getElementById("modal").classList.remove("open"); editTarget=null; }

/* MODAL SAVE */
document.getElementById("modalSave").addEventListener("click",()=>{
  if(!editTarget) return;
  const {type,index}=editTarget;
  let item;

  if(type==="skills"){
    if(!v("f1")||!v("f2")){ toast("⚠️ Name and icon required."); return; }
    const pct=Math.min(100,Math.max(0,parseInt(v("f3"))||50));
    item={name:v("f1"),icon:v("f2"),pct,note:v("f4")};

  } else if(type==="ctf"){
    if(!v("f2")){ toast("⚠️ Competition name required."); return; }
    const tags=v("f4").split(",").map(t=>t.trim()).filter(Boolean);
    item={icon:v("f1")||"🏴",name:v("f2"),description:v("f3"),tags,rank:v("f5"),rankClass:v("f6")||"rank-silver"};

  } else if(type==="achievements"){
    if(!v("f2")){ toast("⚠️ Title required."); return; }
    item={icon:v("f1")||"🏆",title:v("f2"),description:v("f3"),date:v("f4")||String(new Date().getFullYear())};

  } else if(type==="courses"){
    if(!v("f1")){ toast("⚠️ Course name required."); return; }
    item={name:v("f1"),platform:v("f2"),description:v("f3"),tag:v("f4")};

  } else if(type==="blog"){
    if(!v("f2")||!v("f8")){ toast("⚠️ Title and slug are required."); return; }
    item={
      id: v("f2").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""),
      emoji:v("f1")||"📝",title:v("f2"),excerpt:v("f3"),
      category:v("f4"),catClass:v("f5")||"cat-sec",
      date:v("f6")||new Date().toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}),
      readTime:v("f7")||"5 min read",slug:v("f8")
    };
  }

  if(index!==null){ state[type][index]=item; }
  else { state[type].push(item); }

  saveState();
  renderAll();
  closeModal();
});

/* ══ DELETE ══ */
function del(type,index){
  const label=state[type][index]?.name||state[type][index]?.title||"this item";
  if(!confirm(`Delete "${label}"?`)) return;
  state[type].splice(index,1);
  saveState(); renderAll();
}
function delFeedback(index){
  if(!confirm("Delete this message?")) return;
  feedback.splice(index,1);
  saveFeedback(); renderFeedback(); updateDash();
  toast("🗑️ Message deleted.");
}
window.del=del; window.openModal=openModal; window.delFeedback=delFeedback;

/* ══ SETTINGS ══ */
document.getElementById("saveUserBtn").addEventListener("click",()=>{
  const nu=v("newUser");
  if(!nu){ toast("⚠️ Enter a new username."); return; }
  const c=getCreds(); c.username=nu; saveCreds(c);
  document.getElementById("sbUser").textContent=nu;
  document.getElementById("newUser").value="";
  toast("✅ Username updated.");
});

document.getElementById("savePassBtn").addEventListener("click",()=>{
  const cur=v("curPass"), np=v("newPass"), cp=v("cfmPass");
  const creds=getCreds();
  if(cur!==creds.password){ toast("❌ Current password is wrong."); return; }
  if(np.length<8){ toast("⚠️ New password must be 8+ characters."); return; }
  if(np!==cp){ toast("⚠️ Passwords don't match."); return; }
  creds.password=np; saveCreds(creds);
  ["curPass","newPass","cfmPass"].forEach(id=>document.getElementById(id).value="");
  toast("✅ Password changed successfully!");
});

document.getElementById("resetBtn").addEventListener("click",()=>{
  if(!confirm("⚠️ Reset ALL content to factory defaults? This cannot be undone.")) return;
  localStorage.removeItem(DATA_KEY);
  state=deepCopy(_DEFAULT_PORTFOLIO_DATA);
  saveState(); renderAll();
  toast("♻️ Reset to defaults done.");
});

document.getElementById("genBackupBtn").addEventListener("click",()=>{
  const ts=new Date().toLocaleDateString();
  document.getElementById("backupOut").value=`/* ZTT Portfolio Backup — ${ts} */\n\nconst _DEFAULT_PORTFOLIO_DATA = ${JSON.stringify(state,null,2)};\n`;
  toast("✅ Backup generated!");
});
document.getElementById("copyBackupBtn").addEventListener("click",()=>{
  const b=document.getElementById("backupOut");
  if(!b.value){ toast("⚠️ Generate first!"); return; }
  navigator.clipboard.writeText(b.value).then(()=>toast("📋 Copied!")).catch(()=>{ b.select(); document.execCommand("copy"); toast("📋 Copied!"); });
});

/* ══ RECEIVE FEEDBACK from contact form via localStorage ══ */
/* Contact form on index.html posts to this key — see main.js */
window.addEventListener("storage", e=>{
  if(e.key===FEEDBACK_KEY){ feedback=loadFeedback(); updateDash(); }
});

/* ══ TOAST ══ */
function toast(msg,ms=3200){
  const t=document.getElementById("aToast");
  t.textContent=msg; t.classList.add("show");
  setTimeout(()=>t.classList.remove("show"),ms);
}

/* ══ INIT ══ */
updateDash();
