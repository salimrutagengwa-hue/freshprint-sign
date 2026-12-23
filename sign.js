(function(){
document.querySelectorAll('p').forEach(function(p){if(p.textContent.trim()==='Yours faithfully,'){var w=document.createElement('div');w.style.cssText='break-inside:avoid;page-break-inside:avoid';p.before(w);var pad=p.nextElementSibling;w.append(p);if(pad)w.append(pad)}});
var C=window.FP_CONFIG||{}, sb=null;
try{ if(C.url&&C.key&&window.supabase) sb=window.supabase.createClient(C.url,C.key); }catch(e){}
var DOC=document.body.dataset.doc, pads=[].slice.call(document.querySelectorAll('[data-pad]')), done={};
var st=document.getElementById('status'), sendB=document.getElementById('send'), pdfB=document.getElementById('savePdf');
function say(t){st.textContent=t}
function upd(){var n=pads.filter(function(p){return done[p.id]}).length;
 say(n===pads.length?'Ready to send':(n?n+' of '+pads.length+' signed':'Not signed yet')); sendB.disabled=n!==pads.length;}
function setup(el){
 var canvas=el.querySelector('canvas'),box=el.querySelector('.box'),ctx=canvas.getContext('2d'),hint=el.querySelector('.hint'),cb=el.querySelector('.confirm');
 var drawing=false,hasInk=false,last,mid;
 function size(){var r=box.getBoundingClientRect(),d=window.devicePixelRatio||1;if(!r.width)return;
  canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d);ctx.setTransform(d,0,0,d,0,0);
  ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#14233f';ctx.lineWidth=2.4;hasInk=false;hint.style.display='';cb.disabled=true;}
 function pos(e){var r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
 canvas.addEventListener('pointerdown',function(e){e.preventDefault();canvas.setPointerCapture(e.pointerId);drawing=true;last=pos(e);mid=last;
  ctx.beginPath();ctx.arc(last.x,last.y,1.1,0,7);ctx.fillStyle='#14233f';ctx.fill();hasInk=true;hint.style.display='none';cb.disabled=false;});
 canvas.addEventListener('pointermove',function(e){if(!drawing)return;e.preventDefault();var p=pos(e),m={x:(last.x+p.x)/2,y:(last.y+p.y)/2};
  ctx.beginPath();ctx.moveTo(mid.x,mid.y);ctx.quadraticCurveTo(last.x,last.y,m.x,m.y);ctx.stroke();last=p;mid=m;});
 ['pointerup','pointercancel','pointerleave'].forEach(function(t){canvas.addEventListener(t,function(){drawing=false})});
 el.querySelector('.clear').onclick=function(){ctx.clearRect(0,0,canvas.width,canvas.height);hasInk=false;hint.style.display='';cb.disabled=true;};
 function trimmed(){var w=canvas.width,h=canvas.height,dt=ctx.getImageData(0,0,w,h).data,x0=w,y0=h,x1=0,y1=0;
  for(var y=0;y<h;y++)for(var x=0;x<w;x++)if(dt[(y*w+x)*4+3]>10){if(x<x0)x0=x;if(y<y0)y0=y;if(x>x1)x1=x;if(y>y1)y1=y;}
  if(x1<=x0)return canvas.toDataURL();var p=12;x0=Math.max(0,x0-p);y0=Math.max(0,y0-p);x1=Math.min(w,x1+p);y1=Math.min(h,y1+p);
  var s=Math.min(1,600/(x1-x0)),c=document.createElement('canvas');c.width=Math.round((x1-x0)*s);c.height=Math.round((y1-y0)*s);
  c.getContext('2d').drawImage(canvas,x0,y0,x1-x0,y1-y0,0,0,c.width,c.height);return c.toDataURL('image/png');}
 cb.onclick=function(){show(el,trimmed());done[el.id]=1;upd();};
 el.querySelector('.resign').onclick=function(){el.querySelector('.padArea').classList.remove('hidden');el.querySelector('.signed').classList.add('hidden');
  el.querySelector('.resignWrap').classList.add('hidden');delete done[el.id];upd();size();};
 window.addEventListener('resize',function(){if(!hasInk)size()});size();
}
function show(el,src){el.querySelector('.signed img').src=src;el.querySelector('.padArea').classList.add('hidden');
 el.querySelector('.signed').classList.remove('hidden');el.querySelector('.resignWrap').classList.remove('hidden');}
function val(id){var e=document.getElementById(id);return e?e.value.trim():''}
document.getElementById('goSign').onclick=function(){var p=pads.filter(function(p){return !done[p.id]})[0]||pads[0];p.scrollIntoView({behavior:'smooth',block:'center'});};
pdfB.onclick=function(){window.print();};
sendB.onclick=async function(){
 if(!sb){say('Not connected yet');return}
 if(document.getElementById('empName')&&!val('empName')){say('Write the employee name first');document.getElementById('empName').focus();return}
 sendB.disabled=true;say('Sending…');
 var grp=(crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random());
 var rows=pads.map(function(p){return{grp:grp,doc:DOC,pad:p.id,png:p.querySelector('.signed img').src,name:val('empName')||null,role:val('empRole')||null}});
 var r=await sb.from('signatures').insert(rows);
 if(r.error){say('Could not send. Check the internet and tap Send again.');sendB.disabled=false;return}
 say('Sent ✓ Thank you');document.body.classList.add('sent');
 document.querySelectorAll('.resignWrap').forEach(function(e){e.classList.add('hidden')});
 sendB.hidden=true;pdfB.hidden=false;
};
// Owner view: ?sub=<group id> shows a received signature, ready to save as PDF
var sub=new URLSearchParams(location.search).get('sub');
if(sub){
 document.body.classList.add('viewing');sendB.hidden=true;pdfB.hidden=false;document.getElementById('goSign').hidden=true;say('Loading signature…');
 (async function(){
  if(!sb){say('Not connected yet');return}
  var r=await sb.from('signatures').select('*').eq('grp',sub);
  if(r.error||!r.data.length){say('Signature not found');return}
  r.data.forEach(function(row){var el=document.getElementById(row.pad);if(el){show(el,row.png);}
   if(row.name&&document.getElementById('empName'))document.getElementById('empName').value=row.name;
   if(row.role&&document.getElementById('empRole'))document.getElementById('empRole').value=row.role;});
  document.querySelectorAll('.resignWrap').forEach(function(e){e.classList.add('hidden')});
  var d=new Date(r.data[0].created_at);say('Signed '+d.toLocaleString()+' — tap Save as PDF');
 })();
}else{pads.forEach(setup);upd();}
})();
