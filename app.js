"use strict";
const DATA = window.TRACKER_DATA, R = DATA.records;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const cls = st => st === "Allegation" ? "Allegation" : st === "Documented fact" ? "fact" : st === "Official finding" ? "finding" : "investigation";
const color = st => ({Allegation:"#b3402e","Documented fact":"#5b8def","Official finding":"#3fae72","Ongoing investigation":"#e8c15a"})[st];
const fmtDate = d => new Date(d + "T12:00:00").toLocaleDateString("en-US",{year:"numeric",month:"short",day:"numeric"});
const money = n => n == null ? "" : "$" + (n >= 1e9 ? (n/1e9).toFixed(n%1e9?1:0)+"B" : n >= 1e6 ? (n/1e6).toFixed(n%1e6?1:0)+"M" : n.toLocaleString());
let view = "records";

/* stats + legend */
const people = new Set(R.flatMap(r=>r.people)), orgs = new Set(R.flatMap(r=>r.orgs));
$("#stats").innerHTML = [
  [R.length,"records"],[people.size,"people"],[orgs.size,"organizations"],
  [new Set(R.map(r=>r.source_url)).size,"original sources"],
  [fmtDate(R[0].date).replace(",","")+" →","coverage from"]
].map(([n,l])=>`<div class="stat"><b>${esc(n)}</b><span>${esc(l)}</span></div>`).join("");
$("#legend").innerHTML = Object.entries(DATA.meta.status_legend)
  .map(([k,v])=>`<span class="chip" title="${esc(v)}"><span class="dot" style="--c:${color(k)};background:${color(k)}"></span>${esc(k)}</span>`).join("");
$("#compiled").textContent = `Dataset compiled ${DATA.meta.compiled} · coverage from ${DATA.meta.coverage_from} · ${DATA.meta.license}`;

/* filters */
const fill = (sel,label,vals)=>{ $(sel).innerHTML = `<option value="">${label}: all</option>` + vals.map(v=>`<option>${esc(v)}</option>`).join(""); };
fill("#f-category","Category",[...new Set(R.map(r=>r.category))].sort());
fill("#f-status","Status",Object.keys(DATA.meta.status_legend));
fill("#f-year","Year",[...new Set(R.map(r=>r.date.slice(0,4)))].sort());

function filtered(){
  const q = $("#q").value.trim().toLowerCase(), cat=$("#f-category").value,
        st=$("#f-status").value, yr=$("#f-year").value, sort=$("#f-sort").value;
  let out = R.filter(r =>
    (!cat || r.category===cat) && (!st || r.status===st) && (!yr || r.date.startsWith(yr)) &&
    (!q || JSON.stringify(r).toLowerCase().includes(q)));
  out.sort((a,b)=> sort==="date-asc" ? a.date.localeCompare(b.date)
    : sort==="amount-desc" ? (b.amount_usd||0)-(a.amount_usd||0)
    : b.date.localeCompare(a.date));
  return out;
}
const chip = r => `<span class="chip ${cls(r.status)}"><span class="dot"></span>${esc(r.status)}</span>`;
const tags = r => [...r.people, ...r.orgs].slice(0,6)
  .map(t=>`<button class="tag" data-q="${esc(t)}" type="button">${esc(t)}</button>`).join("");

function card(r){
  return `<article class="card ${cls(r.status)}" data-id="${r.id}" tabindex="0">
    <div class="meta"><span>${fmtDate(r.date)}</span><span>${esc(r.category)}</span></div>
    <h3>${esc(r.title)}</h3>
    ${r.amount_label?`<div class="amount">${esc(r.amount_label)}</div>`:""}
    <p>${esc(r.summary)}</p>
    <div style="margin-bottom:10px">${chip(r)}</div>
    <div class="tags">${tags(r)}</div></article>`;
}

