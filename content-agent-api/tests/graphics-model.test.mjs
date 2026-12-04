import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {productChoices,agendaLayers,makeLayers,exportReady,contentLayers} from '../canarias_site/studio/graphicsModel.js';
const captured=JSON.parse(readFileSync(new URL('./fixtures/graphics-recorded.json',import.meta.url)));
test('recorded weather, calima and seismic values retain exact values, units and timestamps',()=>{
 for(const [key,topic]of [['weather','weather'],['air-quality','calima'],['seismic','seismic']]){
  const choices=productChoices(captured[key],topic);assert.ok(choices.length);for(const c of choices){const row=captured[key].data.items[Number(c.id.split(':')[0])];assert.equal(c.value,String(row[c.field]));assert.ok(c.date.includes('2026'));assert.ok(c.source);}
 }
});
test('null, numeric strings, booleans and nonfinite numbers never become fake zeroes',()=>{
 const data={data:{items:[{temperature:null},{temperature:'21'},{temperature:false},{temperature:Infinity},{temperature:0,source:'AEMET',observed_at:'2026-11-26T00:00:00Z'}]}};
 const rows=productChoices(data,'weather');assert.equal(rows.length,1);assert.equal(rows[0].value,'0');
});
test('weekly agenda crosses month/year boundaries, includes overlapping events and deduplicates',()=>{
 const r=(id,start,end,title)=>({identity:{record_key:id},draft:{title,start_date:start,end_date:end,source:'Ayuntamiento'}});
 const rows=[r('a','2026-12-30','2027-01-02','A'),r('b','2027-01-03','2027-01-03','B'),r('a','2026-12-30','2027-01-02','A'),r('c','2027-01-10','2027-01-10','C')];
 const a=agendaLayers(rows,'2026-12-29');assert.equal(a.count,2);assert.equal(a.date,'2026-12-29 – 2027-01-04');assert.match(a.detail,/B/);assert.doesNotMatch(a.detail,/C/);
});
test('numeric exports require real value/date/source; editorial text stays independently editable',()=>{
 const layers=makeLayers({title:'Temperatura'});assert.match(exportReady(layers,'weather'),/valor/);
 layers.find(l=>l.id==='value').text='0';layers.find(l=>l.id==='date').text='2026-11-26';layers.find(l=>l.id==='source').text='AEMET';assert.equal(exportReady(layers,'weather'),'');
 assert.equal(exportReady(makeLayers({title:'Noticias'}),'news'),'');assert.equal(contentLayers({draft:{name:'<b>Lugar</b>',summary:'Resumen'}}).title,'Lugar');
});
test('visual weather cards and model range retain the same point, source values and missing-data semantics',()=>{
 const row=captured.weather.data.items[0],c=productChoices(captured.weather,'weather').find(c=>c.field==='temperature');assert.equal(c.value2,String(row.humidity));assert.equal(c.unit2,'%');assert.equal(c.value3,String(row.wind_speed));assert.equal(c.unit3,'km/h');assert.deepEqual(c.chart.map(x=>x.value),[row.temperature,row.forecast_context.temperature_min,row.forecast_context.temperature_max]);const x=productChoices({data:{items:[{temperature:1,humidity:null,wind_speed:'3',forecast_context:{temperature_min:null,temperature_max:false}}]}},'weather')[0];assert.equal(x.value2,undefined);assert.deepEqual(x.chart,[{label:'Actual',value:1}]);
});
