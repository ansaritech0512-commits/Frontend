const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
// Add your real social page links here
const SOCIAL={YouTube:'',Instagram:'',X:'',LinkedIn:'',Discord:''};
const API='https://mustak-production.up.railway.app/api';
const toast=t=>{const d=document.createElement('div');d.className='toast';d.setAttribute('role','status');d.textContent=t;document.body.append(d);setTimeout(()=>d.remove(),4000)};
const here=location.pathname.split('/').pop()||'index.html';
const NAV=[['Home','index'],['About','about'],['Academics','academics',[['Library','library']]],['Admissions','admissions',[['Apply now','admissions.html#apply']]],['Student Life','student-life'],['Research','research'],['Examination','examination'],['Contact','contact']];
const url=p=>p.includes('.')?p:p+'.html';
const link=([n,p])=>`<a href="${url(p)}"${url(p)===here?' class="active" aria-current="page"':''}>${n}</a>`;
$('#hd').outerHTML=`<div class="top"><span>📍 New Delhi, India · ✉ info@abbasuniversity.ac.in · ☎ +91 98765 43210</span><span>${Object.keys(SOCIAL).map(k=>`<button data-s="${k}">${k}</button>`).join('')}<button id="theme" aria-label="Light or dark theme">🌓</button></span></div>
<nav><a class="logo" href="index.html">🛡️ <span>Abbas University<small>Learn • Innovate • Excel</small></span></a><button id="burger" aria-label="Menu" aria-expanded="false">☰</button><div id="menu">${NAV.map(x=>x[2]?`<div class="drop">${link(x)}<div>${x[2].map(link).join('')}</div></div>`:link(x)).join('')}<a class="btn" href="portal.html">Student Portal</a></div></nav>`;
document.body.insertAdjacentHTML('beforeend',`<button id="up" aria-label="Back to top">↑</button><button id="bot" aria-label="Open assistant">🤖<span>Hello! How can I help you?</span></button><section id="chat" hidden><header>University assistant <button id="close" aria-label="Close">✕</button></header><div id="log"><p>Hello! Ask about admissions, courses, exams, results, portal, library or contact.</p></div><form id="ask"><input id="q" aria-label="Message" required><button class="btn">Send</button></form></section>`);
$('#burger').onclick=e=>e.currentTarget.setAttribute('aria-expanded',$('#menu').classList.toggle('open'));
$$('[data-s]').forEach(b=>b.onclick=()=>SOCIAL[b.dataset.s]?open(SOCIAL[b.dataset.s],'_blank','noopener'):toast(b.dataset.s+' link is not set up yet'));
const store={get:()=>{try{return localStorage.getItem('au_theme')}catch{return null}},set:v=>{try{localStorage.setItem('au_theme',v)}catch{}}};
document.body.classList.toggle('dark',store.get()==='dark');
$('#theme').onclick=()=>store.set(document.body.classList.toggle('dark')?'dark':'light');
addEventListener('scroll',()=>$('#up').classList.toggle('show',scrollY>300));
$('#up').onclick=()=>scrollTo({top:0,behavior:'smooth'});
$('#bot').onclick=()=>{$('#chat').hidden=false;$('#q').focus()};
$('#close').onclick=()=>$('#chat').hidden=true;
const FAQ=[[/admi|apply/i,'See the Admissions page to apply.'],[/course|program/i,'BCA, MCA, BBA, MBA, B.Tech, B.Sc and M.Sc are on the Academics page.'],[/result|exam/i,'Schedules and results are on the Examination page.'],[/portal|login/i,'Open Student Portal from the menu.'],[/library|book/i,'Visit the Library page.'],[/contact|phone|mail/i,'info@abbasuniversity.ac.in, +91 98765 43210']];
const say=(t,c='')=>{const p=document.createElement('p');p.className=c;p.textContent=t;$('#log').append(p);p.scrollIntoView();return p};
$('#ask').onsubmit=async e=>{e.preventDefault();const text=$('#q').value.trim();if(!text)return;$('#q').value='';say(text,'me');const out=say('Thinking…');
 let token;try{token=localStorage.getItem('vc_token')}catch{}
 const local=(FAQ.find(f=>f[0].test(text))||[,'Please log in through Student Portal for full AI answers.'])[1];
 if(!token){out.textContent=local;return}
 try{const r=await fetch(API+'/ai',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({message:text,history:[]})});if(!r.ok)throw 0;out.textContent=(await r.json()).reply||local}catch{out.textContent=local}};
$$('form.demo').forEach(f=>f.onsubmit=e=>{e.preventDefault();toast('Demo form: nothing was sent. A backend is needed.');f.reset()});
const slides=$$('.slide');let n=0;const go=d=>{slides[n].classList.remove('on');n=(n+d+slides.length)%slides.length;slides[n].classList.add('on')};
if(slides.length){$('#prev').onclick=()=>go(-1);$('#next').onclick=()=>go(1);if(!matchMedia('(prefers-reduced-motion:reduce)').matches)setInterval(go,6000,1);$('#tour').onclick=()=>{let i=0;go(1);const t=setInterval(()=>{go(1);if(++i>3)clearInterval(t)},2000);toast('Photo tour started')}}
const NEWS=[['Admissions Open for 2026–27','Apply for UG and PG courses.','Dec 2026','admissions'],['Exam Results Declared','Check your semester result.','Dec 2026','examination'],['Annual Fest 2026','Music, sports and tech events.','Nov 2026','student-life']];
const news=k=>$('#news').innerHTML=NEWS.slice(0,k).map((x,i)=>`<a class="news" href="${x[3]}.html"><img src="https://loremflickr.com/120/90/university?lock=${80+i}" alt=""><span><b>${x[0]}</b><br>${x[1]}<br><small>${x[2]}</small></span></a>`).join('');
if($('#news')){news(2);$('#all').onclick=e=>{news(9);e.target.hidden=true}}
if($('#photo'))$('#photo').onchange=e=>{$('#preview').innerHTML='';[...e.target.files].filter(f=>f.type.startsWith('image/')).forEach(f=>{const i=new Image();i.src=URL.createObjectURL(f);i.alt=f.name;$('#preview').append(i)});toast('Preview only: photos are not sent yet')};
if($('#search')){let cat='All';const run=()=>$$('.res').forEach(c=>c.hidden=!(c.textContent.toLowerCase().includes($('#search').value.toLowerCase())&&(cat==='All'||c.querySelector('p').textContent===cat)));$('#search').oninput=run;$$('.chips button').forEach(b=>b.onclick=()=>{cat=b.textContent;run()})}
if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>es.forEach(x=>x.isIntersecting&&x.target.classList.add('seen')));$$('.reveal').forEach(x=>{x.classList.add('wait');io.observe(x)})}