function render(){
  const rows = filtered(), el = $("#view");
  $("#result-count").textContent = `${rows.length} of ${R.length} records shown`;
  if (view==="records"){
    el.innerHTML = rows.length ? `<div class="grid">${rows.map(card).join("")}</div>`
      : `<p class="empty">No records match. Try clearing a filter.</p>`;
  } else if (view==="timeline"){
    const byMonth = {};
    [...rows].sort((a,b)=>a.date.localeCompare(b.date)).forEach(r=>{ (byMonth[r.date.slice(0,7)] ||= []).push(r); });
    el.innerHTML = `<div class="timeline">` + Object.entries(byMonth).map(([m,rs]) =>
      `<div class="tl-month">${new Date(m+"-15T12:00:00").toLocaleDateString("en-US",{month:"long",year:"numeric"})}</div>` +
      rs.map(r=>`<div class="tl-item" data-id="${r.id}"><div class="meta">${fmtDate(r.date)} · ${esc(r.category)} · ${esc(r.status)}</div><h3>${esc(r.title)}</h3></div>`).join("")
    ).join("") + `</div>`;
  } else if (view==="money"){
    const withAmt = rows.filter(r=>r.amount_usd).sort((a,b)=>b.amount_usd-a.amount_usd);
    const max = Math.log10(Math.max(...withAmt.map(r=>r.amount_usd),1));
    el.innerHTML = `<p class="money-note">Amounts are as reported in each source and are <strong>not</strong> added together:
      they mix transactions, commitments, restitution and audited claims, and several describe the same money from different angles.
      Bars use a log scale. Click a row for the source.</p>` +
      withAmt.map(r=>`<div class="money-row" data-id="${r.id}">
        <div><span class="amt">${money(r.amount_usd)}</span> — ${esc(r.title)} <span style="color:var(--muted)">(${fmtDate(r.date)} · ${esc(r.amount_label)})</span></div>
        <div class="bar" style="width:${Math.max(2,Math.log10(r.amount_usd)/max*100)}%"></div></div>`).join("");
  } else if (view==="graph"){
    el.innerHTML = graph(rows);
  } else if (view==="people"){
    const counts = {};
    rows.forEach(r=>[...r.people.map(p=>[p,"person"]),...r.orgs.map(o=>[o,"organization"])]
      .forEach(([n,t])=>{ counts[n] ||= {n,t,c:0}; counts[n].c++; }));
    el.innerHTML = `<p class="note">Every person and organization in the current filter, most-connected first. Click a profile to see its records.</p>
      <div class="people-grid">` + Object.values(counts).sort((a,b)=>b.c-a.c)
      .map(p=>`<button class="person" data-q="${esc(p.n)}" type="button"><b>${esc(p.n)}</b><span>${p.t} · ${p.c} record${p.c>1?"s":""}</span></button>`).join("") + `</div>`;
  } else if (view==="method"){
    el.innerHTML = methodHTML();
  }
  bind(el);
}

function graph(rows){
  const counts = {}, edges = {};
  rows.forEach(r=>{
    const ents = [...new Set([...r.people, ...r.orgs])];
    ents.forEach(e=>counts[e]=(counts[e]||0)+1);
    ents.forEach((a,i)=>ents.slice(i+1).forEach(b=>{
      const k=[a,b].sort().join("|"); edges[k]=(edges[k]||0)+1;
    }));
  });
  const nodes = Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,26).map(([n,c])=>({n,c}));
  const names = new Set(nodes.map(n=>n.n)), W=1040, H=640, cx=W/2, cy=H/2;
  nodes.forEach((n,i)=>{ const a=i/nodes.length*Math.PI*2 - Math.PI/2;
    n.x = cx + Math.cos(a)*(W/2-150); n.y = cy + Math.sin(a)*(H/2-70); });
  const pos = Object.fromEntries(nodes.map(n=>[n.n,n]));
  const lines = Object.entries(edges).filter(([k])=>k.split("|").every(x=>names.has(x)))
    .map(([k,w])=>{ const [a,b]=k.split("|");
      return `<line class="edge" x1="${pos[a].x}" y1="${pos[a].y}" x2="${pos[b].x}" y2="${pos[b].y}" stroke-width="${Math.min(4,w)}"/>`; }).join("");
  const circles = nodes.map(n=>`<g class="node" data-q="${esc(n.n)}">
    <circle cx="${n.x}" cy="${n.y}" r="${13+n.c*2.2}"/>
    <text x="${n.x}" y="${n.y - 20 - n.c*2.2}" text-anchor="middle">${esc(n.n.length>26?n.n.slice(0,25)+"…":n.n)}</text></g>`).join("");
  return `<p class="note">Co-occurrence map of the 26 most-connected people and organizations in the current filter.
    A line means they appear in the same record — it does not by itself prove a transaction or wrongdoing.
    Click a node to filter to its records.</p>
    <div class="graph-box"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Relationship graph">${lines}${circles}</svg></div>`;
}

