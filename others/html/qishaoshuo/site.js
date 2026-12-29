'use strict';
const $ = id => document.getElementById(id);
const baseQuotes = window.QI_QUOTES||[];
let quotes = baseQuotes.slice();
const api='https://qisays.zerablog.top';
const online=location.origin===api||location.origin==='https://zerablog.top';
const key=q=>q.date+q.time;
const newest=()=>quotes.length?quotes.reduce((a,b)=>key(a)>=key(b)?a:b):null;
const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
let current, ascending=false, notice;
const shortDate = q => q.date.replaceAll('-', '.');
const section = $('archive');

function show(q){
  current=q;
  const title=$('lead');
  document.querySelector('.actions').style.display=q?'':'none';
  if(!q){
    $('when').textContent='戚少说';
    title.textContent='还没有公开语录';
    return;
  }
  const length=Math.max([...q.text].length, q.text.split('\n').length*7-5);
  title.dataset.length=length>65?'extended':length>28?'long':length>14?'medium':'short';
  title.tabIndex=length>65?0:-1;
  title.textContent=q.text==='又到了尿尿冒热气的季节了'?'又到了尿尿\n冒热气的季节了':q.text;
  title.scrollTop=0;
  $('when').textContent=shortDate(q)+'   '+q.time;
  $('when').dateTime=q.date+'T'+q.time.slice(0,5);
  $('example').hidden=!q.demo;
}
function showRandom(){
  const pool=quotes.filter(q=>q!==current);
  show(pool[Math.floor(Math.random()*pool.length)]);
}
function navigate(){
  const id=location.hash.slice(1);
  const found=quotes.find(q=>q.id===id);
  if(found){
    show(found);
    scrollTo(0,0);
  }else if(!current||id!=='archive') show(newest());
}
window.addEventListener('hashchange',navigate);
navigate();
$('next').innerHTML=quotes.length>1?icon('shuffle')+'再来一句':icon('down')+'翻看语录';
$('next').onclick=()=>{
  if(quotes.length===1){location.hash='archive';section.scrollIntoView();return}
  showRandom();
  if(location.protocol!=='file:') history.replaceState(null,'','#'+current.id);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    $('lead').animate([{opacity:.25,translate:'0 8px'},{opacity:1,translate:'0'}],{duration:240});
};
async function copy(q, action){
  const url=new URL(online?api+'/':location.href);
  const local=['file:','blob:'].includes(url.protocol)||url.hostname==='127.0.0.1';
  url.hash=q.id;
  const value=action==='copy'?q.text:url.href;
  try{
    await navigator.clipboard.writeText(value);
    $('toast').textContent=action==='copy'?'已复制原话':local?'已复制本机预览链接，仅供本机使用':'已复制链接';
    clearTimeout(notice);notice=setTimeout(()=>$('toast').textContent='',2200);
  }catch{
    const dialog=$('manual'), text=dialog.querySelector('textarea');
    text.value=value;dialog.showModal();text.select();
  }
}
document.querySelectorAll('.actions [data-action]').forEach(el=>el.onclick=()=>copy(current,el.dataset.action));
function row(q){
  const item=document.createElement('article');
  const when=document.createElement('time'),clock=document.createElement('small');
  when.dateTime=q.date+'T'+q.time.slice(0,5);
  when.textContent=shortDate(q);clock.textContent=q.time;when.append(clock);
  if(q.demo){
    const tag=document.createElement('em');tag.textContent='占位';when.append(tag);
  }
  const p=document.createElement('p');p.textContent=q.text;
  const tools=document.createElement('div');
  for(const [name,label] of [['copy','复制原话'],['link','复制分享链接']]){
    const btn=document.createElement('button');
    btn.title=label;btn.setAttribute('aria-label',label);btn.innerHTML=icon(name);
    btn.onclick=()=>copy(q,name);tools.append(btn);
  }
  item.append(when,p,tools);return item;
}
function list(){
  const query=$('query').value.trim().toLowerCase();
  const view=quotes.filter(q=>[q.text,q.date,shortDate(q),q.time].some(v=>v.toLowerCase().includes(query)));
  view.sort((a,b)=>(ascending?1:-1)*key(a).localeCompare(key(b)));
  $('items').replaceChildren(...view.map(row));
  $('count').textContent=String(view.length).padStart(2,'0');
  $('order').innerHTML=icon('sort')+(ascending?'最早在前':'最新在前');
  $('empty').hidden=!!view.length;
}
$('order').onclick=()=>{ascending=!ascending;list()};
$('query').oninput=list;
$('clear').onclick=()=>{$('query').value='';list();$('query').focus()};
function active(){
  const inList=section.getBoundingClientRect().top<innerHeight*.4;
  document.querySelector('nav a').classList.toggle('active',!inList);
  document.querySelector('nav a:nth-child(2)').classList.toggle('active',inList);
}
window.addEventListener('scroll',active,{passive:true});
list();active();

