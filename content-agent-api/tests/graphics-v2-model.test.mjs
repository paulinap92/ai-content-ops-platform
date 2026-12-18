import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {TEMPLATES,FAMILIES,STYLES,templateLayers,metricTemplate,validateChart,validateMap} from '../canarias_site/studio/graphicsTemplatesV2.js';
import {FORMATS,contentLayers,productChoices,ISLANDS} from '../canarias_site/studio/graphicsModel.js';
const catalog=JSON.parse(readFileSync(new URL('../canarias_site/studio/graphics/catalog.json',import.meta.url)));
test('36 templates resolve original art across all 18 editorial families and seven styles',()=>{assert.equal(TEMPLATES.length,36);assert.equal(new Set(TEMPLATES.map(t=>t.id)).size,36);assert.deepEqual(new Set(TEMPLATES.map(t=>t.family)),new Set(Object.keys(FAMILIES)));assert.deepEqual(new Set(TEMPLATES.map(t=>t.style)),new Set(Object.keys(STYLES)));assert.equal(new Set(TEMPLATES.map(t=>t.composition)).size,24);for(const t of TEMPLATES){assert.ok(catalog.assets.find(a=>a.id===t.art));if(t.decoration)assert.ok(catalog.assets.find(a=>a.id===t.decoration));}assert.equal(ISLANDS.every(i=>catalog.assets.some(a=>a.id==='v2-islas-'+i)),true);});
test('all formats/styles retain independent editable layers and finite bounds',()=>{for(const t of TEMPLATES)for(const f of Object.keys(FORMATS))for(const style of Object.keys(STYLES)){const layers=templateLayers(t,{title:'Texto editable',date:'2026-12-03',value:'0'},f,style);assert.equal(layers.find(l=>l.id==='value').text,'0');assert.ok(layers.length>=15);for(const id of ['title','detail','value','unit','date','place','source','link','art','photo','island','decoration','map','chart'])assert.ok(layers.find(l=>l.id===id));for(const l of layers){for(const k of ['x','y','w','h','size'])assert.ok(Number.isFinite(l[k]));assert.ok(l.x+l.w<=1.001&&l.y+l.h<=1.001,`${t.id}/${f}/${l.id}`);}}assert.ok(metricTemplate(TEMPLATES.find(t=>t.id==='weather-card')));});
test('chart input preserves zero and rejects coercion/nonfinite/excessive data',()=>{assert.deepEqual(validateChart('[{"label":"Medición","value":0}]'),[{label:'Medición',value:0}]);for(const s of ['{}','null','[{"label":"x","value":"3"}]','[{"label":"x","value":null}]',JSON.stringify(Array.from({length:33},()=>({label:'x',value:1})))])assert.throws(()=>validateChart(s));});
test('GeoJSON preserves actual coordinates and rejects malformed geometry',()=>{const g={type:'FeatureCollection',features:[{type:'Feature',properties:{name:'Teide'},geometry:{type:'Point',coordinates:[-16.64,28.27]}}]};assert.deepEqual(validateMap(JSON.stringify(g)),g);for(const geometry of [{type:'Point',coordinates:[0,91]},{type:'LineString',coordinates:[[0,0]]},{type:'Polygon',coordinates:[[[0,0],[1,1],[1,0],[0,1]]]},{type:'Anything',coordinates:[]}])assert.throws(()=>validateMap(JSON.stringify({...g,features:[{geometry}]})));assert.deepEqual(contentLayers({draft:{name:'Teide',latitude:28.27,longitude:-16.64}}).map.features[0].geometry.coordinates,[-16.64,28.27]);assert.equal(contentLayers({draft:{latitude:'28',longitude:'-16'}}).map,null);assert.deepEqual(productChoices({data:{items:[{temperature:20,latitude:28,longitude:-16}]}},'weather')[0].map.features[0].geometry.coordinates,[-16,28]);});

import {formatNumericDisplay} from '../canarias_site/studio/graphicsRendererV2.js';
test('visual number formatting never rounds a nonzero reading to zero or corrupts a large manual integer',()=>{assert.equal(formatNumericDisplay('0'),'0');assert.equal(formatNumericDisplay('18469'),'18.469');assert.equal(formatNumericDisplay('0.0000001'),'0,0000001');assert.equal(formatNumericDisplay('0.0000000000000000000001'),'0.0000000000000000000001');assert.equal(formatNumericDisplay('999999999999999999999'),'999999999999999999999');assert.equal(formatNumericDisplay('1e-30'),'1e-30');});

test('editorial pack has six unique layouts and editable metadata in each format',()=>{
 const pack=TEMPLATES.filter(t=>t.thumbnail?.startsWith('editorial-pack/'));
 assert.equal(pack.length,6);
 for(const format of Object.keys(FORMATS)){
  const signatures=new Set();
  for(const t of pack){
   assert.ok(readFileSync(new URL('../canarias_site/studio/graphics/'+t.thumbnail,import.meta.url)).length>0);
   const layers=templateLayers(t,{title:'Texto',detail:'Resumen',date:'Fecha',source:'Fuente',value:'0'},format,t.style);
   for(const id of ['title','detail','date','source','link'])assert.ok(layers.find(l=>l.id===id).visible,t.id+'/'+id);
   signatures.add(JSON.stringify(layers.filter(l=>l.visible).map(({id,x,y,w,h})=>({id,x,y,w,h}))));
  }
  assert.equal(signatures.size,6);
 }
 assert.equal(metricTemplate(pack.find(t=>t.id==='cc-retro-postcard')),false);
});
