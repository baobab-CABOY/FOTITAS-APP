
/* V1.7.1 — eight-page mini-zine editor. Images and text are independent local layers. */
(function(){
  const $z=id=>document.getElementById(id);
  if(!$z('tabBookletCard'))return;
  const W=600,H=848,FONT={typewriter:'"Courier New",monospace',dynamo:'Impact,"Arial Black",sans-serif',hand:'"Bradley Hand","Comic Sans MS",cursive',steno:'"OCR A Std","Courier New",monospace',wingdings:'Wingdings,"Arial Unicode MS",sans-serif',impact:'Impact,"Arial Black",sans-serif',georgia:'Georgia,serif',comic:'"Comic Sans MS",cursive',marker:'"Marker Felt","Comic Sans MS",cursive',sans:'Arial,Helvetica,sans-serif'};
  const makeText=(text='',font='typewriter')=>({text,font,size:34,x:50,y:65,rot:0,back:false,inv:false});
  let isDemo=false,alignStep=0;
  const makePage=(text='',font='typewriter')=>({texts:[makeText(text,font)],images:[],illustration:null});
  let pages=Array.from({length:8},()=>makePage()),active=0,zoom=45,readPage=0,double=false,drag=null,selected={type:'text',index:0};
  const preview=$z('z8Preview');
  const download=(blob,name)=>{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1500);};
  function current(){const p=pages[active];if(selected.type==='image')return p.images[selected.index];return p.texts[selected.index];}
  function ensurePage(p){if(!Array.isArray(p.texts)){p.texts=[makeText(p.text||'',p.font||'typewriter')];if(p.texts[0]){p.texts[0].size=p.size||34;p.texts[0].x=p.x||50;p.texts[0].y=p.y||65;p.texts[0].rot=p.textRot||0;}}if(!Array.isArray(p.images))p.images=[];return p;}
  function wrapLines(c,text,max){const out=[];String(text||'').split('\n').forEach(line=>{let part='';for(const word of line.split(' ')){const test=part?part+' '+word:word;if(part&&c.measureText(test).width>max){out.push(part);part=word;}else part=test;}out.push(part);});return out;}
  function demoArt(c,kind){
    c.save();if(kind==='forest'){const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#d8e7e1');g.addColorStop(.62,'#f4d8ad');g.addColorStop(1,'#f1eee5');c.fillStyle=g;c.fillRect(0,0,W,H);c.fillStyle='#314c43';c.beginPath();c.moveTo(0,560);c.lineTo(170,260);c.lineTo(340,560);c.lineTo(480,330);c.lineTo(600,560);c.fill();c.fillStyle='#627c65';c.beginPath();c.moveTo(0,690);c.lineTo(210,430);c.lineTo(430,690);c.lineTo(600,500);c.lineTo(600,H);c.lineTo(0,H);c.fill();c.fillStyle='#f6e6b9';c.beginPath();c.arc(465,160,62,0,Math.PI*2);c.fill();}
    else if(kind==='portrait'){c.fillStyle='#e8b8a3';c.fillRect(0,0,W,H);c.fillStyle='#263c39';c.beginPath();c.ellipse(300,470,210,300,0,0,Math.PI*2);c.fill();c.fillStyle='#d9a078';c.beginPath();c.ellipse(300,340,145,180,0,0,Math.PI*2);c.fill();c.fillStyle='#241d1a';c.beginPath();c.arc(250,320,12,0,Math.PI*2);c.arc(350,320,12,0,Math.PI*2);c.fill();c.strokeStyle='#713d38';c.lineWidth=8;c.beginPath();c.arc(300,380,45,.15,Math.PI-.15);c.stroke();c.fillStyle='#302a26';c.beginPath();c.arc(300,245,150,Math.PI,Math.PI*2);c.fill();}
    else if(kind==='moon'){c.fillStyle='#171e2c';c.fillRect(0,0,W,H);c.fillStyle='#f0dcae';c.beginPath();c.arc(430,210,95,0,Math.PI*2);c.fill();c.fillStyle='#171e2c';c.beginPath();c.arc(470,180,85,0,Math.PI*2);c.fill();c.fillStyle='#e9e2d2';for(let i=0;i<36;i++){c.fillRect((i*137)%W,(i*223)%H,3,3);}c.fillStyle='#3d5b57';c.beginPath();c.moveTo(0,650);c.lineTo(160,480);c.lineTo(300,650);c.lineTo(470,430);c.lineTo(600,640);c.lineTo(600,H);c.lineTo(0,H);c.fill();}c.restore();
  }
  function drawPage(index,target,scale=1){
    const p=ensurePage(pages[index]),c=target.getContext('2d');target.width=Math.round(W*scale);target.height=Math.round(H*scale);c.setTransform(scale,0,0,scale,0,0);
    c.fillStyle='#fffdf7';c.fillRect(0,0,W,H);c.strokeStyle='#e9e2d7';c.lineWidth=2;c.strokeRect(15,15,W-30,H-30);
    if(p.illustration)demoArt(c,p.illustration);
    const L=[...p.images.map((l,i)=>({t:'image',l,z:l.z??i})),...p.texts.map((l,i)=>({t:'text',l,z:l.z??(10+i)}))].sort((a,b)=>a.z-b.z);
    L.forEach(({t:kind,l})=>{if(kind==='image'){const im=l;if(!im.el||!im.el.complete)return;const w=im.w||330,h=im.h||w*im.el.height/im.el.width;c.save();c.translate(W*(im.x??50)/100,H*(im.y??38)/100);c.rotate((im.rot||0)*Math.PI/180);c.filter='brightness('+(im.bright??100)+'%) contrast('+(im.contrast??100)+'%) saturate('+(im.sat??100)+'%) grayscale('+(im.gray||0)+'%) invert('+(im.invert||0)+'%) sepia('+(im.sepia||0)+'%)';c.drawImage(im.el,-w*(im.scale||100)/200,-h*(im.scale||100)/200,w*(im.scale||100)/100,h*(im.scale||100)/100);c.restore();return;}
    const t=l;c.save();c.translate(W*t.x/100,H*t.y/100);c.rotate((t.rot||0)*Math.PI/180);const fs=+t.size||34;c.textAlign='center';c.textBaseline='middle';c.font='700 '+fs+'px '+(FONT[t.font]||(typeof fontFam9==='function'&&fontFam9(t.font))||FONT.typewriter);const lines=wrapLines(c,t.text,W-90),lh=fs*1.28,start=-(lines.length-1)*lh/2;const backed=t.back??(t.font==='dynamo'||t.font==='steno'),inv=t.inv??backed,ink=inv?'#fff':'#171512';if(backed){const widths=lines.map(line=>c.measureText(line).width),bw=Math.min(W-50,Math.max(40,...widths)+24),bh=lines.length*lh+16;c.fillStyle=inv?'#111':'#fff';c.fillRect(-bw/2,start-lh/2-8,bw,bh);if(!inv){c.strokeStyle='#111';c.lineWidth=3;c.strokeRect(-bw/2,start-lh/2-8,bw,bh);}}c.fillStyle=ink;lines.forEach((line,i)=>c.fillText(line,0,start+i*lh,W-90));c.restore();});
    c.fillStyle='#777';c.font='15px monospace';c.textAlign='right';c.fillText(String(index+1),W-32,H-30);if(index===7){c.textAlign='left';c.font='11px monospace';c.fillText('made with fotitas',24,H-30);}
  }
  function syncLayers(){
    const p=ensurePage(pages[active]),sel=$z('z8Layer');sel.innerHTML='';
    stack(p).slice().reverse().forEach((L,k)=>{const o=document.createElement('option');o.value=L.t+':'+L.i;o.textContent=(L.t==='image'&&L.l.name?'🏷 '+L.l.name:(L.t==='text'?'Text ':L.l.cooked?'Cooked ':'Picture ')+(L.i+1))+(k===0?' · top':'');sel.appendChild(o);});
    if(!current()){selected=p.texts.length?{type:'text',index:0}:p.images.length?{type:'image',index:0}:{type:'text',index:0};}
    if(selected.type==='text'&&selected.index>=p.texts.length)selected={type:'text',index:Math.max(0,p.texts.length-1)};
    if(selected.type==='image'&&selected.index>=p.images.length)selected=p.texts.length?{type:'text',index:0}:{type:'image',index:0};
    sel.value=selected.type+':'+selected.index;
    const layer=current(),isImage=selected.type==='image'&&layer;
    $z('z8Text').disabled=!!isImage;$z('z8Font').disabled=!!isImage;$z('z8Back').disabled=!!isImage;$z('z8Inv').disabled=!!isImage;$z('z8Size').disabled=!layer;$z('z8Rot').disabled=!layer;
    if(isImage){$z('z8Size').min=20;$z('z8Size').max=300;}else{$z('z8Size').min=12;$z('z8Size').max=90;}
    $z('z8Image').disabled=p.images.length>=8;
    if(layer&&!isImage){const bk=layer.back??(layer.font==='dynamo'||layer.font==='steno'),iv=layer.inv??bk;$z('z8Text').value=layer.text;$z('z8Font').value=layer.font;$z('z8Size').value=layer.size;$z('z8SizeVal').textContent=layer.size;$z('z8Back').textContent='▮ Backing: '+(bk?'ON':'OFF');$z('z8Back').classList.toggle('active',bk);$z('z8Inv').textContent='◐ Invert: '+(iv?'ON':'OFF');$z('z8Inv').classList.toggle('active',iv);}
    if(layer){$z('z8Rot').value=layer.rot||0;$z('z8RotVal').textContent=(layer.rot||0)+'°';if(isImage){$z('z8Size').value=layer.scale??100;$z('z8SizeVal').textContent=(layer.scale??100)+'%';}}
    if(isImage){[['z8Bright','bright',100],['z8Contrast','contrast',100],['z8Sat','sat',100],['z8Gray','gray',0],['z8Invert','invert',0],['z8Sepia','sepia',0]].forEach(([id,key,def])=>{$z(id).value=layer[key]??def;});}
    const im=isImage?layer:{};$z('z8BrightVal').textContent=(im.bright??100)+'%';$z('z8ContrastVal').textContent=(im.contrast??100)+'%';$z('z8SatVal').textContent=(im.sat??100)+'%';$z('z8GrayVal').textContent=(im.gray??0)+'%';$z('z8InvertVal').textContent=(im.invert??0)+'%';$z('z8SepiaVal').textContent=(im.sepia??0)+'%';
    $z('z8RemoveLayer').disabled=!layer;$z('z8ResetImage').disabled=!isImage;$z('z8ImagePNG').disabled=!isImage;['z8Bright','z8Contrast','z8Sat','z8Gray','z8Invert','z8Sepia'].forEach(id=>$z(id).disabled=!isImage);
  }
  function sync(){
    syncLayers();drawPage(active,preview);$z('z8Zoom').value=zoom;$z('z8ZoomVal').textContent=zoom+'%';document.body.style.setProperty('--z8h',zoom+'vh');$z('z8PageLeft').disabled=active===0;$z('z8PageRight').disabled=active===7;$z('z8PrevPage').disabled=active===0;$z('z8NextPage').disabled=active===7;$z('z8PageNo').textContent='Page '+(active+1)+' / 8';
    const thumbs=$z('z8Pages');thumbs.innerHTML='';pages.forEach((pg,i)=>{const b=document.createElement('button');b.type='button';b.className='z8-thumb'+(i===active?' active':'');b.innerHTML='<canvas width="150" height="212"></canvas><span>PAGE '+(i+1)+'</span>';drawPage(i,b.querySelector('canvas'),.25);b.addEventListener('click',()=>{active=i;selected={type:'text',index:0};sync();});thumbs.appendChild(b);});
  }
  function pageCanvas(i,scale=1){const c=document.createElement('canvas');drawPage(i,c,scale);return c;}
  function sheetCanvas(){const c=document.createElement('canvas');c.width=3508;c.height=2480;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);const pw=c.width/4,ph=c.height/2,order=[4,3,2,1,5,6,7,0];order.forEach((pi,k)=>{const col=k%4,row=Math.floor(k/4),pc=pageCanvas(pi,1.45),cx=col*pw+pw/2,cy=row*ph+ph/2;x.save();x.translate(cx,cy);if(row===0)x.rotate(Math.PI);x.drawImage(pc,-pw/2,-ph/2,pw,ph);x.restore();});x.strokeStyle='#aaa';x.lineWidth=2;x.setLineDash([10,12]);for(let i=1;i<4;i++){x.beginPath();x.moveTo(i*pw,0);x.lineTo(i*pw,c.height);x.stroke();}x.beginPath();x.moveTo(0,ph);x.lineTo(c.width,ph);x.stroke();x.setLineDash([]);x.strokeStyle='#d33';x.lineWidth=7;x.beginPath();x.moveTo(pw,ph);x.lineTo(pw*3,ph);x.stroke();return c;}
  /* V1.7.3 example zine: an original "how to make a zine" guide (text by FOTITAS, free to use, CC0), illustrated with the app's own sticker drawings */
  function iconLayer(k,x,y,size,rot){const c=(typeof stkIconCanvas==='function'&&typeof STK_ICONS!=='undefined'&&STK_ICONS[k])?stkIconCanvas(k,240):null;if(!c)return null;const im=new Image();im.onload=()=>sync();im.src=c.toDataURL('image/png');return {el:im,x,y,w:size,h:size,scale:100,rot:rot||0,bright:100,contrast:100,sat:100,gray:0,z:0};}
  function demo(){
    const T=(text,font,x,y,size,o)=>Object.assign(makeText(text,font),{x,y,size,z:5},o||{});
    const P=(texts,icons)=>({texts,images:icons.filter(Boolean).map((im,i)=>Object.assign(im,{z:i})),illustration:null});
    pages=[
      P([T('MAKE\nA ZINE','impact',50,36,86,{back:true,inv:true,rot:-3}),T('a tiny guide\nin eight pages','typewriter',50,64,30),T('vol. 1 · free to copy','typewriter',50,88,20)],[iconLayer('sparkle',80,14,120,12),iconLayer('star',18,80,90,-15)]),
      P([T('1.','impact',18,12,70),T('FIND\nYOUR THING','impact',50,30,48,{back:true,inv:true}),T('something you love,\nnotice every day,\nor can\'t stop\nthinking about.','typewriter',50,62,28)],[iconLayer('heart',76,86,120,8)]),
      P([T('2.','impact',18,12,70),T('GATHER','marker',55,13,54),T('photos · doodles\nreceipts · leaves\nnotes · weird scans\nticket stubs','hand',50,45,32)],[iconLayer('flower',25,82,110,-10),iconLayer('mushroom',72,80,120,6)]),
      P([T('3.','impact',18,12,70),T('PRINT\nIT SMALL','impact',50,30,48,{back:true,inv:true}),T('thermal paper loves\nhigh contrast.\nbright light,\nbold shapes.','typewriter',50,63,27)],[iconLayer('cateyes',50,88,150,0)]),
      P([T('4.','impact',18,12,70),T('CUT &\nSTICK','marker',55,22,56),T('no rules.\ncrooked is cute.\ntape is a\ndesign choice.','hand',50,58,32,{rot:-2})],[iconLayer('uCut',50,86,130,-8)]),
      P([T('5.','impact',18,12,70),T('FOLD','impact',55,14,62,{back:true,inv:true}),T('one sheet of paper\nbecomes eight pages.\n(tap "Print the fold\nguide" below)','typewriter',50,48,26)],[iconLayer('bow',30,82,110,-6),iconLayer('uSideUp',72,82,110,0)]),
      P([T('6.','impact',18,12,70),T('COPY &\nSHARE','impact',55,22,50),T('trade one.\ngive one away.\nleave one on a bus.','hand',50,55,32)],[iconLayer('bubble',28,84,120,-6),iconLayer('uMail',74,84,110,8)]),
      P([T('MADE\nBY YOU','impact',50,30,64,{back:true,inv:true,rot:2}),T('zines are\nsmall freedoms.\nnow make yours:\nadd a picture to start.','typewriter',50,63,26)],[iconLayer('smile',50,88,110,0)])
    ];
    isDemo=true;active=0;selected={type:'text',index:0};sync();}
  function setCurrent(){const p=current();if(!p||selected.type!=='text')return;p.text=$z('z8Text').value;p.font=$z('z8Font').value;sync();}
  ['z8Text','z8Font'].forEach(id=>$z(id).addEventListener('input',setCurrent));
  /* V1.7.3: one Size and one Rotate for text and pictures */
  $z('z8Size').addEventListener('input',e=>{const l=current();if(!l)return;const v=+e.target.value;if(selected.type==='image'){l.scale=v;$z('z8SizeVal').textContent=v+'%';}else{l.size=v;$z('z8SizeVal').textContent=v;}drawPage(active,preview);});
  $z('z8Rot').addEventListener('input',e=>{const l=current();if(!l)return;l.rot=+e.target.value;$z('z8RotVal').textContent=l.rot+'°';drawPage(active,preview);});
  ['z8Size','z8Rot'].forEach(id=>$z(id).addEventListener('change',()=>sync()));
  $z('z8Back').addEventListener('click',()=>{const t=current();if(!t||selected.type!=='text')return;const bk=t.back??(t.font==='dynamo'||t.font==='steno');t.inv=t.inv??bk;t.back=!bk;sync();});
  $z('z8Inv').addEventListener('click',()=>{const t=current();if(!t||selected.type!=='text')return;const bk=t.back??(t.font==='dynamo'||t.font==='steno');t.back=bk;t.inv=!(t.inv??bk);sync();});
  /* V1.7.3: the example disappears as soon as you add your own picture or text */
  function clearDemo(){if(!isDemo)return;isDemo=false;pages=Array.from({length:8},()=>({texts:[],images:[],illustration:null}));active=0;selected={type:'text',index:0};}
  $z('z8Layer').addEventListener('change',e=>{const [type,index]=e.target.value.split(':');selected={type,index:+index};sync();});
  $z('z8AddText').addEventListener('click',()=>{clearDemo();const p=ensurePage(pages[active]);if(p.texts.length>=8)return;const t=makeText('New text','typewriter');t.y=50+p.texts.length*5;t.z=topZ(p);p.texts.push(t);selected={type:'text',index:p.texts.length-1};sync();$z('z8Text').focus();});
  $z('z8RemoveLayer').addEventListener('click',()=>{const p=pages[active];if(selected.type==='image')p.images.splice(selected.index,1);else p.texts.splice(selected.index,1);selected={type:'text',index:0};sync();});
  $z('z8Zoom').addEventListener('input',e=>{zoom=+e.target.value;$z('z8ZoomVal').textContent=zoom+'%';document.body.style.setProperty('--z8h',zoom+'vh');});
  /* V1.7.3: 1st tap centres the selected layer left-right, 2nd tap top-bottom (twice = dead centre) */
  $z('z8Auto').addEventListener('click',()=>{const l=current();if(!l)return;if(alignStep===0)l.x=50;else l.y=50;alignStep=1-alignStep;$z('z8Auto').textContent=alignStep?'⇕ Centre':'⇔ Centre';sync();});
  $z('z8Layer').addEventListener('change',()=>{alignStep=0;$z('z8Auto').textContent='⇔ Centre';});
  $z('z8Image').addEventListener('change',e=>{clearDemo();const files=Array.from(e.target.files||[]),p=ensurePage(pages[active]),room=8-p.images.length;files.slice(0,room).forEach(file=>{const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const w=360,h=w*im.height/im.width;p.images.push({el:im,x:50,y:38+p.images.length*8,w,h,scale:100,rot:0,bright:100,contrast:100,sat:100,gray:0,z:topZ(p)});selected={type:'image',index:p.images.length-1};sync();};im.src=r.result;};r.readAsDataURL(file);});e.target.value='';});
  function updateImage(key,value,label){const im=current();if(!im||selected.type!=='image')return;im[key]=+value;$z(label).textContent=(key==='rot'?value+'°':value+'%');drawPage(active,preview);$z('z8Pages').querySelectorAll('canvas').forEach((c,i)=>drawPage(i,c,.25));}
  [['z8Bright','bright','z8BrightVal'],['z8Contrast','contrast','z8ContrastVal'],['z8Sat','sat','z8SatVal'],['z8Gray','gray','z8GrayVal'],['z8Invert','invert','z8InvertVal'],['z8Sepia','sepia','z8SepiaVal']].forEach(([id,key,label])=>$z(id).addEventListener('input',e=>updateImage(key,e.target.value,label)));
  $z('z8ResetImage').addEventListener('click',()=>{const im=current();if(!im||selected.type!=='image')return;Object.assign(im,{scale:im.cooked?im.scale:100,rot:0,bright:100,contrast:100,sat:100,gray:0,invert:0,sepia:0});sync();});
  $z('z8ImagePNG').addEventListener('click',()=>{const im=current();if(!im||selected.type!=='image'||!im.el)return;const w=im.el.naturalWidth||im.el.width,h=im.el.naturalHeight||im.el.height,scale=(im.scale||100)/100,angle=(im.rot||0)*Math.PI/180,bw=Math.ceil(Math.abs(w*scale*Math.cos(angle))+Math.abs(h*scale*Math.sin(angle))),bh=Math.ceil(Math.abs(w*scale*Math.sin(angle))+Math.abs(h*scale*Math.cos(angle))),c=document.createElement('canvas');c.width=bw;c.height=bh;const x=c.getContext('2d');x.filter='brightness('+(im.bright??100)+'%) contrast('+(im.contrast??100)+'%) saturate('+(im.sat??100)+'%) grayscale('+(im.gray||0)+'%) invert('+(im.invert||0)+'%) sepia('+(im.sepia||0)+'%)';x.translate(bw/2,bh/2);x.rotate(angle);x.drawImage(im.el,-w*scale/2,-h*scale/2,w*scale,h*scale);c.toBlob(b=>{if(b)download(b,'fotitas-zine-image-'+(selected.index+1)+'-edited.png');},'image/png');});
  $z('z8ClearText').addEventListener('click',()=>{if(selected.type==='text'&&current()){$z('z8Text').value='';setCurrent();}});
  preview.addEventListener('pointerdown',e=>{const r=preview.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H,p=ensurePage(pages[active]);let best=null,dist=Infinity;
    if(selected.type==='image'&&p.images[selected.index]){const im=p.images[selected.index],d=Math.hypot(x-W*im.x/100,y-H*im.y/100);best={type:'image',index:selected.index};dist=d;}
    if(selected.type==='text'&&p.texts[selected.index]){const t=p.texts[selected.index],d=Math.hypot(x-W*t.x/100,y-H*t.y/100);if(d<dist){best={type:'text',index:selected.index};dist=d;}}
    if(!best||dist>Math.max(W,H)*.65)return;drag={x:e.clientX,y:e.clientY,layer:best,px:current().x,py:current().y,rect:r};preview.setPointerCapture(e.pointerId);});
  preview.addEventListener('pointermove',e=>{if(!drag)return;const p=pages[active][drag.layer.type==='image'?'images':'texts'][drag.layer.index];p.x=Math.max(3,Math.min(97,drag.px+(e.clientX-drag.x)/drag.rect.width*100));p.y=Math.max(3,Math.min(97,drag.py+(e.clientY-drag.y)/drag.rect.height*100));drawPage(active,preview);});
  ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>preview.addEventListener(ev,()=>{if(drag){drag=null;sync();}}));
  $z('z8PrintPage').addEventListener('click',()=>{const c=hdDraw(()=>pageCanvas(active,1));sidewaysBanner=false;src={el:c,w:c.width,h:c.height,mod:'zine-page'};rot=0;draw();scrollToStage();});
  $z('z8PagePNG').addEventListener('click',()=>pageCanvas(active,2).toBlob(b=>download(b,'fotitas-zine-page-'+(active+1)+'.png'),'image/png'));
  $z('z8SheetPNG').addEventListener('click',()=>sheetCanvas().toBlob(b=>download(b,'fotitas-8-page-zine-folding-sheet-300dpi.png'),'image/png'));
  $z('z8PDF').addEventListener('click',()=>{const c=sheetCanvas(),url=c.toDataURL('image/png'),w=window.open('','_blank');if(!w){alert('Allow pop-ups to print or save the zine as PDF.');return;}w.document.write('<!doctype html><html><head><title>FOTITAS 8-page zine</title><style>@page{size:A4 landscape;margin:0}html,body{margin:0;width:297mm;height:210mm}img{width:297mm;height:210mm;object-fit:contain;display:block}</style></head><body><img src="'+url+'"><script>window.onload=()=>setTimeout(()=>window.print(),350)<\/script></body></html>');w.document.close();});
  function readSync(){const view=$z('z8ReadView'),book=$z('z8Book');view.hidden=false;book.classList.toggle('single',!double);book.innerHTML='';const indexes=double?[readPage,Math.min(7,readPage+1)]:[readPage];indexes.forEach(i=>{const wrap=document.createElement('div');wrap.className='z8-read-page';wrap.appendChild(pageCanvas(i,.38));book.appendChild(wrap);});$z('z8ReadCount').textContent=double?'Pages '+(readPage+1)+'–'+Math.min(8,readPage+2)+' / 8':'Page '+(readPage+1)+' / 8';$z('z8Prev').disabled=readPage===0;$z('z8Next').disabled=readPage>=(double?6:7);}
  $z('z8Share').addEventListener('click',()=>{if(typeof COMM==='undefined'){alert('Community is not ready yet.');return;}const draft={kind:'fotitas-zine',version:1,title:pages[0].texts[0]?.text.split('\n')[0]||'A tiny zine',pages:pages.map((p,i)=>pageCanvas(i,.7).toDataURL('image/jpeg',.78))};COMM.zineDraft=draft;COMM.gallery='art';document.querySelectorAll('#commTabs [data-g]').forEach(b=>b.classList.toggle('active',b.dataset.g==='art'));commOpen();commOpenShare();});
  $z('z8Guide').addEventListener('click',()=>{hdDraw(()=>{const c=document.createElement('canvas');c.width=384;c.height=720;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#111';x.font='bold 23px monospace';x.fillText('MAKE A MINI ZINE',18,38);x.font='15px monospace';const lines=['ONE SHEET · EIGHT PAGES','','1. Print one-sided, A4','   landscape, Actual size.','','2. Fold long way; crease;','   open flat.','','3. Fold short way; crease;','   open flat.','','4. Fold each short end to','   the centre like two doors;','   crease and open.','','5. Fold short way again.','   Cut from folded edge to','   halfway across the sheet,','   through middle panels only.','','6. Unfold. Fold long way;','   push ends together so the','   slit opens into a diamond.','','7. Collapse into a little book.','   Page 1 is the cover; 8 the back.','','Photocopy a stack, trade with','friends, or take it to a zine fair.','','made with fotitas'];let y=78;x.font='14px monospace';lines.forEach(t=>{x.fillText(t,18,y);y+=22;});x.strokeStyle='#111';x.lineWidth=2;x.strokeRect(8,8,368,704);src={el:c,w:c.width,h:c.height,mod:'zine-guide'};});rot=0;sidewaysBanner=false;draw();scrollToStage();});
  /* V1.7.3 Dec 8: confirm before the example replaces your zine */
  const hasWork=()=>!isDemo&&pages.some(p=>p.texts.some(t=>t.text)||p.images.length);
  $z('z8Demo').addEventListener('click',()=>{const b=$z('z8Demo');if(!hasWork()){demo();return;}if(b.dataset.armed){delete b.dataset.armed;b.textContent='✦ Load example zine';demo();return;}
    b.dataset.armed='1';b.textContent='⚠ Replace my zine? Tap again';setTimeout(()=>{if(b.dataset.armed){delete b.dataset.armed;b.textContent='✦ Load example zine';}},3500);});
  /* icon library: an icon becomes a named picture layer */
  window.z8AddIcon=(k,name)=>{clearDemo();const p=ensurePage(pages[active]);if(p.images.length>=8){log('This page already has 8 pictures.','err');return;}const L=iconLayer(k,50,50,200,0);if(!L)return;L.name=name||k;L.z=topZ(p);p.images.push(L);selected={type:'image',index:p.images.length-1};sync();};
  $z('z8Icons').addEventListener('click',()=>{if(typeof iconLibOpen==='function')iconLibOpen(window.z8AddIcon);});
  window.z8SheetCanvas=()=>sheetCanvas();
  window.z8IsOpen=()=>document.body.classList.contains('z8-on');
  document.querySelector('[data-target="tabBookletBody"]').addEventListener('click',()=>{if(!$z('tabBookletBody').hidden&&!pages.some(p=>p.texts.some(t=>t.text)||p.images.length||p.illustration))demo();});
  /* V1.7.3: one stacking order for pictures and text */
  function stack(p){return [...p.images.map((l,i)=>({t:'image',i,l,z:l.z??i})),...p.texts.map((l,i)=>({t:'text',i,l,z:l.z??(10+i)}))].sort((a,b)=>a.z-b.z);}
  function topZ(p){return stack(p).reduce((m,L)=>Math.max(m,L.z),-1)+1;}
  function moveLayer(d){const p=ensurePage(pages[active]),S=stack(p);S.forEach((L,k)=>L.l.z=k);const k=S.findIndex(L=>L.t===selected.type&&L.i===selected.index),j=k+d;if(k<0||j<0||j>=S.length)return;const a=S[k].l.z;S[k].l.z=S[j].l.z;S[j].l.z=a;sync();}
  $z('z8LayerUp').addEventListener('click',()=>moveLayer(1));
  $z('z8LayerDown').addEventListener('click',()=>moveLayer(-1));
  /* V1.7.3: swap the selected page with its neighbour */
  function movePage(d){const j=active+d;if(j<0||j>7)return;const t=pages[active];pages[active]=pages[j];pages[j]=t;active=j;sync();}
  $z('z8PrevPage').addEventListener('click',()=>{if(active>0){active--;selected={type:'text',index:0};sync();}});
  $z('z8NextPage').addEventListener('click',()=>{if(active<7){active++;selected={type:'text',index:0};sync();}});
  $z('z8PageLeft').addEventListener('click',()=>movePage(-1));
  $z('z8PageRight').addEventListener('click',()=>movePage(1));
  /* V1.7.3: edit on the main stage while Zine Maker is open */
  const wrap=$z('z8PageWrap'),zrow=document.querySelector('.z8-zoom-row'),prow=document.querySelector('.z8-page-move'),host=$z('z8StageHost'),mark1=document.createComment('z8 page'),mark2=document.createComment('z8 zoom'),mark3=document.createComment('z8 move');
  wrap.parentNode.insertBefore(mark1,wrap);zrow.parentNode.insertBefore(mark2,zrow);prow.parentNode.insertBefore(mark3,prow);
  window.z8Mode=on=>{document.body.classList.toggle('z8-on',!!on);setTimeout(()=>{try{renderHistory();}catch(_){}},0);document.body.classList.remove('z8-photo');$z('z8ViewPhoto').textContent='🖼 Photo';
    if(on){host.appendChild(wrap);sync();}else{mark1.parentNode.insertBefore(wrap,mark1);mark2.parentNode.insertBefore(zrow,mark2);mark3.parentNode.insertBefore(prow,mark3);}};
  $z('z8ViewPhoto').addEventListener('click',()=>{const ph=document.body.classList.toggle('z8-photo');$z('z8ViewPhoto').textContent=ph?'📖 Page':'🖼 Photo';
    if(ph){const b=document.createElement('button');b.type='button';b.id='z8BackToPage';b.className='pill';b.textContent='📖 Back to the zine page';b.addEventListener('click',()=>{document.body.classList.remove('z8-photo');b.remove();});b.style.cssText='width:100%;margin-top:6px';document.querySelector('.stage-tools').insertAdjacentElement('afterend',b);}
    else{const b=$z('z8BackToPage');if(b)b.remove();}});
  window.z8PageCanvas=()=>pageCanvas(active,1);
  const copy=p=>({...p,texts:p.texts.map(t=>({...t})),images:p.images.map(t=>({...t}))}),key=(p,id)=>JSON.stringify(p,(k,v)=>k==='el'?id(v):v);
  window.z8State={get:id=>{const l=pages.map(p=>copy(ensurePage(p)));return {l,ks:l.map(p=>key(p,id)),k:l.map(p=>key(p,id)).join(),demo:isDemo,id};},   /* src/app/undo.js */
    set:s=>{const at=pages.findIndex((p,i)=>key(ensurePage(p),s.id)!==s.ks[i]);pages=s.l.map(copy);isDemo=s.demo;if(at>=0)active=at;drag=null;sync();}};
  window.z8Cook=cv=>{clearDemo();const p=ensurePage(pages[active]);if(p.images.length>=8){log('Cook: this page already has 8 pictures. Remove one first.','err');return;}
    const im=new Image();im.onload=()=>{const k=Math.max(W/im.width,H/im.height),w=im.width*k,h=im.height*k;p.images.push({el:im,x:50,y:50,w,h,scale:100,rot:0,bright:100,contrast:100,sat:100,gray:0,z:topZ(p),cooked:true});selected={type:'image',index:p.images.length-1};
      document.body.classList.remove('z8-photo');const b=$z('z8BackToPage');if(b)b.remove();sync();log('🍳 Cooked: your photo fills page '+(active+1)+' (layer "Cooked '+p.images.length+'").','ok');};
    im.src=cv.toDataURL('image/png');};
  pages.forEach(ensurePage);demo();
})();;