async function refresh(){
  $('retry').disabled=true;
  try{
    const res=await fetch(api+'/quotes',{cache:'no-store',signal:AbortSignal.timeout(12000)});
    if(!res.ok)throw Error();
    const approved=await res.json();
    const known=new Set(baseQuotes.map(q=>key(q)+q.text.trim()));
    quotes=baseQuotes.concat(approved.filter(q=>!known.has(key(q)+q.text.trim())));
    $('offline').hidden=!!window.QI_QUOTES;
    $('next').innerHTML=quotes.length>1?icon('shuffle')+'再来一句':icon('down')+'翻看语录';
    list();
    if(location.hash!=='#archive')navigate();
    else show(newest());
    active();
  }catch{$('offline').hidden=false}
  finally{$('retry').disabled=false}
}
$('retry').onclick=()=>window.QI_QUOTES?refresh():location.reload();
if(online)refresh();
function now(){
  return new Date(Date.now()+8*3600000).toISOString().slice(0,16);
}
function prepare(){
  const stamp=now();
  $('day').max=stamp.slice(0,10);
  if(!$('day').value)$('day').value=$('day').max;
  if(!$('clock').value)$('clock').value=stamp.slice(11);
  $('pitch').hidden=false;
  $('received').hidden=true;
  $('invite').textContent='戚少又说啥了？';
  $('problem').textContent='';
}
$('contribute').onclick=()=>{
  if(!online){
    window.open(api+'/#submit','_blank','noopener');
    return;
  }
  if(!$('send').disabled)prepare();
  $('inbox').showModal();
};
$('dismiss').onclick=()=>$('inbox').close();
$('again').onclick=()=>{prepare();$('words').focus()};
$('words').oninput=()=>$('meter').textContent=$('words').value.length+' / 600';
$('pitch').onsubmit=async e=>{
  e.preventDefault();
  if($('send').disabled)return;
  const data={text:$('words').value.trim(),date:$('day').value,time:$('clock').value};
  const problem=$('problem');
  if(!data.text){problem.textContent='还没写原话呢。';return}
  if(data.date+'T'+data.time>now()){problem.textContent='发言时间不能晚于现在。';return}
  if(quotes.some(q=>key(q)===key(data)&&q.text.trim()===data.text)){problem.textContent='这句已经收录啦。';return}
  const fields=Array.from($('pitch').elements);
  fields.forEach(el=>el.disabled=true);
  problem.textContent='正在提交…';
  try{
    const res=await fetch(api+'/submit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(15000)});
    const result=await res.json();
    if(!res.ok||!result.received){problem.textContent=result.error||'未能提交，请稍后重试。';return}
    $('pitch').reset();
    $('meter').textContent='0 / 600';
    $('pitch').hidden=true;
    $('received').hidden=false;
    $('invite').textContent='收到，等审核！';
    $('again').focus();
  }catch{problem.textContent='未收到确认，请检查网络后重试。重复的稿件只会收一份。'}
  finally{fields.forEach(el=>el.disabled=false)}
};
function openSubmission(){
  if(!online||location.hash!=='#submit')return;
  history.replaceState(null,'',location.pathname+location.search);
  if(!$('inbox').open)$('contribute').click();
}
window.addEventListener('hashchange',openSubmission);
openSubmission();