function methodHTML(){
  const legend = Object.entries(DATA.meta.status_legend)
    .map(([k,v])=>`<li><strong>${esc(k)}:</strong> ${esc(v)}</li>`).join("");
  return `<div class="method">
  <h2>Methodology</h2>
  <p>${esc(DATA.meta.scope)}</p>
  <h2>Evidence statuses</h2><ul>${legend}</ul>
  <h2>Source rules</h2>
  <ul>
    <li>Primary and official records first: court opinions, the Federal Register, DOJ/SEC/GAO/inspector-general releases, congressional letters and committee statements, and financial disclosures.</li>
    <li>Reputable reporting second (AP, NPR, FactCheck.org and similar), always linked to the original article — never a search page, and never copied text. Summaries are written for this tracker.</li>
    <li>Partisan sources (for example a minority staff report) are labeled as such in the record and never upgraded to an official finding.</li>
    <li>Amounts are reproduced as reported, with a label saying what the amount actually is. They are not summed, because transactions, commitments and restitution overlap.</li>
    <li>Where the source records a denial or response from the subject, the record carries it.</li>
  </ul>
  <h2>Repeatable update process</h2>
  <ol>
    <li>Add one object to <code>data/records.json</code> in the repository (date, title, category, status, summary in your own words, people, organizations, relationships, amount, response, and the original source).</li>
    <li>Run <code>python3 scripts/build_dataset.py</code> — it validates required fields, the four statuses, unique IDs, the 2025-01-20 coverage floor and source URLs, then regenerates <code>data/records.csv</code> and <code>data.js</code>.</li>
    <li>Commit all three files together; GitHub Pages redeploys the site automatically. Pull requests with a cited source are welcome.</li>
  </ol>
  <h2>Attribution</h2>
  <p>This tracker exists to amplify journalists, historians, researchers and public-record keepers — including the
  investigative and watchdog work the bounty cites (ProPublica, POGO, CREW and independent historians). Every record names
  its publisher and links to the original. Please read, share and support the original reporting; nothing here implies
  endorsement by those creators.</p>
  <h2>Limitations</h2>
  <p>This is a curated starting dataset, not an exhaustive census. Coverage reflects sources that could be verified at
  compile time; absence of a record means “not yet added”, not “nothing happened”. Statuses reflect the date of each
  source and can change as investigations and cases conclude — check the linked original for the latest state.</p>
  </div>`;
}

function openRecord(id){
  const r = R.find(x=>x.id===id); if(!r) return;
  $("#modal-body").innerHTML = `
    <div class="meta" style="color:var(--muted);text-transform:uppercase;letter-spacing:.05em;font-weight:700;font-size:12.5px">
      ${fmtDate(r.date)} · ${esc(r.category)}</div>
    <h2 id="modal-title">${esc(r.title)}</h2>
    ${chip(r)} ${r.amount_label?`<span class="amount" style="margin-left:8px">${esc(r.amount_label)}</span>`:""}
    <p>${esc(r.summary)}</p>
    <h4>People</h4><div class="tags">${r.people.map(t=>`<button class="tag" data-q="${esc(t)}" type="button">${esc(t)}</button>`).join("")}</div>
    <h4>Organizations</h4><div class="tags">${r.orgs.map(t=>`<button class="tag" data-q="${esc(t)}" type="button">${esc(t)}</button>`).join("")}</div>
    <h4>Relationships</h4>${r.relationships.map(x=>`<div class="rel">${esc(x)}</div>`).join("")}
    <h4>Response / counterpoint in source</h4><p>${esc(r.response)}</p>
    <h4>Original source</h4>
    <div class="source-box"><strong>${esc(r.source_publisher)}</strong> · ${esc(r.source_type)}<br>
    <a href="${esc(r.source_url)}" target="_blank" rel="noopener">${esc(r.source_title)} ↗</a></div>`;
  $("#modal").hidden = false;
  bind($("#modal-body"));
}
function bind(root){
  root.querySelectorAll("[data-id]").forEach(el=>{
    el.addEventListener("click",e=>{ if(!e.target.closest("[data-q]")) openRecord(el.dataset.id); });
    el.addEventListener("keydown",e=>{ if(e.key==="Enter") openRecord(el.dataset.id); });
  });
  root.querySelectorAll("[data-q]").forEach(el=>el.addEventListener("click",e=>{
    e.stopPropagation(); $("#q").value = el.dataset.q; $("#modal").hidden = true;
    if(view==="method"||view==="graph") setView("records"); else render();
    window.scrollTo({top:0,behavior:"smooth"});
  }));
}
function setView(v){
  view = v;
  document.querySelectorAll(".tabs button").forEach(b=>b.classList.toggle("active",b.dataset.view===v));
  render();
}
document.querySelectorAll(".tabs button").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.view)));
["q","f-category","f-status","f-year","f-sort"].forEach(id=>$("#"+id).addEventListener("input",render));
$("#clear").addEventListener("click",()=>{ $("#q").value=""; ["f-category","f-status","f-year"].forEach(id=>$("#"+id).value=""); render(); });
$("#modal-close").addEventListener("click",()=>$("#modal").hidden=true);
$("#modal").addEventListener("click",e=>{ if(e.target.id==="modal") $("#modal").hidden=true; });
document.addEventListener("keydown",e=>{ if(e.key==="Escape") $("#modal").hidden=true; });
$("#dl-filtered").addEventListener("click",()=>{
  const rows = filtered();
  const fields = ["id","date","title","category","status","amount_usd","amount_label","people","orgs","summary","source_publisher","source_url"];
  const csv = [fields.join(",")].concat(rows.map(r=>fields.map(f=>{
    let v = Array.isArray(r[f]) ? r[f].join("; ") : (r[f] ?? "");
    return `"${String(v).replace(/"/g,'""')}"`;
  }).join(","))).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv],{type:"text/csv"}));
  a.download = "corruption-tracker-filtered.csv"; a.click(); URL.revokeObjectURL(a.href);
});
render();
