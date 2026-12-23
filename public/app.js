'use strict';
const colors = [['#e8eee3','#506b50'],['#f2e8df','#97684d'],['#e8ebf1','#596c89'],['#f3edda','#9b7b39'],['#eee6ed','#826784'],['#e2eeeb','#4e7770'],['#f1e5e1','#a26150'],['#e7e9df','#707a50']];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let data;
async function api(url, options={}) { const res = await fetch(url, { headers: {'Content-Type':'application/json'}, ...options }); if (!res.ok) throw new Error(`HTTP ${res.status}`); return res.json(); }
function avatar(r, i) { const [bg,fg]=colors[i%colors.length]; return `<span class="avatar" style="--avatar-bg:${bg};--avatar-color:${fg}">${esc(r.name.slice(0,1))}</span>`; }
function renderMap() {
  const map=document.querySelector('#map'); map.innerHTML='';
  for (const l of data.locations) {
    const residents=data.residents.filter(r=>r.location===l.id);
    const el=document.createElement('div'); el.className='place'; el.style.setProperty('--x',String(l.x+1)); el.style.setProperty('--y',String(l.y+1));
    el.innerHTML=`<div class="place-icon">${l.icon}</div><div class="place-name">${esc(l.name)}</div><div class="map-residents">${residents.map(r=>`<button class="map-resident" data-resident="${esc(r.id)}" title="${esc(r.name)}" style="background:${colors[data.residents.indexOf(r)%colors.length][1]}">${esc(r.name.slice(0,1))}</button>`).join('')}</div>`;
    map.appendChild(el);
  }
}
function renderResidents() {
  const root=document.querySelector('#residents');
  root.innerHTML=data.residents.map((r,i)=>`<article class="resident-card" tabindex="0" data-resident="${esc(r.id)}"><div class="resident-top">${avatar(r,i)}<div><div class="resident-name">${esc(r.name)}</div><div class="resident-job">${esc(r.job)} · ${r.age}岁</div></div></div><p class="resident-status"><i class="status-dot"></i>${esc(r.currentLocation)} · ${esc(({move:'正在路上',talk:'正在聊天',work:'正在工作',rest:'正在休息',sleep:'正在睡觉',wake:'刚刚醒来'})[r.action]||r.action)}</p><p class="resident-thought">${esc(r.thought||r.traits)}</p></article>`).join('');
  root.querySelectorAll('[data-resident]').forEach(el=>{el.addEventListener('click',()=>showProfile(el.dataset.resident));el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();showProfile(el.dataset.resident)}})});
  document.querySelectorAll('.map-resident').forEach(el=>el.addEventListener('click',()=>showProfile(el.dataset.resident)));
}
function renderFeed() {
  const root=document.querySelector('#feed');
  if(!data.events.length){root.innerHTML='<div class="empty">还没有新消息，居民们刚开始一天。</div>';return;}
  root.innerHTML=data.events.slice(0,35).map(e=>`<article class="feed-item" data-type="${esc(e.type)}"><div class="feed-top"><span>${esc(e.time)} · 第${e.day}天</span><span>${esc(e.type==='conversation'?'相遇':e.type==='speech'?'居民说':e.type==='move'?'去往':e.type==='budget'?'预算':'日常')}</span></div><div class="feed-text">${esc(e.text)}</div></article>`).join('');
}
function renderReports(){const root=document.querySelector('#reports');root.innerHTML=data.reports.length?data.reports.slice(0,5).map(r=>`<article class="report-entry"><strong>第${r.day}天 · 小镇日报</strong><p>${esc(r.text)}</p></article>`).join(''):'<p class="empty">一天结束后，日报会在这里更新。</p>';}
function render() {
  document.querySelector('#game-time').textContent=`${data.gameTime} · ${data.tick} 次心跳`;
  const pct=data.budget.limit?Math.min(100,data.budget.used/data.budget.limit*100):100;
  document.querySelector('#budget').textContent=`${data.budget.used.toLocaleString()} / ${data.budget.limit.toLocaleString()} tokens · ${data.budget.calls} 次调用`;
  document.querySelector('#meter-fill').style.width=`${pct}%`;
  document.querySelector('#meter-fill').style.background=data.budget.pausedByBudget?'#cf6c5c':'';
  document.querySelector('#pause-btn').textContent=data.paused?'继续':'暂停';
  document.querySelector('#resident-count').textContent=`${data.residents.length} 位居民 · ${data.residents.filter(r=>r.action!=='sleep').length} 位醒着`;
  document.querySelector('#resident-total').textContent=`${data.residents.length} 位居民`;
  document.querySelector('#speed').value=String(data.speed);
  renderMap();renderResidents();renderFeed();renderReports();
}
function showProfile(id){const r=data.residents.find(x=>x.id===id);if(!r)return;const i=data.residents.indexOf(r);const relations=Object.entries(r.relationships||{}).map(([rid,label])=>{const other=data.residents.find(x=>x.id===rid);return other?`<span class="tag">${esc(other.name)} · ${esc(label)}</span>`:''}).join('');const memories=(r.memory||[]).slice(-8).reverse().map(m=>`<div class="memory">第${m.day}天 ${esc(m.time)} · ${esc(m.text)}</div>`).join('')||'<div class="empty">还没有特别的回忆。</div>';document.querySelector('#modal-content').innerHTML=`<div class="profile-head">${avatar(r,i)}<div><h2 id="modal-name">${esc(r.name)}</h2><p>${r.age}岁 · ${esc(r.job)} · 现在在${esc(r.currentLocation)}</p></div></div><p class="profile-copy">${esc(r.traits)}</p><div class="quote">“${esc(r.catchphrase)}”</div><section class="profile-section"><h3>认识的人</h3>${relations||'<span class="tag">正在认识邻居</span>'}</section>${r.summary?`<section class="profile-section"><h3>长期记忆</h3><div class="memory">${esc(r.summary)}</div></section>`:''}<section class="profile-section"><h3>最近回忆</h3>${memories}</section>`;document.querySelector('#modal').hidden=false;}
function closeModal(){document.querySelector('#modal').hidden=true;}
document.querySelector('#modal').addEventListener('click',e=>{if(e.target.matches('[data-close]'))closeModal()});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
document.querySelector('#pause-btn').addEventListener('click',async()=>{try{data=await api(data.paused?'/api/resume':'/api/pause',{method:'POST'});render()}catch(e){console.error(e)}});
document.querySelector('#speed').addEventListener('change',async e=>{try{data=await api(`/api/speed?value=${encodeURIComponent(e.target.value)}`,{method:'POST'});render()}catch(err){console.error(err)}});
async function poll(){try{data=await api('/api/state');render()}catch(e){document.querySelector('#game-time').textContent='服务暂不可用';}setTimeout(poll,2500)}
poll();
