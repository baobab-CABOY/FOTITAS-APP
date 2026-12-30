/* FOTITAS Transform Engine · 20 reusable, deterministic canvas transformations.
   No dependencies, network, printer knowledge or app UI. Shared by built-in mods and the upload test bench.
   API: FOTITAS_TRANSFORMS.apply(id, image, settings), .make(id, image), .settings(id), .ids */
(function(root){
'use strict';
const IDS=['riso','film-damage','stipple','pixel-sort','linocut','posterize','mosaic','moire','topography','slice','stereogram','cellular','voronoi','flow-field','ascii','droste','noise-lab','datamosh','glitch','displace'];
const META={
riso:['Riso','Two imperfect ink plates'], 'film-damage':['Film Damage','Scratches, dust and light leaks'],
stipple:['Stipple','Rebuild the image from ink dots'], 'pixel-sort':['Pixel Sort','Sort brightness into flowing streaks'],
linocut:['Linocut','Carved relief print'], posterize:['Posterize','Reduce the image to graphic tones'],
mosaic:['Mosaic','Rebuild the photo from fragments'], moire:['Moiré','Layered interference patterns'],
topography:['Topography','Photographic elevation contours'], slice:['Slice','Shift and rearrange image strips'],
stereogram:['Stereogram','Hide depth inside a repeating pattern'], cellular:['Cellular','Evolve the photo into living cells'],
voronoi:['Voronoi','Organic polygon cells'], 'flow-field':['Flow Field','Draw the image with flowing paths'],
ascii:['ASCII','Rebuild the photo from characters'], droste:['Droste','Recursive image inside itself'],
'noise-lab':['Noise Lab','Fractal noise and controlled chaos'], datamosh:['Datamosh','Compression-like image melting'],
glitch:['Glitch','Digital corruption and displaced blocks'], displace:['Displace','Warp the photo with a field']
};
const ICONS={riso:'🟥','film-damage':'🎞️',stipple:'⚫',glitch:'📺','pixel-sort':'↗️',datamosh:'🫠',displace:'🌊',linocut:'🪵',posterize:'📰',mosaic:'🧩',moire:'🌀',topography:'🗺️',slice:'✂️',stereogram:'👁️',cellular:'🧬',voronoi:'🔷','flow-field':'🖋️',ascii:'🔡',droste:'♾️','noise-lab':'🎲'};
const DEFAULT={strength:68,scale:12,variation:37};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,w|0);c.height=Math.max(1,h|0);return c;};
const ctx=c=>c.getContext('2d',{willReadFrequently:true});
const hash=n=>{let x=(n|0)+0x6D2B79F5;x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);return (x^x>>>14)>>>0;};
const rng=seed=>{let s=hash(seed||1);return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};};
const lum=(r,g,b)=>.299*r+.587*g+.114*b;
function inputCanvas(image,max=1100){
 const w=image.naturalWidth||image.videoWidth||image.width,h=image.naturalHeight||image.videoHeight||image.height;
 if(!w||!h)throw new Error('The image has no readable pixels.');
 const k=Math.min(1,max/Math.max(w,h)),c=cv(Math.round(w*k),Math.round(h*k)),x=ctx(c);
 x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(image,0,0,c.width,c.height);return c;
}
function pixels(image,max=1600){const c=inputCanvas(image,max),x=ctx(c),im=x.getImageData(0,0,c.width,c.height);return {c,x,im,d:im.data,w:c.width,h:c.height};}
function finish(p){p.x.putImageData(p.im,0,0);return p.c;}
function grey(p){for(let i=0;i<p.d.length;i+=4){const v=lum(p.d[i],p.d[i+1],p.d[i+2]);p.d[i]=p.d[i+1]=p.d[i+2]=v;}return p;}
function noise(seed,x,y){return (hash((seed|0)^Math.imul(x+1,374761393)^Math.imul(y+1,668265263))>>>0)/4294967295;}
function halftone(image,s={}){
 const {c}=pixels(image,1600),w=c.width,h=c.height,cell=clamp(s.scale||10,3,32),power=(s.strength||68)/100,out=cv(w,h),x=ctx(out);
 x.fillStyle='#fff';x.fillRect(0,0,w,h);x.fillStyle='#111';
 const angle=((s.variation||37)-50)*.018,cs=Math.cos(angle),sn=Math.sin(angle),diag=Math.ceil(Math.hypot(w,h)/cell);
 for(let gy=-diag;gy<diag;gy++)for(let gx=-diag;gx<diag;gx++){
  const px=Math.round((gx*cs-gy*sn)*cell+w/2),py=Math.round((gx*sn+gy*cs)*cell+h/2);
  if(px<0||py<0||px>=w||py>=h)continue;
  const d=ctx(c).getImageData(px,py,1,1).data, darkness=1-lum(d[0],d[1],d[2])/255;
  const r=Math.max(0,cell*.49*Math.pow(clamp(darkness*power*1.35,0,1),.72));
  if(r>.25){x.beginPath();x.arc(px,py,r,0,Math.PI*2);x.fill();}
 }
 return out;
}
function xerox(image,s){
 const p=pixels(image),{d,w,h}=p,rand=rng(s.variation*997+13),strength=(s.strength||68)/100,grain=(s.scale||12)*.8;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,v=lum(d[i],d[i+1],d[i+2]),n=(rand()-.5)*grain*3,edge=(noise(91,x,y)-.5)*grain;let z=v+(n+edge)*strength;z=(z-128)*(1+strength*2)+128;z=z<clamp(135-strength*25,80,150)?0:255;if(rand()<strength*.012)z=0;d[i]=d[i+1]=d[i+2]=z;}
 finish(p);const x=ctx(p.c);x.strokeStyle='rgba(0,0,0,.7)';x.lineWidth=Math.max(1,w*.0012);for(let i=0;i<Math.round(2+strength*12);i++){let xx=rand()*w;x.beginPath();x.moveTo(xx,rand()*h);x.lineTo(xx+(rand()-.5)*4,rand()*h);x.stroke();}return p.c;
}
function riso(image,s){
 const p=pixels(image),{w,h,d}=p, out=cv(w,h),x=ctx(out),strength=(s.strength||68)/100,off=Math.round((s.variation||37)/10);
 x.fillStyle='#fff8e9';x.fillRect(0,0,w,h);
 const plates=[{col:'#d52f28',ch:0,dx:off,dy:-off},{col:'#202020',ch:1,dx:-off,dy:off}];
 for(const plate of plates){x.save();x.translate(plate.dx,plate.dy);x.fillStyle=plate.col;
  const step=clamp(s.scale||12,4,26);
  for(let y=0;y<h;y+=step)for(let xx=0;xx<w;xx+=step){const i=(Math.min(h-1,y+step/2)*w+Math.min(w-1,xx+step/2))*4,v=lum(d[i],d[i+1],d[i+2])/255;
   const dark=plate.ch===0?clamp((.72-v)*2.2,0,1):clamp((.58-v)*2.3,0,1);
   const r=step*.52*Math.pow(dark*strength+.02,.65);if(r>.4){x.beginPath();x.arc(xx+step/2,y+step/2,r,0,Math.PI*2);x.fill();}}
  x.restore();
 }return out;
}
function film(image,s){
 const p=pixels(image),{w,h,d}=p,rand=rng(s.variation*31+7),strength=(s.strength||68)/100;
 grey(p);for(let i=0;i<d.length;i+=4){let v=d[i]+(rand()-.5)*(s.scale||12)*3*strength;d[i]=d[i+1]=d[i+2]=clamp(v,0,255);}
 finish(p);const x=ctx(p.c);
 for(let n=0;n<Math.round(40+strength*350);n++){const xx=rand()*w,yy=rand()*h,r=rand()*Math.max(1,s.scale/3);x.fillStyle=rand()<.7?'rgba(0,0,0,.55)':'rgba(255,255,255,.8)';x.beginPath();x.arc(xx,yy,r,0,Math.PI*2);x.fill();}
 for(let n=0;n<Math.round(3+strength*18);n++){const xx=rand()*w;x.strokeStyle='rgba(0,0,0,'+(.15+rand()*.5)+')';x.lineWidth=rand()*2+0.4;x.beginPath();x.moveTo(xx,0);x.lineTo(xx+(rand()-.5)*w*.04,h);x.stroke();}
 const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,'rgba(255,230,170,'+strength*.18+')');g.addColorStop(.4,'transparent');g.addColorStop(1,'rgba(0,0,0,'+strength*.16+')');x.fillStyle=g;x.fillRect(0,0,w,h);return p.c;
}
function stipple(image,s){
 const p=pixels(image),{w,h,d}=p,rand=rng(s.variation*991+17),out=cv(w,h),x=ctx(out),density=clamp(s.strength||68,5,100)/100,step=clamp(s.scale||12,3,24);
 x.fillStyle='#fff';x.fillRect(0,0,w,h);x.fillStyle='#111';
 for(let y=0;y<h;y+=step)for(let xx=0;xx<w;xx+=step){const i=(Math.min(h-1,y+step/2)*w+Math.min(w-1,xx+step/2))*4, dark=1-lum(d[i],d[i+1],d[i+2])/255;
  const count=Math.round(dark*density*3);for(let k=0;k<count;k++){const px=xx+rand()*step,py=y+rand()*step,r=.35+rand()*step*.22;x.beginPath();x.arc(px,py,r,0,Math.PI*2);x.fill();}}
 return out;
}
function pixelSort(image,s){
 const p=pixels(image),{w,h,d}=p,vertical=(s.variation||37)>50,threshold=clamp(60+(s.strength||68)*1.35,80,220),len=clamp(s.scale||12,2,50);
 const lines=vertical?w:h,span=vertical?h:w;
 for(let l=0;l<lines;l++){let start=0;for(let q=0;q<=span;q++){const xx=vertical?l:q,yy=vertical?q:l,i=(yy*w+xx)*4,v=lum(d[i],d[i+1],d[i+2]);if(q===span||v<threshold){if(q-start>len){const a=[];for(let z=start;z<q;z++){const xx2=vertical?l:z,yy2=vertical?z:l,j=(yy2*w+xx2)*4;a.push([d[j],d[j+1],d[j+2],d[j+3],lum(d[j],d[j+1],d[j+2])]);}a.sort((u,v)=>u[4]-v[4]);for(let z=0;z<a.length;z++){const xx2=vertical?l:start+z,yy2=vertical?start+z:l,j=(yy2*w+xx2)*4;d[j]=a[z][0];d[j+1]=a[z][1];d[j+2]=a[z][2];}}start=q+1;}}}
 return finish(p);
}
function linocut(image,s){
 const p=pixels(image),{w,h,d}=p,str=(s.strength||68)/100,step=clamp(s.scale||12,3,22),rand=rng(s.variation+88);
 grey(p);for(let i=0;i<d.length;i+=4){const v=d[i];d[i]=d[i+1]=d[i+2]=v<255*(.55-str*.15)?0:255;}finish(p);
 const x=ctx(p.c);x.strokeStyle='#111';x.lineWidth=Math.max(.5,step*.075);
 for(let y=0;y<h;y+=step)for(let xx=0;xx<w;xx+=step){const v=ctx(p.c).getImageData(Math.min(w-1,xx),Math.min(h-1,y),1,1).data[0];if(v<128){x.beginPath();if(rand()<.5){x.moveTo(xx,y);x.lineTo(xx+step,y+step);}else{x.moveTo(xx+step,y);x.lineTo(xx,y+step);}x.stroke();}}
 return p.c;
}
function posterize(image,s){
 const p=pixels(image),{d}=p,levels=Math.round(2+clamp(s.scale||12,0,50)/50*6),strength=(s.strength||68)/100;
 for(let i=0;i<d.length;i+=4){const v=lum(d[i],d[i+1],d[i+2]),q=Math.round(v/255*(levels-1))/(levels-1)*255;for(let k=0;k<3;k++)d[i+k]=d[i+k]*(1-strength)+q*strength;}
 return finish(p);
}
function mosaic(image,s){
 const p=pixels(image),{w,h,d}=p,step=clamp(s.scale||12,5,40),rand=rng(s.variation+5),out=cv(w,h),x=ctx(out);
 x.fillStyle='#fff';x.fillRect(0,0,w,h);
 for(let y=-step;y<h+step;y+=step)for(let xx=-step;xx<w+step;xx+=step){const jx=(rand()-.5)*step*.6,jy=(rand()-.5)*step*.6,cx=clamp(xx+step/2+jx,0,w-1),cy=clamp(y+step/2+jy,0,h-1),i=(Math.round(cy)*w+Math.round(cx))*4;
  x.fillStyle='rgb('+d[i]+','+d[i+1]+','+d[i+2]+')';const sides=5+Math.floor(rand()*4),r=step*.72;x.beginPath();for(let k=0;k<sides;k++){const a=k/sides*Math.PI*2+rand()*.2,px=cx+Math.cos(a)*r,py=cy+Math.sin(a)*r;k?x.lineTo(px,py):x.moveTo(px,py);}x.closePath();x.fill();}
 return out;
}
function moire(image,s){
 const p=pixels(image),{w,h,d}=p,step=clamp(s.scale||12,3,36),power=(s.strength||68)/100,phase=(s.variation||37)*.04;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,v=lum(d[i],d[i+1],d[i+2]),a=Math.sin((x+y)*Math.PI/step+phase),b=Math.sin((x-y)*Math.PI/(step*1.03)),pattern=(a+b)*.25;let z=clamp(v+(pattern*255*power*1.25),0,255);z=z<128?0:255;d[i]=d[i+1]=d[i+2]=z;}
 return finish(p);
}
function topography(image,s){
 const p=pixels(image),{w,h,d}=p,step=clamp(s.scale||12,3,30),levels=clamp(Math.round(3+(s.strength||68)/10),3,14),out=cv(w,h),x=ctx(out);
 const q=new Uint8Array(w*h);for(let i=0;i<q.length;i++)q[i]=Math.round(lum(d[i*4],d[i*4+1],d[i*4+2])/255*levels);
 const gap=Math.max(1,Math.round(step/4));x.fillStyle='#fff';x.fillRect(0,0,w,h);x.fillStyle='#111';
 for(let y=1;y<h-1;y++)for(let xx=1;xx<w-1;xx++){const i=y*w+xx;if(q[i]!==q[i+1]||q[i]!==q[i+w])if((xx+y)%gap===0)x.fillRect(xx,y,1,1);}
 return out;
}
function slice(image,s){
 const p=pixels(image),{w,h,d}=p,vertical=(s.variation||37)>50,step=clamp(s.scale||12,4,50),power=(s.strength||68)/100,rand=rng(s.variation+11),out=cv(w,h),x=ctx(out);
 x.fillStyle='#fff';x.fillRect(0,0,w,h);const n=vertical?w:h,span=vertical?h:w;
 for(let a=0;a<n;a+=step){const off=Math.round((rand()-.5)*step*8*power),src=Math.max(0,Math.min(span-step, a+off));if(vertical)x.drawImage(p.c,a,src,Math.min(step,w-a),Math.min(step,h-src),a,a,Math.min(step,w-a),Math.min(step,h-a));else x.drawImage(p.c,src,a,Math.min(step,w-src),Math.min(step,h-a),a,a,Math.min(step,w-a),Math.min(step,h-a));}
 return out;
}
function stereogram(image,s){
 const p=pixels(image),{w,h,d}=p,eye=clamp(Math.round(w/Math.max(5,Math.round(s.scale||12))),12,Math.floor(w/2)),depth=(s.strength||68)/100,rand=rng(s.variation+33),out=cv(w,h),x=ctx(out),im=x.createImageData(w,h),dst=im.data,links=new Int32Array(w),row=new Uint8Array(w);
 for(let y=0;y<h;y++){links.fill(-1);for(let xx=0;xx<w;xx++){const i=(y*w+xx)*4,v=lum(d[i],d[i+1],d[i+2])/255,sep=clamp(Math.round(eye*(1-(1-v)*depth*.42)),8,eye),left=xx-Math.floor(sep/2),right=left+sep;if(left>=0&&right<w)links[right]=left;}
  for(let xx=0;xx<w;xx++){const from=links[xx];row[xx]=from>=0&&from<xx?row[from]:(rand()>.5?255:0);const i=(y*w+xx)*4;dst[i]=dst[i+1]=dst[i+2]=row[xx];dst[i+3]=255;}}
 x.putImageData(im,0,0);return out;
}
function cellular(image,s){
 const p=pixels(image),{w,h,d}=p,step=clamp(s.scale||12,4,28),cols=Math.ceil(w/step),rows=Math.ceil(h/step),rand=rng(s.variation+44),a=new Uint8Array(cols*rows),b=new Uint8Array(a.length);
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const i=(Math.min(h-1,y*step)*w+Math.min(w-1,x*step))*4,v=lum(d[i],d[i+1],d[i+2])/255;a[y*cols+x]=rand()>(v*(1-(s.strength||68)/180))?1:0;}
 for(let t=0;t<4+Math.round((s.strength||68)/25);t++){for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){let n=0;for(let yy=-1;yy<=1;yy++)for(let xx=-1;xx<=1;xx++)if(xx||yy)n+=a[((y+yy+rows)%rows)*cols+(x+xx+cols)%cols];const i=y*cols+x;b[i]=n===3||a[i]&&n===2?1:0;}a.set(b);}
 const out=cv(w,h),x=ctx(out);x.fillStyle='#fff';x.fillRect(0,0,w,h);x.fillStyle='#111';for(let y=0;y<rows;y++)for(let xx=0;xx<cols;xx++)if(a[y*cols+xx])x.fillRect(xx*step,y*step,step,step);return out;
}
function voronoi(image,s){
 const p=pixels(image),{w,h,d}=p,step=clamp(s.scale||12,7,42),rand=rng(s.variation+57),cols=Math.ceil(w/step),rows=Math.ceil(h/step),sites=[];
 for(let gy=0;gy<rows;gy++)for(let gx=0;gx<cols;gx++){const sx=clamp((gx+.5)*step+(rand()-.5)*step*.8,0,w-1),sy=clamp((gy+.5)*step+(rand()-.5)*step*.8,0,h-1),i=(Math.round(sy)*w+Math.round(sx))*4;sites.push({x:sx,y:sy,r:d[i],g:d[i+1],b:d[i+2]});}
 const out=cv(w,h),x=ctx(out),im=x.createImageData(w,h),dst=im.data;
 for(let y=0;y<h;y++)for(let xx=0;xx<w;xx++){const gx=Math.floor(xx/step),gy=Math.floor(y/step);let best=Infinity,second=Infinity,site=null;
  for(let sy=Math.max(0,gy-1);sy<=Math.min(rows-1,gy+1);sy++)for(let sx=Math.max(0,gx-1);sx<=Math.min(cols-1,gx+1);sx++){const q=sites[sy*cols+sx],dd=(q.x-xx)**2+(q.y-y)**2;if(dd<best){second=best;best=dd;site=q;}else if(dd<second)second=dd;}
  const i=(y*w+xx)*4,edge=Math.sqrt(second)-Math.sqrt(best)<step*.12;dst[i]=edge?20:site.r;dst[i+1]=edge?20:site.g;dst[i+2]=edge?20:site.b;dst[i+3]=255;}
 x.putImageData(im,0,0);return out;
}
function flow(image,s){
 const p=pixels(image),{w,h,d}=p,rand=rng(s.variation+61),out=cv(w,h),x=ctx(out),count=Math.round(400+(s.strength||68)*30),steps=clamp(Math.round(s.scale||12),4,45);
 x.fillStyle='#fff';x.fillRect(0,0,w,h);x.strokeStyle='#111';x.lineWidth=.7+((s.strength||68)/100)*.8;
 const at=(xx,yy)=>lum(...[d[(clamp(Math.round(yy),0,h-1)*w+clamp(Math.round(xx),0,w-1))*4],d[(clamp(Math.round(yy),0,h-1)*w+clamp(Math.round(xx),0,w-1))*4+1],d[(clamp(Math.round(yy),0,h-1)*w+clamp(Math.round(xx),0,w-1))*4+2]]);
 for(let n=0;n<count;n++){let xx=rand()*w,yy=rand()*h;x.beginPath();x.moveTo(xx,yy);for(let k=0;k<steps;k++){const gx=at(xx+1,yy)-at(xx-1,yy),gy=at(xx,yy+1)-at(xx,yy-1),a=Math.atan2(gy,gx)+(rand()-.5)*.25;xx+=Math.cos(a)*2.3;yy+=Math.sin(a)*2.3;if(xx<0||yy<0||xx>=w||yy>=h)break;x.lineTo(xx,yy);}x.stroke();}
 return out;
}
function ascii(image,s){
 const p=pixels(image,1600),{w,h,d}=p,cell=clamp(s.scale||12,5,28),out=cv(w,h),x=ctx(out),ramp='@%#*+=-:. ',rand=rng(s.variation+71);
 x.fillStyle='#fff';x.fillRect(0,0,w,h);x.fillStyle='#111';x.textAlign='center';x.textBaseline='middle';x.font='bold '+Math.max(6,cell*1.15)+'px monospace';
 for(let y=0;y<h;y+=cell)for(let xx=0;xx<w;xx+=cell){const i=(Math.min(h-1,y+cell/2)*w+Math.min(w-1,xx+cell/2))*4,v=lum(d[i],d[i+1],d[i+2]),ch=ramp[Math.min(ramp.length-1,Math.floor(v/256*ramp.length))];if(ch!==' ')x.fillText(ch,xx+cell/2,y+cell/2);}
 return out;
}
function droste(image,s){
 const p=pixels(image),{w,h}=p,out=cv(w,h),x=ctx(out),power=(s.strength||68)/100,step=clamp(s.scale||12,5,35);
 x.drawImage(p.c,0,0);let scale=.72-power*.12,turn=((s.variation||37)-50)*.002;
 for(let n=0;n<6;n++){const inset=(1-scale)/2*w,ih=(1-scale)/2*h;x.save();x.translate(w/2,h/2);x.rotate(turn*(n+1));x.translate(-w/2,-h/2);x.drawImage(p.c,inset,ih,w-2*inset,h-2*ih);x.restore();scale=Math.max(.38,scale-step/500);}
 return out;
}
function noiseLab(image,s){
 const p=pixels(image),{w,h,d}=p,scale=clamp(s.scale||12,4,80),power=(s.strength||68)/100,seed=s.variation+101;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,n=noise(seed,Math.floor(x/scale),Math.floor(y/scale))*.55+noise(seed+3,Math.floor(x/(scale/3)),Math.floor(y/(scale/3)))*.45,v=lum(d[i],d[i+1],d[i+2]),z=clamp(v+(n-.5)*255*power,0,255);d[i]=d[i+1]=d[i+2]=z;}
 return finish(p);
}
function datamosh(image,s){
 const p=pixels(image),{w,h,d}=p,rand=rng(s.variation+121),step=clamp(s.scale||12,3,50),power=(s.strength||68)/100;
 for(let y=0;y<h;y+=step){const off=Math.round((rand()-.5)*w*.22*power),start=y*w*4,end=Math.min(d.length,(y+step)*w*4),row=d.slice(start,end);for(let yy=0;yy<Math.min(step,h-y);yy++)for(let x=0;x<w;x++){const sx=clamp(x-off,0,w-1),si=(yy*w+sx)*4,di=(y+yy)*w*4+x*4;d[di]=row[si];d[di+1]=row[si+1];d[di+2]=row[si+2];}}
 return finish(p);
}
function glitch(image,s){
 const p=pixels(image),{w,h,d}=p,rand=rng(s.variation+131),step=clamp(s.scale||12,2,36),power=(s.strength||68)/100,out=cv(w,h),x=ctx(out);
 x.drawImage(p.c,0,0);
 for(let y=0;y<h;y+=step){const off=Math.round((rand()-.5)*w*.25*power);x.drawImage(p.c,0,y,w,Math.min(step,h-y),off,y,w,Math.min(step,h-y));}
 const im=x.getImageData(0,0,w,h),q=im.data,shift=Math.max(1,Math.round(step*power*.25));
 for(let y=0;y<h;y++)for(let xx=0;xx<w;xx++){const i=(y*w+xx)*4,j=(y*w+clamp(xx-shift,0,w-1))*4,k=(y*w+clamp(xx+shift,0,w-1))*4;q[i]=d[j];q[i+1]=d[i+1];q[i+2]=d[k+2];}
 x.putImageData(im,0,0);for(let n=0;n<Math.round(power*8);n++){x.fillStyle=rand()>.5?'rgba(0,0,0,.8)':'rgba(255,255,255,.8)';x.fillRect(rand()*w,rand()*h,rand()*w*.12+2,rand()*step+1);}return out;
}
function displace(image,s){
 const p=pixels(image),{w,h,d}=p,src=d.slice(),power=(s.strength||68)/100,scale=clamp(s.scale||12,3,80),phase=(s.variation||37)*.1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=Math.sin(y/scale+phase)*scale*power*2+Math.sin(x/(scale*.7))*scale*power,dy=Math.cos(x/scale+phase)*scale*power*2,sx=clamp(Math.round(x+dx),0,w-1),sy=clamp(Math.round(y+dy),0,h-1),i=(y*w+x)*4,j=(sy*w+sx)*4;d[i]=src[j];d[i+1]=src[j+1];d[i+2]=src[j+2];}
 return finish(p);
}
const EFFECTS={'riso':riso,'film-damage':film,'stipple':stipple,'pixel-sort':pixelSort,'linocut':linocut,'posterize':posterize,'mosaic':mosaic,'moire':moire,'topography':topography,'slice':slice,'stereogram':stereogram,'cellular':cellular,'voronoi':voronoi,'flow-field':flow,'ascii':ascii,'droste':droste,'noise-lab':noiseLab,'datamosh':datamosh,'glitch':glitch,'displace':displace};
const state=Object.create(null);
function settings(id){const cap=id.replace(/-([a-z])/g,(_,c)=>c.toUpperCase()),p='tr'+cap[0].toUpperCase()+cap.slice(1),a=document.getElementById(p+'Strength'),b=document.getElementById(p+'Scale'),c=document.getElementById(p+'Variation'),s=state[id]||DEFAULT;return a&&b&&c?{strength:+a.value,scale:+b.value,variation:+c.value}:{strength:s.strength,scale:s.scale,variation:s.variation};}
function setSettings(id,s){state[id]={strength:clamp(+s.strength||0,0,100),scale:clamp(+s.scale||1,1,100),variation:clamp(+s.variation||0,0,9999)};return {...state[id]};}
function apply(id,image,s){if(!EFFECTS[id])throw new Error('Unknown transformation: '+id);return EFFECTS[id](image,{...DEFAULT,...(s||settings(id))});}
function make(id,image,s){const input=inputCanvas(image,1100),opts={...settings(id),...(s||{})},out=apply(id,input,opts);if(typeof hdRecipe==='function'&&typeof modPicture==='function')return hdRecipe(out,side=>apply(id,modPicture(image,side),opts),image);return out;}
function defineTransformMod(id){
 const meta=META[id];if(!meta||typeof root.defineMod!=='function')throw new Error('Unknown FOTITAS transform mod: '+id);
 const cap=id.replace(/-([a-z])/g,(_,c)=>c.toUpperCase()),card='tab'+cap[0].toUpperCase()+cap.slice(1)+'Card',body=card.replace('Card','Body'),p='tr'+cap[0].toUpperCase()+cap.slice(1);
 const panel='<div class="card tab-card" id="'+card+'"><button type="button" class="tab-toggle" data-target="'+body+'"><span class="chev">✳ '+meta[0]+'</span></button><div class="tab-body" id="'+body+'" hidden><p class="bhint">'+meta[1]+'</p><div class="grid2"><label class="sl">Strength <b id="'+p+'StrengthV">68</b><input id="'+p+'Strength" type="range" min="0" max="100" value="68"></label><label class="sl">Scale <b id="'+p+'ScaleV">12</b><input id="'+p+'Scale" type="range" min="2" max="80" value="12"></label><label class="sl">Variation <b id="'+p+'VariationV">37</b><input id="'+p+'Variation" type="range" min="0" max="100" value="37"></label></div><button type="button" class="pill" id="'+p+'Surprise">🎲 Surprise</button></div></div>';
 root.defineMod({id,card,icon:ICONS[id]||'✳',name:meta[0],desc:meta[1],family:'transform',sizes:['sd','hd'],tabs:{Adjust:p+'Strength '+p+'Scale '+p+'Variation '+p+'Surprise'},on:()=>typeof STK!=='undefined'&&STK.isOn(id),help:()=>({t:meta[0],what:meta[1],ideas:['Try it on a portrait, then on a landscape.','Stack it with another TRANSFORM mod.']}),panel});
 const el=id=>document.getElementById(p+id);
 ['Strength','Scale','Variation'].forEach(k=>{el(k).addEventListener('input',()=>{el(k+'V').textContent=el(k).value;setSettings(id,{strength:el('Strength').value,scale:el('Scale').value,variation:el('Variation').value});if(typeof STK!=='undefined'&&STK.has(id))root.transformApply(id);});});
 el('Surprise').addEventListener('click',()=>{const r=rng((Date.now()|0)^id.length);const next=setSettings(id,{strength:Math.round(25+r()*75),scale:Math.round(4+r()*40),variation:Math.round(r()*100)});['Strength','Scale','Variation'].forEach(k=>{el(k).value=next[k.toLowerCase()];el(k+'V').textContent=el(k).value;});root.transformApply(id);});
 const toggle=document.querySelector('#'+card+' > .tab-toggle');toggle.addEventListener('click',()=>setTimeout(()=>{if(document.getElementById(card).classList.contains('open')&&!(typeof STK!=='undefined'&&STK.has(id)))root.transformApply(id);},120));
}
root.FOTITAS_TRANSFORMS={ids:IDS,meta:META,apply,make,settings,setSettings,defineMod:defineTransformMod};
root.FOTITAS_TRANSFORM_IDS=IDS;
root.defineTransformMod=defineTransformMod;
root.transformApply=function(id){if(root.fotQuiet&&Date.now()<root.fotQuiet)return;const base=(typeof STK!=='undefined'&&STK.input(id))||(typeof genPhoto==='function'&&genPhoto());if(!base){if(root.log)root.log('Load or take a photo first.','err');return;}try{const c=make(id,base);src={el:c,w:c.width,h:c.height,mod:id,keepView:true};draw();}catch(e){if(root.log)root.log('Transform: '+(e.message||e),'err');}};
})(typeof window!=='undefined'?window:globalThis);
