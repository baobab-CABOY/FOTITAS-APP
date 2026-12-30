'use strict';
/* Conformance tests for the shared TRANSFORM engine. No browser, network or printer required. */
const assert=require('node:assert/strict');
const {createCanvas}=require('@napi-rs/canvas');
global.document={createElement(tag){assert.equal(tag,'canvas');return createCanvas(1,1);}};
require('../src/core/transform-engine.js');
const api=global.FOTITAS_TRANSFORMS;
assert.ok(api,'engine exposes FOTITAS_TRANSFORMS');
assert.equal(api.ids.length,20,'all 20 requested transformations are registered');
const source=createCanvas(320,240),ctx=source.getContext('2d');
const grad=ctx.createLinearGradient(0,0,320,240);grad.addColorStop(0,'#050505');grad.addColorStop(.45,'#888');grad.addColorStop(1,'#fff');ctx.fillStyle=grad;ctx.fillRect(0,0,320,240);
ctx.fillStyle='#e22';ctx.beginPath();ctx.arc(160,115,60,0,Math.PI*2);ctx.fill();
ctx.fillStyle='#111';ctx.fillRect(35,35,45,150);ctx.fillRect(240,50,40,130);
function bytes(canvas){return canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;}
for(const id of api.ids){
 const opts={strength:72,scale:12,variation:41},a=api.apply(id,source,opts),b=api.apply(id,source,opts);
 assert.equal(a.width,320,id+' preserves width');assert.equal(a.height,240,id+' preserves height');
 const da=bytes(a),db=bytes(b);assert.equal(da.length,db.length,id+' output buffer size');
 let diff=0,nonWhite=0;for(let i=0;i<da.length;i+=4){if(da[i]!==db[i]||da[i+1]!==db[i+1]||da[i+2]!==db[i+2])diff++;if(da[i]<245||da[i+1]<245||da[i+2]<245)nonWhite++;}
 assert.equal(diff,0,id+' is deterministic for the same input and settings');
 assert.ok(nonWhite>20,id+' produces visible output');
}
const clamped=api.setSettings('riso',{strength:500,scale:-20,variation:99999});
assert.deepEqual(clamped,{strength:100,scale:1,variation:9999});
assert.throws(()=>api.apply('not-a-mod',source),/Unknown transformation/);
console.log('transform-engine: PASS · '+api.ids.length+' effects · deterministic · dimensions preserved · settings clamped');
