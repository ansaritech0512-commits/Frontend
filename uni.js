const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
// Add your real social page links here
const SOCIAL={YouTube:'',Instagram:'',X:'',LinkedIn:'',Discord:''};
const API='https://mustak-production.up.railway.app/api';
const toast=t=>{const d=document.createElement('div');d.className='toast';d.setAttribute('role','status');d.textContent=t;document.body.append(d);setTimeout(()=>d.remove(),4000)};
const here=location.pathname.split('/').pop()||'index.html';
const NAV=[['Home','index'],['About','about'],['Academics','academics',[['Library','library']]],['Admissions','admissions',[['Apply now','admissions.html#apply']]],['Student Life','student-life'],['Research','research'],['Examination','examination'],['Contact','contact']];
const url=p=>p.includes('.')?p:p+'.html';
const link=([n,p])=>`<a href="${url(p)}"${url(p)===here?' class="active" aria-current="page"':''}>${n}</a>`;
$('#hd').outerHTML=`<div class="top"><span>📍 Student project, not the official VIT site</span><span>${Object.keys(SOCIAL).map(k=>`<button data-s="${k}">${k}</button>`).join('')}<button id="theme" aria-label="Light or dark theme">🌓</button></span></div>
<nav><a class="logo" href="index.html">🛡️ <span>VIT<small>Learn • Innovate • Excel</small></span></a><button id="burger" aria-label="Menu" aria-expanded="false">☰</button><div id="menu"><a class="nav" href="index.html#home">🎓 VIT home</a><a class="nav" href="index.html#live">📡 Go to Live Stream</a><a class="nav" href="about.html">ℹ️ About VIT</a><a class="nav" href="academics.html">📖 Academics</a><a class="nav" href="library.html">📚 Library</a><a class="nav" href="admissions.html">📝 Admissions</a><a class="nav" href="student-life.html">🎉 Student Life</a><a class="nav" href="research.html">🔬 Research</a><a class="nav" href="examination.html">📅 Examination</a><a class="nav" href="portal.html">👥 Student Portal</a><a class="nav" href="login.html">🔑 Log in</a><a class="nav" href="signup.html">🆕 Sign up</a><a class="nav" href="developer.html">👨‍💻 About Developer</a><a class="nav" href="privacy.html">🔒 Privacy Policy</a><a class="nav" href="https://aamir133667.github.io/aamir786/">🦧 Resume</a><a class="nav" href="https://vit.ac.in">🌐 Official VIT site</a><a class="nav" href="index.html#contact">✉️ Contact Us</a></div></nav>`;
document.body.insertAdjacentHTML('beforeend','<button id="up" aria-label="Back to top">↑</button>');
$('#burger').onclick=e=>e.currentTarget.setAttribute('aria-expanded',$('#menu').classList.toggle('open'));
$$('[data-s]').forEach(b=>b.onclick=()=>SOCIAL[b.dataset.s]?open(SOCIAL[b.dataset.s],'_blank','noopener'):toast(b.dataset.s+' link is not set up yet'));
const store={get:()=>{try{return localStorage.getItem('au_theme')}catch{return null}},set:v=>{try{localStorage.setItem('au_theme',v)}catch{}}};
document.body.classList.toggle('dark',store.get()==='dark');
$('#theme').onclick=()=>store.set(document.body.classList.toggle('dark')?'dark':'light');
addEventListener('scroll',()=>$('#up').classList.toggle('show',scrollY>300));
$('#up').onclick=()=>scrollTo({top:0,behavior:'smooth'});
$$('form.demo').forEach(f=>f.onsubmit=e=>{e.preventDefault();toast('Demo form: nothing was sent. A backend is needed.');f.reset()});
const slides=$$('.slide');let n=0;const go=d=>{slides[n].classList.remove('on');n=(n+d+slides.length)%slides.length;slides[n].classList.add('on')};
if(slides.length){$('#prev').onclick=()=>go(-1);$('#next').onclick=()=>go(1);if(!matchMedia('(prefers-reduced-motion:reduce)').matches)setInterval(go,6000,1);$('#tour').onclick=()=>{let i=0;go(1);const t=setInterval(()=>{go(1);if(++i>3)clearInterval(t)},2000);toast('Photo tour started')}}
const NEWS=[['Admissions Open for 2026–27','Apply for UG and PG courses.','Dec 2026','admissions'],['Exam Results Declared','Check your semester result.','Dec 2026','examination'],['Annual Fest 2026','Music, sports and tech events.','Nov 2026','student-life']];
const news=k=>$('#news').innerHTML=NEWS.slice(0,k).map((x,i)=>`<a class="news" href="${x[3]}.html"><img src="https://loremflickr.com/120/90/university?lock=${80+i}" alt=""><span><b>${x[0]}</b><br>${x[1]}<br><small>${x[2]}</small></span></a>`).join('');
if($('#news')){news(2);$('#all').onclick=e=>{news(9);e.target.hidden=true}}
if($('#photo'))$('#photo').onchange=e=>{$('#preview').innerHTML='';[...e.target.files].filter(f=>f.type.startsWith('image/')).forEach(f=>{const i=new Image();i.src=URL.createObjectURL(f);i.alt=f.name;$('#preview').append(i)});toast('Preview only: photos are not sent yet')};
if($('#search')){let cat='All';const run=()=>$$('.res').forEach(c=>c.hidden=!(c.textContent.toLowerCase().includes($('#search').value.toLowerCase())&&(cat==='All'||c.querySelector('p').textContent===cat)));$('#search').oninput=run;$$('.chips button').forEach(b=>b.onclick=()=>{cat=b.textContent;run()})}
if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>es.forEach(x=>x.isIntersecting&&x.target.classList.add('seen')));$$('.reveal').forEach(x=>{x.classList.add('wait');io.observe(x)})}
