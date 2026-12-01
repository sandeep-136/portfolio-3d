// "Ask Sandeep": retrieval over this page's own content. No server, no API key, no generated text.
import {PROJECTS} from './projects.js';

const API = 'https://ask-sandeep-api.onrender.com';
const NOT_FOUND_MSG = "I can only answer from what is on this portfolio: projects, skills, education, internships, hackathons, certificates, the research paper and contact details. I could not find that here.";
const clean = s => s.replace(/\s+/g, ' ').trim();
const textOf = el => { const out = []; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) out.push(n.nodeValue); return clean(out.join(' ')).replace(/ ([.,;:])/g,'$1'); };
const STOP = new Set('a an and are as at be by can do does for from has have he her him his how i in is it its me my of on or our she so that the their them they this to was we were what when where which who whom why will with you your tell about give show please sandeep sagar'.split(' '));
const SYN = {
  paper:['research','publication','conference','icetse'], papers:['research','publication','conference','icetse'], research:['paper','conference','icetse'], publication:['paper','research','icetse'], published:['paper','research','icetse'],
  certificate:['certificates','certification'], certificates:['certificate'], certification:['certificate'],
  hackathon:['hackathons','challenge','innovation'], hackathons:['hackathon','challenge','innovation'], competition:['challenge','hackathon'],
  skill:['skills','tags'], skills:['skill'], tech:['skills','stack'], stack:['skills'], language:['languages','programming','spoken'], languages:['language','programming','spoken'],
  internship:['internships','intern'], internships:['internship','intern'], experience:['internship','intern','role'],
  college:['hkbk','education','university'], education:['hkbk','cgpa','degree','college'], degree:['education','b.e.'], study:['education','hkbk'], cgpa:['education'], graduate:['final','year','education'],
  contact:['email','github','linkedin','reach'], email:['contact','mail'], reach:['contact','email'], hire:['contact','email'],
  ml:['machine','learning'], ai:['machine','learning','artificial'], model:['machine','learning'], deploy:['live','render'], demo:['live'], link:['live','code','github'], code:['github','repo'], source:['github','code'],
  ambassador:['student','partner','internshala'], campus:['ambassador','hkbk'], expo:['techkubik','project'], chatbot:['llm','chat'], concept:['haqhisaab','proposed'], idea:['concept','proposed'],
  built:['project','projects'], build:['project','projects'], made:['project','projects'], projects:['project'], project:['projects']
};
const stem = w => w.replace(/(ing|ed|es|s)$/,'');
function tokens(s, expand){
  const out = [];
  for (const raw of s.toLowerCase().split(/[^a-z0-9.+#]+/)) {
    const w = raw.replace(/^\.+|\.+$/g,''); if (!w || STOP.has(w)) continue;
    out.push(stem(w));
    if (expand && SYN[w]) for (const x of SYN[w]) out.push(stem(x));
  }
  return out;
}

function buildChunks(){
  const chunks = [];
  const add = (title, text, anchor, label) => { text = clean(text); if (text) chunks.push({title, text, anchor, label}); };
  add('Introduction', clean(document.querySelector('.role')?.textContent||'') + '. ' + clean(document.querySelector('.hero .sub')?.textContent||''), '#top', 'Intro');
  add('Quick numbers', 'Projects: ' + PROJECTS.length + ' (' + PROJECTS.filter(p=>p.track==='ml').length + ' AI/ML, ' + PROJECTS.filter(p=>p.track!=='ml').length + ' web). Internships: 2. CGPA: 7.1.', '#top', 'Intro');
  for (const sel of ['#about','#skills']) for (const c of document.querySelectorAll(sel+' .card-p')) {
    const t = clean(c.querySelector('h3')?.textContent||'');
    add(t, t+'. '+clean(textOf(c).replace(t,'')), sel, document.querySelector(sel+' .eyebrow')?.textContent.replace(/^\/\/\s*[\d.]+\s*SEC_/,'').toLowerCase());
  }
  for (const p of PROJECTS) {
    const parts = [p.name+': '+p.d, 'Built with '+p.t.join(', ')+'.'];
    if (p.more?.length) parts.push('Details: '+p.more.join('; ')+'.');
    if (p.note) parts.push('Note: '+p.note);
    if (p.live) parts.push('Live: '+p.live);
    if (p.code) parts.push('Code: '+p.code);
    parts.push(p.track==='ml' ? 'Track: AI / ML.' : 'Track: full-stack web.');
    add(p.name, parts.join(' '), '#work', 'Projects');
  }
  for (const c of document.querySelectorAll('#hackathons .card-p')) {
    const t = clean(c.querySelector('h3')?.textContent||'');
    add(t, clean(textOf(c)), '#hackathons', 'Hackathons');
  }
  for (const li of document.querySelectorAll('#experience .timeline li')) {
    add(clean(li.querySelector('h3')?.textContent||''), clean(textOf(li)), '#experience', 'Experience');
  }
  for (const card of document.querySelectorAll('#credentials .card-p')) {
    const h = clean(card.querySelector('h3')?.textContent||'');
    const lis = card.querySelectorAll('li');
    if (lis.length) lis.forEach(li => add(clean(li.querySelector('b')?.textContent||h), h+': '+clean(textOf(li).replace(/View certificate/,'')), '#credentials', 'Certificates'));
    else add(h, h+': '+clean(textOf(card).replace(h,'')), '#credentials', 'Languages');
  }
  add('Contact', 'Email: '+(document.querySelector('#copy')?.dataset.mail||'')+'. Links on the Contact section: GitHub, LinkedIn, Instagram, Telegram.', '#contact', 'Contact');
  return chunks;
}

function index(chunks){
  const df = new Map(); let total = 0;
  for (const c of chunks) { c.tf = new Map(); const toks = tokens(c.title+' '+c.title+' '+c.text, false); c.len = toks.length; total += toks.length;
    for (const t of toks) c.tf.set(t,(c.tf.get(t)||0)+1); for (const t of c.tf.keys()) df.set(t,(df.get(t)||0)+1); }
  return {df, avg: total/chunks.length, n: chunks.length};
}
function score(q, c, ix){
  let s = 0; const k=1.2,b=0.75;
  for (const t of new Set(tokens(q,true))) { const f = c.tf.get(t); if (!f) continue;
    const idf = Math.log(1 + (ix.n - ix.df.get(t) + 0.5)/(ix.df.get(t)+0.5));
    s += idf * (f*(k+1))/(f + k*(1-b+b*c.len/ix.avg)); }
  return s;
}

function candidates(q, chunks, ix){
  return chunks.map(c=>({c, s:score(q,c,ix)})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s).slice(0,6);
}
function answer(q, chunks, ix){
  const low = q.toLowerCase();
  const ml = PROJECTS.filter(p=>p.track==='ml').map(p=>p.name), web = PROJECTS.filter(p=>p.track!=='ml').map(p=>p.name);
  if (/\b(all|list|which|what|how many)\b.*\bprojects\b|\bprojects\b.*\b(built|has|have|list)\b|\bwhat has (he|sandeep) (built|made)\b|^projects\??$/.test(low) && !PROJECTS.some(p=>low.includes(p.name.toLowerCase())))
    return {text: PROJECTS.length+' projects. AI / ML ('+ml.length+'): '+ml.join(', ')+'. Full-stack web ('+web.length+'): '+web.join(', ')+'. Ask about any one by name.', refs:[['Projects','#work']]};
  if (/hackathon/.test(low) && /\b(all|list|which|what|how many)\b/.test(low)) {
    const hs = chunks.filter(c=>c.label==='Hackathons');
    return {text: 'Entries in the Hackathons section: '+hs.map(h=>h.title).join('; ')+'. Ask about one by name to see its exact status.', refs:[['Hackathons','#hackathons']]};
  }
  const ranked = chunks.map(c=>({c, s:score(q,c,ix)})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s);
  if (!ranked.length || ranked[0].s < 2.2) return null;
  // every question word must be explained by the page: most content words need to appear in the best chunk
  const words = [...new Set(q.toLowerCase().split(/[^a-z0-9.+#]+/).map(w=>w.replace(/^\.+|\.+$/g,'')).filter(w=>w && !STOP.has(w)))];
  const has = (c,w) => c.tf.has(stem(w)) || (SYN[w]||[]).some(x=>c.tf.has(stem(x)));
  const cov = words.filter(w=>has(ranked[0].c,w)).length / words.length;
  if (cov <= 0.5) return null;
  const top = ranked.slice(0, ranked[1] && ranked[1].s >= 0.75*ranked[0].s ? 2 : 1);
  return {text: top.map(x=>x.c.text).join('\n\n'), refs: top.map(x=>[x.c.label+' section', x.c.anchor])};
}

function mount(){
  const chunks = buildChunks(), ix = index(chunks);
  window.__askChunks = chunks.length;
  const fab = document.createElement('button');
  fab.type='button'; fab.className='ask-fab'; fab.id='ask-fab'; fab.setAttribute('aria-expanded','false'); fab.setAttribute('aria-controls','ask-panel'); fab.textContent='Ask Sandeep';
  const panel = document.createElement('section');
  panel.id='ask-panel'; panel.className='ask-panel'; panel.hidden=true; panel.setAttribute('aria-label','Ask Sandeep');
  panel.innerHTML = '<div class="ask-head"><b>Ask Sandeep</b><button type="button" class="ask-x" aria-label="Close chat">Close</button></div>'+
    '<p class="ask-note">Answers use only the text of this portfolio. Your question and the matching portfolio text are sent to Google Gemini (free tier). If AI is unavailable, the matching text is shown as it is. Nothing is stored here.</p>'+
    '<div class="ask-log" role="log" aria-live="polite"></div><div class="ask-chips"></div>'+
    '<form class="ask-form"><input type="text" name="q" autocomplete="off" maxlength="200" placeholder="Ask about projects, skills, papers..." aria-label="Your question"><button type="submit">Ask</button></form>';
  document.body.append(fab, panel);
  const log = panel.querySelector('.ask-log'), form = panel.querySelector('form'), input = form.q, chipsEl = panel.querySelector('.ask-chips');
  const bubble = (cls, text, refs) => {
    const d = document.createElement('div'); d.className = 'ask-m '+cls;
    for (const para of text.split('\n\n')) { const p = document.createElement('p'); p.textContent = para; d.append(p); }
    if (refs?.length) { const r = document.createElement('p'); r.className='ask-ref'; r.append('See: ');
      refs.forEach(([l,h],i)=>{ if(i) r.append(' · '); const a=document.createElement('a'); a.href=h; a.textContent=l; a.addEventListener('click',()=>toggle(false)); r.append(a); }); d.append(r); }
    log.append(d); log.scrollTop = log.scrollHeight; return d;
  };
  let warmed = false; const warm = () => { if (!warmed) { warmed = true; fetch(API + '/health', {mode:'cors'}).catch(()=>{}); } };
  const local = q => { const a = answer(q, chunks, ix); if (a) bubble('bot', a.text, a.refs); else bubble('bot', NOT_FOUND_MSG); };
  let busy = false;
  const ask = async q => {
    q = q.trim(); if (!q || busy) return;
    bubble('me', q);
    const listIntent = /\b(all|list|which|what|how many)\b.*\bprojects\b|\bwhat has (he|sandeep) (built|made)\b|^projects\??$|hackathon.*\b(all|list|which|what|how many)\b|\b(all|list|which|what|how many)\b.*hackathon/i.test(q);
    const cand = candidates(q, chunks, ix);
    if (listIntent || !cand.length || q.length > 200) return local(q);
    busy = true; const wait = bubble('bot', 'Thinking...'); wait.classList.add('ask-wait');
    try {
      const ctrl = new AbortController(); const to = setTimeout(()=>ctrl.abort(), 28000);
      const r = await fetch(API + '/ask', {method:'POST', mode:'cors', headers:{'content-type':'application/json'}, signal: ctrl.signal,
        body: JSON.stringify({q, ctx: cand.map(x=>({t:x.c.title.slice(0,120), x:x.c.text.slice(0,1800)}))})});
      clearTimeout(to);
      if (!r.ok) throw new Error('status ' + r.status);
      const d = await r.json(); wait.remove();
      if (!d.answer) throw new Error('empty');
      if (!d.grounded) bubble('bot', NOT_FOUND_MSG);
      else { const seen = new Set(); const refs = []; for (const x of cand.slice(0,3)) { const k = x.c.anchor+x.c.label; if (!seen.has(k)) { seen.add(k); refs.push([x.c.label+' section', x.c.anchor]); } }
        const m = bubble('bot', d.answer, refs); m.classList.add('ask-ai'); const tag = document.createElement('p'); tag.className='ask-ref'; tag.textContent='AI summary of the sections above, written by Gemini.'; m.append(tag); }
    } catch (e) {
      wait.remove(); local(q);
      const n = document.createElement('p'); n.className='ask-ref'; n.textContent='AI answers are unavailable right now, so this is the matching portfolio text.'; log.lastChild.append(n);
    }
    busy = false;
  };
  const chips = ['What projects has he built?','Tell me about the research paper','Which hackathons are listed?','What are his AI/ML skills?','Is HaqHisaab built?','How can I contact him?'];
  for (const c of chips) { const b = document.createElement('button'); b.type='button'; b.textContent=c; b.addEventListener('click',()=>ask(c)); chipsEl.append(b); }
  function toggle(open){
    panel.hidden = !open; fab.setAttribute('aria-expanded', String(open)); fab.textContent = open ? 'Close' : 'Ask Sandeep';
    if (open && !log.children.length) bubble('bot', "Hi. Ask me about Sandeep's projects, skills, papers, certificates or hackathons. I answer only from this page.");
    if (open) setTimeout(()=>input.focus(), 50);
  }
  fab.addEventListener('click', ()=>{ toggle(panel.hidden); warm(); });
  panel.querySelector('.ask-x').addEventListener('click', ()=>toggle(false));
  document.addEventListener('keydown', e=>{ if (e.key==='Escape' && !panel.hidden) toggle(false); });
  form.addEventListener('submit', e=>{ e.preventDefault(); const v = input.value; input.value=''; ask(v); });
}
if (document.readyState==='loading') document.addEventListener('DOMContentLoaded', mount); else mount();
