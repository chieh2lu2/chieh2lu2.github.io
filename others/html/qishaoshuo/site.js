'use strict';
const $ = id => document.getElementById(id);
const quotes = window.QI_QUOTES;
const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
let current, ascending=false, notice;
const shortDate = q => q.date.replaceAll('-', '.');
const section = $('archive');

function show(q){
  current=q;
  const title=$('lead');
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
  let previous=current?.id;
  if(!previous){
    try { previous=sessionStorage.getItem('qi:lastCover') } catch {}
  }
  const pool=quotes.length>1?quotes.filter(q=>q.id!==previous):quotes;
  show(pool[Math.floor(Math.random()*pool.length)]);
  try { sessionStorage.setItem('qi:lastCover',current.id) } catch {}
}
function navigate(){
  const id=location.hash.slice(1);
  const found=quotes.find(q=>q.id===id);
  if(found){
    show(found);
    scrollTo(0,0);
  }else if(!current) showRandom();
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
  const url=new URL(location.href);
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
  const key=q=>q.date+q.time;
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
